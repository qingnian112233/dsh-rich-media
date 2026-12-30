/**
 * 给 Agent 的按需使用说明。普通对话只看到 Host 的一小段提示；
 * 真正写文档前再查具体类别，避免把整本手册长期塞进每轮上下文。
 */
export const GUIDE_TOPICS = ['core', 'layout', 'data', 'charts', 'media', 'status', 'code', 'diagram', 'interact', 'recipes']

const GUIDES = {
  core: `# core · dsh-ui v1 核心契约

只有需要比纯文字更清楚的展示时才使用；普通问答、简单列表、短代码保持原 Markdown。数据优先用结构化表格；只有趋势、分布或比较确实需要形状时才配图，一屏不要堆满同权重卡片。执行状态用任务/进度/日志，复杂分析才组合成报告。不要为显摆堆组件，不要编造数据或来源。

在最终助手回复中写语言为 \`dsh-ui\` 的围栏。默认写一个完整 JSON 文档；可以写多个围栏组成多节。JSON 必须是严格双引号，不能注释，不能尾逗号。

\`\`\`dsh-ui
{"v":1,"id":"demo-1","title":"可选标题","root":{"type":"stack","gap":"md","children":[{"type":"heading","text":"标题"},{"type":"metrics","items":[{"label":"收入","value":1280,"unit":"万元","delta":12.4}]},{"type":"callout","tone":"success","title":"结论","text":"核心信息放这里。"}]}}
\`\`\`

- 根文档字段：v=1，id（字母开头，字母数字 _ . : -，最多80位，整篇唯一），可选 title，root 节点。
- 节点：type 必填，id 可选取且整篇唯一；布局节点有 children；slot 可设 full/half/third/two-thirds。
- 一个文档最多 1500 节点、深度 24；表格最多 6000 行。尽量简洁，不要放超长无意义数据。
- 模型提供的 HTML/脚本不执行。链接只允许 http/https。没有对应字段或组件时，宁可退回普通 Markdown。联网事实或需要核验的数据可加 sources 来源卡，只列真实提供过的来源，不编造引用或摘要。
- 长任务实时更新可用逐行 JSON 操作：先 {"op":"open","v":1,"id":"live-1","title":"…"}，再每行一个 {"op":"add","parent":"root","node":…} 或 {"op":"add","parent":"父节点id","node":…}；修改用 {"op":"set","path":["节点id"],"props":{"value":80}}；最后一行 {"op":"end"}。每一行必须是完整 JSON。普通报告仍优先完整文档。

主要入口：
- 需要字段细节时调用 rich_media_guide 工具，topic 见：${GUIDE_TOPICS.join('、')}；all 一次取全部。
- layout：排版/卡片/折叠/标签页/文本/公式；data：指标、表格、透视、排名、财务、对比；charts：全部图表；media：图片音视频；status：提示、进度、任务、日志；code：代码/差异/JSON/YAML/API/目录；diagram：Mermaid/流程/架构/思维/组织等；interact：表单/选择/评分/日历；recipes：完整组合示例。`,
  layout: `# layout 与文档内容

通用容器：stack{gap:sm|md|lg,children}、grid{cols:2|3|4,children}、bento{cols?:2|3|4,gap?,children} 非对称主次布局（子节点可加 bentoSpan:"wide"|"tall"|"hero"|"full"，窄屏自动塌缩）、columns{children}、card{title?,subtitle?,tone?,children}、section{title?,subtitle?,collapsible?,open?,children}、report{title,subtitle?,meta?,children}。
切换与导航：tabs{items:[{label,content? 或 children?}]}；accordion{items:[{title,text? 或 children?}],open?}；toc{items:[{label,href}]} 仅页内锚点 #id；footnotes{items:[{id,text}]}。
文字：heading{text,level:1-4}、text{text,tone?,size?}、markdown{text} 只支持基础 Markdown（标题、粗斜体、行内代码、列表、引用、链接，不执行 HTML）、callout{tone:info|success|warn|danger|tip,title?,text?,items?[string] 或 children?}、badge{text,tone?}、quote{text,source?}、summary{title?,items:[string] 或 [ {label,value}]}、divider。
来源：sources（别名 citations）{title?,items:[{title,url,publisher?,date?,snippet?,tag?}],note?} 可核验来源卡；只放真实来源，页面默认提示读者打开原文核对。没有真实来源就不要写 sources。
组合提示：报告用 report 包住 metrics/bento/section/table；需要主次节奏时用 bento，不要所有卡片一样大；不要过深嵌套。`,
  data: `# data · 数据与统计

- metric{label,value,unit?,delta?,deltaLabel?,tone?,hint?,icon?,spark?:number[]} 单指标；spark 是最多约 48 个等距数值点的微型趋势线，省掉一张大图也能看出方向；metrics{items:[metric…]} 多指标面板。核心指标可放 bento 的 hero 格，占 2×2。
- table{title?,columns:[{key,label?,align?:left|right|center,format?:{kind?:number|percent|currency,digits?,currency?,compact?},width?}],rows:[object…],rowsKey? 嵌套值?,groupBy?,totals?:boolean|string[],caption?,striped?,sortable?,selectable?,pageSize?,expandable?:boolean,initialSort?:{key,dir:asc|desc},emptyText?,navigation?:boolean}。可做明细表、多级分组表、排行、财务明细。金额用 format.currency；列宽由组件自适应，表格可横向滚动。
- pivot{title?,rows:object[],rowsField,columnField,valueField,aggregate:sum|avg|count|min|max,format?,totals?} 数据透视。
- ranking{title?,items:[{label,value,unit?,hint?,trend?}],max?} 排行榜。
- financial{title,period?,currency?,items:[{label,value,kind?:income|cost|profit|subtotal|total,hint?,change?}],notes?:string[]} 简明财务汇总。
- stats{title?,columns:[{label,value,unit?,hint?,tone?}],rows:[object…]} 汇总统计面板。
- compare{title?,columns:[{label,value,best?,tone?}],rows:[{label,values:[…],hint?}],highlight?:number} 数据/方案对比；也可直接用 grid+card。
- table 开启 sortable/selectable 后是本地交互；不会唤醒模型。`,
  charts: `# charts · 图表

统一用 chart 节点：{type:"chart",kind:"…",title?,subtitle?,data:[object…],x:"类别字段",series:[{key:"数值字段",name?,color?,stack?:boolean,area?:boolean}],unit?,height?,legend?,numbers?:boolean,delta?:{value,label?},pairs?:[]}。

支持 kind：line、area、bar、hbar、pie、donut、radar、scatter、bubble、heatmap、funnel、sankey、gauge、geo、waterfall、treemap。
- line/area/bar/hbar：data 行对象 + x 字段 + series；area 可用 kind=area 或 series.area=true。
- pie/donut：series 的第一项 key 作为数值字段；数据行可带 name 或 label 字段；也可传 items:[{label,value}]。
- radar：indicators:[string] 或 [{label,max}]，series 为对比对象；data 每行一个被评对象。
- scatter/bubble：x,y 数值字段；bubble 第三项 size 字段。
- heatmap：x,y,value 数值或类别字段；sankey：links:[{from,to,value}]；funnel：steps 或 data 的 name/value；gauge：value,min?,max?,unit?,label?。
- geo：geojson（FeatureCollection 或 Feature 对象）+ data:[{name,value}]，可选 mapName、unit、showLegend。地图只显示内联 GeoJSON，不请求在线瓦片。
- waterfall：data 每行一个阶段变化量（series 第一项为数值字段，正负表示增减），按顺序累积并自动追加总计柱；适合利润桥、预算差异。showTotal:false 可隐藏总计，totalLabel 可改总计名。
- treemap：items 或 data 为 [{name,value,children?}]，用面积展示构成；颜色只用于分组区分，数值仍靠面积和提示。类别太多时先合并成“其他”。
- 颜色可省略，使用统一主题色板；数值轴默认适配。大数据先聚合或抽样。图表是 SVG/Canvas，必须配标题或附近表格说明含义。`,
  media: `# media · 图片与媒体

- image{src,alt,caption?,width?,align?,zoom?:true}；src 用 https/http 或 base64 png/jpeg/gif/webp/avif data URL。
- gallery{title?,items:[{src,alt?,caption?,tag?}],columns?:2-5}；点击打开灯箱。
- imageCompare{before:{src,label},after:{src,label},alt?} 可拖动对比图。
- video{src,poster?,title?,caption?}；audio{src,title?,artist?,caption?}；file{name,size?,type?,url?,description?,preview?}；html{title?,caption?,html,height?:160-720} 安全 HTML 页面预览（沙箱、无脚本、无外网资源）。
- 不读取任意本地文件、不自动加载 map tiles。远程图片/视频由浏览器直接访问，敏感场景使用内联数据或不要放远程地址。只有 http/https 会生成可点击/可播放地址。`,
  status: `# status · 状态、任务与工作流

- alert{tone:info|success|warn|danger,tip?,title?,text?,items?,dismissible?}；badge{text,tone?}；notification{title,text,tone?,time?,actions?:[{label,value}]}。
- progress{label?,value:0-100?,unit?,tone?,indeterminate?,hint?}；ring{label?,value,tone?,size?,caption?}；loading{text?,tone?}。
- result{title,status:success|error|warn|pending,summary?,items?:[{label,value}],actions?:[{label,value}]}；error{title?,message,code?,detail?,retryLabel?,hint?}。
- tasks{title?,items:[{id?,title,status:pending|running|done|failed|blocked,detail?,progress?:0-100,meta?}],showProgress?}；taskBoard{title?,columns:[{status,label,items:[…]}]}；steps{title?,items:[{title,desc?,status?}],current?,orientation?:vertical|horizontal}。
- timeline{title?,items:[{time,title,text?,tone?,done?}]}；log{title?,lines:[string|{time?,level?,text}],height?,follow?:true}。
- workflow{title?,nodes:[{id,label,status?,detail?,tone?}],edges:[{from,to,label?}],direction?:LR|TB}；graph{title?,nodes:[{id,label?,group?,x?,y?,value?,tone?}],edges:[{from,to,label?,directed?,weight?}],layout?:force|circular|layered,hint?}；dependencies 可直接用 workflow 或 graph，以 status 表达阻塞/完成。
- 任务进度是给定快照；需要边生成边增长时用逐行操作 set 更新 value/status。`,
  code: `# code · 代码与开发工具

- code{code,lang?,title?,filename?,collapsed?:boolean,foldable?:boolean,lines?:[start,end]?,showLineNumbers?:boolean}；多语言基础高亮；折叠/复制在本地工作。
- diff{before,after,lang?,filename?,mode?:unified|split,title?} 或 diff{lines:[{type:add|del|context,text}],mode?}；自动按行 LCS 比较小文件。
- json{data:任意 JSON 值,title?,expanded?:boolean,searchable?:boolean}；yaml{text,title?,expanded?:boolean}。YAML 解析失败也只是文本展示。
- api{title?,method?:GET|POST|PUT|PATCH|DELETE,url,headers?:object,query?:object,body?:任意 JSON,status?:number,statusText?,duration?,response?:任意 JSON|string,responseHeaders?:object}。
- terminal{title?,lines:[string|{text,type?:cmd|ok|err|warn|dim}],prompt?}；fileTree{title?,items:[{name,children?:[…],type?:file|dir,note?,active?}]}。
- 代码内容只作为文本显示，绝不执行。大段代码用 collapsible/code.foldable 控制高度。`,
  diagram: `# diagram · 图形、结构与公式

- mermaid{source,title?,caption?,height?,zoom?:true}：Mermaid 文本源；需要懒加载引擎。支持 flowchart、sequenceDiagram、gantt、classDiagram、stateDiagram、mindmap 等；引擎不可用时显示源码。
- diagram{kind:"architecture|mindmap|org|decision|topology|gantt|sequence",title?,…}：结构化图形，不依赖 Mermaid。architecture/org/topology 用 nodes:[{id,label,detail?,tone?,column?,row?}] + edges:[{from,to,label?,dashed?}]；mindmap 用 {text,children:[…]} 递归；decision 用相同树形 children，边可带 label（是/否）；gantt 用 tasks:[{name,start:0,span:天数,group?,progress?,tone?}]，unit?；sequence 用 participants:[{id,label?}],messages:[{from,to,text,type?:solid|dashed|note}]。
- math{expr,display?:true,title?}：TeX 公式（KaTeX 懒加载）；支持常用 TeX；引擎不可用时显示 TeX 原文。行内公式用普通 Markdown $…$。
- calendar{title?,month:"2027-01" 或 date:"2027-01-15",events:[{date:"YYYY-MM-DD",title,tone?}],compact?}；countdown{title?,until:带时区 RFC3339 时间,label?,doneText?}；countdown 在浏览器按真实时间更新。
- rating{label?,value:0-5,max?:5,readonly?,interactive?}；readonly 只展示，interactive 本地可选择。`,
  interact: `# interact · 交互组件

只有真正需要用户做选择/填写并让 Agent 下一步处理时才用。纯查看交互（标签页、折叠、排序、分页、灯箱）不必写提交动作。

- form{id,title?,description?,fields:[…],values?:{id:初始值},submitLabel?,submitValue?,resetable?,note?,columns?:1|2}。字段 type：input{id,label,placeholder?,hint?,required?,default?,maxLength?}、textarea{…,rows?}、select{options:[string|{label,value}],…}、radio{options,…}、checkbox{options,label?,…}、switch{label,default?,…}、slider{min,max,step,default,unit?,…}、date{min?,max?,…}、tags{default?:string[],placeholder?,…}。所有字段都有唯一 id。required 字段在提交时本地校验。form.submitValue 是提交事件名（默认 submit）。
- actions{buttons:[{label,value?,kind?:primary|secondary|ghost|danger,confirm?:string,disabled?,action?:string}],align?,on?:string}；点击会提交 {kind:"action",value} 给 Agent；danger 或 confirm 需二次确认。actions 不授予工具权限，只反馈用户选择。
- chooser{title?,description?,options:[{id,label,description?,tag?,recommended?,features?:string[],tone?}],submitLabel?,allowComment?,commentLabel?} 多方案选择；提交选中 id 和可选 comment。product{title,subtitle?,media?:image 字段{src,alt},badge?,price?,unit?,features?:string[],description?,cta?:{label,value},compareAt?} 用于产品/方案卡；多个放 grid。
- rating 放在其他文档上下文时可用；交互式确认 panel 用 confirm{title,text,confirmLabel?,cancelLabel?,confirmValue?,tone?}，只是用户意向，不批准工具权限。
- table 的 selectable/sortable 是本地交互；提交型控件统一由 Host 反馈为普通用户消息。` ,
  recipes: `# recipes · 组合配方与完整示例

1) 经营复盘：report → heading/markdown → metrics → grid(cols=2)[chart line, chart donut] → section(title="明细")[table] → callout结论。2) 构建状态：card[heading,tasks,progress,log]；长任务用逐行操作更新。3) 方案选择：report → imageCompare/gallery → grid[table对比, chooser]。4) 架构说明：report → grid[diagram architecture, card(text/code)] → table参数。5) KPI 小卡片直接 metrics，不要再套三层大卡片。

\`\`\`dsh-ui
{"v":1,"id":"ops-review-01","title":"季度经营复盘","root":{"type":"report","title":"季度经营复盘","subtitle":"收入、利润与重点风险","children":[{"type":"metrics","items":[{"label":"营业收入","value":1280,"unit":"万元","delta":12.4,"deltaLabel":"环比"},{"label":"毛利率","value":0.418,"format":{"kind":"percent","digits":1},"delta":2.1},{"label":"活跃客户","value":8620,"delta":4.8}]},{"type":"grid","cols":2,"children":[{"type":"chart","kind":"area","title":"月度收入趋势","data":[{"month":"10月","收入":360},{"month":"11月","收入":420},{"month":"12月","收入":500}],"x":"month","series":[{"key":"收入","name":"营业收入"}],"unit":"万元"},{"type":"chart","kind":"donut","title":"收入构成","items":[{"label":"订阅","value":720},{"label":"服务","value":360},{"label":"其他","value":200}],"unit":"万元"}]},{"type":"table","title":"重点科目","columns":[{"key":"item","label":"科目"},{"key":"amount","label":"金额","align":"right","format":{"kind":"currency","digits":1}},{"key":"status","label":"状态"}],"rows":[{"item":"订阅收入","amount":720,"status":"达成"},{"item":"交付成本","amount":310,"status":"正常"}],"totals":["amount"]},{"type":"callout","tone":"success","title":"结论","text":"收入连续增长；下一步聚焦服务续约与交付毛利。"}]}}
\`\`\`

\`\`\`dsh-ui
{"v":1,"id":"choose-stack-01","root":{"type":"report","title":"三种部署方案","children":[{"type":"chooser","title":"请选择方向","description":"提交后会作为你的选择发回当前对话。","options":[{"id":"lean","label":"轻量上线","description":"最快可用，人工运维较多。","tag":"速度优先","features":["1周交付","成本低"]},{"id":"balanced","label":"平衡方案","recommended":true,"tag":"推荐","description":"自动化与成本的折中。","features":["3周交付","自动扩容","故障可恢复"]}],"allowComment":true},{"type":"callout","tone":"info","text":"选择只表达你的意向，不会直接执行部署。"}]}}
\`\`\`

常用 tone：info、success、warn、danger、tip 或 neutral。每个节点保持简洁；不要重复输出同一数据。` ,
}

/** 按主题取说明；unknown topic 返回核心契约而不是报错。 */
export async function pickGuide(topic) {
  const key = typeof topic === 'string' ? topic.trim().toLowerCase() : 'core'
  if (key === 'all') return GUIDE_TOPICS.map(name => GUIDES[name]).join('\n\n---\n\n')
  return GUIDES[key] ?? GUIDES.core
}

export const GUIDE_SUMMARY = 'rich_media_guide 是 dsh-ui 富媒体组件的按需说明书。只有当 dsh-ui 规则要求查字段细节时调用；普通回答不调用。topic 可选 core/layout/data/charts/media/status/code/diagram/interact/recipes/all。'
