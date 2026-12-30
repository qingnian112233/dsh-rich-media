import React, { useMemo, useRef, useState } from 'react'
import { arr, clamp01, cx, gapClass, Icon, NodeChildren, safeText, tone, useRender } from './core'
import { safeUrl } from '../shared/protocol.mjs'

const GAP_STYLE: Record<string, string> = { sm: '8px', md: '16px', lg: '24px' }

export function Stack({ node }: any) {
  return <div className={cx('dshrm-stack', gapClass(node.gap))}><NodeChildren nodes={node.children} /></div>
}

export function Grid({ node }: any) {
  const cols = Math.max(1, Math.min(4, Number(node.cols) || 2))
  return <div className="dshrm-grid" style={{ '--dshrm-cols': cols } as any}><NodeChildren nodes={node.children} /></div>
}

/**
 * 非对称 Bento 布局：让一个核心指标或图表占据 2×2 的主位，其余内容围绕它排布。
 * 子节点用 bentoSpan 声明 wide / tall / hero / full；窄屏自动退回单列或双列。
 */
export function Bento({ node }: any) {
  const ctx = useRender()
  const cols = Math.max(2, Math.min(4, Number(node.cols) || 4))
  return (
    <div className={cx('dshrm-bento', gapClass(node.gap))} style={{ '--dshrm-bento-cols': cols }} data-bento-cols={cols}>
      {arr(node.children).map((child: any, i: number) => {
        const raw = child && typeof child === 'object' ? child.bentoSpan : undefined
        const span = raw === 'wide' || raw === '2x1' ? 'wide' : raw === 'tall' || raw === '1x2' ? 'tall' : raw === 'hero' || raw === '2x2' ? 'hero' : raw === 'full' ? 'full' : 'single'
        return <div key={child?.id ?? i} className={cx('dshrm-bento-cell', `is-${span}`)}>{ctx.renderNode(child)}</div>
      })}
    </div>
  )
}

export function Columns({ node }: any) {
  return <div className="dshrm-columns"><NodeChildren nodes={node.children} /></div>
}

export function Card({ node }: any) {
  return (
    <section className={cx('dshrm-card', node.tone && `is-${tone(node.tone)}`)}>
      {(node.title || node.subtitle) && <header className="dshrm-card-head"><h3>{safeText(node.title)}</h3>{node.subtitle && <p>{safeText(node.subtitle)}</p>}</header>}
      <div className="dshrm-card-body"><NodeChildren nodes={node.children} /></div>
    </section>
  )
}

export function Section({ node }: any) {
  const [open, setOpen] = useState(node.open !== false)
  const hasContent = Array.isArray(node.children) && node.children.length > 0
  if (node.collapsible) {
    return (
      <section className="dshrm-section is-collapsible">
        <button type="button" className="dshrm-disclosure" aria-expanded={open} onClick={() => setOpen(v => !v)}>
          <span>{safeText(node.title)}</span><span className={cx('dshrm-chevron', open && 'is-open')}><Icon name="chevron" /></span>
        </button>
        {node.subtitle && open && <p className="dshrm-subtitle">{safeText(node.subtitle)}</p>}
        {open && <div className="dshrm-section-body"><NodeChildren nodes={node.children} /></div>}
      </section>
    )
  }
  return (
    <section className="dshrm-section">
      {node.title && <h3 className="dshrm-section-title">{safeText(node.title)}</h3>}
      {node.subtitle && <p className="dshrm-subtitle">{safeText(node.subtitle)}</p>}
      {hasContent && <div className="dshrm-section-body"><NodeChildren nodes={node.children} /></div>}
    </section>
  )
}

export function Report({ node }: any) {
  const ctx = useRender()
  return (
    <article className="dshrm-report" aria-label={safeText(node.title, '富媒体报告')}>
      <header className="dshrm-report-head">
        <div className="dshrm-kicker"><Icon name="chart" /> RICH REPORT</div>
        <h2>{safeText(node.title)}</h2>
        {node.subtitle && <p className="dshrm-report-sub">{safeText(node.subtitle)}</p>}
        {(node.meta || ctx.sessionId) && <div className="dshrm-meta">{safeText(node.meta) || `会话 ${String(ctx.sessionId).slice(0, 8)}`}</div>}
      </header>
      <div className="dshrm-report-body"><NodeChildren nodes={node.children} /></div>
    </article>
  )
}

export function Heading({ node }: any) {
  const level = Math.max(1, Math.min(5, Number(node.level) || 3))
  const Tag = `h${level}` as any
  return <Tag className={`dshrm-heading is-l${level}`}>{safeText(node.text)}</Tag>
}

export function Text({ node }: any) {
  return <p className={cx('dshrm-text', node.tone && `is-${tone(node.tone)}`, node.size === 'sm' && 'is-sm', node.size === 'lg' && 'is-lg')}>{safeText(node.text)}</p>
}

export function Divider() { return <hr className="dshrm-divider" /> }

export function Badge({ node }: any) {
  return <span className={cx('dshrm-badge', `is-${tone(node.tone, 'neutral')}`)}>{safeText(node.text)}</span>
}

const CALLOUT_ICON: Record<string, string> = { success: 'check', danger: 'x', warn: 'warn', info: 'info', tip: 'info', accent: 'info' }
export function Callout({ node }: any) {
  const t = tone(node.tone, 'info')
  const items = arr(node.items)
  return (
    <aside className={cx('dshrm-callout', `is-${t}`)} role={t === 'danger' || t === 'warn' ? 'alert' : 'note'}>
      <span className="dshrm-callout-icon"><Icon name={CALLOUT_ICON[t] ?? 'info'} /></span>
      <div className="dshrm-callout-body">
        {node.title && <strong>{safeText(node.title)}</strong>}
        {node.text && <p>{safeText(node.text)}</p>}
        {items.length > 0 && <ul>{items.map((item, i) => <li key={i}>{renderInline(item)}</li>)}</ul>}
        <NodeChildren nodes={node.children} />
      </div>
    </aside>
  )
}

export function Quote({ node }: any) {
  return <blockquote className="dshrm-quote">{node.text && <p>“{safeText(node.text)}”</p>}{node.source && <footer>— {safeText(node.source)}</footer>}</blockquote>
}

export function Summary({ node }: any) {
  const items = arr(node.items)
  return (
    <div className="dshrm-summary">
      {node.title && <div className="dshrm-summary-title">{safeText(node.title)}</div>}
      <ul>{items.map((item, i) => typeof item === 'object' && item ? <li key={i}><span>{safeText(item.label)}</span><strong>{safeText(item.value)}</strong></li> : <li key={i}><span>{safeText(item)}</span></li>)}</ul>
    </div>
  )
}

export function Tabs({ node }: any) {
  const items = arr(node.items).filter(item => item && typeof item === 'object')
  const [active, setActive] = useState(0)
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])
  const uid = `dshrm-tabs-${React.useId().replace(/[^A-Za-z0-9_-]/g, '')}`
  const index = Math.min(active, Math.max(0, items.length - 1))
  const current = items[index]
  if (!current) return null
  // WAI-ARIA 标签页：只有选中项在 Tab 顺序里，方向键移动选择并同步焦点，Home/End 到两端。
  const move = (from: number, key: string) => {
    let next = from
    if (key === 'ArrowRight' || key === 'ArrowDown') next = (from + 1) % items.length
    else if (key === 'ArrowLeft' || key === 'ArrowUp') next = (from - 1 + items.length) % items.length
    else if (key === 'Home') next = 0
    else if (key === 'End') next = items.length - 1
    else return false
    setActive(next)
    tabRefs.current[next]?.focus()
    tabRefs.current[next]?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
    return true
  }
  return (
    <div className="dshrm-tabs">
      <div className="dshrm-tabbar" role="tablist" aria-label={safeText(node.title, '标签页')} onKeyDown={e => {
        const i = tabRefs.current.indexOf(e.target as HTMLButtonElement)
        if (i >= 0 && move(i, e.key)) e.preventDefault()
      }}>
        {items.map((item, i) => <button key={i} ref={el => { tabRefs.current[i] = el }} type="button" role="tab" id={`${uid}-tab-${i}`} tabIndex={i === index ? 0 : -1} aria-selected={i === index} className={cx(i === index && 'is-active')} onClick={() => { setActive(i); tabRefs.current[i]?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }) }}>{safeText(item.label, `标签 ${i + 1}`)}</button>)}
      </div>
      <div className="dshrm-tabpanel" role="tabpanel" id={`${uid}-panel-${index}`} tabIndex={0} aria-labelledby={`${uid}-tab-${index}`}>
        {current.content !== undefined && <p>{safeText(current.content)}</p>}
        <NodeChildren nodes={current.children} />
      </div>
    </div>
  )
}

export function Accordion({ node }: any) {
  const items = arr(node.items).filter(item => item && typeof item === 'object')
  return (
    <div className="dshrm-accordion">
      {items.map((item, i) => (
        <details key={i} open={i === Number(node.open ?? 0)}>
          <summary><span>{safeText(item.title, `项目 ${i + 1}`)}</span><span className="dshrm-chevron"><Icon name="chevron" /></span></summary>
          <div className="dshrm-accordion-body">{item.text !== undefined && <p>{safeText(item.text)}</p>}<NodeChildren nodes={item.children} /></div>
        </details>
      ))}
    </div>
  )
}

export function Toc({ node }: any) {
  return <nav className="dshrm-toc" aria-label={safeText(node.title, '目录')}>{node.title && <strong>{safeText(node.title)}</strong>}<ol>{arr(node.items).map((item, i) => {
    const href = typeof item?.href === 'string' && /^#[A-Za-z][\w:.-]*$/.test(item.href) ? item.href : undefined
    return <li key={i}>{href ? <a href={href}>{safeText(item.label)}</a> : <span>{safeText(item?.label ?? item)}</span>}</li>
  })}</ol></nav>
}

export function Footnotes({ node }: any) {
  return <ol className="dshrm-footnotes">{arr(node.items).map((item, i) => <li key={i} id={item?.id ? `fn-${safeText(item.id)}` : undefined}>{renderInline(item?.text ?? item)}</li>)}</ol>
}

/**
 * 可核验的来源卡。链接只接受安全的 HTTP(S) 地址；正文和摘要始终以 React 文本显示。
 * 没有真实来源就不渲染伪引用——页脚也提醒读者打开原文核对，降低对 AI 摘要的盲信。
 */
export function Sources({ node }: any) {
  const items = arr(node.items).filter(item => item && typeof item === 'object').slice(0, 30)
  if (!items.length) return <div className="dshrm-empty">暂无可列出的来源</div>
  return (
    <section className="dshrm-sources" aria-label={safeText(node.title, '参考来源')}>
      <header className="dshrm-sources-head"><span className="dshrm-sources-icon"><Icon name="doc" size={15} /></span><strong>{safeText(node.title, '参考来源')}</strong><span className="dshrm-badge">{items.length} 条</span></header>
      <ol className="dshrm-sources-list">
        {items.map((item, i) => {
          const url = safeUrl(item.url)
          let domain = ''
          try { if (url) domain = new URL(url).hostname.replace(/^www\./, '') } catch {}
          const title = safeText(item.title, domain || `来源 ${i + 1}`)
          return (
            <li key={i} className="dshrm-source">
              <span className="dshrm-source-no" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
              <div className="dshrm-source-main">
                <div className="dshrm-source-title">
                  {url ? <a href={url} target="_blank" rel="noopener noreferrer">{title}<span aria-hidden="true"> ↗</span></a> : <span>{title}</span>}
                  {item.tag && <span className="dshrm-badge is-info">{safeText(item.tag)}</span>}
                </div>
                {(item.publisher || item.date || domain) && <div className="dshrm-source-meta">{[safeText(item.publisher), safeText(item.date), domain].filter(Boolean).join(' · ')}</div>}
                {item.snippet && <p className="dshrm-source-snippet">{safeText(item.snippet)}</p>}
              </div>
            </li>
          )
        })}
      </ol>
      <footer className="dshrm-sources-foot">{safeText(node.note, '来源由回复作者提供，请打开原文核对。')}</footer>
    </section>
  )
}

/** 只解析够用的行内 Markdown，输出 React 文本节点；不把任何输入变成原始 HTML。 */
export function renderInline(input: unknown): React.ReactNode {
  const value = safeText(input)
  const nodes: React.ReactNode[] = []
  const pattern = /(\*\*[^*]+\*\*|\*[^*\n]+\*|`[^`\n]+`|\[[^\]\n]+\]\((?:https?:\/\/)[^)\s]+\))/g
  let last = 0
  let match: RegExpExecArray | null
  let key = 0
  while ((match = pattern.exec(value))) {
    if (match.index > last) nodes.push(value.slice(last, match.index))
    const token = match[0]
    if (token.startsWith('**')) nodes.push(<strong key={key++}>{token.slice(2, -2)}</strong>)
    else if (token.startsWith('`')) nodes.push(<code key={key++}>{token.slice(1, -1)}</code>)
    else if (token.startsWith('*')) nodes.push(<em key={key++}>{token.slice(1, -1)}</em>)
    else {
      const m = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token)
      const url = m ? safeUrl(m[2]) : undefined
      nodes.push(url ? <a key={key++} href={url} target="_blank" rel="noopener noreferrer">{m![1]}</a> : token)
    }
    last = match.index + token.length
  }
  if (last < value.length) nodes.push(value.slice(last))
  return nodes.length ? nodes : value
}

/** 受限 Markdown：标题、段落、列表、引用、围栏代码与基础行内格式；HTML 只当普通文字。 */
export function MarkdownView({ text }: { text: string }) {
  const blocks = useMemo(() => {
    const lines = String(text ?? '').replace(/\r\n/g, '\n').split('\n')
    const out: React.ReactNode[] = []
    let i = 0
    let key = 0
    while (i < lines.length) {
      const line = lines[i]
      if (!line.trim()) { i++; continue }
      if (/^```/.test(line)) {
        const lang = line.slice(3).trim()
        i++
        const buf: string[] = []
        while (i < lines.length && !/^```/.test(lines[i])) buf.push(lines[i++])
        i++
        out.push(<pre key={key++} className="dshrm-pre" data-lang={lang}>{buf.join('\n')}</pre>)
        continue
      }
      const heading = /^(#{1,4})\s+(.+)$/.exec(line)
      if (heading) {
        const level = heading[1].length + 1
        const Tag = `h${Math.min(6, level)}` as any
        out.push(<Tag key={key++} className="dshrm-md-heading">{renderInline(heading[2])}</Tag>)
        i++
        continue
      }
      if (/^>\s?/.test(line)) {
        const buf: string[] = []
        while (i < lines.length && /^>\s?/.test(lines[i])) buf.push(lines[i++].replace(/^>\s?/, ''))
        out.push(<blockquote key={key++} className="dshrm-md-quote">{renderInline(buf.join(' '))}</blockquote>)
        continue
      }
      if (/^\s*[-*+]\s+/.test(line) || /^\s*\d+[.)]\s+/.test(line)) {
        const ordered = /^\s*\d+[.)]\s+/.test(line)
        const items: React.ReactNode[] = []
        const re = ordered ? /^\s*\d+[.)]\s+(.*)$/ : /^\s*[-*+]\s+(.*)$/
        while (i < lines.length) {
          const m = re.exec(lines[i])
          if (!m) break
          items.push(<li key={items.length}>{renderInline(m[1])}</li>)
          i++
        }
        const Tag = ordered ? 'ol' : 'ul'
        out.push(React.createElement(Tag, { key: key++ }, items))
        continue
      }
      const buf: string[] = [line]
      i++
      while (i < lines.length && lines[i].trim() && !/^(#{1,4})\s|^```|^>|^\s*[-*+]\s|^\s*\d+[.)]\s/.test(lines[i])) buf.push(lines[i++])
      out.push(<p key={key++}>{renderInline(buf.join(' '))}</p>)
    }
    return out
  }, [text])
  return <div className="dshrm-markdown">{blocks}</div>
}

export function Markdown({ node }: any) {
  return <MarkdownView text={safeText(node.text)} />
}

export function Progress({ node }: any) {
  const indeterminate = node.indeterminate === true || node.value === undefined || node.value === null
  const value = clamp01((Number(node.value) || 0) / 100)
  return (
    <div className={cx('dshrm-progress', indeterminate && 'is-indeterminate')} role="progressbar" aria-label={safeText(node.label, '进度')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={indeterminate ? undefined : Math.round(value * 100)}>
      {(node.label || !indeterminate) && <div className="dshrm-progress-head"><span>{safeText(node.label)}</span><strong>{indeterminate ? '进行中' : `${Math.round(value * 100)}%`}</strong></div>}
      <div className="dshrm-progress-track"><div className={cx('dshrm-progress-bar', `is-${tone(node.tone, 'accent')}`)} style={{ width: indeterminate ? '38%' : `${value * 100}%` }} /></div>
      {node.hint && <div className="dshrm-progress-hint">{safeText(node.hint)}</div>}
    </div>
  )
}

export function Spinner({ size = 18 }: { size?: number }) {
  return <span className="dshrm-spinner" style={{ width: size, height: size }} aria-hidden="true" />
}
