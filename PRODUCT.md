# DSH Rich Media

## 定位

面向 DeepSeek Harness Web 的独立富媒体消息插件。它让 Agent 在普通 Markdown 回复中，通过显式、可校验的 `dsh-ui` 文档生成数据报告、图表、任务面板、媒体、代码展示和交互表单；不需要改动 DSH 核心，也不改变普通聊天的外观。

## 目标平台与验收范围

- **验收目标是桌面端**：Windows 上的 DSH Web 桌面窗口（当前实测 Edge/PWA 外壳）与 DSH `0.3.0-rc.5`。
- 响应式布局保留，作为桌面窗口变窄、侧栏占用宽度时的可读性增强；移动端触控、低端手机性能、所有浏览器逐项兼容不属于本轮发布门槛。
- 桌面端仍需诚实保留的边界：未做完整 NVDA/JAWS/VoiceOver 人工朗读顺序测试；远程音视频只验证安全准入与渲染路径；PDF/Office 不解析二进制；大表不分页到每页数千行。

## 用户与价值

- 阅读者：在聊天流里直接看懂数据、状态、结构和选项，不在一大段文字里找重点。
- 写回复的 Agent：需要时按需查询组件契约，自由组合、嵌套组件，把结构化结果留在同一条助手消息里。
- 维护者：组件按注册表扩展，协议、样式、错误降级和安全边界集中在一处。

## 核心规则

1. 只有语言精确等于 `dsh-ui` 的助手 Markdown 围栏会进入富媒体渲染；前端不猜普通 Markdown。
2. 一条消息可以有多个文档；一个文档是一棵可嵌套的节点树。布局、内容和交互节点共用同一个注册表。
3. 协议版本目前为 `1`。文档必须有稳定的 `id`。默认使用完整 JSON 文档；流式更新使用逐行 JSON 操作（`open` / `add` / `set` / `remove` / `end`）。
4. 数据不合法、组件未知、节点渲染异常或插件未启用时，退回普通文字/代码展示，不丢原始内容，不拖垮整条消息。
5. 纯阅读动作（展开、切页、切换标签、图片预览、表格排序）只在浏览器本地生效。提交表单、选项、评分等由 Host 侧 `/rich-media-act` 校验后，作为正常用户反馈消息唤醒同一个 Agent。
6. 组件按钮不能调用工具、修改权限或代替 DSH 原生审批。模型画出的确认框只表达用户选择。
7. 不执行模型提供的 HTML、SVG 脚本、事件属性或 JavaScript URL；HTML 预览只在无脚本、无同源权限的沙箱中显示。

## 功能地图

- 布局与内容：stack、grid、bento、columns、card、section、tabs、accordion、heading、text、markdown、callout、badge、quote、summary、toc、footnotes、sources/citations、report。
- 数据：metric（可带 spark 微趋势）、metrics、table、pivot、compare、ranking、financial、task table（由表格变体组合）。
- 图表：line、area、bar、horizontal bar、pie、donut、radar、scatter、bubble、heatmap、funnel、sankey、gauge、geo、waterfall、treemap。
- 媒体：image、gallery、image compare、video、audio、file、html 安全沙箱预览。
- 状态与任务：alert、progress、ring、loading、result、error、notification、tasks、timeline、steps、workflow、graph、dependencies、log、board。
- 图形与特殊：mermaid（可选重型引擎）、结构化流程/组织/思维/决策/拓扑图、甘特/时序图、math（KaTeX）、calendar、countdown、rating。
- 代码：code、diff、json、yaml、api、terminal、file tree。
- 交互：form 字段（input、textarea、select、radio、checkbox、switch、slider、date、tags）、button、interactive table、pagination、dialog/confirm 面板、option picker、product card。
- 可访问性：Tabs 采用 roving tabindex 与方向键/Home/End；Modal 用原生 `<dialog>.showModal()`；表单错误与提示关联 `aria-describedby/aria-invalid`；焦点使用 `:focus-visible` 高对比轮廓。

## 架构

- **Host 半侧** `src/host/index.ts`：短系统提示词、按需指南工具 `rich_media_guide`、用户操作命令 `/rich-media-act`。不新增工具结果型消息或会话事件类型。
- **客户端半侧** `src/client/`：注册 `conversation.chat.markdown.fence` 的 `dsh-ui` 层；解析和折叠协议、校验、递归渲染、主题样式、错误边界、本地状态和反馈提交。
- **共享协议** `src/shared/`：常量、JSON 操作解析、结构校验、组件目录。无浏览器或 Node 专属依赖。
- **组件注册表** `src/client/engine.tsx` 的 `REGISTRY`：`type -> renderer`，每个节点包在 `NodeBoundary` 中；同一节点族用 `kind` 区分变体，避免为同一外观建重复实现。
- **构建**：esbuild 输出 Host ESM 和 DSH 客户端动态模块外壳。React 由 DSH 页面提供，不重复打包；ECharts、KaTeX（含内联 woff2 与 CSS）、Mermaid 各走包内懒加载块。Zod 校验协议、DOMPurify 清洗 Mermaid SVG、YAML 库只读解析文本。

## 业务边界与已知限制

- 会话里的富媒体定义保存在助手原文里；刷新和重放从原文重建。输入草稿、展开状态不持久化，提交后的用户反馈和后续回答才是持久事实。
- Markdown 只负责携带显式文档，不把普通表格自动变成图表。
- 统计数据由模型提供，组件只负责显示；透视表的聚合在浏览器按文档声明计算。它不是财务记账或科学计算引擎。
- 媒体可引用安全的 HTTPS 地址；不读取任意本地文件。大表单草稿不写浏览器长期存储。
- Mermaid、KaTeX 是可选依赖；对应懒加载块失败时显示源码或清晰降级，不影响其他组件。
- 该插件依赖 DSH 0.3.0-rc.5 已核实的围栏、工具、提示词、命令和主题接口；DSH 升级后先跑兼容验证。

## 验证入口

- `npm test`：协议、校验、操作回放、Host 编译和静态安全断言。
- `docs/VERIFICATION.md`：真实页面验收记录与未验证项。
- `docs/DESIGN.md`：协议和组件设计基线。

## 当前验证状态

已安装到 `web` profile 并在真实会话消息中验证报告、图表、交互选择、Host 反馈回执；16 项自动测试通过。详细证据、修复过的实机问题和边界见 `docs/VERIFICATION.md`。还未做完整屏幕阅读器人工验收和真实远程媒体播放测试。

2026-12-30 第二轮联网调研后新增 Bento、微趋势、瀑布图、矩形树图、来源卡、原生对话框与键盘增强；自动测试增至 16 项，新版驾驶舱已在真实 DSH 窗口完成热更新冒烟。研究依据见 `docs/RESEARCH-2026-12.md`。
