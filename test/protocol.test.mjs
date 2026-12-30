import test from 'node:test'
import assert from 'node:assert/strict'
import {
  decodeDocument,
  reductionFromText,
  validateDocument,
  safeUrl,
  collectNodes,
  validateFeedback,
} from '../src/shared/protocol.mjs'
import { GUIDE_TOPICS, pickGuide } from '../src/shared/catalog.mjs'

const doc = (root, extra = {}) => ({ v: 1, id: 'demo-doc', title: '演示', root, ...extra })

test('完整 JSON 文档在流式中只要已闭合就可提前渲染', () => {
  const result = decodeDocument(JSON.stringify(doc({ type: 'text', text: '你好' })), true)
  assert.equal(result.status, 'ready')
  assert.equal(result.doc.title, '演示')
  assert.equal(result.doc.root.type, 'text')
})

test('未闭合 JSON 在流式中只是加载态，落定后才报错', () => {
  const partial = '{"v":1,"id":"demo-doc","root":{"type":"text","text":"你'
  assert.equal(decodeDocument(partial, true).status, 'loading')
  const final = decodeDocument(partial, false)
  assert.equal(final.status, 'error')
  assert.match(final.reason, /JSON/)
})

test('逐行操作可渐进增加、修改和删除节点', () => {
  const ops = [
    { op: 'open', v: 1, id: 'live-1', title: '构建' },
    { op: 'add', parent: 'root', node: { type: 'stack', id: 'root-stack' } },
    { op: 'add', parent: 'root-stack', node: { type: 'progress', id: 'p', label: '测试', value: 30 } },
  ].map(JSON.stringify).join('\n') + '\n'
  const mid = decodeDocument(ops, true)
  assert.equal(mid.status, 'streaming')
  assert.equal(mid.doc.root.children[0].value, 30)
  const end = ops + JSON.stringify({ op: 'set', path: ['p'], props: { value: 100 } }) + '\n' +
    JSON.stringify({ op: 'end' }) + '\n'
  const done = decodeDocument(end, true)
  assert.equal(done.status, 'ready')
  assert.equal(done.doc.root.children[0].value, 100)
})

test('流式最后一行尚未完整时保留上一份可用结果', () => {
  const text = [
    JSON.stringify({ op: 'open', v: 1, id: 's-2' }),
    JSON.stringify({ op: 'add', parent: 'root', node: { type: 'stack', id: 'root' } }),
    JSON.stringify({ op: 'add', parent: 'root', node: { type: 'text', id: 't', text: '已到' } }),
    '{"op":"set","path":["t"],"props":{"text":"半',
  ].join('\n')
  const mid = decodeDocument(text, true)
  assert.equal(mid.status, 'streaming')
  assert.equal(mid.doc.root.children[0].text, '已到')
  assert.equal(decodeDocument(text, false).status, 'error')
})

test('删除节点后旧 id 可重新使用，重复 id 被拒绝', () => {
  const ops = [
    { op: 'open', v: 1, id: 'ids' },
    { op: 'add', parent: 'root', node: { type: 'stack', id: 'root' } },
    { op: 'add', parent: 'root', node: { type: 'text', id: 'a', text: 'A' } },
    { op: 'remove', path: ['a'] },
    { op: 'add', parent: 'root', node: { type: 'text', id: 'a', text: 'B' } },
    { op: 'end' },
  ].map(JSON.stringify).join('\n')
  const ok = decodeDocument(ops, false)
  assert.equal(ok.status, 'ready')
  assert.equal(ok.doc.root.children[0].text, 'B')
  const bad = reductionFromText(ops.replace('"id":"a","text":"B"', '"id":"root","text":"B"'), false)
  assert.ok(bad.issues.length > 0)
})

test('文档必须有版本、稳定 id 和根节点；危险键与过深结构被拒绝', () => {
  assert.deepEqual(validateDocument(doc({ type: 'taskBoard', columns: [] })), [])
  assert.ok(validateDocument({ v: 1, root: { type: 'text' } }).some(x => /id/.test(x)))
  assert.ok(validateDocument({ v: 2, id: 'x', root: { type: 'text' } }).length > 0)
  const withProto = JSON.parse('{"v":1,"id":"demo-doc","root":{"type":"text","text":"x"},"extra":{"__proto__":{"polluted":true}}}')
  assert.ok(validateDocument(withProto).some(x => /禁止键/.test(x)))
  let node = { type: 'text', text: '底' }
  for (let i = 0; i < 30; i++) node = { type: 'stack', children: [node] }
  assert.ok(validateDocument(doc(node)).some(x => /深度/.test(x)))
})

test('危险链接一律不进入可点击 URL，安全图片数据地址可用', () => {
  for (const u of ['javascript:alert(1)', 'data:text/html,<script>x</script>', 'vbscript:x', 'file:///etc/passwd', 'JAV\tASCRIPT:1']) {
    assert.equal(safeUrl(u), undefined, u)
  }
  assert.equal(safeUrl('https://example.com/a?b=1'), 'https://example.com/a?b=1')
  assert.equal(safeUrl('data:image/png;base64,AAAA', { media: true }), 'data:image/png;base64,AAAA')
  assert.equal(safeUrl('data:image/svg+xml,<svg onload=alert(1)>'), undefined)
})

test('collectNodes 能按 id 找到嵌套节点并保留路径', () => {
  const root = { type: 'grid', id: 'g', children: [{ type: 'card', id: 'c', children: [{ type: 'text', id: 't', text: 'x' }] }] }
  const all = collectNodes(root)
  assert.equal(all.length, 3)
  assert.equal(all.find(x => x.node.id === 't').path.length, 2)
})

test('指南按主题分片且同时覆盖中文触发词与协议提醒', async () => {
  assert.ok(GUIDE_TOPICS.includes('core'))
  const core = await pickGuide('core')
  assert.match(core, /dsh-ui/)
  assert.match(core, /组合|嵌套/)
  const all = await pickGuide('all')
  for (const topic of GUIDE_TOPICS) assert.match(all, new RegExp(topic))
})

test('交互反馈只接受声明的字段、文档 id 和有限大小的值', () => {
  const good = validateFeedback({ v: 1, doc: 'demo-doc', node: 'pick-a', kind: 'chooser', value: { id: 'lean', comment: '先试一周' }, nonce: 'n-123' })
  assert.equal(good.ok, true)
  assert.equal(good.value.kind, 'chooser')
  assert.equal(Object.hasOwn(good.value, '__proto__'), false)
  assert.equal(validateFeedback({ v: 1, doc: '../bad', node: 'x', kind: 'action', value: 'go' }).ok, false)
  assert.equal(validateFeedback({ v: 1, doc: 'demo-doc', node: 'x', kind: 'tool-call', value: 'rm' }).ok, false)
  assert.equal(validateFeedback({ v: 1, doc: 'demo-doc', node: 'x', kind: 'form', value: { text: 'x'.repeat(30000) } }).ok, false)
  assert.equal(validateFeedback('not-an-object').ok, false)
})

test('现代扩展组件和字段保持 v1 兼容', () => {
  const modern = doc({
    type: 'stack', children: [
      { type: 'bento', cols: 4, children: [
        { type: 'metric', label: '收入', value: 128, spark: [1, 2, 3], bentoSpan: 'hero' },
        { type: 'chart', kind: 'waterfall', data: [{ stage: '毛利', v: 10 }], x: 'stage', series: [{ key: 'v' }] },
        { type: 'chart', kind: 'treemap', items: [{ name: 'A', value: 10 }] },
      ] },
      { type: 'sources', items: [{ title: '可信来源', url: 'https://www.w3.org/' }] },
      { type: 'citations', items: [{ title: '别名同样可用', url: 'https://www.nngroup.com/' }] },
    ],
  })
  assert.deepEqual(validateDocument(modern), [])
  assert.equal(decodeDocument(JSON.stringify(modern), false).status, 'ready')
})
