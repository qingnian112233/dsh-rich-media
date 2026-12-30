import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { decodeDocument, FENCE_LANG } from '../shared/protocol.mjs'
import { NodeBoundary, NodeFallback, RenderContext } from './core'
import * as C from './content'
import { Spinner } from './content'
import * as D from './data'
import * as S from './status'
import * as CH from './charts'
import * as M from './media'
import * as K from './code'
import * as G from './diagrams'
import * as I from './interactive'

/** 第一版注册表先放基础内容；其他组件在各自模块完成后加进来。 */
export const REGISTRY: Record<string, React.ComponentType<any>> = {
  stack: C.Stack, grid: C.Grid, bento: C.Bento, columns: C.Columns, card: C.Card, section: C.Section, report: C.Report,
  heading: C.Heading, text: C.Text, divider: C.Divider, badge: C.Badge, callout: C.Callout,
  quote: C.Quote, summary: C.Summary, tabs: C.Tabs, accordion: C.Accordion, toc: C.Toc,
  footnotes: C.Footnotes, sources: C.Sources, citations: C.Sources, markdown: C.Markdown, progress: C.Progress,
  metric: D.Metric, metrics: D.Metrics, table: D.Table, pivot: D.Pivot, ranking: D.Ranking,
  financial: D.Financial, stats: D.Stats, compare: D.Compare,
  chart: CH.Chart,
  alert: S.Alert, notification: S.Notification, ring: S.Ring, loading: S.Loading, result: S.ResultPanel,
  error: S.ErrorPanel, tasks: S.Tasks, taskBoard: S.TaskBoard, board: S.TaskBoard, steps: S.Steps,
  timeline: S.Timeline, log: S.LogPanel, workflow: S.Workflow, dependencies: S.Workflow, graph: S.Graph,
  image: M.ImageNode, gallery: M.Gallery, imageCompare: M.ImageCompare, video: M.Video, audio: M.Audio, file: M.FileCard, html: M.HtmlPreview,
  code: K.CodeBlock, diff: K.DiffView, json: K.JsonView, yaml: K.YamlView, api: K.ApiView, terminal: K.TerminalView, fileTree: K.FileTree,
  mermaid: G.MermaidView, diagram: G.StructuredDiagram, math: G.MathView, calendar: G.CalendarView, countdown: G.Countdown, rating: G.Rating,
  actions: I.Actions, buttons: I.Actions, form: I.Form, chooser: I.Chooser, product: I.ProductCard, confirm: I.Confirm,
}

class EngineBoundary extends React.Component<any, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(error: unknown) {
    try { console.error('dsh-rich-media engine failed', error) } catch {}
  }
  render() {
    if (!this.state.failed) return this.props.children
    // children 是 DSH 自带的普通代码块。把原文还给宿主，最坏也不会丢消息。
    return <div className="dshrm-engine-fallback"><div className="dshrm-note-line">富媒体渲染不可用，已退回原始内容。</div>{this.props.fallback}</div>
  }
}

function Skeleton({ streaming, code }: { streaming: boolean; code?: string }) {
  return (
    <div className="dshrm-loading-card" role="status" aria-live="polite">
      <div className="dshrm-loading-row"><Spinner /><strong>{streaming ? '正在生成可视化…' : '正在整理内容…'}</strong></div>
      <div className="dshrm-skeleton-lines"><i /><i /><i /></div>
      {code && <details className="dshrm-stream-source"><summary>查看已接收的源码</summary><pre className="dshrm-pre">{String(code).slice(-12000)}</pre></details>}
    </div>
  )
}

function SourceFallback({ reason, code, children }: { reason?: string; code: string; children?: React.ReactNode }) {
  return (
    <div className="dshrm-source-fallback" role="note">
      <div className="dshrm-fallback-head"><span className="dshrm-badge is-warn">显示原文</span><span>{reason || '内容不符合 dsh-ui v1 协议'}</span></div>
      {children}
      {!children && <pre className="dshrm-pre">{code.slice(0, 20000)}</pre>}
    </div>
  )
}

/**
 * DSH 在一个围栏成长期间持续把已累积的 code 交给这里。
 * 我们只把「完整行/完整 JSON」变成界面；不完整时保留加载态或上一份可用文档。
 */
export function RichFence(props: any) {
  const { code = '', streaming = false, children, sessionId, useDocumentPortal } = props
  const Portal = typeof useDocumentPortal === 'function' ? useDocumentPortal() : undefined
  const decoded = useMemo(() => {
    try { return decodeDocument(String(code), Boolean(streaming)) } catch (error) {
      return { status: 'error', reason: error instanceof Error ? error.message : '解码失败' }
    }
  }, [code, streaming])
  const nonceRef = useRef(0)
  const submit = useCallback(async (nodeId: string, kind: string, value: unknown) => {
    if (!sessionId) return { ok: false, error: '当前没有可接收反馈的会话' }
    if (typeof props.execute !== 'function') return { ok: false, error: '反馈接口未就绪' }
    if (!decoded.doc?.id) return { ok: false, error: '文档标识缺失' }
    const nonce = `${Date.now().toString(36)}-${(++nonceRef.current).toString(36)}`
    const payload = { v: 1, doc: decoded.doc.id, node: nodeId, kind, value, nonce }
    try {
      const result = await props.execute(sessionId, payload)
      if (result && result.ok === true) return { ok: true }
      const message = result?.error?.message ?? result?.error?.text ?? result?.error ?? 'Host 拒绝了反馈'
      return { ok: false, error: typeof message === 'string' ? message : JSON.stringify(message) }
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error.message : '提交失败' }
    }
  }, [sessionId, decoded.doc?.id, props.execute])
  const dispatch = useCallback((node: any) => {
    if (!node || typeof node !== 'object' || Array.isArray(node)) return <NodeFallback node={{ type: 'invalid' }} reason="节点不是对象" />
    const Component = REGISTRY[node.type]
    if (!Component) return <NodeFallback node={node} reason="当前版本没有这个组件" />
    return <NodeBoundary key={node.id} node={node}><Component node={node} /></NodeBoundary>
  }, [])
  const ctx = useMemo(() => ({ docId: decoded.doc?.id ?? '', sessionId: sessionId ?? '', renderNode: dispatch, submit, Portal }), [decoded.doc?.id, sessionId, dispatch, submit, Portal])

  if (decoded.status === 'loading') return <Skeleton streaming code={code} />
  if (!decoded.doc?.root || decoded.status === 'error') return <SourceFallback reason={decoded.reason} code={String(code)}>{children}</SourceFallback>
  return (
    <RenderContext.Provider value={ctx}>
      <div className="dshrm-engine" data-doc-id={ctx.docId} data-streaming={streaming ? 'true' : 'false'} data-fence={FENCE_LANG}>
        {streaming && <div className="dshrm-live-indicator" role="status"><Spinner size={12} /><span>内容正在生成，已显示的部分可先阅读</span></div>}
        {dispatch(decoded.doc.root)}
      </div>
    </RenderContext.Provider>
  )
}

/** 给 DSH 注册的外层：引擎自身异常时退回宿主传入的普通代码块。 */
export function SafeRichFence(props: any) {
  return <EngineBoundary fallback={props.children}><RichFence {...props} /></EngineBoundary>
}
