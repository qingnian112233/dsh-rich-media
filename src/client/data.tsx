import React, { useMemo, useState } from 'react'
import { arr, cx, Icon, safeText, tone } from './core'
import { finite, formatValue, text } from '../shared/protocol.mjs'

function nested(row: any, key: string) {
  if (!row || typeof row !== 'object') return undefined
  if (key in row) return row[key]
  return key.split('.').reduce((value, part) => value == null ? undefined : value[part], row)
}

function fmt(value: unknown, format: any) {
  return formatValue(value as any, format)
}

function Delta({ value, label, inverse = false }: any) {
  const n = Number(value)
  if (!Number.isFinite(n)) return null
  const good = inverse ? n <= 0 : n >= 0
  return <span className={cx('dshrm-delta', good ? 'is-up' : 'is-down')}>{n >= 0 ? '↑' : '↓'} {Math.abs(n)}{label && <small>{safeText(label)}</small>}</span>
}

export function Metric({ node }: any) {
  const value = typeof node.value === 'number' ? fmt(node.value, node.format) : safeText(node.value, '—')
  const spark = arr(node.spark).map(Number).filter(Number.isFinite).slice(-48)
  const first = spark[0], last = spark[spark.length - 1]
  const positive = spark.length > 1 && last >= first
  return (
    <div className={cx('dshrm-metric', node.tone && `is-${tone(node.tone)}`)}>
      <div className="dshrm-metric-top"><span>{safeText(node.label)}</span>{node.icon && <span className="dshrm-metric-icon"><Icon name={safeText(node.icon, 'chart')} /></span>}</div>
      <div className="dshrm-metric-mid">
        <div className="dshrm-metric-value"><strong>{value}</strong>{node.unit && <span>{safeText(node.unit)}</span>}</div>
        {spark.length > 1 && <Sparkline values={spark} positive={positive} label={`${safeText(node.label, '指标')}近期趋势：从 ${first} 到 ${last}`} />}
      </div>
      <div className="dshrm-metric-foot">{node.delta !== undefined && <Delta value={node.delta} label={node.deltaLabel} inverse={node.inverse} />}{node.hint && <span>{safeText(node.hint)}</span>}</div>
    </div>
  )
}

/** 近 N 个等距点的微型趋势线；无坐标、无图例，完整数字仍在指标值与提示里。 */
export function Sparkline({ values, positive, label }: { values: number[]; positive: boolean; label?: string }) {
  const width = 96, height = 32, pad = 4
  const min = Math.min(...values), max = Math.max(...values), span = max - min || 1
  const points = values.map((v, i) => [pad + (i / (values.length - 1)) * (width - pad * 2), height - pad - ((v - min) / span) * (height - pad * 2)] as const)
  const line = points.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
  const area = `${line} L${points.at(-1)![0].toFixed(1)},${height} L${points[0][0].toFixed(1)},${height} Z`
  const end = points.at(-1)!
  return (
    <svg className={cx('dshrm-sparkline', positive ? 'is-up' : 'is-down')} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" role="img" aria-label={label}>
      <path d={area} className="dshrm-spark-area" />
      <path d={line} className="dshrm-spark-line" fill="none" vectorEffect="non-scaling-stroke" />
      <circle cx={end[0]} cy={end[1]} r="2.1" className="dshrm-spark-dot" />
    </svg>
  )
}

export function Metrics({ node }: any) {
  const items = arr(node.items).filter(x => x && typeof x === 'object')
  return <div className="dshrm-metrics" style={{ '--dshrm-metric-cols': Math.min(4, Math.max(1, items.length)) } as any}>{items.map((item, i) => <Metric key={i} node={item} />)}</div>
}

const STATUS_TONE: Record<string, string> = { done: 'success', running: 'info', failed: 'danger', warn: 'warn', pending: 'neutral', blocked: 'warn', active: 'accent', success: 'success', error: 'danger' }
const STATUS_TEXT: Record<string, string> = { done: '已完成', running: '进行中', failed: '失败', warn: '注意', pending: '待处理', blocked: '已阻塞', active: '进行中', success: '成功', error: '失败' }

export function StatusDot({ status }: { status: unknown }) {
  return <span className={cx('dshrm-status-dot', `is-${STATUS_TONE[safeText(status)] ?? 'neutral'}`)} aria-hidden="true" />
}

/** 本地排序/选择/分页的声明式表格。只有选择结果本身不会自动发给 Agent。 */
export function Table({ node, compact = false }: any) {
  const columns = arr(node.columns).filter(c => c && typeof c === 'object' && c.key).map((c, i) => ({ ...c, key: safeText(c.key, `c${i}`), label: safeText(c.label, safeText(c.key)) }))
  const rawRows = arr(node.rows).filter(r => r && typeof r === 'object')
  if (!columns.length || !rawRows.length) return <div className="dshrm-empty">{safeText(node.emptyText, '暂无数据')}</div>
  const sortable = node.sortable === true || node.navigation === true
  const selectable = node.selectable === true
  const pageSize = Math.max(5, Math.min(100, Number(node.pageSize) || (node.navigation ? 10 : Math.max(5, rawRows.length))))
  const [sort, setSort] = useState<{ key: string; dir: 'asc' | 'desc' } | null>(node.initialSort?.key ? { key: safeText(node.initialSort.key), dir: node.initialSort.dir === 'desc' ? 'desc' : 'asc' } : null)
  const [page, setPage] = useState(0)
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [expanded, setExpanded] = useState<Set<number>>(new Set())
  const rows = useMemo(() => {
    let out = rawRows.map((row, index) => ({ row, index }))
    if (sort) {
      const col = columns.find(c => c.key === sort.key)
      const dir = sort.dir === 'asc' ? 1 : -1
      out = [...out].sort((a, b) => {
        const av = nested(a.row, sort.key), bv = nested(b.row, sort.key)
        if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * dir
        return String(av ?? '').localeCompare(String(bv ?? ''), 'zh-CN', { numeric: true, ...(col?.format?.kind ? { sensitivity: 'base' } : {}) }) * dir
      })
    }
    return out
  }, [rawRows, sort, columns])
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize))
  const currentPage = Math.min(page, pageCount - 1)
  const visible = rows.slice(currentPage * pageSize, currentPage * pageSize + pageSize)
  const totals = (Array.isArray(node.totals) ? node.totals : node.totals === true ? columns.map(c => c.key) : []).map(key => {
    const col = columns.find(c => c.key === key)
    const nums = rawRows.map(r => Number(nested(r, key))).filter(Number.isFinite)
    if (!nums.length) return undefined
    const sum = nums.reduce((a, b) => a + b, 0)
    return { key, value: col?.format?.kind === 'currency' || col?.format?.kind === 'percent' ? sum : Math.round(sum * 100) / 100 }
  }).filter(Boolean) as Array<{ key: string; value: number }>
  const toggleSort = (key: string) => {
    if (!sortable) return
    setSort(prev => prev?.key === key ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' })
  }
  const toggleSelected = (index: number) => setSelected(prev => { const next = new Set(prev); next.has(index) ? next.delete(index) : next.add(index); return next })
  const allVisibleSelected = visible.length > 0 && visible.every(({ index }) => selected.has(index))
  const toggleAll = () => setSelected(prev => { const next = new Set(prev); if (allVisibleSelected) visible.forEach(({ index }) => next.delete(index)); else visible.forEach(({ index }) => next.add(index)); return next })

  const groups = new Map<string, typeof rows>()
  if (node.groupBy) for (const item of rows) { const key = text(nested(item.row, safeText(node.groupBy)), '未分组'); if (!groups.has(key)) groups.set(key, []); groups.get(key)!.push(item) }
  const renderRow = ({ row, index }: { row: any; index: number }) => {
    const isExpanded = expanded.has(index)
    const children = Array.isArray(row.children) ? row.children : []
    return (
      <React.Fragment key={index}>
        <tr className={cx(selected.has(index) && 'is-selected')}>
          {selectable && <td className="dshrm-td-check"><input type="checkbox" checked={selected.has(index)} onChange={() => toggleSelected(index)} aria-label={`选择第 ${index + 1} 行`} /></td>}
          {node.expandable && <td className="dshrm-td-expand">{children.length > 0 && <button type="button" className="dshrm-row-expand" aria-expanded={isExpanded} aria-label="展开子行" onClick={() => setExpanded(prev => { const next = new Set(prev); next.has(index) ? next.delete(index) : next.add(index); return next })}><span className={cx('dshrm-chevron', isExpanded && 'is-open')}><Icon name="chevron" size={14} /></span></button>}</td>}
          {columns.map((col, ci) => {
            const value = nested(row, col.key)
            const align = col.align === 'right' || col.align === 'center' ? col.align : (typeof value === 'number' ? 'right' : undefined)
            return <td key={col.key} style={{ textAlign: align, minWidth: col.width ? Math.min(320, Math.max(52, Number(col.width) || 80)) : undefined }}>{col.format ? fmt(value, col.format) : (STATUS_TONE[safeText(value)] && /status|状态/i.test(col.key + col.label) ? <span className={cx('dshrm-badge', `is-${STATUS_TONE[safeText(value)]}`)}>{STATUS_TEXT[safeText(value)] ?? safeText(value)}</span> : safeText(value, '—'))}</td>
          })}
        </tr>
        {isExpanded && children.length > 0 && <tr className="dshrm-detail-row"><td colSpan={columns.length + (selectable ? 1 : 0) + (node.expandable ? 1 : 0)}><div className="dshrm-detail-box">{children.map((child: any, i: number) => <div key={i}>{Object.entries(child ?? {}).filter(([, v]) => v !== null && typeof v !== 'object').map(([k, v]) => <span key={k}><b>{k}</b> {safeText(v)}</span>)}</div>)}</div></td></tr>}
      </React.Fragment>
    )
  }

  return (
    <div className={cx('dshrm-data-card', compact && 'is-compact')}>
      {(node.title || node.caption) && <div className="dshrm-data-head"><div>{node.title && <h3>{safeText(node.title)}</h3>}{node.caption && <p>{safeText(node.caption)}</p>}</div></div>}
      <div className="dshrm-table-scroll">
        <table className="dshrm-table">
          <thead><tr>{selectable && <th className="dshrm-td-check"><input type="checkbox" checked={allVisibleSelected} onChange={toggleAll} aria-label="选择本页全部行" /></th>}{node.expandable && <th />}{columns.map(col => <th key={col.key} style={{ textAlign: col.align === 'right' || col.align === 'center' ? col.align : undefined }}>{sortable ? <button type="button" className="dshrm-sort" onClick={() => toggleSort(col.key)}>{col.label}{sort?.key === col.key && <span>{sort.dir === 'asc' ? ' ↑' : ' ↓'}</span>}</button> : col.label}</th>)}</tr></thead>
          {node.groupBy ? [...groups.entries()].map(([group, items]) => <tbody key={group}><tr className="dshrm-group-row"><td colSpan={columns.length + 1}><span className="dshrm-group-name">{group}</span><small>{items.length} 项</small></td></tr>{items.map(renderRow)}</tbody>) : <tbody>{visible.map(renderRow)}</tbody>}
          {totals.length > 0 && <tfoot><tr>{selectable && <td />}{node.expandable && <td />}{columns.map((col, i) => { const total = totals.find(t => t.key === col.key); return <td key={col.key} style={{ textAlign: col.align === 'right' || col.align === 'center' ? col.align : undefined }}>{i === 0 ? '合计' : total ? fmt(total.value, col.format) : ''}</td> })}</tr></tfoot>}
        </table>
      </div>
      {(pageCount > 1 || selectable) && <div className="dshrm-table-foot">{selectable ? <span>已选 {selected.size} 行</span> : <span>共 {rawRows.length} 项</span>}{pageCount > 1 && <div className="dshrm-pager"><button type="button" disabled={currentPage === 0} onClick={() => setPage(Math.max(0, currentPage - 1))} aria-label="上一页">‹</button><span>{currentPage + 1} / {pageCount}</span><button type="button" disabled={currentPage >= pageCount - 1} onClick={() => setPage(Math.min(pageCount - 1, currentPage + 1))} aria-label="下一页">›</button></div>}</div>}
    </div>
  )
}

/** 透视聚合只做确定性的数学：sum/avg/count/min/max，不执行表达式。 */
export function Pivot({ node }: any) {
  const rows = arr(node.rows).filter(r => r && typeof r === 'object')
  const rowField = safeText(node.rowsField, 'row'), colField = safeText(node.columnField, 'column'), valField = safeText(node.valueField, 'value')
  const agg = ['sum', 'avg', 'count', 'min', 'max'].includes(node.aggregate) ? node.aggregate : 'sum'
  const rowKeys = [...new Set(rows.map(r => text(nested(r, rowField), '未分组')))]
  const colKeys = [...new Set(rows.map(r => text(nested(r, colField), '未分组')))]
  const bucket = new Map<string, number[]>()
  for (const row of rows) {
    const k = `${text(nested(row, rowField), '未分组')}\u0000${text(nested(row, colField), '未分组')}`
    const n = Number(nested(row, valField))
    if (!bucket.has(k)) bucket.set(k, [])
    if (Number.isFinite(n)) bucket.get(k)!.push(n)
  }
  const calc = (values: number[] | undefined) => {
    const v = values ?? []
    if (agg === 'count') return v.length
    if (!v.length) return undefined
    if (agg === 'avg') return v.reduce((a, b) => a + b, 0) / v.length
    if (agg === 'min') return Math.min(...v)
    if (agg === 'max') return Math.max(...v)
    return v.reduce((a, b) => a + b, 0)
  }
  const matrix = rowKeys.map(r => colKeys.map(c => calc(bucket.get(`${r}\u0000${c}`))))
  const rowTotals = rowKeys.map((r, ri) => calc(rows.filter(row => text(nested(row, rowField), '未分组') === r).map(row => Number(nested(row, valField))).filter(Number.isFinite)))
  return (
    <div className="dshrm-data-card">
      {(node.title || node.subtitle) && <div className="dshrm-data-head"><div>{node.title && <h3>{safeText(node.title)}</h3>}{node.subtitle && <p>{safeText(node.subtitle)}</p>}</div><span className="dshrm-badge">{({ sum: '求和', avg: '平均', count: '计数', min: '最小值', max: '最大值' } as any)[agg]}</span></div>}
      <div className="dshrm-table-scroll"><table className="dshrm-table"><thead><tr><th>{rowField}</th>{colKeys.map(c => <th key={c} style={{ textAlign: 'right' }}>{c}</th>)}{node.totals !== false && <th style={{ textAlign: 'right' }}>总计</th>}</tr></thead><tbody>{rowKeys.map((r, ri) => <tr key={r}><td>{r}</td>{matrix[ri].map((v, ci) => <td key={ci} style={{ textAlign: 'right' }}>{fmt(v, node.format)}</td>)}{node.totals !== false && <td style={{ textAlign: 'right', fontWeight: 650 }}>{fmt(rowTotals[ri], node.format)}</td>}</tr>)}</tbody></table></div>
    </div>
  )
}

export function Ranking({ node }: any) {
  const items = arr(node.items).filter(x => x && typeof x === 'object')
  const max = Number(node.max) > 0 ? Number(node.max) : Math.max(1, ...items.map(it => Number(it.value) || 0))
  return (
    <div className="dshrm-data-card dshrm-ranking">
      {node.title && <div className="dshrm-data-head"><div><h3>{safeText(node.title)}</h3>{node.subtitle && <p>{safeText(node.subtitle)}</p>}</div></div>}
      <div className="dshrm-ranking-list">{items.map((it, i) => {
        const value = Number(it.value) || 0
        const isUp = /^[↑+↗]/.test(safeText(it.trend))
        return <div className="dshrm-ranking-row" key={i}><span className={cx('dshrm-rank-no', i < 3 && 'is-top')}>{i + 1}</span><div className="dshrm-rank-main"><div className="dshrm-rank-line"><span>{safeText(it.label)}</span><span className="dshrm-rank-val">{fmt(value, it.format)}{it.unit && <small>{safeText(it.unit)}</small>}{it.trend && <em className={isUp ? 'is-up' : ''}>{safeText(it.trend)}</em>}</span></div><div className="dshrm-rank-track"><i style={{ width: `${Math.max(2, Math.min(100, value / max * 100))}%` }} /></div>{it.hint && <small className="dshrm-rank-hint">{safeText(it.hint)}</small>}</div></div>
      })}</div>
    </div>
  )
}

export function Financial({ node }: any) {
  const items = arr(node.items).filter(x => x && typeof x === 'object')
  const currency = /^[A-Z]{3}$/.test(safeText(node.currency)) ? safeText(node.currency) : 'CNY'
  return (
    <div className="dshrm-data-card dshrm-financial">
      <div className="dshrm-fin-head"><div><h3>{safeText(node.title, '财务汇总')}</h3>{node.period && <p>{safeText(node.period)}</p>}</div>{node.currency && <span className="dshrm-badge">{currency}</span>}</div>
      <div className="dshrm-fin-list">{items.map((it, i) => {
        const kind = ['income', 'cost', 'profit', 'subtotal', 'total'].includes(it.kind) ? it.kind : 'income'
        return <div className={cx('dshrm-fin-row', `is-${kind}`)} key={i}><div><span>{safeText(it.label)}</span>{it.hint && <small>{safeText(it.hint)}</small>}</div><div className="dshrm-fin-num">{it.change !== undefined && <Delta value={it.change} />}<strong>{fmt(Number(it.value) || 0, { kind: 'currency', currency, digits: Number.isInteger(it.digits) ? it.digits : 2 })}</strong></div></div>
      })}</div>
      {arr(node.notes).length > 0 && <ul className="dshrm-fin-notes">{arr(node.notes).map((n, i) => <li key={i}>{safeText(n)}</li>)}</ul>}
    </div>
  )
}

export function Stats({ node }: any) {
  const cols = arr(node.columns).filter(c => c && typeof c === 'object')
  const rows = arr(node.rows).filter(r => r && typeof r === 'object')
  return (
    <div className="dshrm-data-card">
      {node.title && <div className="dshrm-data-head"><div><h3>{safeText(node.title)}</h3></div></div>}
      <div className="dshrm-table-scroll"><table className="dshrm-table"><thead><tr>{cols.map((c, i) => <th key={i} style={{ textAlign: c.align === 'right' || i > 0 ? 'right' : 'left' }}>{safeText(c.label)}</th>)}</tr></thead><tbody>{rows.map((r, ri) => <tr key={ri}>{cols.map((c, ci) => <td key={ci} style={{ textAlign: c.align === 'right' || ci > 0 ? 'right' : 'left' }}>{fmt(r[safeText(c.key)], c.format)}{c.unit && <small className="dshrm-unit"> {safeText(c.unit)}</small>}</td>)}</tr>)}</tbody></table></div>
    </div>
  )
}

export function Compare({ node }: any) {
  const cols = arr(node.columns).filter(c => c && typeof c === 'object')
  const rows = arr(node.rows).filter(r => r && typeof r === 'object')
  const highlight = Number.isInteger(node.highlight) ? Number(node.highlight) : -1
  return (
    <div className="dshrm-data-card dshrm-compare">
      {node.title && <div className="dshrm-data-head"><div><h3>{safeText(node.title)}</h3>{node.subtitle && <p>{safeText(node.subtitle)}</p>}</div></div>}
      <div className="dshrm-table-scroll"><table className="dshrm-table"><thead><tr><th>{safeText(node.rowLabel, '对比项')}</th>{cols.map((c, i) => <th key={i} className={cx(i === highlight && 'is-best', c.tone && `is-${tone(c.tone)}`)}>{c.icon && <span className="dshrm-compare-ico"><Icon name={safeText(c.icon, 'chart')} /></span>}{safeText(c.label)}{c.best && <span className="dshrm-badge is-success">推荐</span>}</th>)}</tr></thead><tbody>{rows.map((r, ri) => <tr key={ri}><th scope="row">{safeText(r.label)}{r.hint && <small>{safeText(r.hint)}</small>}</th>{arr(r.values).map((v, i) => <td key={i} className={cx(i === highlight && 'is-best')}>{typeof v === 'boolean' ? <span className={v ? 'dshrm-yes' : 'dshrm-no'}>{v ? '✓' : '—'}</span> : safeText(v, '—')}</td>)}</tr>)}</tbody></table></div>
    </div>
  )
}
