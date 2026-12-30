# 设计基线

## 1. 传输与回放

助手回复里的 `dsh-ui` 围栏由 DSH 交给 Chat 的 `conversation.chat.markdown.fence`。围栏正文要么是一个完整 JSON 文档，要么是以换行分隔的 JSON 操作。操作都带 `op`：

```json
{"op":"open","v":1,"id":"build-1","title":"构建观察"}
{"op":"add","parent":"root","node":{"type":"stack","id":"root"}}
{"op":"add","parent":"root","node":{"type":"progress","label":"测试","value":40}}
{"op":"set","path":["progress-id"],"props":{"value":100}}
{"op":"remove","path":["temporary"]}
{"op":"end"}
```

`add.parent` 或 `path` 用节点 `id` 定位；`[]` 或 `"root"` 表示文档根。`set` 合并节点字段，`remove` 删除节点；同一套归约器用于流式增量与刷新后全量回放。操作或文档失败时渲染源码。

## 2. 节点模型

每个节点至少有字符串 `type`，可选 `id`、`slot`（网格列宽提示）、`when` 等通用字段。布局节点有 `children`，其他节点不递归渲染模型提供的任意 React 内容。所有未知字段按各自组件校验，未知 `type` 不执行任何逻辑。

公共数据模型：

- 表格：`columns: [{key,label,align,format}]`，`rows: object[]`，可带 `groupBy`、`totals`、交互开关。
- 图表：`chart {kind, data, x, series, ...}`；数据行是普通对象，series 指明字段，不让模型传函数。
- 任务：统一状态 `pending | running | done | failed | blocked`。
- 表单：字段描述 + 初始 `values`；提交按钮属于 `form.actions`，只携带字段值。

## 3. 组件注册与降级

`registry.tsx` 管节点分派；`validate.ts` 是统一入口。每个节点包在 `NodeBoundary` 中；懒加载失败显示源码卡片。整个围栏引擎外层还有一层 `EngineBoundary`，最坏由 DSH 的围栏崩溃兜底。流式阶段不完整输入只显示骨架，最终仍不合法才显示源码和原因。

核心体积走原生 React/SVG/CSS。可选的 Mermaid、KaTeX 由单独懒加载块提供；没有加载成功时显示等价的源码或文字说明。

## 4. 交互边界

提交型控件收集声明式载荷：`{v, doc, node, kind, value, nonce}`。客户端调用 `/rich-media-act`，Host 校验长度、JSON 和字段，再构造带明确边界的用户反馈送给同一个 Agent。Host 不执行按钮声明的“工具调用”。纯查看动作不经过 Host。

## 5. 样本与应用范围

不向工作区复制测试 HTML 或预览壳。样式用 `.dshrm-*` 前缀；颜色继承 `--dsw-alias-*` 且设独立语义回退，浮层通过宿主的 `useDocumentPortal`。
