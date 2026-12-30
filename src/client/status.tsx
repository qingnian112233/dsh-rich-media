import React, { useEffect, useMemo, useRef, useState } from 'react'
import { arr, clamp01, cx, Icon, nodeKey, safeText, tone, useRender } from './core'
import { Spinner } from './content'
import { StatusDot } from './data'

const STATUS_TONE: Record<string, string> = { pending: 'neutral', running: 'info', done: 'success', failed: 'danger', blocked: 'warn', success: 'success', error: 'danger', warn: 'warn' }
const STATUS_LABEL: Record<string, string> = { pending: '待处理', running: '进行中', done: '已完成', failed: '失败', blocked: '已阻塞', success: '成功', error: '失败', warn: '注意' }

export function Ring({ node }: any) {
  const value = clamp01((Number(node.value) || 0) / 100)
  const size = Math.max(76, Math.min(180, Number(node.size) || 112))
  const stroke = Math.max(6, size * .085), r = (size - stroke) / 2, c = 2 * Math.PI * r
  const t = tone(node.tone, 'accent')
  return (
    <div className="dshrm-ring-wrap">
      <div className="dshrm-ring" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${safeText(node.label, '完成度')} ${Math.round(value * 100)}%`}>
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeOpacity=".11" strokeWidth={stroke} />
          <circle className={`is-${t}`} cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeDasharray={`${c * value} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
        </svg>
        <div className="dshrm-ring-center"><strong>{Math.round(value * 100)}<small>%</small></strong></div>
      </div>
      {(node.label || node.caption) && <div className="dshrm-ring-label"><strong>{safeText(node.label)}</strong>{node.caption && <span>{safeText(node.caption)}</span>}</div>}
    </div>
  )
}

export function Loading({ node }: any) {
  return <div className="dshrm-inline-loading" role="status"><Spinner /><span>{safeText(node.text, '加载中…')}</span></div>
}

function ActionRow({ actions, nodeId }: any) {
  const { submit } = useRender()
  const [busy, setBusy] = useState('')
  const [receipt, setReceipt] = useState<{ ok: boolean; error?: string } | null>(null)
  const items = arr(actions).filter(a => a && typeof a === 'object' && a.label)
  if (!items.length) return null
  return <div className="dshrm-action-row">{items.map((a, i) => <button key={i} type="button" className={cx('dshrm-btn', a.kind && `is-${tone(a.kind, 'secondary')}`)} disabled={Boolean(busy) || Boolean(receipt?.ok)} onClick={async () => {
    setBusy(String(i)); setReceipt(null)
    const res = await submit(`${nodeId}-a${i + 1}`.slice(0, 79), 'action', { label: safeText(a.label), value: a.value ?? safeText(a.label) })
    setBusy(''); setReceipt(res)
  }}>{busy === String(i) ? <Spinner size={12} /> : null}{safeText(a.label)}</button>)}{receipt && <span className={receipt.ok ? 'dshrm-receipt is-ok' : 'dshrm-receipt is-error'}>{receipt.ok ? '已反馈给助手' : receipt.error}</span>}</div>
}

export function Alert({ node }: any) {
  const t = tone(node.tone, 'info')
  const items = arr(node.items)
  return <div className={cx('dshrm-callout', `is-${t}`)} role={t === 'danger' || t === 'warn' ? 'alert' : 'note'}><span className="dshrm-callout-icon"><Icon name={t === 'success' ? 'check' : t === 'danger' ? 'x' : t === 'warn' ? 'warn' : 'info'} /></span><div className="dshrm-callout-body">{node.title && <strong>{safeText(node.title)}</strong>}{node.text && <p>{safeText(node.text)}</p>}{items.length > 0 && <ul>{items.map((x, i) => <li key={i}>{safeText(x)}</li>)}</ul>}</div></div>
}

export function Notification({ node }: any) {
  const t = tone(node.tone, 'info')
  return <div className={cx('dshrm-notification', `is-${t}`)}><span className="dshrm-notif-icon"><Icon name={t === 'success' ? 'check' : t === 'danger' ? 'x' : 'info'} /></span><div className="dshrm-notif-main"><div className="dshrm-notif-top"><strong>{safeText(node.title, '通知')}</strong>{node.time && <time>{safeText(node.time)}</time>}</div><p>{safeText(node.text)}</p>{arr(node.actions).length > 0 && <div className="dshrm-notif-values">{arr(node.actions).map((a: any, i: number) => <span className="dshrm-badge" key={i}>{safeText(a?.label ?? a?.value ?? a)}</span>)}</div>}</div></div>
}

export function ResultPanel({ node }: any) {
  const status = ['success', 'error', 'warn', 'pending'].includes(node.status) ? node.status : 'pending'
  const icon = status === 'success' ? 'check' : status === 'error' ? 'x' : status === 'warn' ? 'warn' : 'clock'
  return (
    <div className={cx('dshrm-result', `is-${status}`)}>
      <div className="dshrm-result-head"><span className="dshrm-result-icon"><Icon name={icon} /></span><div><h3>{safeText(node.title, status === 'success' ? '执行成功' : status === 'error' ? '执行失败' : '执行结果')}</h3>{node.summary && <p>{safeText(node.summary)}</p>}</div><span className="dshrm-badge">{STATUS_LABEL[status === 'pending' ? 'running' : status] ?? status}</span></div>
      {arr(node.items).length > 0 && <dl className="dshrm-kv">{arr(node.items).map((it: any, i: number) => <div key={i}><dt>{safeText(it?.label)}</dt><dd>{safeText(it?.value)}</dd></div>)}</dl>}
      <ActionRow actions={node.actions} nodeId={nodeKey(node, 'result')} />
    </div>
  )
}

export function ErrorPanel({ node }: any) {
  return (
    <div className="dshrm-error-panel" role="alert">
      <div className="dshrm-error-head"><span className="dshrm-error-icon"><Icon name="x" /></span><div><h3>{safeText(node.title, '出错了')}</h3>{node.code && <code>{safeText(node.code)}</code>}</div></div>
      <p className="dshrm-error-message">{safeText(node.message, '发生未知错误')}</p>
      {node.detail && <details><summary>错误详情</summary><pre className="dshrm-pre">{safeText(node.detail).slice(0, 20000)}</pre></details>}
      {node.hint && <p className="dshrm-error-hint">{safeText(node.hint)}</p>}
      {node.retryLabel && <div className="dshrm-action-row"><button type="button" className="dshrm-btn is-secondary" disabled>{safeText(node.retryLabel)}</button></div>}
    </div>
  )
}

function TaskRow({ task }: any) {
  const status = ['pending', 'running', 'done', 'failed', 'blocked'].includes(task.status) ? task.status : 'pending'
  return (
    <li className={cx('dshrm-task', `is-${status}`)}>
      <span className="dshrm-task-mark">{status === 'running' ? <Spinner size={14} /> : status === 'done' ? <Icon name="check" size={14} /> : status === 'failed' ? <Icon name="x" size={14} /> : <StatusDot status={status} />}</span>
      <div className="dshrm-task-main">
        <div className="dshrm-task-title"><span>{safeText(task.title)}</span><span className={cx('dshrm-badge', `is-${STATUS_TONE[status]}`)}>{STATUS_LABEL[status]}</span></div>
        {task.detail && <p>{safeText(task.detail)}</p>}
        {task.progress !== undefined && <div className="dshrm-task-progress"><div className="dshrm-progress-track"><div className={cx('dshrm-progress-bar', `is-${status === 'failed' ? 'danger' : status === 'done' ? 'success' : 'accent'}`)} style={{ width: `${clamp01((Number(task.progress) || 0) / 100) * 100}%` }} /></div><small>{Math.round(clamp01((Number(task.progress) || 0) / 100) * 100)}%</small></div>}
        {task.meta && <small className="dshrm-task-meta">{safeText(task.meta)}</small>}
      </div>
    </li>
  )
}

export function Tasks({ node }: any) {
  const items = arr(node.items).filter(x => x && typeof x === 'object')
  return (
    <div className="dshrm-data-card dshrm-tasks">
      {node.title && <div className="dshrm-data-head"><div><h3>{safeText(node.title)}</h3>{node.subtitle && <p>{safeText(node.subtitle)}</p>}</div><span className="dshrm-badge">{items.filter(i => i.status === 'done').length}/{items.length} 完成</span></div>}
      <ul className="dshrm-task-list">{items.map((it, i) => <TaskRow key={it.id ?? i} task={it} />)}</ul>
    </div>
  )
}

export function TaskBoard({ node }: any) {
  const columns = arr(node.columns).filter(c => c && typeof c === 'object')
  return (
    <div className="dshrm-board-wrap">
      {node.title && <h3 className="dshrm-subhead">{safeText(node.title)}</h3>}
      <div className="dshrm-board">{columns.map((col, ci) => <div className={cx('dshrm-board-col', `is-${STATUS_TONE[safeText(col.status)] ?? 'neutral'}`)} key={ci}><div className="dshrm-board-head"><StatusDot status={col.status} /><strong>{safeText(col.label, '列')}</strong><span>{arr(col.items).length}</span></div><ul className="dshrm-task-list">{arr(col.items).map((task: any, i: number) => typeof task === 'string' ? <TaskRow key={i} task={{ title: task, status: col.status }} /> : <TaskRow key={i} task={{ ...task, status: task?.status ?? col.status }} />)}</ul></div>)}</div>
    </div>
  )
}

export function Steps({ node }: any) {
  const items = arr(node.items).filter(x => x && typeof x === 'object')
  const current = Number.isInteger(node.current) ? Number(node.current) : items.findIndex(x => x.status === 'running')
  return (
    <div className={cx('dshrm-steps', node.orientation === 'horizontal' && 'is-horizontal')}>
      {node.title && <h3 className="dshrm-subhead">{safeText(node.title)}</h3>}
      <ol>{items.map((it, i) => {
        const status = it.status ?? (i < current ? 'done' : i === current ? 'running' : 'pending')
        return <li className={cx(`is-${status}`)} key={i}><span className="dshrm-step-node">{status === 'done' ? <Icon name="check" size={13} /> : status === 'failed' ? <Icon name="x" size={13} /> : i + 1}</span><div><strong>{safeText(it.title)}</strong>{it.desc && <p>{safeText(it.desc)}</p>}</div></li>
      })}</ol>
    </div>
  )
}

export function Timeline({ node }: any) {
  const items = arr(node.items).filter(x => x && typeof x === 'object')
  return (
    <div className="dshrm-timeline-wrap">
      {node.title && <h3 className="dshrm-subhead">{safeText(node.title)}</h3>}
      <ol className="dshrm-timeline">{items.map((it, i) => <li key={i} className={cx(it.tone && `is-${tone(it.tone)}`, it.done && 'is-done')}><span className="dshrm-tl-dot" /><div className="dshrm-tl-body"><time>{safeText(it.time)}</time><strong>{safeText(it.title)}</strong>{it.text && <p>{safeText(it.text)}</p>}</div></li>)}</ol>
    </div>
  )
}

export function LogPanel({ node }: any) {
  const ref = useRef<HTMLDivElement>(null)
  const lines = arr(node.lines).map(line => typeof line === 'string' ? { text: line, level: 'info' } : line).filter(Boolean)
  useEffect(() => { if (node.follow !== false && ref.current) ref.current.scrollTop = ref.current.scrollHeight }, [lines.length, node.follow])
  return (
    <div className="dshrm-log">
      {(node.title || node.language) && <div className="dshrm-log-head"><span>{node.title ? safeText(node.title) : '执行日志'}</span><span className="dshrm-log-dots"><i /><i /><i /></span></div>}
      <div className="dshrm-log-body" ref={ref} style={{ maxHeight: Math.max(120, Math.min(520, Number(node.height) || 250)) }} role="log" aria-label={safeText(node.title, '执行日志')}>
        {lines.length === 0 ? <span className="dshrm-log-dim">暂无日志</span> : lines.map((line: any, i: number) => <div key={i} className={cx('dshrm-log-line', `is-${['ok', 'err', 'warn', 'cmd', 'dim'].includes(line.level) ? line.level : 'info'}`)}>{line.time && <time>{safeText(line.time)}</time>}<span>{safeText(line.text ?? line.message ?? line)}</span></div>)}
      </div>
    </div>
  )
}

function splitLabel(label: string, max = 10) {
  const raw = String(label || '')
  if (raw.length <= max) return [raw]
  const lines: string[] = []
  for (let i = 0; i < raw.length && lines.length < 3; i += max) lines.push(raw.slice(i, i + max) + (i + max < raw.length && lines.length === 2 ? '…' : ''))
  return lines
}

function layered<T extends { id: string }>(nodes: T[], edges: Array<{ from: string; to: string }>) {
  const layer = new Map(nodes.map(n => [n.id, 0]))
  for (let pass = 0; pass < Math.min(nodes.length, 30); pass++) {
    let changed = false
    for (const e of edges) if (layer.has(e.from) && layer.has(e.to)) {
      const next = (layer.get(e.from) ?? 0) + 1
      if (next > (layer.get(e.to) ?? 0) && next < nodes.length) { layer.set(e.to, next); changed = true }
    }
    if (!changed) break
  }
  const groups = new Map<number, T[]>()
  for (const n of nodes) { const l = layer.get(n.id) ?? 0; if (!groups.has(l)) groups.set(l, []); groups.get(l)!.push(n) }
  const pos = new Map<string, { x: number; y: number }>()
  for (const [l, list] of groups) list.forEach((n, i) => pos.set(n.id, { x: l, y: i }))
  return pos
}

/** 自带的轻量分层图：节点、连线、状态与标签，不依赖 Mermaid。 */
export function Workflow({ node }: any) {
  const nodes = arr(node.nodes).filter(n => n && typeof n === 'object' && typeof n.id === 'string').slice(0, 80)
  const ids = new Set(nodes.map(n => n.id))
  const edges = arr(node.edges).filter(e => e && ids.has(e.from) && ids.has(e.to)).slice(0, 160)
  const horizontal = node.direction !== 'TB'
  const positions = useMemo(() => {
    const base = layered(nodes as any, edges as any)
    for (let i = 0; i < nodes.length; i++) {
      const n: any = nodes[i]
      const p = base.get(n.id)!
      if (Number.isFinite(Number(n.column))) p.x = Math.max(0, Number(n.column))
      if (Number.isFinite(Number(n.row))) p.y = Math.max(0, Number(n.row))
    }
    return base
  }, [nodes, edges])
  if (!nodes.length) return <div className="dshrm-empty">暂无节点</div>
  const nw = 164, nh = 56, gapX = 60, gapY = 26
  const maxX = Math.max(...[...positions.values()].map(p => p.x)), maxY = Math.max(...[...positions.values()].map(p => p.y))
  const width = (horizontal ? (maxX + 1) * nw + maxX * gapX : (maxX + 1) * nw + maxX * 24) + 40
  const height = (horizontal ? (maxY + 1) * nh + maxY * gapY : (maxY + 1) * nh + maxY * 38) + 40
  const box = (id: string) => {
    const p = positions.get(id)!
    const x = horizontal ? 20 + p.x * (nw + gapX) : 20 + p.x * (nw + 24)
    const y = horizontal ? 20 + p.y * (nh + gapY) : 20 + p.y * (nh + 38)
    return { x, y, cx: x + nw / 2, cy: y + nh / 2 }
  }
  return (
    <figure className="dshrm-diagram-card">
      {node.title && <figcaption><h3>{safeText(node.title)}</h3>{node.subtitle && <p>{safeText(node.subtitle)}</p>}</figcaption>}
      <div className="dshrm-diagram-scroll"><svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={safeText(node.title, '流程图')}>
        <defs><marker id={`dshrm-arrow-${safeText(node.id, 'wf')}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="currentColor" /></marker></defs>
        {edges.map((e: any, i: number) => {
          const a = box(e.from), b = box(e.to)
          const x1 = horizontal ? a.x + nw : a.cx, y1 = horizontal ? a.cy : a.y + nh
          const x2 = horizontal ? b.x : b.cx, y2 = horizontal ? b.cy : b.y
          const mid = horizontal ? (x1 + x2) / 2 : (y1 + y2) / 2
          const d = horizontal ? `M${x1},${y1} C${mid},${y1} ${mid},${y2} ${x2},${y2}` : `M${x1},${y1} C${x1},${mid} ${x2},${mid} ${x2},${y2}`
          return <g key={i} className="dshrm-wf-edge"><path d={d} fill="none" stroke="currentColor" strokeWidth="1.6" markerEnd={`url(#dshrm-arrow-${safeText(node.id, 'wf')})`} />{e.label && <text x={mid} y={horizontal ? (y1 + y2) / 2 - 6 : mid}>{safeText(e.label)}</text>}</g>
        })}
        {nodes.map((n: any, i: number) => {
          const p = box(n.id); const st = tone(n.status ?? n.tone, 'neutral')
          const lines = splitLabel(safeText(n.label, n.id), 12)
          const startY = nh / 2 - ((lines.length - 1) * 15) / 2 + 4
          return <g key={n.id} className={cx('dshrm-wf-node', `is-${st}`)} transform={`translate(${p.x},${p.y})`}><rect width={nw} height={nh} rx="12" /><text x={nw / 2} y={startY} textAnchor="middle" className="dshrm-wf-label">{lines.map((line, li) => <tspan key={li} x={nw / 2} dy={li === 0 ? 0 : 15}>{line}</tspan>)}</text></g>
        })}
      </svg></div>
    </figure>
  )
}

export function Graph({ node }: any) {
  const nodes = arr(node.nodes).filter(n => n && typeof n === 'object' && typeof n.id === 'string').slice(0, 90)
  const ids = new Set(nodes.map(n => n.id)); const edges = arr(node.edges).filter(e => e && ids.has(e.from) && ids.has(e.to)).slice(0, 180)
  if (!nodes.length) return <div className="dshrm-empty">暂无节点</div>
  const width = 780, height = Math.max(300, Math.min(620, Number(node.height) || 380)), centerX = width / 2, centerY = height / 2
  const layout = node.layout === 'layered' ? 'layered' : node.layout === 'force' ? 'force' : 'circular'
  let pos: Map<string, { x: number; y: number }>
  if (layout === 'layered') {
    const p = layered(nodes as any, edges as any); const maxX = Math.max(...[...p.values()].map(q => q.x)), maxY = Math.max(...[...p.values()].map(q => q.y))
    pos = new Map([...p].map(([id, q]) => [id, { x: 70 + (q.x / Math.max(1, maxX)) * (width - 140), y: 60 + (q.y / Math.max(1, maxY)) * (height - 120) }]))
  } else if (layout === 'force') {
    // 确定性的轻量弹簧布局：小图可读，不引入布局引擎；每轮固定迭代，避免动画抖动。
    const arrPos = nodes.map((n, i) => {
      if (Number.isFinite(n.x) && Number.isFinite(n.y)) return { id: n.id, x: Number(n.x) * width, y: Number(n.y) * height }
      const angle = (i / nodes.length) * Math.PI * 2
      return { id: n.id, x: centerX + Math.cos(angle) * Math.min(width, height) * .36, y: centerY + Math.sin(angle) * Math.min(width, height) * .36 }
    })
    const byId = new Map(arrPos.map(p => [p.id, p]))
    for (let iter = 0; iter < 70; iter++) {
      for (let i = 0; i < arrPos.length; i++) for (let j = i + 1; j < arrPos.length; j++) {
        const a = arrPos[i], b = arrPos[j]; let dx = b.x - a.x, dy = b.y - a.y; const d2 = Math.max(100, dx * dx + dy * dy), d = Math.sqrt(d2); const push = 2600 / d2
        a.x -= dx / d * push; a.y -= dy / d * push; b.x += dx / d * push; b.y += dy / d * push
      }
      for (const e of edges) { const a = byId.get(e.from), b = byId.get(e.to); if (!a || !b) continue; const dx = b.x - a.x, dy = b.y - a.y; a.x += dx * .008; a.y += dy * .008; b.x -= dx * .008; b.y -= dy * .008 }
      for (const p of arrPos) { p.x = Math.min(width - 58, Math.max(58, p.x)); p.y = Math.min(height - 38, Math.max(38, p.y)) }
    }
    pos = new Map(arrPos.map(p => [p.id, p]))
  } else {
    pos = new Map(nodes.map((n: any, i: number) => {
      if (Number.isFinite(n.x) && Number.isFinite(n.y)) return [n.id, { x: Number(n.x) * width, y: Number(n.y) * height }]
      const a = (i / nodes.length) * Math.PI * 2 - Math.PI / 2
      return [n.id, { x: centerX + Math.cos(a) * (width * .34), y: centerY + Math.sin(a) * (height * .34) }]
    }))
  }
  return (
    <figure className="dshrm-diagram-card">
      {node.title && <figcaption><h3>{safeText(node.title)}</h3>{node.subtitle && <p>{safeText(node.subtitle)}</p>}</figcaption>}
      <div className="dshrm-diagram-scroll"><svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={safeText(node.title, '节点关系图')}>
        <defs><marker id={`dshrm-garrow-${safeText(node.id, 'g')}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M 0 0 L 10 5 L 0 10 z" fill="currentColor" /></marker></defs>
        {edges.map((e: any, i: number) => { const a = pos.get(e.from)!, b = pos.get(e.to)!; const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1, r = 23; return <g key={i} className="dshrm-g-edge"><line x1={a.x + dx / len * r} y1={a.y + dy / len * r} x2={b.x - dx / len * (r + 4)} y2={b.y - dy / len * (r + 4)} stroke="currentColor" strokeWidth={Math.min(4, 1.1 + (Number(e.weight) || 0) * .08)} strokeDasharray={e.directed === false ? '5 4' : undefined} markerEnd={e.directed === false ? undefined : `url(#dshrm-garrow-${safeText(node.id, 'g')})`} />{e.label && <text x={(a.x + b.x) / 2} y={(a.y + b.y) / 2 - 5}>{safeText(e.label)}</text>}</g> })}
        {nodes.map((n: any, i: number) => { const p = pos.get(n.id)!; return <g key={n.id} className={cx('dshrm-g-node', `tone-${i % 6}`)} transform={`translate(${p.x},${p.y})`}><circle r={n.value ? Math.min(32, 20 + Math.log2(Math.max(1, Number(n.value))) * 2) : 23} /><text textAnchor="middle" dominantBaseline="central">{splitLabel(safeText(n.label, n.id), 5)[0]}</text></g> })}
      </svg></div>
      {node.hint && <figcaption className="dshrm-diagram-hint">{safeText(node.hint)}</figcaption>}
    </figure>
  )
}
