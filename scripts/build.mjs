/* 构建：把拆分的源码装回完全自包含的单文件 HTML
   - 标准版：dist/题目检测生成器.html
   - 兼容版：dist/题目检测生成器-兼容版.html（面向 Edge 92 等旧内核 / 无独显 / 离线环境）
*/
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const src = (p) => fs.readFileSync(path.join(root, 'src', p), 'utf8');
const OUT_STD = path.join(root, 'dist', '题目检测生成器.html');
const OUT_COMPAT = path.join(root, 'dist', '题目检测生成器-兼容版.html');

const builderCss = src('builder.css');
const compatCss = src('compat.css');
const appJs = [src('app-core.js'), src('app-import.js'), src('app-pdf.js'), src('app-ui.js')].join('\n\n');
const compatPolyfills = src('compat-polyfills.js');
const quizCss = src('quiz.css');
const compatQuizCss = src('compat-quiz.css');
const quizJs = src('quiz.js');

/* PDF.js（Apache-2.0）：主文件直接内联，worker 作为字符串按需求值，CMap 只内置中文 GB 系 */
const pdfjsDir = path.join(root, 'vendor', 'pdfjs');
const pdfjsMain = fs.readFileSync(path.join(pdfjsDir, 'pdf.min.js'), 'utf8');
const pdfjsWorker = fs.readFileSync(path.join(pdfjsDir, 'pdf.worker.min.js'), 'utf8');
if (/<\/script/i.test(pdfjsMain)) throw new Error('pdf.min.js 含有 </script，不能直接内联');
const cmapDir = path.join(pdfjsDir, 'cmaps');
const cmapData = {};
for (const name of fs.readdirSync(cmapDir)) {
  if (!name.endsWith('.bcmap')) continue;
  cmapData[name.slice(0, -'.bcmap'.length)] = fs.readFileSync(path.join(cmapDir, name)).toString('base64');
}
const pdfjsDataJs = 'var PDFJS_WORKER_SOURCE = ' + jsStringLiteral(pdfjsWorker) + ';\n' +
  'var PDF_CMAP_DATA = ' + JSON.stringify(cmapData) + ';';

function jsStringLiteral(text) {
  return JSON.stringify(text)
    .replace(/<\//g, '<\\/')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

/* 兼容版不启用 UA 自动流畅模式脚本（静态皮肤本身就是轻量模式） */
function stripPerfBootScript(html, label) {
  const re = /<script>\s*\/\* 旧版 Edge[\s\S]*?<\/script>\s*/;
  if (!re.test(html)) throw new Error(label + ' 缺少首屏流畅模式脚本，无法生成兼容版');
  return html.replace(re, '');
}

/* 生成页模板：标准版 / 兼容版各内嵌一份 */
function buildQuizTemplate(compat) {
  let html = src('quiz.html');
  if (!html.includes('/*__QUIZ_CSS__*/')) throw new Error('quiz.html 缺少 CSS 占位');
  if (!html.includes('/*__QUIZ_JS__*/')) throw new Error('quiz.html 缺少 JS 占位');
  const css = quizCss + (compat ? '\n\n' + compatQuizCss : '');
  html = html
    .replace('/*__QUIZ_CSS__*/', () => css)
    .replace('/*__QUIZ_JS__*/', () => quizJs);
  if (compat) {
    html = stripPerfBootScript(html, 'quiz.html');
    if (!html.includes('<html lang="zh-CN">')) throw new Error('quiz.html 缺少 html 根标签');
    html = html.replace('<html lang="zh-CN">', '<html lang="zh-CN" class="compat">');
  }
  return html;
}

function buildBuilderHtml(compat) {
  let html = src('index.html');
  if (!html.includes('/*__BUILDER_CSS__*/')) throw new Error('index.html 缺少 CSS 占位');
  if (!html.includes('/*__QUIZ_TEMPLATE__*/')) throw new Error('index.html 缺少模板占位');
  if (!html.includes('/*__PDFJS_MAIN__*/')) throw new Error('index.html 缺少 PDF.js 主文件占位');
  if (!html.includes('/*__PDFJS_DATA__*/')) throw new Error('index.html 缺少 PDF.js 数据占位');
  if (!html.includes('/*__APP_JS__*/')) throw new Error('index.html 缺少 JS 占位');

  const templateJs = 'var QUIZ_TEMPLATE = ' + jsStringLiteral(buildQuizTemplate(compat)) + ';';

  if (compat) {
    /* PDF.js 及其内部 polyfill 之前先补齐旧内核缺少的 API */
    html = html.replace(
      '<script>/*__PDFJS_MAIN__*/</script>',
      () => '<script>\n' + compatPolyfills + '\n</script>\n<script>/*__PDFJS_MAIN__*/</script>'
    );
    html = stripPerfBootScript(html, 'index.html');
    if (!html.includes('<html lang="zh-CN">')) throw new Error('index.html 缺少 html 根标签');
    html = html.replace('<html lang="zh-CN">', '<html lang="zh-CN" class="compat">');

    /* 去掉极光 / 颗粒装饰节点（静态皮肤不需要） */
    const deco = /\s*<div class="aurora" aria-hidden="true">[\s\S]*?<div class="grain" aria-hidden="true"><\/div>/;
    if (!deco.test(html)) throw new Error('index.html 缺少极光 / 颗粒装饰节点');
    html = html.replace(deco, '');

    /* 版本徽章 + 兼容版标识 */
    if (!/<span class="ver">V[^<]*<\/span>/.test(html)) throw new Error('index.html 缺少版本徽章');
    html = html.replace(/(<span class="ver">V[^<]*<\/span>)/, '$1<span class="ver compat-flag" title="静态轻量皮肤 · 面向旧版浏览器与核显">兼容版</span>');

    /* 标题与页脚 */
    html = html.replace('<title>题目检测生成器 · 离线版</title>', '<title>题目检测生成器 · 兼容版 · 离线版</title>');
    html = html.replace('离线单文件工具 · 数据不出本机', '离线单文件工具 · 兼容版 · 数据不出本机');

    /* 兼容说明条（Hero 之后、标签页之前） */
    const note = '<div class="compat-note">已关闭毛玻璃、动态背景与动画，静态主题在旧版 Edge / 核显 / 离线电脑上也能流畅显示；功能与标准版完全一致。</div>\n\n  ';
    const marker = '<!-- ================= 标签页 ================= -->';
    if (!html.includes(marker)) throw new Error('index.html 缺少标签页注释标记');
    html = html.replace(marker, note + marker);
  }

  html = html
    .replace('/*__BUILDER_CSS__*/', () => builderCss + (compat ? '\n\n' + compatCss : ''))
    .replace('/*__PDFJS_MAIN__*/', () => pdfjsMain)
    .replace('/*__PDFJS_DATA__*/', () => pdfjsDataJs)
    .replace('/*__QUIZ_TEMPLATE__*/', () => templateJs)
    .replace('/*__APP_JS__*/', () => appJs);
  return html;
}

function emit(file, html) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html, 'utf8');
  const size = Buffer.byteLength(html, 'utf8');
  console.log('built:', file);
  console.log('bytes:', size, '(' + (size / 1024).toFixed(1) + ' KB)');
}

emit(OUT_STD, buildBuilderHtml(false));
emit(OUT_COMPAT, buildBuilderHtml(true));
