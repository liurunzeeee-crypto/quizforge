import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const compatPath = path.join(root, 'dist', '题目检测生成器-兼容版.html');
const stdPath = path.join(root, 'dist', '题目检测生成器.html');
const polyfillsPath = path.join(root, 'src', 'compat-polyfills.js');

let passed = 0;
function test(name, fn) {
  try {
    fn();
    passed++;
    console.log('ok  -', name);
  } catch (e) {
    console.error('FAIL-', name);
    console.error(e && e.stack || e);
    process.exitCode = 1;
  }
}

/* ------------------------------------------------------------------ */
/* 1. 兼容版 / 标准版构建产物结构                                      */
/* ------------------------------------------------------------------ */
assert.ok(fs.existsSync(compatPath), '缺少 dist/题目检测生成器-兼容版.html，请先运行 npm run build');
const compat = fs.readFileSync(compatPath, 'utf8');
const std = fs.readFileSync(stdPath, 'utf8');

test('兼容版根标签带 compat 类，标准版不带', () => {
  assert.ok(compat.includes('<html lang="zh-CN" class="compat">'));
  assert.ok(!std.includes('<html lang="zh-CN" class="compat">'));
  assert.ok(std.includes('<html lang="zh-CN">'));
});

test('兼容版注入静态皮肤与生成页皮肤，标准版不注入', () => {
  assert.ok(compat.includes('QuizForge 兼容版 · 静态轻量皮肤'));
  assert.ok(compat.includes('QuizForge 兼容版 · 生成的检测页皮肤'));
  assert.ok(!std.includes('QuizForge 兼容版 · 静态轻量皮肤'));
  assert.ok(!std.includes('QuizForge 兼容版 · 生成的检测页皮肤'));
});

test('兼容版移除极光 / 颗粒节点与首屏 UA 流畅模式脚本', () => {
  assert.ok(!compat.includes('<div class="aurora"'));
  assert.ok(!compat.includes('<div class="grain"'));
  assert.ok(!compat.includes('Edg\\/(?:9[0-9])'));
  assert.ok(std.includes('<div class="aurora"'));
});

test('兼容版带徽章、说明条、标题与页脚标识', () => {
  assert.ok(compat.includes('class="ver compat-flag"'));
  assert.ok(compat.includes('class="compat-note"'));
  assert.ok(compat.includes('<title>题目检测生成器 · 兼容版 · 离线版</title>'));
  assert.ok(compat.includes('离线单文件工具 · 兼容版 · 数据不出本机'));
});

test('兼容版在 PDF.js 之前注入旧内核 API 补齐脚本，标准版不注入', () => {
  const polyIdx = compat.indexOf('root.structuredClone = function(value)');
  const pdfIdx = compat.indexOf('var QUIZ_TEMPLATE = "');
  assert.ok(polyIdx > 0, '未找到 structuredClone 补齐代码');
  assert.ok(pdfIdx > polyIdx, '补齐脚本应在 PDF.js / 应用脚本之前');
  const polyScriptIdx = compat.lastIndexOf('<script>', polyIdx);
  const pdfMainIdx = compat.indexOf('PDFJS_WORKER_SOURCE =');
  assert.ok(polyScriptIdx > 0 && pdfMainIdx > polyIdx, '补齐脚本应位于内嵌 PDF.js 主文件之前');
  assert.ok(!std.includes('root.structuredClone = function(value)'));
});

test('兼容版与标准版都不残留构建占位符', () => {
  for (const [name, html] of [['标准版', std], ['兼容版', compat]]) {
    const leftovers = html.match(/\/\*__[A-Z_]+__\*\//g) || [];
    assert.equal(leftovers.length, 0, name + ' 残留占位符: ' + leftovers.join(', '));
  }
});

test('兼容版与标准版都不引用外部脚本 / 样式 / 字体资源', () => {
  for (const [name, html] of [['标准版', std], ['兼容版', compat]]) {
    assert.ok(!/<script[^>]+\bsrc\s*=/i.test(html), name + ' 含外部 script src');
    assert.ok(!/<link[^>]+rel=["']?stylesheet/i.test(html), name + ' 含外部样式表');
    assert.ok(!/@import\s+(?:url\()?["']?https?:/i.test(html), name + ' 含 @import 远程样式');
    assert.ok(!/url\(\s*["']?https?:/i.test(html), name + ' 含远程 url()');
    assert.ok(!/fonts\.(?:googleapis|gstatic)\.com/i.test(html), name + ' 含在线字体');
  }
});

test('兼容版体积与标准版接近（同为完整单文件）', () => {
  const diff = Math.abs(compat.length - std.length) / std.length;
  assert.ok(diff < 0.15, '体积差异过大: ' + diff.toFixed(3));
  assert.ok(compat.length > 1500000, '兼容版不应缺少内嵌 PDF.js');
});

/* ------------------------------------------------------------------ */
/* 2. 旧内核 API 补齐脚本（在没有这些 API 的沙箱里跑）                 */
/* ------------------------------------------------------------------ */
const polySrc = fs.readFileSync(polyfillsPath, 'utf8');
const sandbox = { console };
vm.createContext(sandbox);
vm.runInContext(`
  delete globalThis.structuredClone;
  delete Object.hasOwn;
  delete Array.prototype.findLast;
  delete Array.prototype.findLastIndex;
  delete Array.prototype.toSorted;
  delete Array.prototype.toReversed;
  delete Array.prototype.at;
  delete String.prototype.at;
  delete String.prototype.replaceAll;
`, sandbox);
vm.runInContext(polySrc, sandbox);
const run = (code) => vm.runInContext(code, sandbox);

test('polyfill：Object.hasOwn', () => {
  assert.equal(run(`Object.hasOwn({a:1}, 'a')`), true);
  assert.equal(run(`Object.hasOwn({}, 'toString')`), false);
  assert.equal(run(`Object.hasOwn(Object.create({x:1}), 'x')`), false);
});

test('polyfill：findLast / findLastIndex / at / toSorted / toReversed', () => {
  assert.equal(run(`[1,2,3,4].findLast(function(n){ return n % 2 === 1; })`), 3);
  assert.equal(run(`[1,2,3,4].findLastIndex(function(n){ return n > 1; })`), 3);
  assert.equal(run(`[1,2,3].at(-1)`), 3);
  assert.equal(run(`[1,2,3].at(0)`), 1);
  assert.equal(run(`'abc'.at(-1)`), 'c');
  assert.equal(run(`JSON.stringify([3,1,2].toSorted()) + '|' + JSON.stringify([3,1,2])`), '[1,2,3]|[3,1,2]');
  assert.equal(run(`JSON.stringify([1,2,3].toReversed())`), '[3,2,1]');
});

test('polyfill：String.replaceAll', () => {
  assert.equal(run(`'a-b-a'.replaceAll('a', 'x')`), 'x-b-x');
  assert.equal(run(`'a-b-a'.replaceAll('a', function(m, i){ return i; })`), '0-b-4');
});

test('polyfill：structuredClone 深拷贝常见类型并处理循环引用', () => {
  const r = run(`(() => {
    const src = { a: 1, b: [1, { c: 'x' }], d: new Date(1700000000000), e: /ab+c/gi,
      f: new Map([['k', { v: 1 }]]), g: new Set([1, 2]), h: new Uint8Array([1, 2, 3]) };
    src.self = src;
    const out = structuredClone(src);
    return {
      deep: out !== src && out.b !== src.b && out.b[1] !== src.b[1],
      val: out.a === 1 && out.b[1].c === 'x' && out.d instanceof Date && out.d.getTime() === 1700000000000,
      re: out.e instanceof RegExp && out.e.source === 'ab+c' && out.e.flags === 'gi',
      map: out.f instanceof Map && out.f.get('k').v === 1 && out.f.get('k') !== src.f.get('k'),
      set: out.g instanceof Set && out.g.has(2) && out.g.size === 2,
      typed: out.h instanceof Uint8Array && out.h.length === 3 && out.h[2] === 3 && out.h !== src.h,
      cycle: out.self === out,
      fnThrows: (() => { try { structuredClone({ f: function(){} }); return false; } catch (e) { return true; } })()
    };
  })()`);
  assert.ok(r.deep && r.val && r.re && r.map && r.set && r.typed && r.cycle && r.fnThrows, JSON.stringify(r));
});

test('polyfill：原生 API 已存在时不覆盖', () => {
  const sb = { console };
  vm.createContext(sb);
  vm.runInContext('Array.prototype.at = function(){ return "native"; };', sb);
  vm.runInContext(polySrc, sb);
  assert.equal(vm.runInContext('[1,2].at(-1)', sb), 'native');
});

console.log(`\n${passed} compat tests passed`);
