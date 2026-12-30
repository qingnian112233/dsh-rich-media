import { build } from 'esbuild'
import { mkdirSync, rmSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const lib = path.join(root, 'lib')
rmSync(lib, { recursive: true, force: true })
mkdirSync(lib, { recursive: true })

// Host 半侧直接编译成 Node 能读的 ESM；共享协议一起打进去，安装目录不依赖源码相对路径。
await build({
  entryPoints: [path.join(root, 'src/host/index.ts')],
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node20',
  outfile: path.join(lib, 'index.js'),
  logLevel: 'info',
})

const pkg = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'))

async function bundleCjs(entry, external = []) {
  const result = await build({
    entryPoints: [entry],
    bundle: true,
    platform: 'browser',
    format: 'cjs',
    target: ['es2022'],
    write: false,
    external,
    jsxFactory: 'React.createElement',
    jsxFragment: 'React.Fragment',
    loader: { '.css': 'text' },
    define: { 'process.env.NODE_ENV': '"production"' },
    logLevel: 'silent',
  })
  return result.outputFiles[0].text
}

function wrap(code, { id, chunk } = {}) {
  const chunkField = chunk ? `,chunk:${JSON.stringify(chunk)}` : ''
  return [
    `window.__ModuleLoader__.load({id:${JSON.stringify(id)}${chunkField},factory:require=>{`,
    'var module={exports:{}};var exports=module.exports;',
    'const __prevAsync=globalThis.__DSH_RM_ASYNC__;',
    'globalThis.__DSH_RM_ASYNC__=(s)=>require.async(s);',
    'try{',
    code,
    '}finally{',
    'if(__prevAsync===undefined)delete globalThis.__DSH_RM_ASYNC__;else globalThis.__DSH_RM_ASYNC__=__prevAsync;',
    '}',
    'return module.exports;',
    '}});',
  ].join('\n')
}

const clientCode = await bundleCjs(path.join(root, 'src/client/index.tsx'), ['react'])
writeFileSync(path.join(lib, 'client.js'), wrap(clientCode, { id: pkg.name }))

// 重引擎各占一个 DSH 客户端 chunk，只有真正用到时才下载和执行。
// KaTeX 的版式依赖自身 CSS 和字体：构建时把 woff2 内联进懒加载块，断网、换主题和 DSH 升级都不会掉样式。
const katexCssPath = path.join(root, 'node_modules/katex/dist/katex.min.css')
if (existsSync(katexCssPath)) {
  let cssText = readFileSync(katexCssPath, 'utf8')
  const fontDir = path.join(root, 'node_modules/katex/dist/fonts')
  // 现代浏览器都支持 woff2；去掉 woff/ttf 后备，懒加载块少背约 1 MiB。
  cssText = cssText.replace(/,(?:url\(fonts\/[^)]+\.woff\) format\("woff"\)|url\(fonts\/[^)]+\.ttf\) format\("truetype"\))/g, '')
  cssText = cssText.replace(/url\((['"]?)fonts\/([^)'"]+)\1\)/g, (whole, _quote, file) => {
    const ext = path.extname(file).slice(1).toLowerCase()
    const mime = { woff2: 'font/woff2', woff: 'font/woff', ttf: 'font/ttf' }[ext]
    const fontPath = path.join(fontDir, file)
    if (!mime || !existsSync(fontPath)) return whole
    return `url(data:${mime};base64,${readFileSync(fontPath).toString('base64')})`
  })
  writeFileSync(path.join(root, 'src/client/katex-css.generated.ts'), `// 由 scripts/build.mjs 生成：KaTeX CSS 与字体。不要手改。\nexport default ${JSON.stringify(cssText)}\n`)
}
const vendors = [
  ['echarts', 'src/client/vendor-echarts.ts'],
  ['katex', 'src/client/vendor-katex.ts'],
  ['mermaid', 'src/client/vendor-mermaid.ts'],
]
for (const [name, rel] of vendors) {
  const chunk = `client.${name}.js`
  try {
    const code = await bundleCjs(path.join(root, rel))
    writeFileSync(path.join(lib, chunk), wrap(code, { id: pkg.name, chunk }))
    console.log(`built ${chunk} (${(code.length / 1024).toFixed(0)} KiB raw)`)
  } catch (error) {
    // 可选引擎失败不能挡住核心包构建；页面上该组件会退回源码。
    console.warn(`optional chunk ${name} failed: ${error.message}`)
  }
}

if (!existsSync(path.join(lib, 'client.js')) || !existsSync(path.join(lib, 'index.js'))) {
  throw new Error('build output missing')
}
console.log('built lib/index.js and lib/client.js')
