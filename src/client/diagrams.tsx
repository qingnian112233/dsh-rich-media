import React, { useEffect, useMemo, useRef, useState } from 'react'
import DOMPurify from 'dompurify'
import { arr, clamp01, CopyButton, cx, Icon, nodeKey, safeText, tone, useRender } from './core'
import { Spinner } from './content'
import { Workflow } from './status'

const loadAsync = (globalThis as any).__DSH_RM_ASYNC__ as undefined | ((specifier: string) => Promise<any>)

/** Mermaid 是可选重引擎：懒加载、严格模式、关闭 HTML 标签，并在注入前清洗 SVG。 */
export function MermaidView({ node }: any) {
  const source = safeText(node.source).trim()
  const ref = useRef<HTMLDivElement>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'error'>(source ? 'loading' : 'error')
  const [svg, setSvg] = useState('')
  const [message, setMessage] = useState('')
  useEffect(() => {
    let cancelled = false
    if (!source) { setState('error'); setMessage('缺少 Mermaid 源码'); return }
    if (source.length > 80_000) { setState('error'); setMessage('Mermaid 源码过长，已保留为文本'); return }
    if (!loadAsync) { setState('error'); setMessage('当前环境不支持懒加载'); return }
    setState('loading'); setMessage('')
    loadAsync('./client.mermaid.js').then(async mod => {
      if (cancelled) return
      const mermaid = mod.default ?? mod
      // 计算色是 rgb(...)：浅色主题文字偏暗（和大），深色主题文字偏亮（和大）。这个信号跟随宿主主题令牌。
      const rgb = ref.current ? getComputedStyle(ref.current).color.match(/\d+(?:\.\d+)?/g)?.slice(0, 3).map(Number) ?? [] : []
      const dark = rgb.length === 3 && rgb[0] + rgb[1] + rgb[2] > 390
      mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', theme: dark ? 'dark' : 'default', htmlLabels: false, flowchart: { htmlLabels: false, useMaxWidth: true }, sequence: { useMaxWidth: true }, fontFamily: 'inherit' })
      const id = `dshrm-mermaid-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
      const rendered = await mermaid.render(id, source)
      if (cancelled) return
      let clean = DOMPurify.sanitize(rendered.svg, { USE_PROFILES: { svg: true, svgFilters: true }, ADD_TAGS: ['style'], FORBID_TAGS: ['script', 'foreignObject', 'iframe', 'object', 'embed'], FORBID_ATTR: ['onload', 'onclick', 'onerror', 'onmouseover'] })
      // Mermaid 用 SVG 内样式着色，不能整段删；但样式里不允许把内容带出去或执行表达式。
      const doc = new DOMParser().parseFromString(clean, 'image/svg+xml')
      for (const style of Array.from(doc.querySelectorAll('style'))) {
        style.textContent = (style.textContent ?? '').replace(/@import[^;]+;?/gi, '').replace(/url\s*\([^)]*\)/gi, 'none').replace(/expression\s*\(/gi, '')
      }
      for (const node of Array.from(doc.querySelectorAll('script,foreignObject,iframe,object,embed,image'))) node.remove()
      clean = new XMLSerializer().serializeToString(doc.documentElement)
      if (!clean.includes('<svg')) throw new Error('未生成有效 SVG')
      setSvg(clean); setState('ready')
    }).catch(error => { if (!cancelled) { setState('error'); setMessage(error instanceof Error ? error.message.split('\n')[0].slice(0, 180) : 'Mermaid 渲染失败') } })
    return () => { cancelled = true }
  }, [source])
  return (
    <figure className="dshrm-diagram-card is-mermaid">
      {(node.title || node.caption) && <figcaption>{node.title && <h3>{safeText(node.title)}</h3>}{node.caption && <p>{safeText(node.caption)}</p>}</figcaption>}
      <div ref={ref} className="dshrm-mermaid-stage" style={{ minHeight: Math.max(120, Math.min(680, Number(node.height) || 240)) }}>
        {state === 'loading' && <div className="dshrm-chart-state"><Spinner /><span>正在加载图形引擎…</span></div>}
        {state === 'ready' && <div className="dshrm-mermaid-svg" role="img" aria-label={safeText(node.title, 'Mermaid 图')} dangerouslySetInnerHTML={{ __html: svg }} />}
        {state === 'error' && <div className="dshrm-engine-degraded"><div className="dshrm-fallback-head"><span className="dshrm-badge is-warn">源码模式</span><span>{message || '图形引擎暂不可用'}</span></div><pre className="dshrm-pre">{source || '（空）'}</pre></div>}
      </div>
      {state === 'ready' && <details className="dshrm-stream-source"><summary>查看 Mermaid 源码</summary><pre className="dshrm-pre">{source}</pre></details>}
    </figure>
  )
}

function treeLayout(root: any) {
  const nodes: Array<{ id: string; text: string; note?: string; x: number; y: number; depth: number }> = []
  const edges: Array<{ x1: number; y1: number; x2: number; y2: number; label?: string }> = []
  let leaf = 0
  const walk = (n: any, depth: number, parent?: any, edgeLabel?: string): any => {
    const children = arr(n?.children).filter(Boolean)
    let x
    if (children.length === 0) { x = leaf++ }
    else { const xs = children.map(child => walk(child, depth + 1, n, child?.edgeLabel).x); x = (Math.min(...xs) + Math.max(...xs)) / 2 }
    const item = { id: `n${nodes.length}`, text: safeText(n?.text ?? n?.label ?? n?.title ?? n), note: n?.note ? safeText(n.note) : undefined, x, y: depth, depth }
    nodes.push(item)
    if (parent) {
      const p = nodes.find(x => x.text === safeText(parent?.text ?? parent?.label ?? parent?.title ?? parent))
      // 父节点最后才入栈，先记录位置，画线时再按 y−1 查找。
      edges.push({ x1: x, y1: depth, x2: Number.NaN, y2: depth - 1, label: edgeLabel })
    }
    return item
  }
  walk(root, 0)
  const maxDepth = Math.max(0, ...nodes.map(n => n.depth))
  const width = Math.max(360, Math.min(2200, leaf * 168 + 40))
  const height = (maxDepth + 1) * 104 + 40
  const px = (x: number) => 96 + (leaf <= 1 ? (width - 192) / 2 : x * ((width - 192) / Math.max(1, leaf - 1)))
  const py = (y: number) => 40 + y * 104
  const positioned = nodes.map(n => ({ ...n, px: px(n.x), py: py(n.y) }))
  const resolvedEdges = positioned.filter(n => n.depth > 0).map(n => {
    // 同一深度、同一 x 的父节点不唯一时按包含它的第一层父节点查找；树布局中 x 居中保证最近父最清楚。
    const parent = positioned.filter(p => p.depth === n.depth - 1).sort((a, b) => Math.abs(a.px - n.px) - Math.abs(b.px - n.px))[0]
    return { from: parent, to: n }
  }).filter(e => e.from)
  return { nodes: positioned, edges: resolvedEdges, width, height }
}

function splitText(value: string, max = 10) {
  const out: string[] = []
  for (let i = 0; i < value.length && out.length < 3; i += max) out.push(value.slice(i, i + max) + (out.length === 2 && i + max < value.length ? '…' : ''))
  return out.length ? out : ['']
}

function TreeDiagram({ root, title, caption, toneByDepth = true }: any) {
  const layout = useMemo(() => treeLayout(root), [root])
  return (
    <figure className="dshrm-diagram-card">
      {(title || caption) && <figcaption>{title && <h3>{safeText(title)}</h3>}{caption && <p>{safeText(caption)}</p>}</figcaption>}
      <div className="dshrm-diagram-scroll"><svg width={layout.width} height={layout.height} viewBox={`0 0 ${layout.width} ${layout.height}`} role="img" aria-label={safeText(title, '树形图')}>
        {layout.edges.map((e, i) => <path key={i} d={`M${e.from.px},${e.from.py + 27} C${e.from.px},${e.from.py + 62} ${e.to.px},${e.to.py - 28} ${e.to.px},${e.to.py - 25}`} fill="none" stroke="currentColor" className="dshrm-tree-link" strokeWidth="1.5" />)}
        {layout.nodes.map((n, i) => <g key={i} className={cx('dshrm-tree-node', `depth-${Math.min(3, n.depth % 4)}`)} transform={`translate(${n.px},${n.py})`}><rect x="-76" y="-24" width="152" height="50" rx="13" />{splitText(n.text, 11).map((line, li) => <text key={li} textAnchor="middle" x="0" y={-2 + li * 15} dominantBaseline={li === 0 ? 'middle' : undefined}>{line}</text>)}{n.note && <title>{n.note}</title>}</g>)}
      </svg></div>
    </figure>
  )
}

function Gantt({ node }: any) {
  const tasks = arr(node.tasks).filter(t => t && typeof t === 'object').slice(0, 100)
  const max = Math.max(1, ...tasks.map(t => (Number(t.start) || 0) + Math.max(.1, Number(t.span) || 1)))
  return (
    <figure className="dshrm-diagram-card dshrm-gantt">
      {node.title && <figcaption><h3>{safeText(node.title)}</h3>{node.subtitle && <p>{safeText(node.subtitle)}</p>}</figcaption>}
      <div className="dshrm-gantt-chart">
        <div className="dshrm-gantt-head"><span>任务</span><div>{Array.from({ length: 6 }, (_, i) => <i key={i}>{Math.round(max * i / 5)}{safeText(node.unit, '天')}</i>)}</div></div>
        {tasks.map((t, i) => <div className="dshrm-gantt-row" key={i}><span title={safeText(t.name)}>{safeText(t.name, `任务 ${i + 1}`)}{t.group && <small>{safeText(t.group)}</small>}</span><div className="dshrm-gantt-track"><i className={cx('dshrm-gantt-bar', t.tone && `is-${tone(t.tone)}`)} style={{ left: `${(Number(t.start) || 0) / max * 100}%`, width: `${Math.max(.8, (Number(t.span) || 1) / max * 100)}%` }}><b style={{ width: `${clamp01((t.progress === undefined ? 100 : Number(t.progress)) / 100) * 100}%` }} /></i></div></div>)}
      </div>
    </figure>
  )
}

function Sequence({ node }: any) {
  const participants = arr(node.participants).filter(p => p && typeof p === 'object' && p.id).slice(0, 12)
  const messages = arr(node.messages).filter(m => m && typeof m === 'object').slice(0, 80)
  if (!participants.length) return <div className="dshrm-empty">时序图缺少参与者</div>
  const index = new Map(participants.map((p, i) => [p.id, i]))
  const width = participants.length * 176 + 40, rowH = 58, height = 80 + messages.length * rowH + 30
  return (
    <figure className="dshrm-diagram-card">
      {node.title && <figcaption><h3>{safeText(node.title)}</h3></figcaption>}
      <div className="dshrm-diagram-scroll"><svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={safeText(node.title, '时序图')}>
        <defs><marker id={`dshrm-seq-${safeText(node.id, 's')}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="currentColor" /></marker></defs>
        {participants.map((p: any, i: number) => <g key={p.id}><line x1={40 + i * 176} y1="58" x2={40 + i * 176} y2={height - 18} className="dshrm-seq-life" /><rect x={40 + i * 176 - 64} y="18" width="128" height="36" rx="10" className="dshrm-seq-box" /><text x={40 + i * 176} y="41" textAnchor="middle">{safeText(p.label || p.id).slice(0, 14)}</text></g>)}
        {messages.map((m: any, i: number) => {
          const y = 94 + i * rowH
          const xi = index.get(m.from), xj = index.get(m.to)
          if (xi === undefined || xj === undefined) return null
          if (m.type === 'note') return <g key={i} className="dshrm-seq-note"><rect x={40 + Math.min(xi, xj) * 176 - 66} y={y - 22} width={Math.abs(xj - xi) * 176 + 132} height="34" rx="8" /><text x={40 + (xi + xj) / 2 * 176} y={y} textAnchor="middle">{safeText(m.text).slice(0, 46)}</text></g>
          const x1 = 40 + xi * 176, x2 = 40 + xj * 176, dir = Math.sign(x2 - x1) || 1
          return <g key={i} className="dshrm-seq-msg"><line x1={x1} y1={y} x2={x2 - dir * 4} y2={y} stroke="currentColor" strokeWidth="1.6" strokeDasharray={m.type === 'dashed' ? '6 5' : undefined} markerEnd={`url(#dshrm-seq-${safeText(node.id, 's')})`} /><text x={(x1 + x2) / 2} y={y - 8} textAnchor="middle">{safeText(m.text).slice(0, 36)}</text>{xi === xj && <path d={`M${x1},${y} h42 V${y + 20} H${x1 + 4}`} fill="none" stroke="currentColor" markerEnd={`url(#dshrm-seq-${safeText(node.id, 's')})`} />}</g>
        })}
      </svg></div>
    </figure>
  )
}

export function StructuredDiagram({ node }: any) {
  const kind = node.kind
  if (kind === 'mindmap' || kind === 'decision') return <TreeDiagram root={node.tree ?? node.root ?? node.data ?? node} title={node.title} caption={node.caption} />
  if (kind === 'gantt') return <Gantt node={node} />
  if (kind === 'sequence') return <Sequence node={node} />
  // 架构、组织、拓扑直接用节点/边图，少一套重复布局。
  return <Workflow node={{ ...node, direction: node.direction || 'TB' }} />
}

export function MathView({ node }: any) {
  const expr = safeText(node.expr)
  const display = node.display !== false
  const [html, setHtml] = useState('')
  const [error, setError] = useState('')
  useEffect(() => {
    let cancelled = false
    if (!expr) { setError('公式为空'); return }
    if (expr.length > 12_000) { setError('公式过长'); return }
    if (!loadAsync) { setError('当前环境不支持懒加载'); return }
    setError('')
    loadAsync('./client.katex.js').then(mod => {
      if (cancelled) return
      const katex = mod.default ?? mod
      const out = katex.renderToString(expr, { displayMode: display, throwOnError: true, trust: false, strict: 'ignore', output: 'htmlAndMathml' })
      setHtml(out)
    }).catch(err => { if (!cancelled) setError(err instanceof Error ? err.message.split('\n')[0] : '公式无法解析') })
    return () => { cancelled = true }
  }, [expr, display])
  return (
    <div className={cx('dshrm-math', display && 'is-display')}>
      {node.title && <div className="dshrm-math-title">{safeText(node.title)}</div>}
      {html && !error ? <div className="dshrm-math-output" role="math" aria-label={expr} dangerouslySetInnerHTML={{ __html: html }} /> : error ? <div className="dshrm-engine-degraded"><span className="dshrm-badge is-warn">TeX 原文</span>{expr && <code>{expr}</code>}{error && <small>{error}</small>}</div> : <div className="dshrm-inline-loading"><Spinner /><span>排版公式…</span></div>}
      {html && !error && <CopyButton value={expr} label="复制 TeX" />}
    </div>
  )
}

function pad(n: number) { return String(n).padStart(2, '0') }
export function Rating({ node }: any) {
  const max = Math.max(1, Math.min(10, Number(node.max) || 5))
  const initial = Math.max(0, Math.min(max, Math.round(Number(node.value) || 0)))
  const [value, setValue] = useState(initial), [hover, setHover] = useState(0), [state, setState] = useState<'idle' | 'busy' | 'ok' | 'error'>('idle'), [message, setMessage] = useState('')
  const { submit } = useRender()
  const interactive = node.interactive === true && node.readonly !== true
  return (
    <div className="dshrm-rating">
      {node.label && <span>{safeText(node.label)}</span>}
      <div className="dshrm-stars" role={interactive ? 'radiogroup' : 'img'} aria-label={`${safeText(node.label, '评分')} ${value}/${max}`}>
        {Array.from({ length: max }, (_, i) => <button key={i} type="button" disabled={!interactive || state === 'busy' || state === 'ok'} className={cx(i < (hover || value) && 'is-on')} onMouseEnter={() => interactive && setHover(i + 1)} onMouseLeave={() => setHover(0)} onClick={async () => {
          const next = i + 1; setValue(next); setState('busy'); setMessage('')
          const res = await submit(nodeKey(node, 'rating'), 'rating', { value: next, max })
          if (res.ok) { setState('ok'); setMessage('评分已反馈') } else { setState('error'); setMessage(res.error || '评分提交失败') }
        }} aria-label={`${i + 1} 星`} aria-pressed={i < value}><Icon name="star" size={21} /></button>)}
      </div>
      <strong>{value}<small> / {max}</small></strong>
      {message && <span className={cx('dshrm-receipt', state === 'ok' ? 'is-ok' : 'is-error')}>{message}</span>}
    </div>
  )
}

export function CalendarView({ node }: any) {
  const dateStr = /^\d{4}-\d{2}$/.test(safeText(node.month)) ? safeText(node.month) + '-01' : /^\d{4}-\d{2}-\d{2}$/.test(safeText(node.date)) ? safeText(node.date) : new Date().toISOString().slice(0, 10)
  const [year, month] = dateStr.split('-').map(Number)
  const first = new Date(Date.UTC(year, month - 1, 1))
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate()
  const mondayOffset = (first.getUTCDay() + 6) % 7
  const events = arr(node.events).filter(e => e && typeof e === 'object')
  const byDate = new Map<string, any[]>()
  for (const e of events) { const d = safeText(e.date); if (!byDate.has(d)) byDate.set(d, []); byDate.get(d)!.push(e) }
  const cells: Array<number | null> = [...Array.from({ length: mondayOffset }, () => null), ...Array.from({ length: days }, (_, i) => i + 1)]
  while (cells.length % 7) cells.push(null)
  return (
    <div className="dshrm-calendar">
      {node.title && <h3 className="dshrm-subhead">{safeText(node.title)}</h3>}
      <div className="dshrm-cal-head"><strong>{year} 年 {month} 月</strong><span>{events.length > 0 ? `${events.length} 项安排` : '日程'}</span></div>
      <div className="dshrm-cal-grid" role="grid" aria-label={`${year}年${month}月日历`}>
        {['一', '二', '三', '四', '五', '六', '日'].map(d => <div className="dshrm-cal-week" key={d} role="columnheader">{d}</div>)}
        {cells.map((day, i) => {
          const key = day ? `${year}-${pad(month)}-${pad(day)}` : ''
          const dayEvents = day ? byDate.get(key) ?? [] : []
          return <div key={i} role="gridcell" className={cx('dshrm-cal-day', !day && 'is-empty', day && dayEvents.length > 0 && 'has-event', node.date && day === Number(node.date.slice(8, 10)) && 'is-selected')}>{day && <><span className="dshrm-cal-num">{day}</span>{!node.compact && dayEvents.map((e: any, j: number) => <span key={j} className={cx('dshrm-cal-event', e.tone && `is-${tone(e.tone)}`)} title={safeText(e.title)}>{safeText(e.title)}</span>)}{node.compact && dayEvents.length > 0 && <i className="dshrm-cal-dot" />}</>}</div>
        })}
      </div>
    </div>
  )
}

export function Countdown({ node }: any) {
  const target = useMemo(() => Date.parse(safeText(node.until)), [node.until])
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!Number.isFinite(target) || target <= Date.now()) return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [target])
  if (!Number.isFinite(target)) return <div className="dshrm-engine-degraded"><span className="dshrm-badge is-warn">时间格式错误</span><code>{safeText(node.until)}</code></div>
  const diff = Math.max(0, target - now)
  const days = Math.floor(diff / 86400000), hours = Math.floor(diff / 3600000) % 24, mins = Math.floor(diff / 60000) % 60, secs = Math.floor(diff / 1000) % 60
  if (diff === 0) return <div className="dshrm-countdown is-done"><span className="dshrm-countdown-label">{safeText(node.title, '倒计时')}</span><strong>{safeText(node.doneText, '时间到了')}</strong></div>
  const cells = node.unit === 'days' ? [[days, '天']] : [[days, '天'], [hours, '时'], [mins, '分'], [secs, '秒']]
  return (
    <div className="dshrm-countdown">
      <div><span className="dshrm-countdown-label">{safeText(node.label || node.title, '倒计时')}</span>{node.title && node.label && <small>{safeText(node.title)}</small>}</div>
      <div className="dshrm-countdown-cells">{cells.map(([v, l], i) => <React.Fragment key={i}><span><b>{pad(Number(v))}</b><small>{l}</small></span>{i < cells.length - 1 && <i>:</i>}</React.Fragment>)}</div>
    </div>
  )
}
