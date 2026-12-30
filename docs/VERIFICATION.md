# 验收记录

日期：2026-12-30。环境：Windows、Node v24.16.0、DSH Web `0.3.0-rc.5`（`web` profile）、@local/dsh-rich-media 0.1.0。

## 自动测试

命令：`npm test`（先执行 `node scripts/build.mjs`，再执行 `node --test test/*.test.mjs`）。

结果：**16 / 16 通过，退出码 0**（第二轮联网改进后的最终结果）。

- 协议：闭合 JSON 提前可渲染、半截 JSON 加载态/落定报错、逐行 add/set/remove/end、最后一行未完整保留上一版、重复 id、删除后 id 复用、版本/根节点、深度与危险键、`javascript:`/`data:text/html` 拒绝、安全图片 data URL、camelCase 组件名。
- Host：仅一段短策略、指南工具注册与内容、反馈命令注册、坏 JSON/越权类型拒绝、合法反馈只调用 `agent.followup` 形成普通用户消息、指南各主题非空。
- 现代扩展：`bento`、`bentoSpan`、`spark`、`waterfall`、`treemap`、`sources`/`citations` 保持 v1 兼容；指南与 Host 策略已包含新能力。

## 真实 DSH 页面

1. `plugin_manager.install_bundle` 返回 `application: "applied"`，包版本 0.1.0，无 warning；Cordis 配置查询有 `include:dsh-rich-media`。
2. 运行期 Slot 检查确认 `conversation.chat.markdown.fence` 新增占用者 `key: dsh-ui`、`id: @local/dsh-rich-media/fence/dsh-ui`，原有 `math/diff/patch/action-card` 保留。
3. Host 工具检查列表中存在 `rich_media_guide`。
4. 在本会话真实助手消息里写入 `live-smoke-01` 报告。DSH 桌面窗口实际显示报告、三个指标、ECharts 柱状图、方案选择器和结论提示，不是源码或单独预览页。
5. 实机发现并修复两个只有真实环境才暴露的问题：DSH 品牌主色是中性黑，直接做图表强调色会得到黑柱（改为独立蓝 `#4664dd`）；客户端 `remote.commands` 是独立注入键（补为 `['slots','remote','remote.commands']`）。修复后 HMR 更新原消息：柱图为蓝色，指标/状态正常。
6. 实机用窗口输入选择“数据可视化”并点击“提交选择”。按钮变为禁用，出现绿色“已反馈给助手”；会话底部出现一条新的用户反馈，正文包含富媒体反馈边界提示和结构化 `{doc:"live-smoke-01",node:"live-choice",kind:"chooser",value:{id:"charts"}}`。这证明真实浏览器 → 远程命令 → Host → `agent.followup` 链路可用，而非仅 mock。

实机快速验证选中的反馈会在当前轮结束后作为下一条用户消息被 Agent 处理；这里不把它当成新的审批或工具权限。

## 隔离浏览器渲染验证

`test/harness.html` 加载真实 `lib/client.js` 与真实懒加载块，只替换 DSH 的模块表和远程命令传输；样式、组件、协议、ECharts/KaTeX/Mermaid 都是发布代码。没有把测试页作为插件页面交付。

| 场景 | 证据 |
|---|---|
| 经营报告（浅色） | 三指标、面积+环图、排序选择分页表、任务、进度、标签页、结论正常；0 降级；`docs/screenshots/report-light.png` |
| 经营报告（深色令牌） | 背景 `rgb(23,32,51)`、文字 `rgb(229,237,248)`，ECharts 轴/文字/色板随主题可读；0 降级；`docs/screenshots/report-dark.png` |
| 窄屏 494px 视口 | 页面 `scrollWidth 478 ≤ innerWidth 494`，双栏网格塌成 1 列，指标 2 列，表格容器宽 355 不撑破页面 |
| 九类 ECharts | bar、hbar、radar、scatter、bubble、heatmap、funnel、sankey、geo 均生成 canvas；无节点降级。另有报告中的 area/donut 与状态页 gauge。 |
| 代码与数据 | TS 高亮/复制、diff、JSON 树、YAML、API、终端、目录树全部显示。验证中发现并修复高亮器关键字正则缺少 `g` 导致的无限循环。 |
| 图形 | SVG 工作流、架构、思维导图、决策树、甘特、时序、力导向关系图正常；验证中修复拓扑图 `cx` 变量遮蔽和甘特进度 0 被当作 100。 |
| 重引擎 | KaTeX 公式使用内联字体与自带 CSS，MathML 隐藏、HTML 排版正常；Mermaid 严格模式输出经过 SVG 清洗后着色正常；0 降级。 |
| 交互 harness | 必填校验显示“负责人 为必填项/期望日期 为必填项”；填写后表单提交回执“已反馈给助手”，动作日志含完整 values；选择器和确认面板载荷正确；取消二次确认不发请求。 |
| 安全降级 | 未知 `hologram` 只有自身显示原文，邻近 callout/markdown/progress 正常；`javascript:` 图片不生成 `<img>`；Markdown 中 `<script>` 显示为文字而非元素；HTML 预览 `sandbox=""` 且 CSP `script-src 'none'`，尝试写父页面 `dataset.pwned` 后仍为 null。 |
| 流式 | 最后一行半截 JSON 时只显示前面的任务卡与 45% 进度并带“正在生成”提示；最终非法文档退回带原因的源码。 |

## 第二轮：联网调研后的改进与验收

调研来源、取舍与限制见 `docs/RESEARCH-2026-12.md`。实际新增：Bento 非对称主次布局、指标微趋势 `spark`、ECharts 瀑布图与矩形树图、来源卡 `sources/citations`、标签页键盘导航、原生 `<dialog>`、表单错误关联与更强的焦点/目标尺寸。

| 项目 | 验证结果 |
|---|---|
| 自动测试 | `npm test`：16 / 16 通过，退出码 0。 |
| 新版 Bento 浅色 | `modern` 场景：6 个 Bento 单元正常布局，5 条 sparkline，2 个新图表 canvas，2 条来源卡，0 降级；`docs/screenshots/modern-light.png` |
| 新版 Bento 深色 | 深色令牌下主卡、微趋势、瀑布图、树图、来源卡均可读，0 降级；`docs/screenshots/modern-dark.png` |
| 窄屏 494px | Bento 变 1 列，hero 的 grid-column/grid-row 回退为 auto；页面 scrollWidth 478 = clientWidth 478，无横向溢出。 |
| 瀑布图 | ECharts 正常绘制毛利、四项扣减与净利润总计；修复了透明基准系列误进图例显示为 “base” 的问题。 |
| 矩形树图 | 嵌套分组正常绘制，标签可读；数据表辅助视图过滤对象/children，避免显示 `[object Object]`。 |
| 来源卡 | 两条真实来源链接可点，显示标题/机构/日期/摘要/标签；页脚提示打开原文核对。仍只允许安全 URL。 |
| Tabs 键盘 | 聚焦首标签后 ArrowRight：选择变到“关键动作”，roving tabIndex 为 `[-1,0,-1]`，焦点跟随到该标签并切换面板；End 跳到“数据口径”。键盘焦点下可见实线轮廓。 |
| 原生 Modal | 打开后节点为 `DIALOG`、`open=true`、`:modal=true`，无自定义 `role/aria-modal`，`aria-labelledby` 能解析到标题；默认焦点为安全的“取消/再看看”；Esc 关闭不发请求；遮罩外 pointerdown+up 关闭不发请求；确认按钮仍能提交并显示“已反馈给助手”。 |
| 表单可达性 | 空表单提交后负责人、日期 `aria-invalid=true`，`aria-describedby` 指向实际存在的错误节点；控件 `required=true`；单选/复选每组 id 唯一。 |
| 原生 Modal 样式回归 | 首次实机隔离测试发现 `<dialog>` 被通用 margin 拉到左上；显式 `position:fixed; inset:0; margin:auto` 后计算矩形在可用布局视口居中，取消按钮仍有可见焦点轮廓。 |
| 实机热更新 | 真实 DSH 窗口中 `modern-live-01` 已显示新版标题、主次 KPI、微趋势线、利润瀑布、收入树图；滚动到下方可见两条来源卡，无“显示原文/降级”提示。会话日志确认该围栏正文可被 JSON 解析。 |
| 兼容性 | 新增全部是增量节点/字段；原报告、图表、交互、流式场景回归通过，原有 `action-card` 等语言未触碰。 |

## 体积

构建后原始 / gzip 以最终 `lib/` 为准：client 1314 / 236 KiB，ECharts 2819 / 605 KiB，KaTeX+woff2 840 / 360 KiB，Mermaid 7437 / 1369 KiB，Host 770 / 124 KiB。新增功能都进入现有客户端入口，没有增加新的运行时库或重引擎；KaTeX 只内联 woff2。三个重引擎仍为独立按需块。

## 已知边界与未做项

- 音视频播放、远程图片加载只验证了安全 URL 准入和组件渲染路径，没有拿真实远程媒体做端到端网络播放测试；离线/无网络时浏览器可能不显示远程媒体。
- GeoJSON 地图用内联多边形完成适配器和 canvas 渲染验证，没有内置世界/中国地图包，也不加载在线瓦片。
- 文件卡支持元数据、安全链接和内联文本预览，不直接解析 PDF/Office 二进制。
- 大表通过分页（默认最多每页 100 行）与横向滚动控制 DOM；没有做每页数千行的虚拟滚动。百万行数据应做成文件/外部报告，不应塞进聊天回复。
- 交互状态是页面本地记忆；刷新回到原文，不恢复草稿。提交历史以普通用户反馈留在会话里，没有新增自定义持久事件。
- 图形布局是轻量、确定性的内置算法，适合中等规模示意图；几十上百节点以上建议用 Mermaid 或缩小图形范围。
- 没有做完整 axe/屏幕阅读器人工验收；已提供语义标签、键盘关闭弹窗/灯箱、progressbar/radiogroup 等基础可访问性。
- Tabs 已做浏览器键盘脚本验证，Modal 已做原生语义/Esc/遮罩/焦点默认项验证，但还没有用真实 NVDA/JAWS/VoiceOver 做朗读顺序人工验收。
- 来源卡只保证“清楚展示作者提供的来源和安全外链”，不能验证来源是否真实支持结论；这正是页面提示读者打开原文核对的原因。
- 验收范围确认为桌面端后，移动端触控尺寸、低端手机性能与所有浏览器逐项兼容不再列为待办；响应式布局只作为桌面窄窗口的增强保留。
- 依赖 DSH `0.3.0-rc.5` 的围栏、命令和主题契约；升级 DSH 后应先重跑自动测试、Slot 检查与实机冒烟。

## 第三轮：阶段进度卡与交付复核

用户要求测试“每完成一个阶段用富媒体进度卡汇报”，因此以一次真实四阶段复核作为任务，不提前编结果；每个阶段完成后在对话中发送独立的 `dsh-ui` 进度卡，包含当前阶段、已完成事项、下一步和剩余风险。四张卡分别使用 `qa-progress-stage-01` 至 `04`，最终 100% 卡随交付出现。

### 阶段 1：自动测试与安装状态

- 重新执行 `npm test`：16 / 16 通过、退出码 0；Host 与 Client 产物 `node --check` 通过。
- Cordis 配置目录仍能查到 `include:dsh-rich-media`；`status: absent` 只是没有额外 Config schema 的正常投影，不是未安装。

### 阶段 2：浏览器关键场景回归

- 同一真实构建产物、494px 视口：Modern 场景 Bento 为 1 列，`scrollWidth 478 = clientWidth 478`，5 条微趋势、2 个图表 canvas、2 张来源卡、0 降级。
- 1194px 视口：Bento 4 列，页面无横向溢出；Tab 键盘右箭头后选中态变为 `[false,true,false]`、tabIndex `[-1,0,-1]`，焦点跟到“关键动作”。
- 交互场景：Modal 为 `DIALOG`、`open=true`、`:modal=true`，无自定义 `role/aria-modal`，标题由 `aria-labelledby` 关联；水平中心 589 = 可用布局中心 589；默认焦点在“取消”；Esc 关闭且动作数为 0。
- 空表单提交：负责人与日期显示必填错误，`aria-invalid=true`，`aria-describedby` 指向存在的错误节点。全程 0 节点降级。

### 阶段 3：协议压力、安全与降级

- 大文档：按协议把 966 个节点分散到 5 个容器（单层不超过 250 子节点），内含 5000 行 × 3 列表格，JSON 183.9 KiB。校验 0 issues、状态 ready；本机 Node v24 5 次取平均解码 7.98ms。该数字只测协议解码，不含浏览器布局与 ECharts 绘制。
- 第一次压力样本把 1000 个节点都塞进同一 `stack`，被单层 250 子节点上限正确拒绝；调整测试样本为合规层级后通过，没有放宽安全上限。
- 边界：251 个直接子节点拒绝；6001 行拒绝；单个字符串超过 180000 字符拒绝；嵌套深度 24 通过、25 拒绝；重复 id 拒绝；未知组件保持协议 ready，由渲染层只降级该节点。
- URL/反馈：`javascript:`、`data:text/html`、`vbscript:` 被拒绝；普通 HTTPS 与白名单图片 data URL 通过；超过 24000 字节的反馈被拒绝；合法反馈只保留白名单字段。
- 浏览器沙箱：HTML 预览 `sandbox=""` 且 CSP `script-src 'none'`，脚本尝试写父页面 `dataset.pwned` 后仍为 null；引擎中未产生 script 元素；`javascript:` 图片没有生成 `<img>`；未知 `hologram` 仅自身降级，相邻进度节点仍为 100%。

### 阶段 4：结论与残余风险

- 本轮没有发现需要再次修改功能代码的阻断问题；更新的是这份验收记录。
- 桌面端仍未做：真实 NVDA/JAWS/VoiceOver 人工朗读顺序、真实远程媒体端到端播放、真实大型 PDF/Office 文件解析、每页数千行虚拟滚动。移动端和全浏览器兼容已按用户确认移出本轮验收范围。
- 进度卡是 Agent 在每个阶段实际写出的快照，不是工具进度自动绑定；本轮证实了可以在长任务进行中持续给用户阶段状态，但依赖 Agent 遵守“每阶段汇报”的要求。
