# DSH Rich Media

DeepSeek Harness Web 的独立富媒体消息插件。Agent 在普通助手回复里写显式的 `dsh-ui` 文档，页面按统一注册表递归渲染；普通聊天继续使用原来的 Markdown。不需要修改 DSH 核心。

![浅色报告](docs/screenshots/report-light.png)

## 能力

- **任意组合**：一条回复可放多个 `dsh-ui` 围栏；一个文档是可嵌套树，布局、数据和交互节点可自由组合。
- **报告与数据**：KPI/多指标、排序选择与分页表格、分组/展开行、透视、排行、财务、对比、统计汇总；`bento` 非对称主次布局、指标卡内置 `spark` 微趋势线。
- **16 种可视化**：折线、面积、柱状、横向柱、饼、环、雷达、散点、气泡、热力、漏斗、桑基、仪表盘、GeoJSON 地图、瀑布图、矩形树图（ECharts 懒加载）。
- **媒体与文档**：图片、画廊灯箱、前后对比、视频、音频、文件卡、安全 HTML 预览、受限 Markdown、TeX 公式。
- **任务与结构**：提示、状态、进度、环形进度、结果/错误、通知、任务列表、看板、步骤、时间线、日志；分层流程图、架构、思维导图、决策树、甘特、时序、关系拓扑；Mermaid 懒加载。
- **开发工具**：多语言基础高亮、复制、折叠、LCS 差异、JSON 树筛选、YAML、API 请求/响应、终端、文件目录树。
- **交互**：完整表单字段、方案选择、产品卡、按钮、二次确认、评分、可排序选择表格。纯查看操作只在本机生效；提交型操作由 Host 校验并作为普通用户反馈回到当前 Agent。
- **流式**：完整 JSON 闭合即可提前显示；逐行 `open/add/set/remove/end` 操作可渐进更新进度和日志。
- **降级**：不合法文档退回原文；未知组件只降级自身；重引擎失败保留源码；插件停用后历史仍是普通代码块。
- **可信与无障碍**：`sources` / `citations` 来源卡、Tabs 方向键/Home/End 键盘导航与可见焦点、原生 `<dialog>` 确认弹窗、表单错误/提示关联、至少 28px 的关键图标按钮目标。

## 给 Agent 的用法

Host 常驻的只有一小段策略。模型需要字段细节时调用 `rich_media_guide`，按 `core / layout / data / charts / media / status / code / diagram / interact / recipes` 分片查询，再写文档：

````markdown
```dsh-ui
{"v":1,"id":"demo-1","root":{"type":"stack","children":[{"type":"metrics","items":[{"label":"收入","value":1280,"unit":"万元","delta":12.4}]},{"type":"callout","tone":"success","text":"核心结论。"}]}}
```
````

交互提交使用 Host 命令 `/rich-media-act`。按钮只能表达用户选择，不能直接调用工具或代替 DSH 原生审批。

## 视觉

主题继承 DSH 的浅色/深色令牌，强调色和图表色板独立于中性品牌黑。所有选择器带 `dshrm-` 前缀；圆角、层级、表格密度、状态语义和响应式规则集中在 `src/client/styles.css`。组件按聊天列宽度做容器查询，窄屏自动收拢列数，宽表在自身容器横向滚动。

![深色报告](docs/screenshots/report-dark.png)

![交互组件](docs/screenshots/interact-light.png)

## 开发与验证

```powershell
npm install
npm run build       # lib/index.js、lib/client.js 与三个可选懒加载块
npm test            # 会先构建，再运行 node:test
```

当前体积（原始 / gzip）：客户端入口约 1314 / 236 KiB，ECharts 块约 2819 / 605 KiB，KaTeX+字体约 840 / 360 KiB，Mermaid 约 7437 / 1369 KiB，Host 约 770 / 124 KiB。只有渲染到相应节点才下载对应块。

主要源码：

- `src/shared/protocol.mjs`、`src/shared/catalog.mjs`：协议、校验、反馈白名单、模型指南。
- `src/host/index.ts`：提示词、指南工具、反馈命令。
- `src/client/`：按职责拆分的引擎、数据、图表、媒体、代码、图形、交互组件与样式。
- `test/`：协议与 Host 自动测试，以及只用于隔离验证真实构建产物的浏览器 harness（不发布）。

真实页面证据、降级测试和已知边界见 [docs/VERIFICATION.md](docs/VERIFICATION.md)；完整产品说明见 [PRODUCT.md](PRODUCT.md)，协议见 [docs/DESIGN.md](docs/DESIGN.md)。

联网调研与取舍记录见 [docs/RESEARCH-2026-12.md](docs/RESEARCH-2026-12.md)。

版本变化见 [CHANGELOG.md](CHANGELOG.md)。

## 安装与停用

在 DSH 插件管理中添加本目录，或由 `plugin_manager` 安装到当前 `web` profile。它只增加自己的 `@local/dsh-rich-media` 行，不改全局 DSH 文件、已有 `action-card` 或本地其他插件。

在插件管理中停用即可恢复普通文本显示；已经产生的富媒体原文不会丢。重启用时从原回复重新渲染。
