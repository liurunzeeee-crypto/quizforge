# 兼容版说明 · 对应本机环境体检报告（new/env-report.md）

> 适用对象：**Windows 10 Pro 22H2（19045）+ i7-6700 + 核显 + Microsoft Edge 92 + 完全离线** 的这台电脑。  
> 交付文件：**`dist/题目检测生成器-兼容版.html`** —— 一个可直接双击打开的单文件，无需 Node.js / 安装 / 联网。

## 一、体检报告里可能影响使用的项

| 报告中的项目 | 实际情况 | 对使用的影响 | 兼容版怎么处理 |
|---|---|---|---|
| 浏览器 | 只有 **Microsoft Edge 92.0.902.67**（Chromium 92），没有 Chrome / Firefox | ① `backdrop-filter` 毛玻璃在核显上很吃 GPU；② 若干新 CSS 不支持（`accent-color` 93+、`:has()` 105+、`color-mix()` 111+、容器查询、`dvh` 等）；③ 内嵌的 PDF.js 3.11 引用了 `structuredClone`(Chrome 98+)、`Object.hasOwn`(93+)、`findLast`(97+)、`toSorted`(110+) 等较新 API | 兼容版固定为**静态轻量皮肤**，不依赖上述 CSS；并在 PDF.js 运行之前注入 `src/compat-polyfills.js` 补齐这些 API（只在原生缺失时生效） |
| GPU | 未检测到 NVIDIA 独立显卡（仅集成显卡 / CPU 渲染） | 大面积实时模糊、动态极光、SVG 噪声滤镜、混合模式会掉帧、发烫、首屏卡顿 | 去掉极光 / 颗粒节点与全部 `backdrop-filter` / `filter: blur` / `mix-blend-mode` / 动画；改用**静态渐变背景 + 实色卡片 + 细边框 + 轻阴影**保持层次感 |
| CPU / 内存 / 磁盘 | i7-6700（8 线程）、15.6 GB 内存（可用 10.6 GB）、磁盘剩余 466 GB | 性能足够；PDF.js 解析大 PDF 时会吃一点 CPU，但没有内存压力 | 兼容版大幅减少合成与重绘开销；解析仍按页异步进行，界面保持可响应；不再运行首屏帧率探测 |
| 网络 | 6 项外网探测全部失败（DNS 解析失败），未配置代理 | 任何 CDN、在线字体、在线图片、远程接口都会失败 | 标准版与兼容版都是**零外链单文件**：PDF.js、中文 CMap、样式、脚本、图标全部内嵌；单测会校验产物中不存在外链脚本 / 样式 / 字体。**不要依赖在线预览链接**，直接用本地文件 |
| Node.js / npm / Git | 均未安装 | 无法在这台电脑上执行 `npm run build` | 仓库已提交构建好的 `dist/题目检测生成器-兼容版.html`，拷过去双击即可，不需要任何命令行工具 |
| Shell | 只有 cmd / PowerShell 5.1，没有 bash / WSL | 文档里的 bash 命令不能直接照抄 | 使用流程不需要任何命令；只需要「复制文件 → 双击打开」 |
| 长路径支持 | 未启用 | 路径过深、文件名过长时，打开或保存可能失败 | 兼容版文件名较短；把文件放在 `D:\QuizForge\` 这类浅目录最稳妥；导出的检测页文件名默认也在 60 字符以内 |
| 编码 / 语言 | 简体中文，系统代码页 GBK（936） | 老的 `.txt` 题库可能是 GBK 编码，直接读会乱码 | 导入页保留 **UTF-8 / GBK** 编码切换；DOCX / PDF 在浏览器里解析，不受系统编码影响 |
| 离线安全上下文 | `file://` 页面不是安全上下文 | `navigator.clipboard` 不可用、旧内核可能没有 `DecompressionStream('deflate-raw')` | 已有 `execCommand('copy')` 复制兜底，以及纯 JS inflate 解压兜底，兼容版同样可用 |
| 开发人员模式 / 执行策略 | 开发人员模式关闭；PowerShell 执行策略 Bypass | 对「浏览器内打开的单个 HTML」没有影响 | 兼容版不需要任何系统设置或安装 |

## 二、兼容版与标准版的区别

| | 标准版 `dist/题目检测生成器.html` | 兼容版 `dist/题目检测生成器-兼容版.html` |
|---|---|---|
| 视觉 | Liquid Glass 毛玻璃 + 动态极光 + 颗粒（低配自动进流畅模式） | 静态轻量皮肤：顶部彩色细条、静态柔光渐变、实色卡片；浅色 / 深色都经过重新设计 |
| 毛玻璃 / 动画 | 有（可手动/自动切换流畅模式） | 完全没有；`backdrop-filter`、`filter: blur`、`mix-blend-mode`、动画全部关闭（仅保留解析小旋转） |
| 旧内核 API | 依赖浏览器自身支持 | 额外注入 `structuredClone` / `Object.hasOwn` / `findLast` / `findLastIndex` / `toSorted` / `toReversed` / `at` / `replaceAll` 补齐 |
| 极光 / 颗粒节点 | 有 | 构建时直接移除，DOM 更轻 |
| 兼容标识 | 无 | 标题栏「兼容版」徽章 + 顶部说明条 |
| 功能 | 完整 | **完全一致**：导入 DOCX / PDF / HTML / TXT、无序号自动编号、检测页 HTML 回导、编辑、生成单文件检测页 |
| 生成的检测页 | 玻璃风格，旧浏览器自动进流畅模式 | 同样是 `html.compat` 静态皮肤，旧电脑上直接流畅；五套主题（冰川蓝 / 森林绿 / 星云紫 / 落日橙 / 深空黑）都保留 |

## 三、兼容版做了什么（实现位置）

- `src/compat.css`：生成器（Builder）静态轻量皮肤，只在 `html.compat` 下生效。
- `src/compat-quiz.css`：生成的检测页静态皮肤，在构建时追加进内嵌的 `QUIZ_TEMPLATE`。
- `src/compat-polyfills.js`：旧内核 API 补齐，构建时放在内嵌 PDF.js 之前执行。
- `scripts/build.mjs`：一次构建同时产出两个单文件；兼容版自动完成以下变换：
  - `<html class="compat">`、移除首屏 UA 流畅模式脚本、移除极光 / 颗粒节点；
  - 隐藏「⚡ 流畅模式」按钮（静态皮肤本身就是轻量模式）；
  - 注入兼容版徽章、说明条、标题与页脚标识。
- `src/app-ui.js` / `src/quiz.js`：`compat` 构建下跳过帧率探测，固定静态皮肤。
- `src/quiz.css` / `THEMES.dark`：顺带修正深色主题下「答对 / 答错」卡片、答题卡按钮在深色背景上的对比度。

## 四、在这台电脑上的建议用法

1. 把 `dist/题目检测生成器-兼容版.html` 拷到浅目录（例如 `D:\QuizForge\`），双击用 Edge 打开。
2. ① 导入文件（`.docx` / 文字版 `.pdf` / `.txt` / `.html`，也支持回导之前生成的检测页）→ ② 校对 → ③ 生成并下载检测页。
3. 生成的检测页同样是单文件、零外链、静态皮肤，可直接发给学生或拷到机房电脑，离线双击即可使用。
4. 如果仍想体验毛玻璃版：用 `dist/题目检测生成器.html`，Edge 92 会自动进入流畅模式，右上角 ⚡ 可切换。

## 五、界面截图

| 兼容版生成器（浅色） | 兼容版生成器（深色） |
|---|---|
| ![兼容版生成器浅色](screenshots/compat-builder.png) | ![兼容版生成器深色](screenshots/compat-builder-dark.png) |

| 兼容版生成的检测页（森林绿） | 兼容版生成的检测页（深空黑） |
|---|---|
| ![兼容版检测页浅色](screenshots/compat-quiz.png) | ![兼容版检测页深色](screenshots/compat-quiz-dark.png) |

## 六、验证方式

```bash
npm run build        # 同时产出标准版与兼容版
npm test             # 解析器 36 + 解压 7 + 兼容版 13（polyfill / 产物结构 / 零外链）
npm run test:compat  # 浏览器端模拟 Edge 92：删除 structuredClone 等 API 后跑完整流程
npm run test:e2e     # 标准版 80 项回归
```

- `tests/compat.test.mjs`（13 项）：8 项产物结构 / 无占位符 / 无外链校验 + 5 项 polyfill 行为测试。
- `tests/compat-e2e.mjs`（18 项）：启动真实浏览器并预先删除 `structuredClone` / `Object.hasOwn` / `findLast` / `toSorted` 等 API，验证兼容版生成器渲染、无毛玻璃、无动画、无运行时异常；**在缺少这些 API 的情况下**完成样例 DOCX（32 题）与样例 PDF（32 题）导入、自动编号和答案识别；生成检测页（森林绿 / 深空黑）、作答判分、深色模式与深色答错态对比度等。截图由该测试自动输出到 `docs/screenshots/`。
