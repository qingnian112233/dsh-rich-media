import React, { useEffect, useMemo, useRef, useState } from 'react'
import { arr, clamp01, cx, Icon, nodeKey, safeText, tone, useRender } from './core'
import { Spinner } from './content'
import { safeUrl } from '../shared/protocol.mjs'

function btnClass(kind: unknown, fallback = 'secondary') {
  const k = typeof kind === 'string' && ['primary', 'secondary', 'ghost', 'danger'].includes(kind) ? kind : fallback
  return `dshrm-btn is-${k}`
}

function Receipt({ result }: { result: { ok: boolean; error?: string } | null }) {
  if (!result) return null
  return <span className={cx('dshrm-receipt', result.ok ? 'is-ok' : 'is-error')} role="status">{result.ok ? <><Icon name="check" size={13} />已反馈给助手</> : <><Icon name="x" size={13} />{result.error || '提交失败'}</>}</span>
}

function Modal({ title, tone: t = 'info', children, footer, onClose }: any) {
  const { Portal } = useRender()
  const ref = useRef<HTMLDialogElement>(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  const titleId = `dshrm-modal-title-${React.useId().replace(/[^A-Za-z0-9_-]/g, '')}`
  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    // 原生 showModal 把页面其余部分变 inert、放进 top layer，并负责焦点限制、Esc 与归还焦点。
    if (!dialog.open) dialog.showModal()
    let pressedOutside = false
    const outside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect()
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom
    }
    const onDown = (e: PointerEvent) => { pressedOutside = outside(e) }
    const onUp = (e: PointerEvent) => { if (pressedOutside && outside(e)) closeRef.current?.(); pressedOutside = false }
    const onCancel = (e: Event) => { e.preventDefault(); closeRef.current?.() }
    dialog.addEventListener('pointerdown', onDown)
    dialog.addEventListener('pointerup', onUp)
    dialog.addEventListener('cancel', onCancel)
    return () => {
      dialog.removeEventListener('pointerdown', onDown)
      dialog.removeEventListener('pointerup', onUp)
      dialog.removeEventListener('cancel', onCancel)
      if (dialog.open) dialog.close()
    }
  }, [])
  const content = (
    <dialog ref={ref} className={cx('dshrm-modal', `is-${t}`)} aria-labelledby={titleId}>
      <div className="dshrm-modal-head"><span className="dshrm-modal-icon"><Icon name={t === 'danger' ? 'warn' : t === 'success' ? 'check' : 'info'} /></span><h3 id={titleId}>{safeText(title, '请确认')}</h3></div>
      <div className="dshrm-modal-body">{children}</div>
      {footer && <div className="dshrm-modal-foot">{footer}</div>}
    </dialog>
  )
  return Portal ? <Portal>{content}</Portal> : content
}

/** 提交型按钮。confirm 文本存在或 kind=danger 时先二次确认；只提交用户意向，不执行工具。 */
export function Actions({ node }: any) {
  const { submit } = useRender()
  const buttons = arr(node.buttons).filter(b => b && typeof b === 'object' && b.label && !b.disabled)
  const [pending, setPending] = useState('')
  const [confirm, setConfirm] = useState<any>(null)
  const [receipt, setReceipt] = useState<{ ok: boolean; error?: string } | null>(null)
  const nodeId = nodeKey(node, 'actions')
  const send = async (button: any, index: number) => {
    setConfirm(null); setPending(String(index)); setReceipt(null)
    const res = await submit(`${nodeId}-b${index + 1}`.slice(0, 79), 'action', { action: safeText(button.action || node.on, 'action'), label: safeText(button.label), value: button.value ?? safeText(button.label) })
    setPending(''); setReceipt(res)
  }
  if (!buttons.length) return null
  return (
    <div className={cx('dshrm-action-row', node.align && `align-${node.align}`)}>
      {buttons.map((b: any, i: number) => <button key={i} type="button" className={btnClass(b.kind, 'secondary')} disabled={Boolean(pending) || Boolean(receipt?.ok)} onClick={() => {
        if (b.confirm || b.kind === 'danger') setConfirm({ button: b, index: i }); else void send(b, i)
      }}>{pending === String(i) ? <Spinner size={12} /> : null}{safeText(b.label)}</button>)}
      {receipt && <Receipt result={receipt} />}
      {confirm && <Modal title="确认这个操作？" tone={confirm.button.kind === 'danger' ? 'danger' : 'info'} onClose={() => setConfirm(null)} footer={<><button type="button" autoFocus className="dshrm-btn is-ghost" onClick={() => setConfirm(null)}>取消</button><button type="button" className={btnClass(confirm.button.kind, 'primary')} onClick={() => void send(confirm.button, confirm.index)}>{safeText(confirm.button.label, '确认')}</button></>}><p>{safeText(confirm.button.confirm || '确认后会把你的选择反馈给助手。')}</p><p className="dshrm-modal-note">这里只表达你的选择，不会直接执行命令或批准权限。</p></Modal>}
    </div>
  )
}

export function Confirm({ node }: any) {
  const { submit } = useRender()
  const [open, setOpen] = useState(false), [busy, setBusy] = useState(false), [receipt, setReceipt] = useState<{ ok: boolean; error?: string } | null>(null)
  const t = tone(node.tone, 'info')
  return (
    <div className={cx('dshrm-confirm-card', `is-${t}`)}>
      <div className="dshrm-modal-head"><span className="dshrm-modal-icon"><Icon name={t === 'danger' ? 'warn' : 'info'} /></span><h3>{safeText(node.title, '请确认')}</h3></div>
      <p>{safeText(node.text)}</p>
      <div className="dshrm-action-row"><button type="button" className={btnClass(t === 'danger' ? 'danger' : 'primary', 'primary')} disabled={busy || Boolean(receipt?.ok)} onClick={() => setOpen(true)}>{safeText(node.confirmLabel, '确认')}</button>{receipt && <Receipt result={receipt} />}</div>
      {open && <Modal title={safeText(node.title, '请确认')} tone={t} onClose={() => setOpen(false)} footer={<><button type="button" autoFocus className="dshrm-btn is-ghost" onClick={() => setOpen(false)}>{safeText(node.cancelLabel, '取消')}</button><button type="button" className={btnClass(t === 'danger' ? 'danger' : 'primary', 'primary')} onClick={async () => { setBusy(true); const res = await submit(nodeKey(node, 'confirm'), 'confirm', { confirmed: true, value: node.confirmValue ?? true }); setBusy(false); setReceipt(res); setOpen(false) }}>{busy ? <Spinner size={12} /> : null}{safeText(node.confirmLabel, '确认')}</button></>}><p>{safeText(node.text)}</p><p className="dshrm-modal-note">这里只表达你的选择，不会直接执行命令或批准权限。</p></Modal>}
    </div>
  )
}

function optionsOf(value: unknown) {
  return arr(value).map((o, i) => typeof o === 'object' && o ? { label: safeText(o.label ?? o.value, `选项 ${i + 1}`), value: o.value ?? o.label ?? String(i) } : { label: safeText(o, `选项 ${i + 1}`), value: o })
}

function TagsInput({ id, value, onChange, placeholder, describedBy, invalid, required }: any) {
  const list = arr<string>(value)
  const [draft, setDraft] = useState('')
  const add = () => { const v = draft.trim().replace(/,$/, ''); if (v && !list.includes(v) && list.length < 30) onChange([...list, v]); setDraft('') }
  return <div className="dshrm-tags">{list.map(tag => <span key={tag} className="dshrm-tag">{tag}<button type="button" onClick={() => onChange(list.filter(x => x !== tag))} aria-label={`移除 ${tag}`}>×</button></span>)}<input id={id} value={draft} placeholder={safeText(placeholder, '输入后按回车')} aria-describedby={describedBy} aria-invalid={invalid || undefined} required={required || undefined} onChange={e => setDraft(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add() } else if (e.key === 'Backspace' && !draft && list.length) onChange(list.slice(0, -1)) }} onBlur={add} /></div>
}

function Field({ field, value, onChange, describedBy, invalid }: any) {
  const id = `dshrm-f-${safeText(field.id)}`
  const opts = optionsOf(field.options)
  const autocomplete = typeof field.autocomplete === 'string' && /^(off|on|name|given-name|family-name|email|tel|organization|street-address|postal-code|country)$/.test(field.autocomplete) ? field.autocomplete : undefined
  const common = { name: field.id, 'aria-label': safeText(field.label, field.id), 'aria-describedby': describedBy, 'aria-invalid': invalid || undefined, required: field.required || undefined, autoComplete: autocomplete }
  if (field.type === 'textarea') return <textarea {...common} id={id} rows={Math.max(2, Math.min(8, Number(field.rows) || 3))} maxLength={Math.min(8000, Number(field.maxLength) || 4000)} placeholder={safeText(field.placeholder)} value={safeText(value)} onChange={e => onChange(e.target.value)} />
  if (field.type === 'select') return <select {...common} id={id} value={safeText(value)} onChange={e => onChange(e.target.value)}>{field.placeholder && <option value="">{safeText(field.placeholder)}</option>}{opts.map((o, i) => <option key={i} value={String(o.value)}>{o.label}</option>)}</select>
  if (field.type === 'radio') return <div className="dshrm-choices" role="radiogroup" aria-label={safeText(field.label, field.id)} aria-describedby={describedBy} aria-invalid={invalid || undefined}>{opts.map((o, i) => <label key={i} className={cx('dshrm-choice', value === o.value && 'is-checked')}><input id={`${id}-${i}`} name={field.id} type="radio" checked={value === o.value} required={field.required || undefined} onChange={() => onChange(o.value)} /><span>{o.label}</span></label>)}</div>
  if (field.type === 'checkbox') return <div className="dshrm-choices" role="group" aria-label={safeText(field.label, field.id)} aria-describedby={describedBy}>{opts.map((o, i) => { const list = arr(value); return <label key={i} className={cx('dshrm-choice', list.includes(o.value) && 'is-checked')}><input id={`${id}-${i}`} type="checkbox" checked={list.includes(o.value)} onChange={e => onChange(e.target.checked ? [...list, o.value] : list.filter(v => v !== o.value))} /><span>{o.label}</span></label> })}</div>
  if (field.type === 'switch') return <label className="dshrm-switch"><input {...common} id={id} type="checkbox" role="switch" checked={value === true} onChange={e => onChange(e.target.checked)} /><span className="dshrm-switch-track"><i /></span><em>{value === true ? '已开启' : '未开启'}</em></label>
  if (field.type === 'slider') { const min = Number.isFinite(Number(field.min)) ? Number(field.min) : 0, max = Number.isFinite(Number(field.max)) ? Number(field.max) : 100, step = Number(field.step) > 0 ? Number(field.step) : 1; return <div className="dshrm-slider"><input {...common} id={id} type="range" min={min} max={max} step={step} value={Number(value ?? min)} onChange={e => onChange(Number(e.target.value))} /><output>{safeText(value ?? min)}{safeText(field.unit)}</output></div> }
  if (field.type === 'date') return <input {...common} id={id} type="date" value={safeText(value)} min={safeText(field.min) || undefined} max={safeText(field.max) || undefined} onChange={e => onChange(e.target.value)} />
  if (field.type === 'tags') return <TagsInput id={id} value={value} onChange={onChange} placeholder={field.placeholder} describedBy={describedBy} invalid={invalid} required={field.required} />
  return <input {...common} id={id} type="text" maxLength={Math.min(4000, Number(field.maxLength) || 300)} placeholder={safeText(field.placeholder)} value={safeText(value)} onChange={e => onChange(e.target.value)} />
}

function initialValues(node: any) {
  const out: Record<string, any> = { ...(node.values && typeof node.values === 'object' ? node.values : {}) }
  for (const field of arr(node.fields)) {
    if (!field || typeof field !== 'object' || !field.id) continue
    if (out[field.id] === undefined) out[field.id] = field.default !== undefined ? field.default : field.type === 'checkbox' || field.type === 'tags' ? [] : field.type === 'switch' ? false : field.type === 'slider' ? (Number(field.min) || 0) : ''
  }
  return out
}

/** 声明式表单：字段类型固定，校验在本地做；提交值交给 Host 作为普通用户反馈。 */
export function Form({ node }: any) {
  const fields = arr(node.fields).filter((f: any) => f && typeof f === 'object' && f.id)
  const { submit } = useRender()
  const initial = useMemo(() => initialValues(node), [node])
  const [values, setValues] = useState<Record<string, any>>(initial)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const [receipt, setReceipt] = useState<{ ok: boolean; error?: string } | null>(null)
  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (busy || receipt?.ok) return
    const nextErrors: Record<string, string> = {}
    for (const f of fields) {
      const v = values[f.id]
      if (f.required && (v === '' || v === undefined || v === null || (Array.isArray(v) && v.length === 0) || (f.type === 'switch' && v !== true))) nextErrors[f.id] = `${safeText(f.label, f.id)} 为必填项`
    }
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return
    setBusy(true); setReceipt(null)
    const res = await submit(nodeKey(node, 'form'), 'form', { action: safeText(node.submitValue, 'submit'), values })
    setBusy(false); setReceipt(res)
  }
  if (!fields.length) return <div className="dshrm-empty">表单没有字段</div>
  return (
    <form className={cx('dshrm-form', node.columns === 2 && 'is-two-cols')} onSubmit={onSubmit} noValidate>
      {(node.title || node.description) && <div className="dshrm-form-head">{node.title && <h3>{safeText(node.title)}</h3>}{node.description && <p>{safeText(node.description)}</p>}</div>}
      <div className="dshrm-fields">{fields.map((f: any) => (
        <div key={f.id} className={cx('dshrm-field', f.type === 'textarea' && 'is-wide', errors[f.id] && 'has-error')}>
          {f.type !== 'switch' && <label htmlFor={`dshrm-f-${f.id}`}>{safeText(f.label, f.id)}{f.required && <i aria-hidden="true"> *</i>}</label>}
          <Field field={f} value={values[f.id]} invalid={Boolean(errors[f.id])} describedBy={[f.hint ? `dshrm-hint-${f.id}` : '', errors[f.id] ? `dshrm-err-${f.id}` : ''].filter(Boolean).join(' ') || undefined} onChange={(v: any) => { setValues(prev => ({ ...prev, [f.id]: v })); if (receipt?.ok) setReceipt(null); setErrors(prev => { if (!prev[f.id]) return prev; const next = { ...prev }; delete next[f.id]; return next }) }} />
          {f.hint && <small id={`dshrm-hint-${f.id}`}>{safeText(f.hint)}</small>}
          {errors[f.id] && <small className="dshrm-field-error" id={`dshrm-err-${f.id}`} role="alert">{errors[f.id]}</small>}
        </div>
      ))}</div>
      {(node.note || receipt) && <div className="dshrm-form-foot"><span>{node.note && <small>{safeText(node.note)}</small>}<Receipt result={receipt} /></span></div>}
      <div className="dshrm-action-row"><button type="submit" className="dshrm-btn is-primary" disabled={busy || Boolean(receipt?.ok)}>{busy ? <Spinner size={12} /> : null}{safeText(node.submitLabel, '提交')}</button>{node.resetable && <button type="button" className="dshrm-btn is-ghost" disabled={busy} onClick={() => { setValues(initial); setErrors({}); setReceipt(null) }}>重置</button>}</div>
    </form>
  )
}

export function Chooser({ node }: any) {
  const options = arr(node.options).filter(o => o && typeof o === 'object' && o.id).slice(0, 12)
  const { submit } = useRender()
  const [selected, setSelected] = useState('')
  const [comment, setComment] = useState('')
  const [busy, setBusy] = useState(false)
  const [receipt, setReceipt] = useState<{ ok: boolean; error?: string } | null>(null)
  if (!options.length) return <div className="dshrm-empty">没有可选方案</div>
  return (
    <div className="dshrm-chooser">
      {(node.title || node.description) && <div className="dshrm-form-head">{node.title && <h3>{safeText(node.title)}</h3>}{node.description && <p>{safeText(node.description)}</p>}</div>}
      <div className="dshrm-chooser-grid" role="radiogroup" aria-label={safeText(node.title, '方案选择')}>{options.map((o: any) => <button type="button" role="radio" aria-checked={selected === o.id} disabled={busy || Boolean(receipt?.ok)} key={o.id} className={cx('dshrm-option-card', selected === o.id && 'is-selected', o.recommended && 'is-recommended')} onClick={() => { setSelected(o.id); if (receipt?.ok) setReceipt(null) }}>
        <span className="dshrm-option-radio">{selected === o.id && <i />}</span>
        <div className="dshrm-option-head"><strong>{safeText(o.label, o.id)}</strong>{o.recommended && <span className="dshrm-badge is-success">推荐</span>}{o.tag && <span className="dshrm-badge is-accent">{safeText(o.tag)}</span>}</div>
        {o.description && <p>{safeText(o.description)}</p>}
        {arr(o.features).length > 0 && <ul>{arr(o.features).map((f: any, i: number) => <li key={i}><Icon name="check" size={13} />{safeText(f)}</li>)}</ul>}
      </button>)}</div>
      {node.allowComment && <div className="dshrm-field"><label htmlFor="dshrm-chooser-comment">{safeText(node.commentLabel, '补充说明（可选）')}</label><textarea id="dshrm-chooser-comment" rows={2} maxLength={1500} value={comment} disabled={busy || Boolean(receipt?.ok)} onChange={e => setComment(e.target.value)} /></div>}
      <div className="dshrm-action-row"><button type="button" className="dshrm-btn is-primary" disabled={!selected || busy || Boolean(receipt?.ok)} onClick={async () => { setBusy(true); setReceipt(null); const res = await submit(nodeKey(node, 'chooser'), 'chooser', { id: selected, ...(comment.trim() ? { comment: comment.trim() } : {}) }); setBusy(false); setReceipt(res) }}>{busy ? <Spinner size={12} /> : null}{safeText(node.submitLabel, '提交选择')}</button><Receipt result={receipt} /></div>
      <p className="dshrm-form-disclaimer">提交后，这个选择会作为你的反馈发回当前助手。</p>
    </div>
  )
}

export function ProductCard({ node }: any) {
  const { submit } = useRender()
  const [busy, setBusy] = useState(false), [receipt, setReceipt] = useState<{ ok: boolean; error?: string } | null>(null)
  const src = safeUrl(node.media?.src, { media: true })
  const cta = node.cta && typeof node.cta === 'object' ? node.cta : undefined
  return (
    <article className="dshrm-product">
      {src && <div className="dshrm-product-media"><img src={src} alt={safeText(node.media?.alt || node.title, '')} loading="lazy" />{node.badge && <span className="dshrm-badge is-accent">{safeText(node.badge)}</span>}</div>}
      <div className="dshrm-product-body">
        <div className="dshrm-product-title"><div>{node.subtitle && <small>{safeText(node.subtitle)}</small>}<h3>{safeText(node.title, '产品')}</h3></div>{node.tone && <span className={cx('dshrm-badge', `is-${tone(node.tone)}`)}>{safeText(node.badge)}</span>}</div>
        {node.description && <p>{safeText(node.description)}</p>}
        {arr(node.features).length > 0 && <ul>{arr(node.features).map((f: any, i: number) => <li key={i}><Icon name="check" size={13} />{safeText(f)}</li>)}</ul>}
        {(node.price !== undefined || node.compareAt !== undefined) && <div className="dshrm-product-price">{node.price !== undefined && <><strong>{safeText(node.price)}</strong><small>{safeText(node.unit)}</small></>}{node.compareAt !== undefined && <del>{safeText(node.compareAt)}</del>}</div>}
        {cta && <div className="dshrm-action-row"><button type="button" className="dshrm-btn is-primary" disabled={busy || Boolean(receipt?.ok)} onClick={async () => { setBusy(true); const res = await submit(nodeKey(node, 'product'), 'action', { action: 'product', title: safeText(node.title), value: cta.value ?? cta.label }); setBusy(false); setReceipt(res) }}>{safeText(cta.label, '选择')}</button><Receipt result={receipt} /></div>}
      </div>
    </article>
  )
}
