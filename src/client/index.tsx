import css from './styles.css'
import React from 'react'
import { ACTION_COMMAND, FENCE_LANG } from '../shared/protocol.mjs'
import { SafeRichFence } from './engine'

// remote.commands 是独立的注入键；只写 remote 会在真正调用时被 Cordis 拒绝。
export const inject = ['slots', 'remote', 'remote.commands']

/**
 * Client 半侧只注册一个按语言分派的围栏层。卸载时 Cordis 释放插槽注册，
 * 样式由文件自身拥有，不碰宿主 DOM。
 */
export function apply(ctx: any) {
  ctx.effect(() => {
    const style = document.createElement('style')
    style.dataset.plugin = '@local/dsh-rich-media'
    style.textContent = css
    document.head.appendChild(style)
    return () => { style.remove() }
  }, 'dsh-rich-media: styles')

  ctx.slots.inject('conversation.chat.markdown.fence', () => ctx.slots.register({
    name: 'conversation.chat.markdown.fence',
    key: FENCE_LANG,
    id: '@local/dsh-rich-media/fence/dsh-ui',
  }, (props: any) => {
    const execute = async (sessionId: string, payload: unknown) => {
      const result = await ctx.remote.commands.execute(sessionId, `/${ACTION_COMMAND} ${JSON.stringify(payload)}`, [])
      return result
    }
    return <SafeRichFence {...props} execute={execute} />
  }))
}
