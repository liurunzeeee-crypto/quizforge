/* 兼容版端到端测试：在真实浏览器里模拟 Edge 92 的 API 缺口
   - 启动前删除 structuredClone / Object.hasOwn / findLast 等较新 API
   - 校验兼容皮肤（无毛玻璃、无动画、实色卡片）与全部核心功能（样例 DOCX / PDF / 生成检测页）
   - 同时输出兼容版截图到 docs/screenshots/
*/
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

function findBrowser() {
  const candidates = [
    process.env.CHROME_PATH,
    process.env.EDGE_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/microsoft-edge'
  ];
  return candidates.find(p => p && fs.existsSync(p)) || '';
}
const chrome = findBrowser();
if (!chrome) {
  console.error('未找到 Chrome / Edge，请设置环境变量 CHROME_PATH 指向浏览器可执行文件');
  process.exit(1);
}
const port = Number(process.env.E2E_PORT || 9335);
const profile = path.join(os.tmpdir(), 'qf-compat-e2e-' + process.pid);
fs.rmSync(profile, { recursive: true, force: true });

const builderPath = path.join(root, 'dist', '题目检测生成器-兼容版.html');
const builderUrl = pathToFileURL(builderPath).href;
const shotDir = path.join(root, 'docs', 'screenshots');
fs.mkdirSync(shotDir, { recursive: true });
const tmpDir = path.join(root, 'tests', '.tmp');
fs.mkdirSync(tmpDir, { recursive: true });

const proc = spawn(chrome, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
  '--no-default-browser-check', '--disable-extensions', '--allow-file-access-from-files',
  '--user-data-dir=' + profile, '--remote-debugging-port=' + port, '--window-size=1440,1040',
  'about:blank'
], { stdio: 'ignore' });

const sleep = ms => new Promise(r => setTimeout(r, ms));
async function waitPort() {
  for (let i = 0; i < 80; i++) {
    try { const r = await fetch(`http://127.0.0.1:${port}/json/version`); if (r.ok) return; } catch (e) {}
    await sleep(100);
  }
  throw new Error('浏览器调试端口未启动');
}

class CDP {
  constructor(url) {
    this.ws = new WebSocket(url);
    this.nextId = 1;
    this.pending = new Map();
    this.events = new Map();
    this.ready = new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true });
      this.ws.addEventListener('error', reject, { once: true });
    });
    this.ws.addEventListener('message', ev => {
      let msg;
      try { msg = JSON.parse(ev.data); } catch (e) { return; }
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message + ' ' + JSON.stringify(msg.error.data || '')));
        else resolve(msg.result);
      } else if (msg.method) {
        const list = this.events.get(msg.method) || [];
        for (const fn of list) fn(msg.params);
        if (this.onEvent) this.onEvent(msg.method, msg.params);
      }
    });
  }
  async send(method, params = {}) {
    await this.ready;
    const id = this.nextId++;
    const p = new Promise((resolve, reject) => this.pending.set(id, { resolve, reject }));
    this.ws.send(JSON.stringify({ id, method, params }));
    return p;
  }
  once(method) {
    return new Promise(resolve => {
      const list = this.events.get(method) || [];
      const fn = params => {
        this.events.set(method, (this.events.get(method) || []).filter(x => x !== fn));
        resolve(params);
      };
      list.push(fn);
      this.events.set(method, list);
    });
  }
  close() { try { this.ws.close(); } catch (e) {} }
}

const logs = [];
let cdp;
async function evaljs(expression) {
  const r = await cdp.send('Runtime.evaluate', {
    expression, awaitPromise: true, returnByValue: true, userGesture: true
  });
  if (r.exceptionDetails) {
    throw new Error('Eval error: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
  }
  return r.result.value;
}
async function screenshot(name) {
  const r = await cdp.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  const p = path.join(shotDir, name);
  fs.writeFileSync(p, Buffer.from(r.data, 'base64'));
  console.log('shot:', p);
}
async function waitFor(expr, timeout = 15000, label = expr) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    try { if (await evaljs(expr)) return true; } catch (e) {}
    await sleep(120);
  }
  throw new Error('等待超时: ' + label);
}
async function navigate(url) {
  const loaded = cdp.once('Page.loadEventFired');
  await cdp.send('Page.navigate', { url });
  await Promise.race([loaded, sleep(9000)]);
  await sleep(280);
}
async function setFile(selector, file) {
  const doc = await cdp.send('DOM.getDocument', { depth: -1 });
  const q = await cdp.send('DOM.querySelector', { nodeId: doc.root.nodeId, selector });
  if (!q.nodeId) throw new Error('找不到输入框 ' + selector);
  await cdp.send('DOM.setFileInputFiles', { files: [file], nodeId: q.nodeId });
}

let failed = 0;
function check(name, ok, extra = '') {
  if (ok) console.log('ok  -', name);
  else { console.error('FAIL-', name, extra); failed++; }
}

const SAMPLE_ANS = ['C','D','C','D','C','D','B','A','D','B','D','D','B','A','B','D','B','B','C','C','B','D','A','B','C','ACD','BCD','BCD','ABC','AD','ABC','CD'];

try {
  await waitPort();
  const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const page = list.find(t => t.type === 'page');
  cdp = new CDP(page.webSocketDebuggerUrl);
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Log.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1040, deviceScaleFactor: 1, mobile: false });

  /* 模拟 Edge 92：删掉 Chrome 93+ 才有的全局 API（必须在任何页面脚本之前执行） */
  await cdp.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `(function(){
      try{ delete window.structuredClone; }catch(e){ try{ window.structuredClone = undefined; }catch(e2){} }
      try{ delete Object.hasOwn; }catch(e){}
      try{ delete Array.prototype.findLast; }catch(e){}
      try{ delete Array.prototype.findLastIndex; }catch(e){}
      try{ delete Array.prototype.toSorted; }catch(e){}
      try{ delete Array.prototype.toReversed; }catch(e){}
    })();`
  });

  cdp.onEvent = (method, params) => {
    if (method === 'Runtime.exceptionThrown') {
      logs.push('EXCEPTION ' + (params.exceptionDetails?.exception?.description || params.exceptionDetails?.text));
    } else if (method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(params.type)) {
      logs.push('CONSOLE ' + params.type + ' ' + params.args.map(a => a.value ?? a.description ?? '').join(' '));
    } else if (method === 'Log.entryAdded' && ['error', 'warning'].includes(params.entry.level)) {
      logs.push('LOG ' + params.entry.level + ' ' + params.entry.text);
    }
  };

  await navigate(builderUrl);
  check('兼容版加载并标记 html.compat', await evaljs(`!!window.__builder && document.documentElement.classList.contains('compat')`));
  check('未启用 UA 流畅模式脚本（不添加 perf-lite）', await evaljs(`!document.documentElement.classList.contains('perf-lite')`));

  const audit = await evaljs(`(() => {
    const probe = (sel) => { const el = document.querySelector(sel); if (!el) return 'missing'; const s = getComputedStyle(el); return s.backdropFilter || s.webkitBackdropFilter || 'none'; };
    const body = getComputedStyle(document.body);
    const btnPerf = document.querySelector('#btnPerf');
    return {
      heroBlur: probe('.hero'), cardBlur: probe('.card'),
      tabsBg: getComputedStyle(document.querySelector('.tabs')).backgroundColor,
      heroBg: getComputedStyle(document.querySelector('.hero')).backgroundImage.slice(0, 60),
      bodyBg: body.backgroundImage.slice(0, 60),
      aurora: !!document.querySelector('.aurora'), grain: !!document.querySelector('.grain'),
      note: !!document.querySelector('.compat-note'), flag: (document.querySelector('.compat-flag') || {}).textContent,
      perfHidden: !btnPerf || getComputedStyle(btnPerf).display === 'none',
      polyfills: typeof structuredClone === 'function' && typeof Object.hasOwn === 'function' && typeof Array.prototype.findLast === 'function' && typeof Array.prototype.toSorted === 'function',
      hasOwnWorks: Object.hasOwn({ a: 1 }, 'a') === true && Object.hasOwn({}, 'toString') === false
    };
  })()`);
  check('兼容版无毛玻璃（hero / card）', /none/.test(audit.heroBlur) && /none/.test(audit.cardBlur), JSON.stringify(audit));
  check('兼容版使用静态渐变背景与实色卡片', audit.heroBg.includes('gradient') && audit.bodyBg.includes('gradient') && audit.tabsBg === 'rgb(255, 255, 255)', JSON.stringify(audit));
  check('兼容版移除极光 / 颗粒节点并隐藏流畅模式按钮', !audit.aurora && !audit.grain && audit.perfHidden, JSON.stringify(audit));
  check('兼容版带说明条与版本徽章', audit.note && audit.flag === '兼容版', JSON.stringify({ note: audit.note, flag: audit.flag }));
  check('旧内核缺失 API 已被 polyfill 补齐', audit.polyfills && audit.hasOwnWorks, JSON.stringify(audit));
  await screenshot('compat-builder.png');

  // 示例解析
  await evaljs('document.querySelector("#btnDemo").click(); document.querySelector("#btnParse").click();');
  await sleep(500);
  check('兼容版示例解析 6 题', await evaljs('__builder.state.questions.length === 6'));

  // 无序号样例 DOCX
  await evaljs(`(() => { document.querySelector('#rawInput').value=''; document.querySelector('#answerInput').value=''; })()`);
  await setFile('#fileInput', path.join(root, 'tests', 'fixtures', '未编号题库示例.docx'));
  await waitFor(`document.querySelector('#rawInput').value.includes('共享式网络中')`, 25000, '兼容版 DOCX 导入');
  await evaljs('document.querySelector("#btnParse").click()');
  await sleep(700);
  const docxRes = await evaljs(`(() => { const qs=__builder.state.questions; return {
    n: qs.length, ans: qs.map(q=>q.answer.map(i=>'ABCDEFGH'[i]).join(''))
  }; })()`);
  check('兼容版 DOCX 无序号题库解析 32 题且答案正确',
    docxRes.n === 32 && JSON.stringify(docxRes.ans) === JSON.stringify(SAMPLE_ANS), JSON.stringify({ n: docxRes.n }));

  // 编辑页截图
  await evaljs(`document.querySelector('[data-tab=edit]').click(); window.scrollTo(0, 0);`);
  await sleep(450);
  await screenshot('compat-edit.png');

  // 无序号样例 PDF（删除 structuredClone 等 API 后仍能解析）
  await evaljs(`(() => { document.querySelector('[data-tab=import]').click(); document.querySelector('#rawInput').value=''; document.querySelector('#answerInput').value=''; })()`);
  await setFile('#fileInput', path.join(root, 'tests', 'fixtures', '未编号题库示例.pdf'));
  await waitFor(`document.querySelector('#rawInput').value.includes('共享式网络中')`, 45000, '兼容版 PDF 导入');
  await evaljs('document.querySelector("#btnParse").click()');
  await sleep(900);
  const pdfRes = await evaljs(`(() => { const qs=__builder.state.questions; return {
    n: qs.length, ans: qs.map(q=>q.answer.map(i=>'ABCDEFGH'[i]).join('')),
    opts2: qs[2] && qs[2].options
  }; })()`);
  check('兼容版 PDF 在缺少新 API 的环境下解析 32 题且答案正确',
    pdfRes.n === 32 && JSON.stringify(pdfRes.ans) === JSON.stringify(SAMPLE_ANS) && JSON.stringify(pdfRes.opts2) === JSON.stringify(['50', '80', '100', '200']),
    JSON.stringify({ n: pdfRes.n, opts2: pdfRes.opts2 }));

  // 生成检测页
  await evaljs(`(() => {
    const B = __builder;
    B.state.settings.theme = 'green'; B.state.settings.mode = 'both';
    B.state.settings.shuffleO = false; B.state.settings.shuffleQ = false; B.state.settings.persist = true;
    B.state.meta.title = '无序号样例题库 · 兼容版'; B.state.meta.subtitle = '兼容版静态皮肤预览'; B.state.meta.footer = '';
  })()`);
  const quizHtml = await evaljs('__builder.buildQuizHtml()');
  check('兼容版生成数据带 compat 标记与静态皮肤', /<html[^>]*class="compat"/.test(quizHtml) && quizHtml.includes('QuizForge 兼容版 · 生成的检测页皮肤'));
  const quizOut = path.join(tmpDir, 'compat-quiz-green.html');
  fs.writeFileSync(quizOut, quizHtml, 'utf8');

  await navigate(pathToFileURL(quizOut).href);
  await sleep(450);
  const quizView = await evaljs(`(() => {
    const cs = getComputedStyle(document.documentElement);
    const head = document.querySelector('.head'); const hs = getComputedStyle(head);
    const card = document.querySelector('.card'); const cardS = getComputedStyle(card);
    const opt = document.querySelector('.opt');
    return {
      compat: document.documentElement.classList.contains('compat'),
      cards: document.querySelectorAll('.card').length,
      accent: cs.getPropertyValue('--accent').trim(),
      headBlur: hs.backdropFilter || hs.webkitBackdropFilter || 'none',
      cardBlur: cardS.backdropFilter || cardS.webkitBackdropFilter || 'none',
      bodyBg: getComputedStyle(document.body).backgroundImage.slice(0, 60),
      optBg: getComputedStyle(opt).backgroundColor,
      perfLite: document.documentElement.classList.contains('perf-lite')
    };
  })()`);
  check('兼容版生成页 32 题 / 森林绿主题 / 无毛玻璃 / 静态背景',
    quizView.compat && quizView.cards === 32 && quizView.accent === '#0f9d63' &&
    /none/.test(quizView.headBlur) && /none/.test(quizView.cardBlur) && quizView.bodyBg.includes('gradient') && !quizView.perfLite,
    JSON.stringify(quizView));
  check('兼容版生成页选项为实色底', quizView.optBg !== 'rgba(0, 0, 0, 0)', quizView.optBg);
  await screenshot('compat-quiz.png');

  // 作答仍正常
  await evaljs(`(() => { const c=document.querySelector('.card'); c.querySelector('.opt').click(); })()`);
  await sleep(250);
  const answered = await evaljs(`(() => { const c=document.querySelector('.card'); return { on: c.querySelector('.fb').classList.contains('on'), text: c.querySelector('.res').textContent }; })()`);
  check('兼容版生成页可作答并判分', answered.on, JSON.stringify(answered));

  // 深色主题生成页（先回生成器再构建）
  await navigate(builderUrl);
  await sleep(350);
  const darkHtml = await evaljs(`(() => { __builder.state.settings.theme='dark'; __builder.state.meta.title='无序号样例题库 · 兼容版（深色）'; return __builder.buildQuizHtml(); })()`);
  const darkOut = path.join(tmpDir, 'compat-quiz-dark.html');
  fs.writeFileSync(darkOut, darkHtml, 'utf8');
  await navigate(pathToFileURL(darkOut).href);
  await sleep(400);
  const darkInfo = await evaljs(`(() => {
    const cs = getComputedStyle(document.documentElement);
    const card = document.querySelector('.card'); const cardBg = getComputedStyle(card).backgroundColor;
    const opt = document.querySelector('.opt'); const optBg = getComputedStyle(opt).backgroundColor;
    return { dark: document.documentElement.classList.contains('dark'), cardBg, optBg, soft: cs.getPropertyValue('--soft').trim() };
  })()`);
  check('兼容版深色主题为深色实色卡片', darkInfo.dark && /rgb\(21, 28, 44\)/.test(darkInfo.cardBg) && /rgb\(27, 36, 54\)/.test(darkInfo.optBg), JSON.stringify(darkInfo));
  await screenshot('compat-quiz-dark.png');

  // 深色主题下答错态的高对比度
  await evaljs(`document.querySelector('.card .opt').click()`);
  await sleep(200);
  const darkJudge = await evaljs(`(() => { const o=document.querySelector('.opt.ouch'); const c=o && getComputedStyle(o); return { ouch: !!o, color: c && c.color, bg: c && c.backgroundColor }; })()`);
  check('兼容版深色主题答错态文字保持高对比', darkJudge.ouch && darkJudge.color === 'rgb(255, 196, 204)' && /rgba?\(104, 24, 36/.test(darkJudge.bg), JSON.stringify(darkJudge));

  // 兼容版生成器深色模式 + 深色下作答配色检查
  await navigate(builderUrl);
  await sleep(350);
  await evaljs(`document.querySelector('#btnTheme').click()`);
  await sleep(350);
  const darkBuilder = await evaljs(`(() => {
    const g = getComputedStyle(document.querySelector('.hero'));
    const c = getComputedStyle(document.querySelector('.card'));
    return { dark: document.documentElement.classList.contains('dark'), heroBg: g.backgroundColor, cardBg: c.backgroundColor, note: !!document.querySelector('.compat-note') };
  })()`);
  check('兼容版生成器深色模式生效', darkBuilder.dark && darkBuilder.heroBg === 'rgb(17, 26, 44)' && darkBuilder.cardBg === 'rgb(17, 26, 44)', JSON.stringify(darkBuilder));
  await screenshot('compat-builder-dark.png');

  const errors = logs.filter(x => x.startsWith('EXCEPTION') || x.startsWith('CONSOLE error') || x.startsWith('LOG error'));
  check('兼容版无运行时异常', errors.length === 0, errors.join('\n'));
  if (logs.length) console.log('\n--- browser logs ---\n' + logs.join('\n'));
} catch (e) {
  console.error('兼容版 E2E 失败:', e && e.stack || e);
  failed++;
} finally {
  try { if (cdp) await cdp.send('Browser.close'); } catch (e) {}
  try { if (cdp) cdp.close(); } catch (e) {}
  try { proc.kill(); } catch (e) {}
}
console.log(failed === 0 ? '\nCompat E2E passed' : `\nCompat E2E failed: ${failed}`);
process.exit(failed === 0 ? 0 : 1);
