import React, { useEffect, useMemo, useRef, useState } from 'react'
import { arr, cx, Icon, safeText, tone } from './core'
import { Spinner } from './content'
import { finite, formatValue, text } from '../shared/protocol.mjs'

const loadAsync = (globalThis as any).__DSH_RM_ASYNC__ as undefined | ((specifier: string) => Promise<any>)
const PALETTE = ['#6379f6', '#24a99b', '#ec9a3d', '#de6687', '#8a6fe8', '#3e9bd8', '#79a84f', '#c99238', '#9b6e50']
const KINDS = new Set(['line', 'area', 'bar', 'hbar', 'pie', 'donut', 'radar', 'scatter', 'bubble', 'heatmap', 'funnel', 'sankey', 'gauge', 'geo', 'waterfall', 'treemap'])

const LABELS: Record<string, string> = {
  line: '折线图', area: '面积图', bar: '柱状图', hbar: '横向柱状图', pie: '饼图', donut: '环形图', radar: '雷达图',
  scatter: '散点图', bubble: '气泡图', heatmap: '热力图', funnel: '漏斗图', sankey: '桑基图', gauge: '仪表盘', geo: '地图',
  waterfall: '瀑布图', treemap: '矩形树图',
}

function cssColor(el: HTMLElement, name: string, fallback: string) {
  const value = getComputedStyle(el).getPropertyValue(name).trim()
  return value && !value.startsWith('var(') ? value : fallback
}

function baseOption(el: HTMLElement): any {
  const color = cssColor(el, '--dshrm-text', '#1d273b')
  const muted = cssColor(el, '--dshrm-text-2', '#647086')
  const accent = cssColor(el, '--dshrm-accent', '#536dfe')
  const border = cssColor(el, '--dshrm-border', 'rgba(120,130,150,.25)')
  return {
    color: [accent, ...PALETTE.slice(1)],
    textStyle: { fontFamily: 'inherit', color },
    animationDuration: 420,
    tooltip: { confine: true, renderMode: 'richText', backgroundColor: cssColor(el, '--dshrm-surface', '#fff'), borderColor: border, textStyle: { color, fontSize: 12 } },
    legend: { textStyle: { color: muted, fontSize: 11 }, top: 0, icon: 'roundRect', itemWidth: 9, itemHeight: 9 },
    grid: { left: 12, right: 16, top: 42, bottom: 12, containLabel: true },
  }
}

function axisStyle(el: HTMLElement) {
  return {
    axisLabel: { color: cssColor(el, '--dshrm-text-2', '#647086'), fontSize: 11 },
    axisLine: { lineStyle: { color: cssColor(el, '--dshrm-border-strong', 'rgba(120,130,150,.4)') } },
    splitLine: { lineStyle: { color: cssColor(el, '--dshrm-border', 'rgba(120,130,150,.2)'), type: 'dashed' } },
    nameTextStyle: { color: cssColor(el, '--dshrm-text-2', '#647086'), fontSize: 11 },
  }
}

function seriesName(s: any, index: number) { return safeText(s?.name ?? s?.key, `系列 ${index + 1}`) }

/** 把模型的声明式数据翻成 ECharts option。这里绝不接受函数或 formatter 字符串以外的代码。 */
export function buildOption(node: any, el: HTMLElement, docId: string): any | undefined {
  const kind = KINDS.has(node.kind) ? node.kind : 'line'
  const base = baseOption(el)
  const ax = axisStyle(el)
  const unit = safeText(node.unit)
  const rows = arr(node.data).filter(row => row && typeof row === 'object')
  const seriesDefs = arr(node.series).filter(s => s && typeof s === 'object')
  const xKey = safeText(node.x, 'category')
  const category = rows.map((row, i) => text(row[xKey] ?? row.name ?? row.label, String(i + 1)))
  const axisTitle = (name: string) => unit ? `${name}${name ? `（${unit}）` : unit}` : name

  if (kind === 'line' || kind === 'area' || kind === 'bar') {
    const defs = seriesDefs.length ? seriesDefs : [{ key: 'value', name: '数值' }]
    return {
      ...base,
      xAxis: { type: 'category', data: category, boundaryGap: kind === 'bar', ...ax },
      yAxis: { type: 'value', name: axisTitle(''), scale: kind === 'line' || kind === 'area', ...ax },
      series: defs.map((s, i) => {
        const isBar = kind === 'bar'
        return {
          name: seriesName(s, i), type: isBar ? 'bar' : 'line', data: rows.map(row => finite(row?.[s.key], 0)),
          smooth: !isBar, symbol: 'circle', symbolSize: 6, showSymbol: rows.length <= 24, connectNulls: true,
          barMaxWidth: 42, ...(s.stack ? { stack: 'total' } : {}),
          lineStyle: { width: 2.4 }, itemStyle: { borderRadius: isBar ? [6, 6, 2, 2] : 0 },
          ...(kind === 'area' || s.area ? { areaStyle: { opacity: .16 } } : {}),
          emphasis: { focus: 'series' },
        }
      }),
    }
  }
  if (kind === 'hbar') {
    const defs = seriesDefs.length ? seriesDefs : [{ key: 'value', name: '数值' }]
    return {
      ...base,
      grid: { ...base.grid, left: 18, right: 24 },
      xAxis: { type: 'value', ...ax },
      yAxis: { type: 'category', data: category, inverse: true, ...ax },
      series: defs.map((s, i) => ({ name: seriesName(s, i), type: 'bar', data: rows.map(row => finite(row?.[s.key], 0)), barMaxWidth: 24, itemStyle: { borderRadius: [0, 6, 6, 0] } })),
    }
  }
  if (kind === 'pie' || kind === 'donut') {
    const key = safeText(seriesDefs[0]?.key, 'value')
    const items = arr(node.items).length ? arr(node.items) : rows
    const data = items.map((row, i) => ({ name: text(row?.label ?? row?.name, `项目 ${i + 1}`), value: finite(row?.[key] ?? row?.value, 0) }))
    return {
      ...base, tooltip: { ...base.tooltip, trigger: 'item' },
      legend: { ...base.legend, bottom: 0, top: undefined },
      series: [{ name: seriesName(seriesDefs[0], 0), type: 'pie', radius: kind === 'donut' ? ['48%', '72%'] : ['0%', '68%'], center: ['50%', '45%'], padAngle: 2, itemStyle: { borderRadius: 6, borderColor: cssColor(el, '--dshrm-surface', '#fff'), borderWidth: 2 }, label: { color: cssColor(el, '--dshrm-text-2', '#647086'), formatter: '{b}\n{d}%', fontSize: 11 }, data }],
    }
  }
  if (kind === 'radar') {
    const indicators = arr(node.indicators).length ? arr(node.indicators) : arr(node.series).map(s => ({ name: seriesName(s, 0), max: Math.max(100, ...rows.map(r => finite(r?.[s.key], 0)) * 1.15) }))
    const defs = seriesDefs.length ? seriesDefs : [{ key: 'value' }]
    return {
      ...base, tooltip: { ...base.tooltip, trigger: 'item' },
      radar: { indicator: indicators.map((it: any) => ({ name: text(it?.label ?? it?.name ?? it), max: finite(it?.max, 100, 1) })), radius: '64%', center: ['50%', '53%'], axisName: { color: cssColor(el, '--dshrm-text-2', '#647086'), fontSize: 11 }, splitArea: { areaStyle: { color: ['transparent', 'rgba(125,135,160,.035)'] } }, splitLine: { lineStyle: { color: cssColor(el, '--dshrm-border', 'rgba(120,130,150,.25)') } }, axisLine: { lineStyle: { color: cssColor(el, '--dshrm-border', 'rgba(120,130,150,.25)') } } },
      series: [{ type: 'radar', data: rows.map((row, i) => ({ name: text(row?.name ?? row?.label, `对象 ${i + 1}`), value: defs.map(s => finite(row?.[s.key], 0)), areaStyle: { opacity: .12 }, symbolSize: 4 })) }],
    }
  }
  if (kind === 'scatter' || kind === 'bubble') {
    const s = seriesDefs[0] ?? {}
    const xField = safeText(s.x ?? node.x, 'x')
    const yField = safeText(s.y ?? node.y, 'y')
    const sizeField = safeText(s.size ?? node.size, 'size')
    const vals = rows.map(row => [finite(row?.[xField] ?? row?.x, 0), finite(row?.[yField] ?? row?.y, 0), ...(kind === 'bubble' ? [Math.max(0, finite(row?.[sizeField] ?? row?.size, 1))] : [])])
    const maxSize = Math.max(1, ...vals.map(v => v[2] ?? 1))
    return {
      ...base, tooltip: { ...base.tooltip, trigger: 'item' },
      xAxis: { type: 'value', name: xField, scale: true, ...ax }, yAxis: { type: 'value', name: yField, scale: true, ...ax },
      series: [{ name: seriesName(s, 0), type: 'scatter', data: vals, symbolSize: kind === 'bubble' ? (val: any) => 8 + Math.sqrt((val?.[2] ?? 1) / maxSize) * 34 : 9, itemStyle: { opacity: .78 } }],
    }
  }
  if (kind === 'heatmap') {
    const xField = safeText(node.x ?? seriesDefs[0]?.x, 'x')
    const yField = safeText(node.y ?? seriesDefs[0]?.y, 'y')
    const vField = safeText(seriesDefs[0]?.key ?? node.value, 'value')
    const xs = [...new Set(rows.map(r => text(r?.[xField] ?? r?.x, '')))]
    const ys = [...new Set(rows.map(r => text(r?.[yField] ?? r?.y, '')))]
    const values = rows.map(r => finite(r?.[vField] ?? r?.value, 0))
    const min = Math.min(0, ...values), max = Math.max(1, ...values)
    return {
      ...base, legend: undefined, grid: { ...base.grid, bottom: 22 },
      tooltip: { ...base.tooltip, trigger: 'item' },
      xAxis: { type: 'category', data: xs, ...ax, splitArea: { show: true } }, yAxis: { type: 'category', data: ys, ...ax, splitArea: { show: true } },
      visualMap: { min, max, calculable: true, orient: 'horizontal', left: 'center', bottom: 0, textStyle: { color: cssColor(el, '--dshrm-text-2', '#647086'), fontSize: 10 }, inRange: { color: ['#eaf0ff', '#8aa5ff', '#536dfe', '#2842b8'] } },
      series: [{ type: 'heatmap', data: rows.map(r => [xs.indexOf(text(r?.[xField] ?? r?.x, '')), ys.indexOf(text(r?.[yField] ?? r?.y, '')), finite(r?.[vField] ?? r?.value, 0)]), label: { show: xs.length * ys.length <= 40, color: 'inherit', fontSize: 10 }, emphasis: { itemStyle: { shadowBlur: 8, shadowColor: 'rgba(0,0,0,.2)' } } }],
    }
  }
  if (kind === 'funnel') {
    const key = safeText(seriesDefs[0]?.key, 'value')
    const items = (arr(node.steps).length ? arr(node.steps) : rows).map((r, i) => ({ name: text(r?.label ?? r?.name ?? r?.stage, `阶段 ${i + 1}`), value: finite(r?.[key] ?? r?.value, 0) }))
    return { ...base, tooltip: { ...base.tooltip, trigger: 'item' }, legend: { ...base.legend, bottom: 0, top: undefined }, series: [{ type: 'funnel', left: '12%', right: '12%', top: 28, bottom: 48, minSize: '18%', sort: 'descending', gap: 4, label: { show: true, position: 'inside', color: '#fff', fontSize: 11 }, itemStyle: { borderRadius: 6 }, data: items }] }
  }
  if (kind === 'sankey') {
    const links = arr(node.links).map(l => ({ source: text(l?.from, ''), target: text(l?.to, ''), value: Math.max(0, finite(l?.value, 0)) })).filter(l => l.source && l.target)
    const names = [...new Set([...links.map(l => l.source), ...links.map(l => l.target)])]
    return { ...base, legend: undefined, tooltip: { ...base.tooltip, trigger: 'item' }, series: [{ type: 'sankey', left: 12, right: 22, top: 18, bottom: 18, data: names.map(name => ({ name })), links, emphasis: { focus: 'adjacency' }, lineStyle: { color: 'gradient', curveness: .52, opacity: .36 }, label: { color: cssColor(el, '--dshrm-text', '#1d273b'), fontSize: 11 } }] }
  }
  if (kind === 'gauge') {
    const value = finite(node.value, 0), min = finite(node.min, 0), max = finite(node.max, 100, min + 1)
    return { ...base, tooltip: undefined, legend: undefined, series: [{ type: 'gauge', min, max, startAngle: 210, endAngle: -30, radius: '88%', progress: { show: true, width: 13, roundCap: true }, axisLine: { lineStyle: { width: 13, color: [[1, cssColor(el, '--dshrm-surface-2', '#eef0f6')]] } }, pointer: { show: false }, axisTick: { show: false }, splitLine: { show: false }, axisLabel: { show: false }, anchor: { show: false }, title: { show: true, offsetCenter: [0, '34%'], color: cssColor(el, '--dshrm-text-2', '#647086'), fontSize: 12 }, detail: { valueAnimation: true, offsetCenter: [0, '2%'], color: cssColor(el, '--dshrm-text', '#1d273b'), fontSize: 30, fontWeight: 650, formatter: `{value}${unit}` }, data: [{ value, name: safeText(node.label, safeText(node.title, '')) }] }] }
  }
  if (kind === 'waterfall') {
    const s = seriesDefs[0] ?? { key: 'value', name: '变化' }
    const cats: string[] = []
    const bases: number[] = []
    const bars: any[] = []
    let cumulative = 0
    const up = cssColor(el, '--dshrm-ok', '#24a99b')
    const down = cssColor(el, '--dshrm-bad', '#de6687')
    for (let i = 0; i < rows.length; i++) {
      const delta = finite(rows[i]?.[s.key], 0)
      cats.push(category[i] ?? `阶段 ${i + 1}`)
      if (delta >= 0) { bases.push(cumulative); bars.push({ value: delta, itemStyle: { color: up, borderRadius: [5, 5, 2, 2] } }); cumulative += delta }
      else { cumulative += delta; bases.push(cumulative); bars.push({ value: -delta, itemStyle: { color: down, borderRadius: [5, 5, 2, 2] } }) }
    }
    if (node.showTotal !== false) {
      cats.push(safeText(node.totalLabel, '总计'))
      bases.push(0)
      bars.push({ value: cumulative, itemStyle: { color: cssColor(el, '--dshrm-accent', '#4664dd'), borderRadius: [5, 5, 2, 2] } })
    }
    return {
      ...base,
      legend: { ...base.legend, data: [seriesName(s, 0)] },
      xAxis: { type: 'category', data: cats, ...ax },
      yAxis: { type: 'value', name: axisTitle(''), ...ax },
      series: [
        { name: 'base', type: 'bar', stack: 'waterfall', data: bases, silent: true, itemStyle: { color: 'transparent' }, emphasis: { disabled: true }, tooltip: { show: false } },
        { name: seriesName(s, 0), type: 'bar', stack: 'waterfall', data: bars, barMaxWidth: 44, emphasis: { focus: 'series' } },
      ],
    }
  }
  if (kind === 'treemap') {
    const key = safeText(seriesDefs[0]?.key, 'value')
    const items = arr(node.items).length ? arr(node.items) : rows
    const mapItem = (row: any, i: number, depth = 0): any => {
      const children = arr(row?.children).length ? arr(row.children).map((child: any, ci: number) => mapItem(child, ci, depth + 1)) : undefined
      const name = text(row?.name ?? row?.label ?? row?.category, `分组 ${i + 1}`)
      const numeric = Number(row?.[key] ?? row?.value)
      return {
        name,
        ...(Number.isFinite(numeric) ? { value: Math.max(0, numeric) } : children ? { children } : { value: 1 }),
        ...(children ? { children } : {}),
      }
    }
    return {
      ...base, legend: undefined,
      tooltip: { ...base.tooltip, trigger: 'item' },
      series: [{
        type: 'treemap', left: 4, right: 4, top: 8, bottom: 8, roam: false, nodeClick: false, breadcrumb: { show: false },
        data: items.map(mapItem), label: { show: true, color: '#fff', fontSize: 11, overflow: 'break', lineHeight: 15 },
        upperLabel: { show: false }, itemStyle: { borderColor: cssColor(el, '--dshrm-surface', '#fff'), borderWidth: 2, gapWidth: 2 },
        levels: [{ itemStyle: { borderWidth: 0, gapWidth: 3 }, upperLabel: { show: false } }, { colorSaturation: [0.35, 0.62], itemStyle: { borderWidth: 2 } }],
      }],
    }
  }
  if (kind === 'geo') {
    const geo = node.geojson
    if (!geo || typeof geo !== 'object' || typeof geo.type !== 'string' || !['FeatureCollection', 'Feature', 'GeometryCollection'].includes(geo.type)) throw new Error('地图需要内联 GeoJSON 对象')
    const name = `dshrm-${docId.replace(/[^A-Za-z0-9_-]/g, '')}-${safeText(node.mapName, 'map')}`.slice(0, 100)
    const echarts = (el as any).__dshrmEcharts
    echarts.registerMap(name, geo)
    const data = arr(node.data).map(d => ({ name: text(d?.name, ''), value: finite(d?.value, 0) }))
    const vals = data.map(d => d.value)
    return {
      ...base, legend: undefined, tooltip: { ...base.tooltip, trigger: 'item' },
      visualMap: vals.length ? { min: Math.min(...vals), max: Math.max(...vals), calculable: true, left: 8, bottom: 8, text: ['高', '低'], textStyle: { color: cssColor(el, '--dshrm-text-2', '#647086'), fontSize: 10 }, inRange: { color: ['#dce7ff', '#7e9bff', '#445fd3'] } } : undefined,
      series: [{ type: 'map', map: name, nameProperty: safeText(node.nameField, 'name'), roam: true, scaleLimit: { min: 1, max: 6 }, emphasis: { label: { show: true, color: '#fff' }, itemStyle: { areaColor: '#ec9a3d' } }, select: { disabled: true }, itemStyle: { areaColor: '#e9eefc', borderColor: cssColor(el, '--dshrm-surface', '#fff'), borderWidth: .8 }, data }],
    }
  }
  return undefined
}

function sampleRows(node: any) {
  const clean = (rows: any[]) => rows.slice(0, 50).map(row => Object.fromEntries(Object.entries(row ?? {}).filter(([, v]) => v === null || typeof v !== 'object')) as Record<string, any>)
  if (Array.isArray(node.data) && node.data.length && typeof node.data[0] === 'object') return clean(node.data)
  if (Array.isArray(node.items) && node.items.length && typeof node.items[0] === 'object') return clean(node.items)
  if (Array.isArray(node.steps) && node.steps.length && typeof node.steps[0] === 'object') return clean(node.steps)
  if (Array.isArray(node.links) && node.links.length && typeof node.links[0] === 'object') return clean(node.links)
  return []
}

function ChartDataTable({ rows }: { rows: Record<string, any>[] }) {
  if (!rows.length) return null
  const keys = [...new Set(rows.flatMap(row => Object.keys(row)))].slice(0, 12)
  return <details className="dshrm-chart-data"><summary>查看数据</summary><div className="dshrm-table-scroll"><table className="dshrm-table is-compact"><thead><tr>{keys.map(k => <th key={k}>{k}</th>)}</tr></thead><tbody>{rows.map((r, i) => <tr key={i}>{keys.map(k => <td key={k}>{formatValue(r?.[k], undefined)}</td>)}</tr>)}</tbody></table></div></details>
}

export function Chart({ node }: any) {
  const docId = safeText(node.__docId, 'doc')
  const ref = useRef<HTMLDivElement>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [message, setMessage] = useState('')
  const kind = KINDS.has(node.kind) ? node.kind : 'line'
  const height = Math.max(190, Math.min(560, Number(node.height) || (kind === 'gauge' ? 230 : 290)))
  useEffect(() => {
    let disposed = false
    let chart: any
    let observer: ResizeObserver | undefined
    if (!ref.current) return
    if (!loadAsync) { setState('error'); setMessage('懒加载不可用'); return }
    setState('loading')
    loadAsync('./client.echarts.js').then(mod => {
      if (disposed || !ref.current) return
      const echarts = mod.default ?? mod
      ref.current.__dshrmEcharts = echarts
      let built: any
      try { built = buildOption(node, ref.current, docId) } catch (error) { throw new Error(error instanceof Error ? error.message : '地图数据不合法') }
      chart = echarts.init(ref.current, null, { renderer: 'canvas' })
      chart.setOption(built, true)
      setState('ready')
      observer = new ResizeObserver(() => { try { chart?.resize() } catch {} })
      observer.observe(ref.current)
    }).catch(error => { if (!disposed) { setState('error'); setMessage(error instanceof Error ? error.message : '图表引擎加载失败') } })
    return () => { disposed = true; observer?.disconnect(); try { chart?.dispose() } catch {} }
  }, [node, docId])

  const rows = sampleRows(node)
  return (
    <figure className={cx('dshrm-chart-card', node.tone && `is-${tone(node.tone)}`)} data-chart-kind={kind}>
      <figcaption className="dshrm-chart-head">
        <div><h3>{safeText(node.title, LABELS[kind])}</h3>{node.subtitle && <p>{safeText(node.subtitle)}</p>}</div>
        {node.delta && <span className={cx('dshrm-delta', Number(node.delta.value) >= 0 ? 'is-up' : 'is-down')}>{Number(node.delta.value) >= 0 ? '↑' : '↓'} {safeText(node.delta.value)}%<small>{safeText(node.delta.label)}</small></span>}
      </figcaption>
      <div className="dshrm-chart-stage" style={{ height }}>
        <div ref={ref} className="dshrm-chart-canvas" role="img" aria-label={`${safeText(node.title, LABELS[kind])}：${LABELS[kind]}`} style={{ opacity: state === 'ready' ? 1 : 0 }} />
        {state === 'loading' && <div className="dshrm-chart-state"><Spinner /><span>正在加载 {LABELS[kind]}…</span></div>}
        {state === 'error' && <div className="dshrm-chart-state is-error"><Icon name="warn" /><span>{message || '图表暂不可用'}</span></div>}
      </div>
      {rows.length > 0 && <ChartDataTable rows={rows} />}
    </figure>
  )
}
