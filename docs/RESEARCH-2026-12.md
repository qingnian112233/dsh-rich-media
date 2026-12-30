# 现代 AI 界面与数据展示调研

日期：2026-12-30。目的：用外部证据筛选对富媒体回复真正有帮助的改进，而不是追逐短期装饰风格。以下区分了标准、可用性研究线索与行业观察。

## 1. 可信与可核验比“更花哨”更重要

- Nielsen Norman Group 的 [Explainable AI in Chat Interfaces](https://www.nngroup.com/articles/explainable-ai/) 讨论聊天机器人如何解释来源；搜索摘要指出，仅仅显示引用、却不帮助用户判断来源是否支持结论，会制造虚假的可靠感。Microsoft Learn 的 [Overreliance on AI](https://learn.microsoft.com/en-us/ai/playbook/technology-guidance/overreliance-on-ai/overreliance-on-ai) 也把帮助用户核验、避免过度依赖列为设计目标。
- NN/g 的 [GenUI In Real Life: Buttons and Checkboxes](https://www.nngroup.com/articles/genui-buttons-and-checkboxes/) 观察了生成式界面里语境化出现的按钮、复选框等简单控件；[Designing AI Products: Study Guide](https://www.nngroup.com/articles/designing-ai-study-guide/) 也把渐进披露、可扫读、可展开的回答列为核心议题。

**做出的改进**：新增 `sources`（别名 `citations`），显示标题、发布者、日期、摘要、标签与安全外链，默认页脚提醒读者打开原文核对；Host 规则明确禁止编造来源。没有用“已验证”“可信度 99%”之类模型无法保证的标签。原有渐进披露、简单表单控件保留，不把每个回答都变成长表单。

## 2. 数据先可读，再谈形状；主次层级比堆满图表重要

行业仪表盘观察（[AdminLTE 2026 dashboard examples & trends](https://adminlte.io/blog/saas-dashboard-design-examples/) 等）普遍强调：结构化表格适合精确查找；趋势、构成和异常才需要图表；一个页面应有主指标，而不是所有卡片同权重。此类文章是方向性参考，不是学术结论。

**做出的改进**：

- 新增 `bento`：主卡可以占 2×2，其余指标/结论环绕；窄屏自动退回双列/单列，不把主卡直接缩成普通小格。
- `metric` 新增 `spark`：最多约 48 个等距点的微型趋势线，让指标本身就带方向感，无需每项都配一张大图。
- 新增 `waterfall`：适合利润桥、预算差异等累计增减，正负用颜色和位置同时编码。
- 新增 `treemap`：适合先看构成大头；只表示数值面积，不必增加第三维颜色含义。
- 模型契约与常驻策略改为“表格保证精确可读 → 图表表达趋势/分布 → 一屏不要堆满同权重卡片”。普通聊天仍不强制使用组件。

## 3. 生成式交互必须可达、可预测

- W3C [What’s New in WCAG 2.2](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/) 纳入焦点不被遮挡、焦点外观、拖拽动作的单指针替代、最小目标尺寸等标准。
- 参考的 Modern Web Guidance 指南：`tabs`、`dialog`、`accessibility`。关键提醒包括标签页“selection follows focus”、只给选中的 tab 进入 Tab 顺序、不用仅靠颜色标记选中；模态框优先原生 `<dialog>`；交互控件可用 `:focus-visible`、足够大小和明确无障碍名称。

**做出的改进**：

- Tabs：roving tabindex；方向键切换并同步焦点；Home/End 跳两端；选中项额外用下边框形状标识；自动把选中项滚入可见区域。
- 确认弹窗：从自定义 div 覆盖层迁移到原生 `<dialog>.showModal()`，由浏览器处理 top layer、页面 inert、Esc、焦点限制和归还；取消按钮默认获得焦点；保留点击遮罩的渐进增强关闭逻辑。
- 焦点：所有按钮、链接、摘要、输入控件使用 2px 高对比 `:focus-visible` 外轮廓；图片对比滑杆获得焦点时外框可见。
- 表单：`aria-invalid`、`aria-describedby` 把错误/提示与对应控件关联；修正单选/复选组重复 id；支持安全白名单 `autocomplete`。
- 目标尺寸：评分星标、分页、复制等关键小按钮最小 28×28px；表格与图表的语义化替代继续保留。

## 为什么没上更多“流行特效”

- **没有采用滚动驱动动画、3D、重玻璃拟态铺满卡片**：它们容易增加视觉噪声、降低对比度或让长报告更难扫读。现有克制阴影、层级与局部状态动画足够表达状态。
- **没有用元素级 View Transitions 做标签动画**：Modern Web Guidance 的 `scoped-component-transitions` 说明元素级 `startViewTransition()` 目前仅较新 Chromium 支持；指南要求不支持时立即更新。当前标签切换本身即时可用，先不为轻微动效引入异步渲染与兼容成本。
- **没有自动把模型回答全部升级成仪表盘**：趋势文章和 NN/g 的观察都支持“按语境选择”；常驻提示词仍要求普通聊天保持 Markdown。

## 信息可信度说明

W3C 标准与指南是规范性依据；NN/g、Microsoft Learn 是可用性研究/实践线索；行业趋势博客只能代表观察，不足以证明“所有人都喜欢”。因此本轮优先落地可验证的信任、索引、可达与数据层级改进，而非一次性堆满视觉潮流。
