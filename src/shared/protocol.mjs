import { z } from 'zod'

/** 协议版本与所有硬上限集中在这里，浏览器、Host 和测试共用。 */
export const PROTOCOL_VERSION = 1
export const FENCE_LANG = 'dsh-ui'
export const MAX_SOURCE_CHARS = 450_000
export const MAX_NODES = 1_500
export const MAX_DEPTH = 24
export const MAX_CHILDREN = 250
export const MAX_STRING = 180_000
export const MAX_ROWS = 6_000
export const ACTION_COMMAND = 'rich-media-act'
export const MAX_FEEDBACK_BYTES = 24_000

const ID_RE = /^[A-Za-z][A-Za-z0-9_.:-]{0,79}$/
const TYPE_RE = /^[a-z][A-Za-z0-9-]{0,39}$/
const FORBIDDEN_KEYS = new Set(['__proto__', 'prototype', 'constructor', 'dangerouslySetInnerHTML'])

const idSchema = z.string().regex(ID_RE, 'id 只允许字母开头的 1-80 位字母、数字、_ . : -')
export const NodeSchema = z.object({
  type: z.string().regex(TYPE_RE),
  id: idSchema.optional(),
  slot: z.union([z.enum(['auto', 'full', 'half', 'third', 'two-thirds']), z.number().min(1).max(12)]).optional(),
  children: z.array(z.unknown()).optional(),
}).passthrough()

export const EnvelopeSchema = z.object({
  v: z.literal(PROTOCOL_VERSION),
  id: idSchema,
  title: z.string().max(240).optional(),
  root: NodeSchema,
}).passthrough()

const opBase = { op: z.string() }
const OpenSchema = z.object({ ...opBase, op: z.literal('open'), v: z.literal(PROTOCOL_VERSION), id: idSchema, title: z.string().max(240).optional() }).passthrough()
const AddSchema = z.object({ ...opBase, op: z.literal('add'), parent: z.union([z.literal('root'), idSchema]).optional(), index: z.number().int().min(0).max(MAX_CHILDREN).optional(), node: NodeSchema }).passthrough()
const SetSchema = z.object({ ...opBase, op: z.literal('set'), path: z.array(idSchema).max(MAX_DEPTH), props: z.record(z.string(), z.unknown()) }).passthrough()
const RemoveSchema = z.object({ ...opBase, op: z.literal('remove'), path: z.array(idSchema).min(1).max(MAX_DEPTH) }).passthrough()
const EndSchema = z.object({ ...opBase, op: z.literal('end') }).passthrough()
const OpSchema = z.union([OpenSchema, AddSchema, SetSchema, RemoveSchema, EndSchema])

/** 把 zod 的 issue 变成短而可读的中文原因，界面不直接抛 zod 堆栈。 */
function reasonOf(error) {
  const issue = error.issues?.[0]
  if (!issue) return error.message
  const path = issue.path?.join('.') || '根'
  return `${path}: ${issue.message}`
}

/**
 * 校验完整文档。这里只做协议层检查，具体组件字段是否齐全由渲染器决定；
 * 这样未知组件只会局部降级，不必把整条文档扔掉。
 */
export function validateDocument(raw) {
  const parsed = EnvelopeSchema.safeParse(raw)
  if (!parsed.success) return [reasonOf(parsed.error)]
  const issues = []
  // 顶层和任意数据里的保留键都要拦。__proto__ 这类键不会出现在普通对象字面量里，
  // 但 JSON.parse 会把它变成真实的自有属性，所以必须按原始 JSON 检查。
  const keyStack = [raw]
  let keyChecks = 0
  while (keyStack.length > 0 && keyChecks < 80_000) {
    const value = keyStack.pop()
    keyChecks += 1
    if (!value || typeof value !== 'object') continue
    if (Array.isArray(value)) {
      for (const item of value) keyStack.push(item)
      continue
    }
    for (const key of Object.keys(value)) {
      if (FORBIDDEN_KEYS.has(key) || key.startsWith('__')) issues.push(`文档含禁止键 ${key}`)
      keyStack.push(value[key])
    }
  }
  const seen = new Set()
  let count = 0
  const stack = [[raw.root, 0, 'root']]
  while (stack.length > 0) {
    const [node, depth, where] = stack.pop()
    count += 1
    if (count > MAX_NODES) {
      issues.push(`节点数超过 ${MAX_NODES}`)
      break
    }
    if (depth > MAX_DEPTH) {
      issues.push(`${where}: 嵌套深度超过 ${MAX_DEPTH}`)
      continue
    }
    if (node === null || typeof node !== 'object' || Array.isArray(node)) {
      issues.push(`${where}: 节点必须是对象`)
      continue
    }
    if (typeof node.type !== 'string' || !TYPE_RE.test(node.type)) {
      issues.push(`${where}: type 不合法`)
      continue
    }
    if (node.id !== undefined) {
      if (seen.has(node.id)) issues.push(`${where}: 重复 id "${node.id}"`)
      seen.add(node.id)
    }
    for (const key of Object.keys(node)) {
      if (FORBIDDEN_KEYS.has(key) || key.startsWith('__')) issues.push(`${where}: 含禁止键 ${key}`)
    }
    if (node.children !== undefined) {
      if (!Array.isArray(node.children)) {
        issues.push(`${where}: children 必须是数组`)
        continue
      }
      if (node.children.length > MAX_CHILDREN) issues.push(`${where}: 子节点超过 ${MAX_CHILDREN}`)
      for (let i = node.children.length - 1; i >= 0; i--) {
        stack.push([node.children[i], depth + 1, `${where}.children[${i}]`])
      }
    }
    // 数据数组（表格行、图表点）不算节点，但同样限制长度和字符串大小。
    const scan = [node]
    let scanned = 0
    while (scan.length > 0) {
      const value = scan.pop()
      scanned += 1
      if (scanned > 80_000) {
        issues.push(`${where}: 数据规模过大`)
        break
      }
      if (typeof value === 'string') {
        if (value.length > MAX_STRING) issues.push(`${where}: 单个字符串超过 ${MAX_STRING} 字符`)
      } else if (Array.isArray(value)) {
        if (value.length > MAX_ROWS) issues.push(`${where}: 数组超过 ${MAX_ROWS} 项`)
        for (let i = value.length - 1; i >= 0; i--) scan.push(value[i])
      } else if (value && typeof value === 'object') {
        for (const key of Object.keys(value)) {
          if (FORBIDDEN_KEYS.has(key) || key.startsWith('__')) {
            issues.push(`${where}: 数据含禁止键 ${key}`)
            continue
          }
          scan.push(value[key])
        }
      }
    }
  }
  return [...new Set(issues)].slice(0, 8)
}

/** 按 id 建索引。与树的遍历分开，便于归约时快速定位。 */
export function collectNodes(root) {
  const out = []
  if (!root || typeof root !== 'object') return out
  const walk = (node, path) => {
    if (!node || typeof node !== 'object') return
    out.push({ node, path })
    if (Array.isArray(node.children)) node.children.forEach((child, i) => walk(child, [...path, i]))
  }
  walk(root, [])
  return out
}

function findNode(doc, id) {
  if (!doc.root) return undefined
  if (id === 'root') return doc.root
  return collectNodes(doc.root).find(entry => entry.node.id === id)?.node
}

function findParent(doc, id) {
  if (!doc.root) return undefined
  for (const { node } of collectNodes(doc.root)) {
    if (Array.isArray(node.children)) {
      const index = node.children.findIndex(child => child?.id === id)
      if (index >= 0) return { parent: node, index }
    }
  }
  return undefined
}

/**
 * 把逐行 JSON 操作折叠成一份文档。客户端每收到一行完整 JSON 就调用它；
 * 刷新后拿全文再折叠一次，结果相同。
 */
export function reduceOperations(rawOps) {
  const issues = []
  let doc
  let ended = false
  for (let i = 0; i < rawOps.length; i++) {
    if (issues.length >= 5) break
    const raw = rawOps[i]
    const checked = OpSchema.safeParse(raw)
    if (!checked.success) {
      issues.push(`第 ${i + 1} 行: ${reasonOf(checked.error)}`)
      continue
    }
    const op = raw
    if (ended) {
      issues.push(`第 ${i + 1} 行: end 后不能再有操作`)
      continue
    }
    if (op.op === 'open') {
      if (doc) {
        issues.push(`第 ${i + 1} 行: 重复 open`)
        continue
      }
      doc = { v: op.v, id: op.id, ...(op.title === undefined ? {} : { title: op.title }), root: null }
      continue
    }
    if (!doc) {
      issues.push(`第 ${i + 1} 行: 第一条操作必须是 open`)
      continue
    }
    if (op.op === 'end') {
      ended = true
      continue
    }
    if (op.op === 'add') {
      const node = op.node
      if (node.id && findNode(doc, node.id)) {
        issues.push(`第 ${i + 1} 行: 重复 id "${node.id}"`)
        continue
      }
      if (op.parent === undefined || op.parent === 'root') {
        if (doc.root === null) doc.root = node
        else if (op.parent === 'root') {
          // 已经有根时，add parent=root 作为“追加到根容器的 children”处理。
          if (!Array.isArray(doc.root.children)) doc.root.children = []
          doc.root.children.push(node)
        } else issues.push(`第 ${i + 1} 行: 根节点已存在`)
      } else {
        const parent = findNode(doc, op.parent)
        if (!parent) issues.push(`第 ${i + 1} 行: 找不到父节点 "${op.parent}"`)
        else if (!Array.isArray(parent.children)) parent.children = []
        if (parent && Array.isArray(parent.children)) {
          if (op.index === undefined) parent.children.push(node)
          else parent.children.splice(Math.min(op.index, parent.children.length), 0, node)
        }
      }
      continue
    }
    if (op.op === 'set') {
      const target = op.path.length === 0 ? doc.root : findNode(doc, op.path[0])
      if (!target) {
        issues.push(`第 ${i + 1} 行: 找不到节点 "${op.path[0]}"`)
        continue
      }
      for (const key of Object.keys(op.props)) {
        if (FORBIDDEN_KEYS.has(key) || key.startsWith('__') || key === 'type' || key === 'id') {
          issues.push(`第 ${i + 1} 行: 不允许 set 字段 ${key}`)
          continue
        }
        target[key] = op.props[key]
      }
      continue
    }
    if (op.op === 'remove') {
      const id = op.path[0]
      if (id === 'root') {
        issues.push(`第 ${i + 1} 行: 不能删除根节点`)
        continue
      }
      const found = findParent(doc, id)
      if (!found) issues.push(`第 ${i + 1} 行: 找不到节点 "${id}"`)
      else found.parent.children.splice(found.index, 1)
    }
  }
  if (!doc) return { doc: undefined, ended, issues: issues.length ? issues : ['缺少 open'] }
  if (ended) issues.push(...validateDocument(doc))
  return { doc, ended, issues }
}

/** 给测试和 Host 用的整段文本归约；浏览器更喜欢下面增量版的 decodeDocument。 */
export function reductionFromText(source, streaming = false) {
  const lines = String(source).split(/\r?\n/)
  const ops = []
  const issues = []
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim()
    if (!line) continue
    try {
      ops.push(JSON.parse(line))
    } catch (error) {
      if (streaming && i === lines.length - 1) break
      issues.push(`第 ${i + 1} 行不是完整 JSON: ${error.message}`)
    }
  }
  const result = reduceOperations(ops)
  return { ...result, issues: [...issues, ...result.issues] }
}

/**
 * 围栏最外层只调用这一个入口。返回：
 * loading（还没法画）、streaming（已有可画的部分）、ready、error。
 */
export function decodeDocument(source, streaming = false) {
  const text = String(source ?? '')
  if (text.length > MAX_SOURCE_CHARS) return { status: 'error', reason: `文档超过 ${MAX_SOURCE_CHARS} 字符` }
  const trimmed = text.trim()
  if (!trimmed) return { status: streaming ? 'loading' : 'error', reason: streaming ? '' : '空文档' }

  // 完整 JSON 优先，解析成功后即使还在流式也能直接显示。
  try {
    const raw = JSON.parse(trimmed)
    if (raw && typeof raw === 'object' && !Array.isArray(raw) && typeof raw.op !== 'string') {
      const issues = validateDocument(raw)
      return issues.length ? { status: 'error', reason: issues[0] } : { status: 'ready', doc: raw }
    }
  } catch {
    // 继续看它是不是逐行操作；不完整的单个 JSON 在流式中是正常状态。
  }

  const lines = trimmed.split(/\r?\n/)
  let first
  try {
    first = JSON.parse(lines[0])
  } catch {
    return streaming ? { status: 'loading' } : { status: 'error', reason: '不是有效的 JSON 文档或逐行操作' }
  }
  if (!first || typeof first.op !== 'string') {
    return streaming ? { status: 'loading' } : { status: 'error', reason: '不是有效的 JSON 文档或逐行操作' }
  }

  const ops = []
  let parseError
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim()
    if (!line) continue
    try {
      ops.push(JSON.parse(line))
    } catch (error) {
      parseError = `第 ${i + 1} 行不是完整 JSON`
      break
    }
  }
  const reduced = reduceOperations(ops)
  if (reduced.issues.length > 0) return { status: 'error', reason: reduced.issues[0], doc: reduced.doc }
  if (parseError) {
    return streaming
      ? { status: reduced.doc?.root ? 'streaming' : 'loading', doc: reduced.doc, reason: parseError }
      : { status: 'error', reason: parseError, doc: reduced.doc }
  }
  if (reduced.ended) {
    if (!reduced.doc?.root) return { status: 'error', reason: '文档缺少根节点' }
    return { status: 'ready', doc: reduced.doc }
  }
  if (streaming) {
    return reduced.doc?.root ? { status: 'streaming', doc: reduced.doc } : { status: 'loading' }
  }
  return { status: 'error', reason: '逐行操作缺少 end', doc: reduced.doc }
}

/**
 * 只允许明确安全的链接/媒体地址。HTML、SVG 文本不走这里，也永不作为 URL 执行。
 */
export function safeUrl(value, { media = false } = {}) {
  if (typeof value !== 'string') return undefined
  const raw = value.trim()
  if (!raw || raw.length > 4_000 || /[\u0000-\u001f\u007f]/.test(raw)) return undefined
  try {
    const url = new URL(raw)
    if (url.protocol === 'https:' || url.protocol === 'http:') return url.href
    if (media && url.protocol === 'data:' && /^data:image\/(?:png|jpe?g|gif|webp|avif);base64,[A-Za-z0-9+/=\s]+$/i.test(raw)) return raw
  } catch {
    return undefined
  }
  return undefined
}

export function text(value, fallback = '') {
  if (typeof value === 'string') return value
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  return fallback
}

export function finite(value, fallback = 0, min = -Number.MAX_SAFE_INTEGER, max = Number.MAX_SAFE_INTEGER) {
  const n = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback
}

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

/** 逗号/百分号/货币等格式化仅用于展示，不改变原始数据。 */
export function formatValue(value, format, locale = 'zh-CN') {
  if (value === null || value === undefined || value === '') return '—'
  if (typeof value === 'string') return value
  if (typeof value !== 'number' || !Number.isFinite(value)) return String(value)
  const digits = Number.isInteger(format?.digits) ? clamp(format.digits, 0, 8) : undefined
  try {
    if (format?.kind === 'percent') return `${new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: digits ?? 1 }).format(value)}`
    if (format?.kind === 'currency') {
      return new Intl.NumberFormat(locale, { style: 'currency', currency: /^[A-Z]{3}$/.test(format.currency ?? '') ? format.currency : 'CNY', maximumFractionDigits: digits ?? 2 }).format(value)
    }
    return new Intl.NumberFormat(locale, { maximumFractionDigits: digits ?? 2, ...(format?.compact ? { notation: 'compact' } : {}) }).format(value)
  } catch {
    return String(value)
  }
}

const FEEDBACK_KINDS = new Set(['action', 'form', 'chooser', 'confirm', 'rating'])

/**
 * Host 和 Client 都走这一份反馈白名单。即使有人在输入框里手打命令，
 * 也只能形成一条普通用户反馈；不存在的“工具调用”类型不会进入会话。
 */
export function validateFeedback(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { ok: false, error: '反馈必须是 JSON 对象' }
  if (raw.v !== PROTOCOL_VERSION) return { ok: false, error: '反馈版本不受支持' }
  if (typeof raw.doc !== 'string' || !ID_RE.test(raw.doc)) return { ok: false, error: '文档 id 不合法' }
  if (typeof raw.node !== 'string' || !ID_RE.test(raw.node)) return { ok: false, error: '节点 id 不合法' }
  if (!FEEDBACK_KINDS.has(raw.kind)) return { ok: false, error: '反馈类型不在允许范围' }
  if (!['string', 'number', 'boolean', 'object'].includes(typeof raw.value) || raw.value === null) return { ok: false, error: '反馈值不合法' }
  let bytes
  try {
    bytes = new TextEncoder().encode(JSON.stringify(raw)).length
  } catch {
    return { ok: false, error: '反馈无法序列化' }
  }
  if (bytes > MAX_FEEDBACK_BYTES) return { ok: false, error: `反馈超过 ${MAX_FEEDBACK_BYTES} 字节` }
  // 重新构造，只保留白名单字段，避免把调用方的原型链或额外字段带进模型消息。
  const value = typeof raw.value === 'object' ? JSON.parse(JSON.stringify(raw.value)) : raw.value
  const nonce = typeof raw.nonce === 'string' && /^[A-Za-z0-9_-]{1,80}$/.test(raw.nonce) ? raw.nonce : undefined
  return {
    ok: true,
    value: {
      v: PROTOCOL_VERSION,
      doc: raw.doc,
      node: raw.node,
      kind: raw.kind,
      value,
      ...(nonce ? { nonce } : {}),
    },
  }
}

export { reasonOf }
