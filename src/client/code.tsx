import React, { useMemo, useState } from 'react'
import YAML from 'yaml'
import { arr, CopyButton, cx, Icon, safeText, tone } from './core'
import { safeUrl } from '../shared/protocol.mjs'

// 注意必须带 g：highlightLine 用 exec 循环扫描，非全局正则会永远停在同一处。
const KEYWORDS = /\b(const|let|var|function|return|if|else|for|while|await|async|import|from|export|default|class|new|try|catch|finally|throw|typeof|instanceof|true|false|null|undefined|def|elif|in|is|not|and|or|pass|with|as|lambda|yield|public|private|interface|type|extends|implements|switch|case|break|continue|do|then|fi|done)\b/g

function highlightLine(line: string, lang: string) {
  const isMarkup = /^(html|xml|svg)$/i.test(lang), isStyle = /^css$/i.test(lang), isJson = /^json$/i.test(lang)
  const marks: Array<[number, number, string]> = []
  const add = (re: RegExp, cls: string) => { let m: RegExpExecArray | null; re.lastIndex = 0; while ((m = re.exec(line))) marks.push([m.index, m.index + m[0].length, cls]) }
  add(/(["'`])(?:\\.|(?!\1).)*\1/g, 'str')
  add(/\/\/.*$|#.*$/g, 'comment')
  if (isJson) { add(/"(?:\\.|[^"\\])*"(?=\s*:)/g, 'key'); add(/\b-?\d+(?:\.\d+)?\b/g, 'num') }
  else if (isStyle) { add(/[-a-z]+(?=\s*:)/g, 'key'); add(/\b\d+(?:\.\d+)?(?:px|rem|em|%|s|ms|vh|vw)?\b/g, 'num') }
  else if (isMarkup) add(/<\/?[A-Za-z][\w:-]*|\/?>/g, 'tag')
  else { add(KEYWORDS, 'kw'); add(/\b\d+(?:\.\d+)?\b/g, 'num') }
  const sorted = marks.filter((m, i) => m[0] < m[1]).sort((a, b) => a[0] - b[0] || b[1] - a[1])
  const out: React.ReactNode[] = []; let pos = 0, key = 0
  for (const [start, end, cls] of sorted) {
    if (start < pos) continue
    if (start > pos) out.push(line.slice(pos, start))
    out.push(<span key={key++} className={`tok-${cls}`}>{line.slice(start, end)}</span>); pos = end
  }
  if (pos < line.length) out.push(line.slice(pos))
  return out
}

export function CodeBlock({ node }: any) {
  const code = safeText(node.code)
  const lang = safeText(node.lang, 'text').slice(0, 24)
  const lines = useMemo(() => code.split(/\r?\n/), [code])
  const canFold = node.foldable === true || node.collapsed === true
  const [open, setOpen] = useState(!(node.collapsed === true))
  const limit = Math.max(4, Math.min(80, Number(node.lines?.[1]) || 24))
  const visible = open || !canFold ? lines : lines.slice(0, limit)
  const numeric = node.showLineNumbers !== false && lines.length > 1
  return (
    <div className="dshrm-code">
      <div className="dshrm-code-head"><div className="dshrm-code-title">{node.filename && <Icon name="file" size={14} />}<span>{safeText(node.filename || node.title, lang === 'text' ? '代码' : lang)}</span>{node.filename && <small>{lang}</small>}</div><CopyButton value={code} /></div>
      <pre className="dshrm-code-body" tabIndex={0}><code>{visible.map((line, i) => <span className="dshrm-code-line" key={i}>{numeric && <i>{i + 1}</i>}<span>{highlightLine(line, lang).length ? highlightLine(line, lang) : '\u200b'}</span></span>)}{!open && canFold && lines.length > limit && <span className="dshrm-code-more">… 还有 {lines.length - limit} 行</span>}</code></pre>
      {canFold && lines.length > limit && <button type="button" className="dshrm-code-fold" onClick={() => setOpen(v => !v)}>{open ? '收起代码' : `展开全部 ${lines.length} 行`}<span className={cx('dshrm-chevron', open && 'is-open')}><Icon name="chevron" size={14} /></span></button>}
    </div>
  )
}

function diffLines(before: string, after: string) {
  const a = before.split('\n'), b = after.split('\n')
  if (a.length * b.length > 1_500_000) {
    return [...a.map((text, i) => ({ type: 'del', text, old: i + 1 })), ...b.map((text, i) => ({ type: 'add', text, new: i + 1 }))]
  }
  const dp = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1))
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1])
  const out: any[] = []; let i = 0, j = 0
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { out.push({ type: 'context', text: a[i], old: i + 1, new: j + 1 }); i++; j++ }
    else if (dp[i + 1][j] >= dp[i][j + 1]) out.push({ type: 'del', text: a[i], old: i + 1 }), i++
    else out.push({ type: 'add', text: b[j], new: j + 1 }), j++
  }
  while (i < a.length) out.push({ type: 'del', text: a[i], old: i + 1 }), i++
  while (j < b.length) out.push({ type: 'add', text: b[j], new: j + 1 }), j++
  return out
}

export function DiffView({ node }: any) {
  const rows = useMemo(() => {
    if (Array.isArray(node.lines)) return arr(node.lines).filter(l => l && typeof l === 'object').map(l => ({ type: ['add', 'del', 'context'].includes(l.type) ? l.type : 'context', text: safeText(l.text) }))
    return diffLines(safeText(node.before), safeText(node.after))
  }, [node.lines, node.before, node.after])
  const mode = ['unified', 'split'].includes(node.mode) ? node.mode : 'unified'
  const additions = rows.filter(r => r.type === 'add').length, deletions = rows.filter(r => r.type === 'del').length
  return (
    <div className="dshrm-diff">
      <div className="dshrm-code-head"><div className="dshrm-code-title"><Icon name="file" size={14} /><span>{safeText(node.filename || node.title, '代码差异')}</span><span className="dshrm-diff-stat"><b>+{additions}</b><i>−{deletions}</i></span></div>{node.mode && <span className="dshrm-badge">{mode === 'split' ? '并排' : '统一'}</span>}</div>
      <div className="dshrm-diff-body">{rows.map((row, i) => <div key={i} className={cx('dshrm-diff-line', `is-${row.type}`)}><span className="dshrm-diff-no">{row.new ?? row.old ?? ''}</span><span className="dshrm-diff-mark">{row.type === 'add' ? '+' : row.type === 'del' ? '−' : ' '}</span><code>{row.text || '\u200b'}</code></div>)}</div>
    </div>
  )
}

function TreeNode({ label, value, depth = 0, defaultOpen = true, filter = '' }: any) {
  const complex = value !== null && typeof value === 'object'
  const [open, setOpen] = useState(defaultOpen && depth < 2 || depth === 0)
  if (!complex) return <div className="dshrm-json-leaf" style={{ paddingLeft: depth * 14 }}><span className="dshrm-json-key">{label && <>{label}<i>:</i></>}</span><span className={cx('dshrm-json-val', typeof value === 'string' && 'is-str', value === null && 'is-null', typeof value === 'number' && 'is-num')}>{value === null ? 'null' : typeof value === 'string' ? JSON.stringify(value) : String(value)}</span></div>
  const entries = Array.isArray(value) ? value.map((v, i) => [String(i), v]) : Object.entries(value)
  const shown = filter ? entries.filter(([k, v]) => k.toLowerCase().includes(filter) || (!v || typeof v !== 'object') && JSON.stringify(v).toLowerCase().includes(filter)) : entries
  return (
    <div className="dshrm-json-node">
      <button type="button" className="dshrm-json-toggle" style={{ paddingLeft: depth * 14 }} onClick={() => setOpen(v => !v)} aria-expanded={open}><span className={cx('dshrm-chevron', open && 'is-open')}><Icon name="chevron" size={13} /></span>{label && <span className="dshrm-json-key">{label}<i>:</i></span>}<span className="dshrm-json-brace">{Array.isArray(value) ? '[' : '{'}</span><small>{shown.length}{filter && shown.length !== entries.length ? ` / ${entries.length}` : ''} 项</small>{!open && <span className="dshrm-json-brace">{Array.isArray(value) ? ']' : '}'}</span>}</button>
      {open && <div>{shown.map(([k, v]) => <TreeNode key={k} label={k} value={v} depth={depth + 1} defaultOpen={defaultOpen} filter={filter} />)}<div className="dshrm-json-brace" style={{ paddingLeft: depth * 14 + 18 }}>{Array.isArray(value) ? ']' : '}'}</div></div>}
    </div>
  )
}

export function JsonView({ node }: any) {
  const [filter, setFilter] = useState('')
  const value = node.data
  const source = useMemo(() => { try { return JSON.stringify(value, null, 2) } catch { return String(value) } }, [value])
  return (
    <div className="dshrm-json">
      <div className="dshrm-code-head"><div className="dshrm-code-title"><Icon name="doc" size={14} /><span>{safeText(node.title, 'JSON')}</span></div><div className="dshrm-code-tools">{node.searchable && <input className="dshrm-json-search" type="search" placeholder="筛选字段…" value={filter} onChange={e => setFilter(e.target.value.trim().toLowerCase())} aria-label="筛选 JSON 字段" />}<CopyButton value={source} /></div></div>
      <div className="dshrm-json-body" tabIndex={0}>{value === undefined ? <span className="dshrm-json-val is-null">undefined</span> : <TreeNode label="" value={value} depth={0} defaultOpen={node.expanded !== false} filter={filter} />}</div>
    </div>
  )
}

export function YamlView({ node }: any) {
  const raw = safeText(node.text)
  const parsed = useMemo(() => {
    try { return { ok: true as const, value: YAML.parse(raw, { schema: 'core', uniqueKeys: true }) } }
    catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : 'YAML 解析失败' } }
  }, [raw])
  if (!parsed.ok) return <div className="dshrm-data-card"><div className="dshrm-data-head"><div><h3>{safeText(node.title, 'YAML')}</h3><p>解析失败，以下保留原文：{parsed.error}</p></div></div><pre className="dshrm-pre">{raw.slice(0, 30000)}</pre></div>
  return <JsonView node={{ ...node, data: parsed.value, title: safeText(node.title, 'YAML') }} />
}

export function ApiView({ node }: any) {
  const url = safeUrl(node.url)
  const method = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].includes(node.method) ? node.method : 'GET'
  const status = Number(node.status)
  const statusKind = !Number.isFinite(status) ? 'neutral' : status < 300 ? 'success' : status < 400 ? 'info' : 'danger'
  const headers = node.headers && typeof node.headers === 'object' ? Object.entries(node.headers) : []
  const query = node.query && typeof node.query === 'object' ? Object.entries(node.query) : []
  return (
    <div className="dshrm-api">
      <div className="dshrm-api-head"><span className={cx('dshrm-method', `is-${method.toLowerCase()}`)}>{method}</span>{url ? <a href={url} target="_blank" rel="noopener noreferrer" className="dshrm-api-url">{safeText(node.url)}<Icon name="external" size={12} /></a> : <span className="dshrm-api-url">{safeText(node.url)}</span>}</div>
      {node.title && <div className="dshrm-api-title">{safeText(node.title)}</div>}
      {(headers.length > 0 || query.length > 0) && <div className="dshrm-api-meta">{headers.length > 0 && <details><summary>请求头 {headers.length}</summary><dl className="dshrm-kv">{headers.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{safeText(v)}</dd></div>)}</dl></details>}{query.length > 0 && <details><summary>查询参数 {query.length}</summary><dl className="dshrm-kv">{query.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{safeText(v)}</dd></div>)}</dl></details>}</div>}
      {node.body !== undefined && <div className="dshrm-api-section"><div className="dshrm-api-label">REQUEST</div><JsonView node={{ data: node.body, title: '请求体' }} /></div>}
      {(node.status !== undefined || node.response !== undefined) && <div className="dshrm-api-section"><div className="dshrm-api-response-head"><span className="dshrm-api-label">RESPONSE</span>{node.status !== undefined && <span className={cx('dshrm-badge', `is-${statusKind}`)}>{safeText(node.status)} {safeText(node.statusText)}</span>}{node.duration !== undefined && <small>{safeText(node.duration)}</small>}</div>{typeof node.response === 'string' ? <pre className="dshrm-pre">{node.response}</pre> : node.response !== undefined && <JsonView node={{ data: node.response, title: '响应体' }} />}{node.responseHeaders && <details><summary>响应头</summary><dl className="dshrm-kv">{Object.entries(node.responseHeaders).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{safeText(v)}</dd></div>)}</dl></details>}</div>}
    </div>
  )
}

export function TerminalView({ node }: any) {
  const lines = arr(node.lines).map(l => typeof l === 'string' ? { text: l, type: /^\s*\$\s/.test(l) ? 'cmd' : 'info' } : l).filter(Boolean)
  return (
    <div className="dshrm-terminal">
      <div className="dshrm-terminal-head"><span className="dshrm-log-dots"><i /><i /><i /></span><span>{safeText(node.title, '终端输出')}</span><CopyButton value={lines.map((l: any) => safeText(l.text)).join('\n')} /></div>
      <pre className="dshrm-terminal-body">{lines.length === 0 ? <span className="dshrm-log-dim">暂无输出</span> : lines.map((l: any, i: number) => <div key={i} className={cx('dshrm-term-line', `is-${['cmd', 'ok', 'err', 'warn', 'dim'].includes(l.type) ? l.type : 'info'}`)}>{l.type === 'cmd' && <b>{safeText(node.prompt, '$')} </b>}{safeText(l.text)}</div>)}</pre>
    </div>
  )
}

function TreeList({ items, depth = 0 }: any) {
  const [open, setOpen] = useState<Record<number, boolean>>({})
  return <ul className="dshrm-tree">{arr(items).map((item: any, i: number) => {
    const isDir = item?.type === 'dir' || Array.isArray(item?.children)
    const expanded = open[i] !== false && depth < 1 ? true : !!open[i]
    return <li key={i}><button type="button" className={cx('dshrm-tree-row', item?.active && 'is-active')} style={{ paddingLeft: depth * 18 }} onClick={() => isDir && setOpen(v => ({ ...v, [i]: !expanded }))} disabled={!isDir}><span className="dshrm-tree-chev">{isDir ? <span className={cx('dshrm-chevron', expanded && 'is-open')}><Icon name="chevron" size={13} /></span> : <span style={{ width: 13 }} />}</span><span className="dshrm-tree-ico"><Icon name={isDir ? 'folder' : 'file'} size={15} /></span><span>{safeText(item?.name ?? item)}</span>{item?.note && <small>{safeText(item.note)}</small>}</button>{isDir && expanded && <TreeList items={item.children} depth={depth + 1} />}</li>
  })}</ul>
}

export function FileTree({ node }: any) {
  return <div className="dshrm-filetree">{node.title && <div className="dshrm-code-head"><div className="dshrm-code-title"><Icon name="folder" size={14} /><span>{safeText(node.title)}</span></div></div>}<div className="dshrm-filetree-body"><TreeList items={node.items} /></div></div>
}
