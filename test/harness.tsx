import React from 'react'
import { createRoot } from 'react-dom/client'
import { samples } from './samples.mjs'

declare global { interface Window { __ModuleLoader__: any; __DSH_RM_TEST__: any; __DSH_RM_ACTIONS__: any[] } }

const entries = new Map<string, any>()
const waiters = new Map<string, Array<(value: any) => void>>()
window.__DSH_RM_TEST__ = { entries }
window.__DSH_RM_ACTIONS__ = []

function runtimeRequire(id: string) {
  if (id === 'react') return React
  throw new Error(`测试加载器不提供模块 ${id}`)
}
;(runtimeRequire as any).async = (specifier: string) => new Promise<any>((resolve, reject) => {
  const key = specifier.replace(/^\.\//, '')
  const ready = () => {
    const hit = entries.get(key)
    if (hit) resolve(hit)
    else reject(new Error(`分片没有登记：${key}`))
  }
  if (entries.has(key)) return ready()
  waiters.set(key, [...(waiters.get(key) ?? []), ready])
  const script = document.createElement('script')
  script.src = `../lib/${key}`
  script.onerror = () => reject(new Error(`无法加载 ${key}`))
  document.head.appendChild(script)
})

window.__ModuleLoader__ = {
  load(entry: any) {
    if (entry.chunk) {
      try {
        const value = entry.factory(runtimeRequire)
        entries.set(entry.chunk, value)
        for (const resolve of waiters.get(entry.chunk) ?? []) resolve(value)
      } catch (error) { console.error('chunk failed', entry.chunk, error) }
      return
    }
    entries.set(entry.id, entry)
  },
}

function mount() {
  const params = new URLSearchParams(location.search)
  if (params.get('theme') === 'dark') {
    const dark: Record<string, string> = { 'bg-base': '#0f172a', 'bg-layer-1': '#172033', 'bg-layer-2': '#1d2940', 'bg-overlay': '#1d2940', 'border-l1': '#334155', 'border-l2': '#475569', 'label-primary': '#e5edf8', 'label-secondary': '#9aa8bf', 'state-success-primary': '#52d3a3', 'state-warn-primary': '#f0b95b', 'state-error-primary': '#ff838d', 'brand-primary': '#e5edf8' }
    for (const [key, value] of Object.entries(dark)) document.documentElement.style.setProperty(`--dsw-alias-${key}`, value)
    document.documentElement.style.colorScheme = 'dark'
    document.body.dataset.theme = 'dark'
  }
  const entry = entries.get('@local/dsh-rich-media')
  const plugin = entry.factory(runtimeRequire)
  let Fence: any
  const ctx = {
    effect(fn: any) { return fn() },
    slots: {
      inject(_name: string, cb: any) { return cb() },
      register(_opts: any, Comp: any) { Fence = Comp; return () => {} },
    },
    remote: { commands: { async execute(sessionId: string, line: string) { window.__DSH_RM_ACTIONS__.push({ sessionId, line }); return { ok: true } } } },
  }
  plugin.apply(ctx)
  const group = params.get('group') ?? 'report'
  const list = samples.filter((s: any) => s.group === group || group === 'all')
  const Root = () => <div className="harness-root">{list.map((sample: any, i: number) => <section key={i} data-sample={sample.name}><div className="harness-label">{sample.name}</div><Fence code={sample.code} streaming={sample.streaming === true} sessionId="demo-session-12345678" useDocumentPortal={() => ({ children }: any) => <>{children}</>} execute={async (sessionId: string, payload: unknown) => { window.__DSH_RM_ACTIONS__.push({ sessionId, payload }); return { ok: true } }} /></section>)}</div>
  createRoot(document.getElementById('root')!).render(<Root />)
}

window.addEventListener('load', () => setTimeout(() => {
  try { mount() } catch (error) {
    console.error('harness mount failed', error)
    document.getElementById('root')!.textContent = `harness mount failed: ${String(error)}`
  }
}, 0))
