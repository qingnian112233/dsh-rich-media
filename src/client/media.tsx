import React, { useEffect, useRef, useState } from 'react'
import { arr, cx, Icon, safeText, useRender } from './core'
import { safeUrl } from '../shared/protocol.mjs'

function mediaSrc(value: unknown, video = false) {
  const url = safeUrl(value, { media: true })
  if (!url) return undefined
  if (video && /^data:image\//i.test(url)) return undefined
  return url
}

function BadMedia({ label = '媒体地址不安全或缺失' }: { label?: string }) {
  return <div className="dshrm-media-missing" role="note"><Icon name="warn" /><span>{label}</span></div>
}

function Lightbox({ items, index, onClose, onIndex }: any) {
  const ctx = useRender()
  const Portal = ctx.Portal
  const item = items[index]
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') onIndex((index + 1) % items.length)
      if (e.key === 'ArrowLeft') onIndex((index - 1 + items.length) % items.length)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [index, items.length, onClose, onIndex])
  if (!item) return null
  const content = (
    <div className="dshrm-lightbox" role="dialog" aria-modal="true" aria-label={safeText(item.caption || item.alt, '图片预览')} onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}>
      <button type="button" className="dshrm-lightbox-close" onClick={onClose} aria-label="关闭预览"><Icon name="x" size={20} /></button>
      {items.length > 1 && <button type="button" className="dshrm-lightbox-nav is-prev" onClick={() => onIndex((index - 1 + items.length) % items.length)} aria-label="上一张">‹</button>}
      <figure><img src={item.src} alt={safeText(item.alt, '')} /><figcaption>{safeText(item.caption || item.alt)}{items.length > 1 && <span>{index + 1} / {items.length}</span>}</figcaption></figure>
      {items.length > 1 && <button type="button" className="dshrm-lightbox-nav is-next" onClick={() => onIndex((index + 1) % items.length)} aria-label="下一张">›</button>}
    </div>
  )
  return Portal ? <Portal>{content}</Portal> : content
}

export function ImageNode({ node }: any) {
  const src = mediaSrc(node.src)
  const [open, setOpen] = useState(false)
  if (!src) return <BadMedia label={safeText(node.alt, '图片地址不安全或缺失')} />
  return (
    <figure className={cx('dshrm-image', node.align && `align-${node.align}`)}>
      <img src={src} alt={safeText(node.alt, '')} loading="lazy" decoding="async" style={node.width ? { width: Math.min(100, Math.max(10, Number(node.width) || 100)) + '%' } : undefined} onClick={node.zoom === false ? undefined : () => setOpen(true)} className={node.zoom === false ? '' : 'is-zoomable'} />
      {node.caption && <figcaption>{safeText(node.caption)}</figcaption>}
      {open && <Lightbox items={[{ src, alt: safeText(node.alt), caption: safeText(node.caption) }]} index={0} onClose={() => setOpen(false)} onIndex={() => {}} />}
    </figure>
  )
}

export function Gallery({ node }: any) {
  const items = arr(node.items).filter(i => i && typeof i === 'object').map(i => ({ ...i, src: mediaSrc(i.src) })).filter(i => i.src)
  const [active, setActive] = useState<number | null>(null)
  if (!items.length) return <BadMedia label="画廊里没有安全可用的图片" />
  const cols = Math.max(1, Math.min(5, Number(node.columns) || 3))
  return (
    <figure className="dshrm-gallery">
      {node.title && <figcaption><h3>{safeText(node.title)}</h3></figcaption>}
      <div className="dshrm-gallery-grid" style={{ '--dshrm-gallery-cols': cols } as any}>{items.map((item, i) => <button type="button" key={i} onClick={() => setActive(i)} aria-label={`预览 ${safeText(item.alt || item.caption, `图片 ${i + 1}`)}`}><img src={item.src} alt={safeText(item.alt, '')} loading="lazy" decoding="async" />{item.tag && <span className="dshrm-gallery-tag">{safeText(item.tag)}</span>}{(item.caption || item.alt) && <span className="dshrm-gallery-cap">{safeText(item.caption || item.alt)}</span>}</button>)}</div>
      {active !== null && <Lightbox items={items} index={active} onClose={() => setActive(null)} onIndex={setActive} />}
    </figure>
  )
}

export function ImageCompare({ node }: any) {
  const beforeSrc = mediaSrc(node.before?.src), afterSrc = mediaSrc(node.after?.src)
  const [split, setSplit] = useState(50)
  if (!beforeSrc || !afterSrc) return <BadMedia label="对比图缺少安全可用的 before/after 图片" />
  return (
    <figure className="dshrm-image-compare">
      <div className="dshrm-compare-stage">
        <img src={afterSrc} alt={safeText(node.alt || node.after?.label, '对比后')} draggable={false} />
        <div className="dshrm-compare-before" style={{ width: `${split}%` }}><img src={beforeSrc} alt={safeText(node.before?.label, '对比前')} draggable={false} /></div>
        <div className="dshrm-compare-handle" style={{ left: `${split}%` }}><span>‹ ›</span></div>
        <span className="dshrm-compare-label is-before">{safeText(node.before?.label, '之前')}</span>
        <span className="dshrm-compare-label is-after">{safeText(node.after?.label, '之后')}</span>
        <input className="dshrm-compare-range" type="range" min="0" max="100" value={split} aria-label="拖动对比图片" onChange={e => setSplit(Number(e.target.value))} />
      </div>
      {node.caption && <figcaption>{safeText(node.caption)}</figcaption>}
    </figure>
  )
}

export function Video({ node }: any) {
  const src = mediaSrc(node.src, true), poster = mediaSrc(node.poster)
  if (!src) return <BadMedia label="视频地址不安全或缺失" />
  return <figure className="dshrm-video-card">{node.title && <h3>{safeText(node.title)}</h3>}<div className="dshrm-video-frame"><video controls preload="metadata" src={src} poster={poster} playsInline>当前环境不能直接播放该视频。</video></div>{(node.caption || node.poster) && <figcaption>{safeText(node.caption)}</figcaption>}</figure>
}

export function Audio({ node }: any) {
  const src = mediaSrc(node.src)
  if (!src) return <BadMedia label="音频地址不安全或缺失" />
  return <div className="dshrm-audio-card"><span className="dshrm-audio-art"><Icon name="play" size={20} /></span><div><strong>{safeText(node.title, '音频')}</strong>{node.artist && <small>{safeText(node.artist)}</small>}<audio controls preload="metadata" src={src}>当前环境不能直接播放该音频。</audio>{node.caption && <p>{safeText(node.caption)}</p>}</div></div>
}

export function FileCard({ node }: any) {
  const url = safeUrl(node.url)
  const name = safeText(node.name, '未命名文件')
  const ext = name.includes('.') ? name.split('.').pop()!.slice(0, 6).toUpperCase() : 'FILE'
  return (
    <div className="dshrm-file-card">
      <span className="dshrm-file-icon"><Icon name="file" size={21} /><small>{ext}</small></span>
      <div className="dshrm-file-main"><strong>{name}</strong><span>{[node.type && safeText(node.type), node.size && safeText(node.size)].filter(Boolean).join(' · ') || safeText(node.description, '文件')}</span>{node.description && node.size && <p>{safeText(node.description)}</p>}</div>
      {url ? <a className="dshrm-btn is-secondary" href={url} target="_blank" rel="noopener noreferrer"><Icon name="external" size={14} />打开</a> : <span className="dshrm-badge">仅展示</span>}
      {typeof node.preview === 'string' && node.preview && <pre className="dshrm-file-preview">{node.preview.slice(0, 12000)}</pre>}
    </div>
  )
}

/**
 * HTML 预览只给沙箱文档：没有 allow-scripts、allow-same-origin、allow-forms 或 allow-popups，
 * 再加禁止脚本/网络请求的 CSP。模型写的事件处理器和 <script> 都不会执行。
 */
export function HtmlPreview({ node }: any) {
  const html = safeText(node.html)
  const height = Math.max(160, Math.min(720, Number(node.height) || 300))
  const csp = "default-src 'none'; img-src data: blob:; style-src 'unsafe-inline'; font-src data:; media-src 'none'; script-src 'none'; form-action 'none'; base-uri 'none'"
  const doc = `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${csp}"><meta name="referrer" content="no-referrer"><style>html{color-scheme:light;font-family:system-ui,sans-serif}body{margin:14px;line-height:1.5}</style></head><body>${html}</body></html>`
  if (!html) return <div className="dshrm-media-missing"><Icon name="warn" /><span>HTML 预览为空</span></div>
  return (
    <figure className="dshrm-html-preview">
      {(node.title || node.caption) && <figcaption><strong>{safeText(node.title, 'HTML 预览')}</strong>{node.caption && <span>{safeText(node.caption)}</span>}</figcaption>}
      <iframe title={safeText(node.title, 'HTML 安全预览')} sandbox="" referrerPolicy="no-referrer" srcDoc={doc} style={{ height }} />
      <small className="dshrm-html-note">沙箱预览：脚本、表单与外链资源已禁用。</small>
    </figure>
  )
}
