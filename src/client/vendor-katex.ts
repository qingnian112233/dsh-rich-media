import katex from 'katex'
import css from './katex-css.generated'

// 只在这个懒加载块第一次执行时插一份带数据的样式；卸载插件时随页面消失，不依赖宿主内部 CSS。
if (typeof document !== 'undefined' && !document.querySelector('style[data-dshrm-katex]')) {
  const style = document.createElement('style')
  style.dataset.dshrmKatex = 'true'
  style.textContent = css
  document.head.appendChild(style)
}
export default katex
