# 发布记录

## 0.1.0 — 2026-12-30

首个可安装版本：为 DSH Web 提供独立的 `dsh-ui` 富媒体消息渲染。

### 新增

- 显式 `dsh-ui` v1 协议：一条回复可含多个结构化文档，支持嵌套组件、完整 JSON 和逐行渐进更新。
- 报告、数据、媒体、状态任务、图形、代码、文档与交互组件；ECharts 支持 16 种可视化，包括 waterfall 与 treemap，Mermaid、KaTeX 为可选懒加载块。
- Bento 非对称布局、指标 `spark` 微趋势线、可核验的 `sources/citations` 来源卡。
- 声明式表单、方案选择、产品卡、评分、确认与按钮反馈；提交经 Host 校验后作为普通用户反馈回到当前 Agent。
- 安全降级：坏文档退回源码、未知组件只降级自身、危险 URL 拒绝、HTML 沙箱预览、Mermaid SVG 清洗。
- 原生 `<dialog>` 确认框、Tabs 方向键/Home/End、焦点可见性、表单错误关联和更可靠的目标尺寸。
- Host 按需指南工具 `rich_media_guide` 与用户反馈命令 `/rich-media-act`。

### 验证

- `npm test`：16 / 16 通过。
- 真实 DSH Web `0.3.0-rc.5`：报告、图表、选择反馈、Bento 驾驶舱与来源卡实机渲染正常。
- 详细证据与已知边界见 `docs/VERIFICATION.md`，调研取舍见 `docs/RESEARCH-2026-12.md`。

### 发布提醒

- 目标 DSH 版本：`^0.3.0-rc.5`。
- 仓库包含可直接加载的 `lib/` 产物；重新构建需要 Node、`npm ci` 与 `npm run build`。
- 本版本按桌面端验收；移动端触控、低端手机性能与所有浏览器逐项兼容不在本轮门槛内。桌面端未做完整屏幕阅读器人工验收和真实远程媒体播放端到端测试。
