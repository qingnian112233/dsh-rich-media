import React, { createContext, useContext } from 'react'

export type NodeAny = Record<string, any>
export type RenderNode = (node: NodeAny) => React.ReactNode
export type SubmitFeedback = (nodeId: string, kind: string, value: unknown) => Promise<{ ok: boolean; error?: string }>

export interface RenderContextValue {
  docId: string
  sessionId: string
  renderNode: RenderNode
  submit: SubmitFeedback
  Portal?: React.ComponentType<any>
  theme?: string
}

export const RenderContext = createContext<RenderContextValue>({
  docId: '',
  sessionId: '',
  renderNode: () => null,
  submit: async () => ({ ok: false, error: '当前上下文不能提交' }),
})

export function useRender(): RenderContextValue {
  return useContext(RenderContext)
}

export function NodeChildren({ nodes }: { nodes?: unknown }) {
  const ctx = useRender()
  if (!Array.isArray(nodes)) return null
  return <>{nodes.map((child, i) => <React.Fragment key={(child && typeof child === 'object' && child.id) || i}>{ctx.renderNode(child)}</React.Fragment>)}</>
}

export function cx(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(' ')
}

export const TONES = new Set(['neutral', 'info', 'success', 'warn', 'danger', 'tip', 'accent'])
export function tone(value: unknown, fallback = 'neutral') {
  return typeof value === 'string' && TONES.has(value) ? value : fallback
}

export function clamp01(value: unknown, fallback = 0) {
  const n = Number(value)
  return Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : fallback
}

export function gapClass(gap: unknown) {
  return gap === 'sm' ? 'is-sm' : gap === 'lg' ? 'is-lg' : ''
}

export function safeText(value: unknown, fallback = '') {
  if (typeof value === 'string') return value
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  return fallback
}

export function arr<T = any>(value: unknown): T[] {
  return Array.isArray(value) ? value as T[] : []
}

/** 组件身份缺省时生成稳定、合法的反馈 id；不把可能含空格或中文的标题直接当协议 id。 */
export function nodeKey(node: AnyNode, prefix = 'node'): string {
  if (typeof node?.id === 'string' && /^[A-Za-z][A-Za-z0-9_.:-]{0,79}$/.test(node.id)) return node.id
  let hash = 2166136261
  const value = JSON.stringify(node ?? {})
  for (let i = 0; i < value.length; i++) { hash ^= value.charCodeAt(i); hash = Math.imul(hash, 16777619) }
  return `${prefix}-${(hash >>> 0).toString(36)}`
}

export class NodeBoundary extends React.Component<any, { failed: boolean; message: string }> {
  state = { failed: false, message: '' }
  static getDerivedStateFromError(error: unknown) {
    return { failed: true, message: error instanceof Error ? error.message : String(error) }
  }
  componentDidCatch(error: unknown) {
    try { console.error('dsh-rich-media node failed', error) } catch {}
  }
  render() {
    if (!this.state.failed) return this.props.children
    return <NodeFallback node={this.props.node} reason={this.state.message} />
  }
}

/** 单个节点失败时保留原始字段，方便阅读也方便排查，但不显示堆栈。 */
export function NodeFallback({ node, reason }: { node: AnyNode; reason?: string }) {
  let source = ''
  try { source = JSON.stringify(node, null, 2) } catch { source = '[无法序列化]' }
  if (source.length > 5000) source = `${source.slice(0, 5000)}\n…`
  const type = node && typeof node.type === 'string' ? node.type : '未知'
  return (
    <div className="dshrm-node-fallback" role="note">
      <div className="dshrm-fallback-head">
        <span className="dshrm-badge is-warn">降级显示</span>
        <span>组件 <code>{type}</code> 无法渲染{reason ? `：${reason}` : ''}</span>
      </div>
      <pre className="dshrm-pre">{source}</pre>
    </div>
  )
}

export function Icon({ name, size = 16 }: { name: string; size?: number }) {
  const common = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true }
  const paths: Record<string, React.ReactNode> = {
    check: <path d="m5 12 4 4L19 6" />,
    x: <><path d="M6 6l12 12" /><path d="M18 6 6 18" /></>,
    warn: <><path d="M12 3 2.8 19h18.4L12 3Z" /><path d="M12 9v4" /><circle cx="12" cy="16.5" r=".6" fill="currentColor" /></>,
    info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v6" /><circle cx="12" cy="7.5" r=".6" fill="currentColor" /></>,
    play: <path d="m8 5 11 7-11 7V5Z" />,
    copy: <><rect x="8" y="8" width="11" height="11" rx="2" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" /></>,
    chevron: <path d="m8 10 4 4 4-4" />,
    external: <><path d="M14 4h6v6" /><path d="m20 4-9 9" /><path d="M18 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5" /></>,
    file: <><path d="M6 3h8l4 4v14H6V3Z" /><path d="M14 3v5h5" /></>,
    folder: <path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" />,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    star: <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9L12 3Z" />,
    chart: <><path d="M4 20V4" /><path d="M4 20h16" /><path d="m7 15 4-5 3 3 5-7" /></>,
    image: <><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="8.5" cy="9.5" r="1.5" /><path d="m4 17 5-4 4 3 3-2 4 3" /></>,
    doc: <><path d="M5 3h10l4 4v14H5Z" /><path d="M8 12h8M8 16h6" /></>,
  }
  return <svg {...common} className="dshrm-icon">{paths[name] ?? paths.info}</svg>
}

/** 本地视图里的小型复制按钮，失败时安静地给出文字状态。 */
export function CopyButton({ value, label = '复制' }: { value: string; label?: string }) {
  const [done, setDone] = React.useState(false)
  const timer = React.useRef<any>(null)
  React.useEffect(() => () => { if (timer.current) clearTimeout(timer.current) }, [])
  return <button type="button" className="dshrm-icon-btn dshrm-noprint" aria-label={label} title={label} onClick={async () => {
    try {
      await navigator.clipboard.writeText(value)
      setDone(true)
      if (timer.current) clearTimeout(timer.current)
      timer.current = setTimeout(() => setDone(false), 1600)
    } catch { setDone(false) }
  }}><Icon name={done ? 'check' : 'copy'} /><span>{done ? '已复制' : label}</span></button>
}
