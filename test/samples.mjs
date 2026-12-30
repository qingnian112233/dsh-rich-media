const doc = (id, root, extra = {}) => JSON.stringify({ v: 1, id, root, ...extra })
const report = doc('ops-review-01', {
  type: 'report', title: '四季度经营复盘', subtitle: '收入、利润与重点风险', meta: '数据周期 2026 Q4 · 示例数据',
  children: [
    { type: 'metrics', items: [
      { label: '营业收入', value: 1280, unit: '万元', delta: 12.4, deltaLabel: '环比', icon: 'chart' },
      { label: '毛利率', value: 0.418, format: { kind: 'percent', digits: 1 }, delta: 2.1, hint: '持续改善' },
      { label: '活跃客户', value: 8620, delta: -1.8, deltaLabel: '环比', hint: '关注续约' },
    ] },
    { type: 'grid', cols: 2, children: [
      { type: 'chart', kind: 'area', title: '月度收入趋势', subtitle: '连续三个月增长', data: [{ month: '10月', 收入: 360, 利润: 118 }, { month: '11月', 收入: 420, 利润: 142 }, { month: '12月', 收入: 500, 利润: 178 }], x: 'month', series: [{ key: '收入', name: '营业收入' }, { key: '利润', name: '毛利润' }], unit: '万元' },
      { type: 'chart', kind: 'donut', title: '收入构成', items: [{ label: '订阅', value: 720 }, { label: '服务', value: 360 }, { label: '其他', value: 200 }], unit: '万元' },
    ] },
    { type: 'section', title: '重点科目', children: [
      { type: 'table', navigation: true, sortable: true, selectable: true, pageSize: 5, expandable: true, caption: '点击列名可排序，勾选不会唤醒助手', columns: [{ key: 'item', label: '科目' }, { key: 'amount', label: '金额', align: 'right', format: { kind: 'currency', digits: 1 } }, { key: 'status', label: '状态' }], rows: [
        { item: '订阅收入', amount: 720.5, status: 'done', children: [{ note: '企业版贡献 410', owner: '增长组' }] },
        { item: '服务收入', amount: 359.5, status: 'done' }, { item: '交付成本', amount: 310, status: 'running' }, { item: '研发投入', amount: 228, status: 'done' }, { item: '市场费用', amount: 96, status: 'pending' }, { item: '其他收入', amount: 200, status: 'pending' },
      ], totals: ['amount'] },
    ] },
    { type: 'grid', cols: 2, children: [
      { type: 'card', title: '任务推进', children: [{ type: 'tasks', items: [{ title: '核对财务口径', status: 'done', detail: '3 个科目已对齐', meta: '财务组 · 10:32' }, { title: '生成经营摘要', status: 'running', progress: 68, detail: '正在汇总渠道反馈' }, { title: '确认下季度目标', status: 'pending', detail: '等待负责人回复' }] }, { type: 'progress', label: '报告完成度', value: 72, tone: 'accent', hint: '还差最终结论校对' }] },
      { type: 'tabs', items: [{ label: '结论', content: '收入端连续增长，续约与交付毛利是下一阶段的重点。' }, { label: '风险', content: '活跃客户出现小幅回落，需要关注中小客户流失。' }, { label: '建议', content: '把服务续约与交付自动化列为一季度前两项重点。' }] },
    ] },
    { type: 'callout', tone: 'success', title: '结论', text: '收入结构更健康；下一步聚焦服务续约与交付毛利。' },
  ],
}, { title: '季度经营复盘' })

const more = doc('panels-02', {
  type: 'stack', children: [
    { type: 'grid', cols: 3, children: [
      { type: 'ring', label: '测试覆盖', value: 86, tone: 'success', caption: '核心路径' },
      { type: 'card', title: '发布结果', children: [{ type: 'result', status: 'success', title: '已部署到预发环境', summary: '48 项检查通过', items: [{ label: '版本', value: 'v2.4.0-rc.1' }, { label: '耗时', value: '2 分 18 秒' }] }] },
      { type: 'card', title: '通知', children: [{ type: 'notification', title: '审批已通过', text: '负责人同意进入灰度阶段。', tone: 'success', time: '刚刚' }, { type: 'rating', label: '本次体验', value: 4 }] },
    ] },
    { type: 'grid', cols: 2, children: [
      { type: 'error', title: '连接上游超时', message: '重试 3 次后仍未收到响应，其他任务未受影响。', code: 'UPSTREAM_TIMEOUT', detail: 'connect ETIMEDOUT 10.0.0.12:443\nretry=3 elapsed=9021ms', hint: '可以先查看日志，或稍后重试。' },
      { type: 'chart', kind: 'gauge', title: '服务健康度', label: 'SLA', value: 98.6, min: 0, max: 100, unit: '%' },
    ] },
    { type: 'card', title: '多任务看板', children: [{ type: 'taskBoard', columns: [{ status: 'pending', label: '待处理', items: [{ title: '补齐回归用例' }, { title: '更新变更日志' }] }, { status: 'running', label: '进行中', items: [{ title: '性能基准测试', progress: 42 }] }, { status: 'done', label: '已完成', items: [{ title: '安全扫描' }, { title: '依赖审计' }] }] }] },
    { type: 'grid', cols: 2, children: [
      { type: 'steps', title: '发布流程', items: [{ title: '构建', desc: '产物已校验', status: 'done' }, { title: '灰度', desc: '10% 流量', status: 'running' }, { title: '全量', desc: '等待灰度观察', status: 'pending' }] },
      { type: 'timeline', title: '变更记录', items: [{ time: '14:02', title: '提交审核', text: '变更单 CHG-281 已创建', done: true }, { time: '14:18', title: '审批通过', text: '两位负责人同意', tone: 'success', done: true }, { time: '14:31', title: '开始灰度', text: '当前流量 10%', tone: 'info' }] },
    ] },
    { type: 'log', title: '构建日志', height: 200, lines: [{ time: '14:00:01', level: 'cmd', text: '$ npm run check' }, { time: '14:00:03', level: 'ok', text: '✓ protocol 10 tests passed' }, { time: '14:00:05', level: 'warn', text: '! optional chunk mermaid is large (deferred)' }, { time: '14:00:08', level: 'ok', text: '✓ bundle built in 72ms' }] },
  ],
})

const charts = doc('charts-03', {
  type: 'stack', children: [
    { type: 'grid', cols: 2, children: [
      { type: 'chart', kind: 'bar', title: '渠道收入对比', data: [{ q: 'Q1', 直营: 220, 渠道: 140 }, { q: 'Q2', 直营: 260, 渠道: 180 }, { q: 'Q3', 直营: 280, 渠道: 240 }, { q: 'Q4', 直营: 320, 渠道: 300 }], x: 'q', series: [{ key: '直营' }, { key: '渠道' }], unit: '万元' },
      { type: 'chart', kind: 'hbar', title: '地区排行', data: [{ region: '华东', 收入: 450 }, { region: '华南', 收入: 310 }, { region: '华北', 收入: 280 }, { region: '西南', 收入: 160 }], x: 'region', series: [{ key: '收入' }] },
      { type: 'chart', kind: 'radar', title: '产品能力雷达', indicators: ['稳定性', '速度', '易用性', '扩展', '成本'], series: [{ key: '方案A' }, { key: '方案B' }], data: [{ name: '方案A', 方案A: 88, 方案B: 70 }, { name: '方案B', 方案A: 74, 方案B: 88 }] },
      { type: 'chart', kind: 'scatter', title: '投入与产出', data: [{ x: 12, y: 34 }, { x: 18, y: 46 }, { x: 24, y: 52 }, { x: 31, y: 68 }, { x: 38, y: 72 }], series: [{ key: '项目', x: 'x', y: 'y' }] },
      { type: 'chart', kind: 'bubble', title: '市场规模气泡', data: [{ x: 3, y: 42, size: 12, name: 'A' }, { x: 5, y: 58, size: 25, name: 'B' }, { x: 7, y: 48, size: 18, name: 'C' }, { x: 9, y: 72, size: 34, name: 'D' }], series: [{ key: '市场', x: 'x', y: 'y', size: 'size' }] },
      { type: 'chart', kind: 'heatmap', title: '时段活跃度', data: [{ day: '周一', hour: '上午', value: 12 }, { day: '周一', hour: '下午', value: 28 }, { day: '周二', hour: '上午', value: 18 }, { day: '周二', hour: '下午', value: 35 }, { day: '周三', hour: '上午', value: 24 }, { day: '周三', hour: '下午', value: 42 }], x: 'hour', y: 'day', value: 'value' },
      { type: 'chart', kind: 'funnel', title: '转化漏斗', steps: [{ label: '访问', value: 12000 }, { label: '注册', value: 6300 }, { label: '试用', value: 2800 }, { label: '付费', value: 860 }] },
      { type: 'chart', kind: 'sankey', title: '流量去向', links: [{ from: '搜索', to: '落地页', value: 52 }, { from: '社交', to: '落地页', value: 28 }, { from: '落地页', to: '注册', value: 40 }, { from: '落地页', to: '离开', value: 40 }, { from: '注册', to: '试用', value: 26 }, { from: '注册', to: '沉默', value: 14 }] },
      { type: 'chart', kind: 'geo', title: '区域数据地图', nameField: 'name', geojson: { type: 'FeatureCollection', features: [{ type: 'Feature', properties: { name: '华北' }, geometry: { type: 'Polygon', coordinates: [[[0, 0], [2, 0], [2, 2], [0, 2], [0, 0]]] } }, { type: 'Feature', properties: { name: '华南' }, geometry: { type: 'Polygon', coordinates: [[[3, 0], [5, 0], [5, 2], [3, 2], [3, 0]]] } }, { type: 'Feature', properties: { name: '西部' }, geometry: { type: 'Polygon', coordinates: [[[0, 3], [2, 3], [2, 5], [0, 5], [0, 3]]] } }] }, data: [{ name: '华北', value: 86 }, { name: '华南', value: 62 }, { name: '西部', value: 41 }], unit: '指数' },
    ] },
  ],
})

const specs = doc('specs-04', {
  type: 'stack', children: [
    { type: 'grid', cols: 2, children: [
      { type: 'ranking', title: '解决方案热度', items: [{ label: '自动化工作流', value: 96, unit: '%', trend: '+8' }, { label: '实时协作', value: 82, unit: '%', trend: '+3' }, { label: '离线优先', value: 64, unit: '%', trend: '-2' }, { label: '自托管', value: 51, unit: '%' }] },
      { type: 'financial', title: '季度利润表', period: '2026 Q4 · 人民币', currency: 'CNY', items: [{ label: '营业收入', value: 1280000, kind: 'income' }, { label: '营业成本', value: 520000, kind: 'cost', change: -4.2 }, { label: '毛利润', value: 760000, kind: 'subtotal' }, { label: '研发费用', value: 246000, kind: 'cost' }, { label: '净利润', value: 418000, kind: 'total', change: 12.4 }], notes: ['示例数据，不构成财务建议。'] },
    ] },
    { type: 'compare', title: '方案对比', rowLabel: '评估项', highlight: 1, columns: [{ label: '轻量版', icon: 'chart' }, { label: '专业版', icon: 'star', best: true }, { label: '企业版', icon: 'doc' }], rows: [{ label: '部署时间', hint: '首次上线', values: ['1 天', '3 天', '2 周'] }, { label: '自动扩容', values: [false, true, true] }, { label: '审计日志', values: [false, true, true] }, { label: '专属支持', values: [false, false, true] }] },
    { type: 'grid', cols: 2, children: [
      { type: 'pivot', title: '各区域渠道收入', rows: [{ region: '华东', channel: '直营', amount: 280 }, { region: '华东', channel: '渠道', amount: 170 }, { region: '华南', channel: '直营', amount: 210 }, { region: '华南', channel: '渠道', amount: 100 }, { region: '华北', channel: '直营', amount: 160 }, { region: '华北', channel: '渠道', amount: 120 }], rowsField: 'region', columnField: 'channel', valueField: 'amount', aggregate: 'sum', format: { kind: 'currency', currency: 'CNY', digits: 0 } },
      { type: 'stats', title: '区域汇总', columns: [{ key: 'region', label: '区域' }, { key: 'users', label: '用户数', format: {}, unit: '人' }, { key: 'nps', label: 'NPS', format: { digits: 1 } }], rows: [{ region: '华东', users: 3820, nps: 61.2 }, { region: '华南', users: 2310, nps: 58.4 }, { region: '华北', users: 1960, nps: 52.8 }] },
    ] },
  ],
})

const code = doc('code-05', {
  type: 'stack', children: [
    { type: 'code', title: '事件归约器', filename: 'reducer.ts', lang: 'ts', foldable: true, code: 'export function apply(state: State, event: Event) {\n  // 只处理完整事件\n  if (!event.complete) return state\n  return { ...state, ...event.patch }\n}' },
    { type: 'diff', title: '发布说明', filename: 'config.yaml', mode: 'unified', before: 'server:\n  host: localhost\n  port: 3080\ndebug: true', after: 'server:\n  host: 127.0.0.1\n  port: 3080\ndebug: false' },
    { type: 'grid', cols: 2, children: [
      { type: 'json', title: '接口响应', searchable: true, data: { ok: true, requestId: 'req_01H', metrics: { latency: 82, cached: false }, items: ['alpha', 'beta'] } },
      { type: 'yaml', title: '部署配置', text: 'name: rich-media\nreplicas: 2\nfeatures:\n  - charts\n  - interactions\nhealthy: true' },
    ] },
    { type: 'api', title: '创建报告', method: 'POST', url: 'https://api.example.com/v1/reports', headers: { 'Content-Type': 'application/json' }, query: { dryRun: 'false' }, body: { title: 'Q4', metrics: ['revenue'] }, status: 201, statusText: 'Created', duration: '82 ms', response: { id: 'rpt_9x2', status: 'ready' } },
    { type: 'grid', cols: 2, children: [
      { type: 'terminal', title: '构建输出', lines: [{ type: 'cmd', text: 'npm run build' }, 'vite v6 building for production...', { type: 'ok', text: '✓ 132 modules transformed.' }, { type: 'ok', text: '✓ built in 1.42s' }] },
      { type: 'fileTree', title: '工程目录', items: [{ name: 'src', type: 'dir', children: [{ name: 'client', type: 'dir', children: [{ name: 'engine.tsx', note: '核心' }, { name: 'charts.tsx' }] }, { name: 'shared', type: 'dir', children: [{ name: 'protocol.mjs' }] }] }, { name: 'package.json' }, { name: 'README.md', active: true }] },
    ] },
  ],
})

const diagrams = doc('diagrams-06', {
  type: 'stack', children: [
    { type: 'workflow', title: '交付流程', nodes: [{ id: 'a', label: '需求澄清', status: 'success' }, { id: 'b', label: '方案设计', status: 'success' }, { id: 'c', label: '实现与测试', status: 'running' }, { id: 'd', label: '灰度发布', status: 'pending' }, { id: 'e', label: '复盘', status: 'pending' }], edges: [{ from: 'a', to: 'b' }, { from: 'b', to: 'c' }, { from: 'c', to: 'd', label: '通过' }, { from: 'd', to: 'e' }] },
    { type: 'diagram', kind: 'architecture', title: '系统架构', direction: 'LR', nodes: [{ id: 'web', label: 'Web 聊天界面', tone: 'accent' }, { id: 'host', label: 'Host 服务', tone: 'info' }, { id: 'agent', label: 'Agent 运行时', tone: 'info' }, { id: 'tools', label: '工具与模型', tone: 'neutral' }, { id: 'session', label: '会话日志', tone: 'success' }], edges: [{ from: 'web', to: 'host', label: 'Remote' }, { from: 'host', to: 'agent' }, { from: 'agent', to: 'tools' }, { from: 'agent', to: 'session' }] },
    { type: 'grid', cols: 2, children: [
      { type: 'diagram', kind: 'mindmap', title: '发布准备', tree: { text: '上线准备', children: [{ text: '质量', children: [{ text: '回归测试' }, { text: '性能基线' }] }, { text: '沟通', children: [{ text: '发布说明' }, { text: '客服培训' }] }, { text: '风险', children: [{ text: '回滚预案' }] }] } },
      { type: 'diagram', kind: 'decision', title: '是否灰度', tree: { text: '监控正常？', children: [{ text: '扩大灰度', edgeLabel: '是', children: [{ text: '继续观察' }] }, { text: '立即回滚', edgeLabel: '否' }] } },
    ] },
    { type: 'diagram', kind: 'gantt', title: '迭代排期', unit: '天', tasks: [{ name: '需求与设计', start: 0, span: 4, progress: 100, group: '产品' }, { name: '核心开发', start: 3, span: 9, progress: 72, tone: 'accent' }, { name: '测试验收', start: 10, span: 5, progress: 20, tone: 'warn' }, { name: '灰度发布', start: 15, span: 3, progress: 0, tone: 'success' }] },
    { type: 'diagram', kind: 'sequence', title: '一次反馈请求', participants: [{ id: 'user', label: '用户' }, { id: 'ui', label: '富媒体面板' }, { id: 'host', label: 'DSH Host' }, { id: 'agent', label: 'Agent' }], messages: [{ from: 'user', to: 'ui', text: '选择方案 B' }, { from: 'ui', to: 'host', text: '提交结构化反馈' }, { from: 'host', to: 'agent', text: '普通用户消息 + 唤醒' }, { from: 'agent', to: 'host', text: '生成下一步回复' }, { from: 'host', to: 'ui', text: '新消息到达' }, { from: 'ui', to: 'user', text: '展示新方案' }] },
    { type: 'graph', title: '服务依赖拓扑', layout: 'force', nodes: [{ id: 'gw', label: '网关' }, { id: 'auth', label: '鉴权' }, { id: 'api', label: 'API' }, { id: 'db', label: '数据库' }, { id: 'cache', label: '缓存' }, { id: 'queue', label: '队列' }], edges: [{ from: 'gw', to: 'auth' }, { from: 'auth', to: 'api' }, { from: 'api', to: 'db' }, { from: 'api', to: 'cache' }, { from: 'api', to: 'queue' }], hint: '● 节点位置由内置轻量布局计算' },
  ],
})

const special = doc('special-07', {
  type: 'stack', children: [
    { type: 'math', title: '贝叶斯公式', expr: 'P(A\\mid B) = \\frac{P(B\\mid A)\\,P(A)}{P(B)}' },
    { type: 'math', title: '行内公式', display: false, expr: '\\sum_{i=1}^{n} i = \\frac{n(n+1)}{2}' },
    { type: 'grid', cols: 2, children: [
      { type: 'calendar', title: '发布日历', month: '2026-12', events: [{ date: '2026-12-30', title: '灰度观察', tone: 'info' }, { date: '2026-12-31', title: '回归验收', tone: 'warn' }, { date: '2026-12-18', title: '功能冻结', tone: 'success' }] },
      { type: 'stack', children: [{ type: 'countdown', title: '距离灰度结束', label: '倒计时', until: '2027-01-02T00:00:00+08:00' }, { type: 'countdown', title: '已结束', until: '2025-01-01T00:00:00+08:00', doneText: '已发布' }, { type: 'rating', label: '当前方案评分', value: 4.2, readonly: true }] },
    ] },
    { type: 'mermaid', title: 'Mermaid 流程图', source: 'flowchart LR\n  A[原始回复] --> B{是否结构化?}\n  B -->|是| C[dsh-ui 文档]\n  B -->|否| D[普通 Markdown]\n  C --> E[注册表渲染]\n  E --> F[可降级源码]' },
  ],
})

const interact = doc('interact-08', {
  type: 'stack', children: [
    { type: 'chooser', title: '请选择发布节奏', description: '提交后会作为你的选择发回当前对话。', allowComment: true, options: [
      { id: 'lean', label: '轻量上线', description: '最快可用，人工运维较多。', tag: '速度优先', features: ['1 周交付', '成本较低'] },
      { id: 'balanced', label: '平衡方案', description: '自动化与成本的折中。', recommended: true, tag: '均衡', features: ['3 周交付', '自动扩容', '故障可恢复'] },
      { id: 'enterprise', label: '企业方案', description: '合规与专属支持优先。', features: ['高可用', '审计日志', '专属支持'] },
    ] },
    { type: 'callout', tone: 'info', text: '选择只表达你的意向，不会直接执行部署。真正的工具调用仍走 DSH 原生审批。' },
    { type: 'form', id: 'release-form', title: '发布前确认', description: '带 * 的为必填；提交不会执行命令。', columns: 2, resetable: true, submitLabel: '提交发布偏好', fields: [
      { id: 'owner', label: '负责人', type: 'input', placeholder: '输入姓名', required: true },
      { id: 'window', label: '期望日期', type: 'date', required: true },
      { id: 'scope', label: '发布范围', type: 'select', options: ['灰度 10%', '灰度 30%', '全量'], default: '灰度 10%' },
      { id: 'environment', label: '环境', type: 'radio', options: ['预发', '生产'], default: '预发' },
      { id: 'notify', label: '通知相关同学', type: 'checkbox', options: ['研发', '客服', '销售'], default: ['研发'] },
      { id: 'observe', label: '开启自动监控', type: 'switch', default: true },
      { id: 'confidence', label: '上线信心', type: 'slider', min: 0, max: 100, step: 5, default: 80, unit: '%' },
      { id: 'tags', label: '关注标签', type: 'tags', default: ['稳定性'], placeholder: '输入后回车' },
      { id: 'note', label: '补充说明', type: 'textarea', rows: 3, placeholder: '可填写回滚条件、联系人等', hint: '最多 4000 字，草稿只在当前页面有效' },
    ] },
    { type: 'grid', cols: 2, children: [
      { type: 'product', title: '专业版', subtitle: '团队协作', badge: '推荐', price: '¥ 99', unit: '/ 人 / 月', description: '适合需要自动化、可控发布和更多协作席位的团队。', features: ['无限报告', '流式更新', '自动扩容', '专属支持'], cta: { label: '选择专业版', value: 'pro' }, tone: 'accent' },
      { type: 'stack', children: [{ type: 'confirm', title: '确认发布计划？', text: '你正在确认将灰度比例设为 10%，观察窗口为 24 小时。', confirmLabel: '确认选择', cancelLabel: '再看看', confirmValue: 'release-plan-approved-intent', tone: 'info' }, { type: 'actions', buttons: [{ label: '查看方案', value: 'view-plan' }, { label: '暂不处理', value: 'skip', kind: 'ghost', disabled: true }, { label: '归档本次选择', value: 'archive', kind: 'danger', confirm: '确认归档本次选择？这会作为反馈发回助手。' }] }] },
    ] },
  ],
})

const degrade = doc('degrade-09', { type: 'stack', children: [
  { type: 'callout', tone: 'info', text: '下面包含未知组件、危险链接与普通节点；未知的部分局部降级，其他仍然显示。' },
  { type: 'hologram', title: '不存在的组件', data: [1, 2, 3] },
  { type: 'image', src: 'javascript:alert(1)', alt: '恶意地址不会被渲染' },
  { type: 'markdown', text: '普通 **粗体**、`inline` 与 [安全链接](https://example.com) 保持正常。\n\n<script>alert(1)</script> 只会作为文字出现。' },
  { type: 'html', title: '安全 HTML 预览', html: '<h3 style="color:#4664dd;margin:0 0 8px">交付摘要</h3><p>样式可以显示，但脚本不能执行。</p><script>parent.document.body.dataset.pwned="yes"</script><img src=x onerror="parent.document.body.dataset.pwned=123">' },
  { type: 'progress', label: '邻近节点正常', value: 100, tone: 'success' },
] })

const streaming = [
  JSON.stringify({ op: 'open', v: 1, id: 'stream-demo', title: '构建进行中' }), JSON.stringify({ op: 'add', parent: 'root', node: { type: 'card', id: 'stream-root', title: '实时任务', children: [{ type: 'tasks', id: 'live-tasks', items: [{ title: '解析协议', status: 'done' }, { title: '编译客户端', status: 'running', progress: 45 }, { title: '回归测试', status: 'pending' }] }, { type: 'progress', id: 'live-progress', label: '构建进度', value: 45 }] } }), JSON.stringify({ op: 'add', parent: 'stream-root', node: { type: 'log', id: 'live-log', lines: ['已接收 12 个组件模块'] } }),
].join('\n') + '\n' + '{"op":"set","path":["live-progress"],"props":{"value":"半'

const modern = doc('modern-insight-01', { type: 'report', title: '经营驾驶舱 · 现代信息层级', subtitle: '主次分明的 Bento 布局、指标微趋势、利润桥与可核验来源', meta: '演示数据 · 非真实业务结论', children: [
  { type: 'bento', cols: 4, gap: 'md', children: [
    { type: 'metric', label: '营业收入', value: 12800000, format: { kind: 'currency', currency: 'CNY', digits: 0 }, delta: 18.4, deltaLabel: '同比', hint: '连续 6 个月增长', spark: [8.2, 8.8, 9.5, 9.1, 10.4, 11.2, 11.8, 12.6, 12.8], bentoSpan: 'hero', tone: 'accent' },
    { type: 'metric', label: '毛利率', value: 0.418, format: { kind: 'percent', digits: 1 }, delta: 2.1, spark: [0.38, 0.39, 0.392, 0.401, 0.405, 0.418] },
    { type: 'metric', label: '活跃客户', value: 8620, delta: -1.8, deltaLabel: '环比', hint: '连续两月回落', spark: [9210, 9190, 9040, 8990, 8800, 8620] },
    { type: 'metric', label: '续费率', value: 0.913, format: { kind: 'percent', digits: 1 }, delta: 1.8, spark: [0.872, 0.881, 0.894, 0.903, 0.913], bentoSpan: 'wide' },
    { type: 'metric', label: 'NPS', value: 61, delta: 3.2, hint: '推荐者占比提升', spark: [52, 53, 55, 57, 58, 61], bentoSpan: 'wide' },
    { type: 'card', title: '本期结论', subtitle: '用一个主判断统领数据', bentoSpan: 'wide', children: [{ type: 'markdown', text: '增长主要来自 **企业版续约与增购**；活跃客户下降与续费率上升同时出现，说明小客户流失、核心客户更稳。\n\n- 优先看企业版扩张\n- 核查中小客户流失\n- 研发投入仍是最大利润扣减' }] },
  ] },
  { type: 'grid', cols: 2, children: [
    { type: 'chart', kind: 'waterfall', title: '利润桥：从毛利到净利润', subtitle: '红色为扣减项，蓝色为最终利润', totalLabel: '净利润', data: [{ stage: '毛利', v: 760 }, { stage: '研发', v: -246 }, { stage: '销售', v: -128 }, { stage: '管理', v: -64 }, { stage: '税费', v: -44 }], x: 'stage', series: [{ key: 'v', name: '利润变化' }], unit: '万元' },
    { type: 'chart', kind: 'treemap', title: '收入构成：先看大头', items: [{ name: '企业版', value: 520, children: [{ name: '年付', value: 380 }, { name: '增购', value: 140 }] }, { name: '专业版', value: 310 }, { name: '实施服务', value: 180 }, { name: '培训', value: 90 }, { name: '其他', value: 60 }], series: [{ key: 'value' }] },
  ] },
  { type: 'tabs', title: '切换阅读视图', items: [
    { label: '结论摘要', content: '收入增长由企业版续约与增购驱动；研发投入是利润桥中最大的扣减项。' },
    { label: '关键动作', children: [{ type: 'steps', items: [{ title: '保住核心续约', desc: '企业版续费率保持在 95% 以上', status: 'done' }, { title: '降低小客户流失', desc: '定位流失前 20% 账户的共性', status: 'running' }, { title: '复核研发投入产出', desc: '按产品线对齐投入与增购收入', status: 'pending' }] }] },
    { label: '数据口径', content: '演示数据，仅用于展示口径切换与键盘导航；不构成真实经营结论。' },
  ] },
  { type: 'sources', title: '可核验来源', note: '来源由回复作者提供，请打开原文核对；摘要只概括要查看的部分。', items: [
    { title: 'Explainable AI in Chat Interfaces', url: 'https://www.nngroup.com/articles/explainable-ai/', publisher: 'Nielsen Norman Group', tag: 'UX 研究', snippet: '讨论 AI 聊天中的来源解释：帮助用户判断何时需要核验，而不是用看似可靠的引用替代判断。' },
    { title: 'What’s New in WCAG 2.2', url: 'https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/', publisher: 'W3C WAI', date: '2023-10-05', tag: '标准', snippet: '焦点可见性、最小目标尺寸、拖拽操作的单指针替代等无障碍要求。' },
  ] },
] })

export const samples = [
  { group: 'report', name: '完整经营报告 · 指标 + 图表 + 表格 + 任务 + 结论', code: report },
  { group: 'status', name: '状态、任务、通知与日志', code: more },
  { group: 'charts', name: '九类 ECharts 图表', code: charts },
  { group: 'data', name: '排名、财务、对比、透视与汇总', code: specs },
  { group: 'code', name: '代码、差异、树形数据、API、终端与目录', code: code },
  { group: 'diagrams', name: '分层图、架构、思维导图、决策树、甘特、时序与拓扑', code: diagrams },
  { group: 'special', name: '公式、日历、倒计时与 Mermaid', code: special },
  { group: 'interact', name: '方案选择、完整表单、产品卡与确认', code: interact },
  { group: 'degrade', name: '未知组件与恶意输入局部降级', code: degrade },
  { group: 'stream', name: '流式操作最后一行尚未完整', code: streaming, streaming: true },
  { group: 'stream', name: '最终仍不合法的文档退回原文', code: '{ "v": 1, "id": "broken", "root": {"type": "text"} ', streaming: false },
  { group: 'plain', name: '普通 dsh-ui 之外的 Markdown 不受影响', code: '这不是 dsh-ui', streaming: false },
  { group: 'modern', name: '现代 AI 信息层级：Bento、微趋势、瀑布桥、树图、来源卡', code: modern },
]
