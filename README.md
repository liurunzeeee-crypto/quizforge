# 题目检测生成器 · QuizForge

> 把 Word / 文字版 PDF 题库转换为**可离线分发的单文件自测网页** —— 纯前端、零依赖、零上传。

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Version](https://img.shields.io/badge/version-1.13.0-0a84ff.svg)](CHANGELOG.md)
[![Runtime deps](https://img.shields.io/badge/runtime%20deps-0-149e5a.svg)](#技术架构)
[![Single file](https://img.shields.io/badge/output-single%20HTML-0a84ff.svg)](#输出文件说明)
[![Offline](https://img.shields.io/badge/offline-100%25-149e5a.svg)](#隐私与安全)
[![Live demo](https://img.shields.io/badge/demo-online-0a84ff.svg)](https://liurunzeeee-crypto.github.io/quizforge/)
[![Compat edition](https://img.shields.io/badge/edition-compat-12c2c7.svg)](docs/compat.md)
[![AI-assisted](https://img.shields.io/badge/AI%20assisted-DeepSeek%20V4.1%20Flash-8b5cf6.svg)](#共创说明)

![题目检测生成器：导入无序号 Word 题库并自动解析](docs/screenshots/builder-import.png)

**[▶ 在线体验](https://liurunzeeee-crypto.github.io/quizforge/)** · [兼容版镜像](https://liurunzeeee-crypto.github.io/quizforge/compat.html) · [兼容性说明](docs/compat.md) · [更新日志](CHANGELOG.md)

---

## 目录

- [项目简介](#项目简介)
- [核心特性](#核心特性)
- [界面预览](#界面预览)
- [工作流程](#工作流程)
- [快速开始](#快速开始)
- [支持的输入格式](#支持的输入格式)
- [输出文件说明](#输出文件说明)
- [技术架构](#技术架构)
- [隐私与安全](#隐私与安全)
- [已知限制](#已知限制)
- [构建与测试](#构建与测试)
- [项目结构](#项目结构)
- [路线图](#路线图)
- [贡献](#贡献)
- [共创说明](#共创说明)
- [许可证与第三方](#许可证与第三方)
- [English](#english)

---

## 项目简介

**QuizForge（题目检测生成器）** 是一个完全运行在浏览器中的题库转换与组卷工具：把 `.docx`、文字版 `.pdf`、`.html`、`.txt` 形式的题库，转换为**可直接双击打开、可离线分发的单文件自测网页**。

老师、培训者和备考同学手里往往已经有整理好的 Word / PDF 题库，但要把它们变成“学生打开就能做题并自动判分”的页面，通常需要：上传到在线考试平台、注册账号、建题库、配题型，或者手工把每道题做成网页 / 小程序。前者依赖网络与第三方托管，后者维护成本高。QuizForge 把这一段压缩成四步：

```text
导入（Word / PDF / HTML / 文本）
   → 自动识别（题目、选项、答案、解析、图片；含无题号题库自动分段与编号）
   → 浏览器内校对（改题干 / 改选项 / 补答案 / 插图片）
   → 生成单个 HTML 文件（双击即用，可离线分发；之后还能导回继续编辑）
```

整个流程在浏览器本地完成：没有服务器、没有账号、没有上传、没有第三方运行时依赖。

### 设计原则

| 原则 | 说明 |
|---|---|
| **本地优先（Local-first）** | 解析、编辑、生成、作答全部在浏览器内完成；不存在后端与数据外传路径 |
| **单文件交付（Single-file）** | 生成物为一个 HTML；样式、脚本、图片（data URL）、PDF.js 与中文 CMap 全部内嵌，零外部请求 |
| **零运行时依赖（Zero-dependency）** | 使用者无需 Node.js、安装或联网；仅维护者构建与测试需要 Node.js 20+，且无需 `npm install` |
| **可校对（Reviewable）** | 解析不是黑盒：每题可改题型、题干、选项、答案、解析、图片，并通过「缺答案 / 有问题 / 含图片」等筛选快速定位 |
| **渐进兼容（Progressive compatibility）** | 新浏览器使用 Liquid Glass 界面；旧内核自动或手动降级为「流畅模式」；另提供面向旧设备的独立兼容版 |

### 它不是什么

- **不是在线题库平台**：不提供题库托管、账号体系、云同步、排名或成绩后台；
- **不做 OCR**：扫描版 PDF / 纯图片试卷需要先用 OCR 工具识别文字，或把截图逐题贴入选项；
- **不附带题库**：仓库中的示例只用于演示导入与生成格式，不代表项目方题库。

### 适合谁

| 人群 / 场景 | 为什么适合 |
|---|---|
| 老师、培训讲师 | 把现成题库变成可发给学生的自测页，学生端零安装 |
| 学校机房、离线考试环境 | 单文件、双击即用、不联网，不受机房还原 / 断网影响 |
| 考研、自考、考证备考 | 把 PDF / Word 真题、题库快速变成可反复练习的页面 |
| 企业合规、安全培训 | 内部题目不便上传云端，单文件分发更可控 |
| 需要保护题目版权的人 | 生成的页面在自己手里，没有第三方平台托管 |

---

## 核心特性

### 导入与解析

- **多格式导入**：`.docx`（正文、表格、内嵌图片）、文字版 `.pdf`（内置 PDF.js 提取文字与页面内嵌图片）、`.html`（读取内嵌 `data:image` 图片）、`.txt` / `.md`（支持 UTF-8 / GBK），也支持直接粘贴文本。
- **题号与选项识别**：
  - 题号支持 `1.` `1、` `1)` `1）` `(1)` `（1）` `第1题` 等写法；
  - 选项支持 `A.` `A、` `A)` `A）` `(A)` `（A）`，可每行一个、全挤一行或两栏排列；两栏错序（如 `A,C,B,D`）会自动归位；最多 A–H 八个选项；
  - 纯字母选项（`A.C`、`B.B`）不会误判为答案；Word 页脚页码（`— 21 —`、`第 21 页`、`Page 21`）不会并进选项；
  - 重复选项字母（如两栏 PDF 中重复的 `C.` / `D.`）会被标为「未归属片段」，不会污染已识别选项。
- **无序号题库自动编号**：没有题号、选项也没有 A/B/C 的题库，只要题干以 `______`、空括号 `（ ）` 或问号结尾、选项逐行排列，即可自动分段并补全题号与选项字母。
- **答案标记自动识别**：选项行首 `【` 为正确答案标记（同一题多个 `【` 自动判为多选）；同时支持 `√` `✓` `✔` `●` `◆` `★` `※` 前后缀、`（答案）` / `[答案]` 后缀、`答案：B` 行和 `解析：…` 行；也支持题内答案与题末答案块（`1.B 2.D`、`1-5 BDDAC`、纯字母串）。
- **章节 / 分组标题**：`一、单项选择题`、`Question Group two: Choose the Multiple answer`、`True or False` 等会自动识别为分组标题，并设置后续题型，不会并进题目。
- **图片位置还原**：DOCX / PDF / HTML 内嵌图片转为 `[图1]`、`[图2]` 占位符并回到原来的题干 / 选项；图片自动压缩（最长边约 1400px）后以 data URL 内嵌，避免超出浏览器存储上限。
- **检测页 HTML 回导**：本工具生成的检测页 `.html` 可以通过「导入文件」、拖入输入框或粘贴源码重新还原为题库（题目、选项、答案、解析、图片、标题、主题与生成设置），用于二次编辑、改选项、补题、加新题后重新生成；勾选「追加到现有题库」可追加而非替换。

### 校对与编辑

- **逐题编辑**：题型（单选 / 多选 / 判断）、题干、选项（2–8 个，可增删）、答案、解析；答案通过 A–H 字母按钮点选，多选可同时点亮多个。
- **定位与筛选**：全部 / 缺答案 / 有问题 / 含图片 / 单选 / 多选 / 判断；关键词搜索；每页 20 题分页；卡片展示问题标签（如「答案指向空选项」）。
- **批量操作**：批量粘贴答案（`1-5 BDDAC`、`1.B 2.D`、纯字母串，可仅作用于当前筛选结果）、批量改题型、清空全部答案；单题「整理选项」（按题干中的 `A.` `B.` 重新拆分）、上移 / 下移 / 复制 / 删除。
- **图片插入**：题干、选项、解析都支持粘贴截图、拖拽图片、选择本地文件；带缩略图预览与一键移除。
- **题库管理**：本地草稿自动保存（localStorage）、题库 JSON 导出 / 导入、清理未使用图片、清除本地草稿。

### 生成与分发

- **单文件检测页**：题目数据以内嵌 JSON（`<script type="application/json" id="quiz-data">`）写入模板；样式、脚本、图片全部内嵌，不依赖 CDN、字体或外部图片。
- **两种作答模式**：练习模式（点选即判分、可重做单题）与考试模式（统一交卷、及格线、成绩面板）；可在「两种都内置」时自由切换。
- **生成选项**：页面标题 / 副标题 / 页脚来源说明；题目乱序、选项乱序（判断题不参与）；答错后显示正确答案；显示解析；记住作答进度；允许重做单题；考试及格线。
- **五套主题**：冰川蓝（默认）、森林绿、星云紫、落日橙、深空黑；所有主题均适配浅色 / 深色与移动端。
- **作答体验**：进度条与统计（正确 / 错误 / 已答 / 正确率）、答题卡、全部 / 未答 / 已答 / 错题筛选、键盘快捷键（A–H 选项、←/→ 或 P/N 切题、Enter 确认多选、Esc 关闭弹层）、图片点击放大、打印 / 存 PDF。
- **生成前检查**：可先在预览弹窗中查看效果，再下载 HTML 或复制源码；导出文件名自动清理非法字符。

### 性能与兼容

- **流畅模式**：旧版 Edge / 360 极速自动关闭毛玻璃、动态背景与动画；UA 无法识别的浏览器按真实帧率（rAF 采样）兜底判断；也可点右上角 ⚡ 手动切换，或通过 `?perf=lite|full` / `#perf=lite|full` 强制指定。
- **独立兼容版**：针对旧版 Edge 92、核显、完全离线且无 Node.js 的环境，提供静态轻量皮肤与旧内核 API 补齐；功能与标准版一致，生成的检测页同样使用静态皮肤。详见 [docs/compat.md](docs/compat.md)。

---

## 界面预览

| 生成器 · 导入题目（无序号 Word 自动解析） | 生成器 · 校对与答案（多选题） |
|---|---|
| ![生成器导入页](docs/screenshots/builder-import.png) | ![生成器校对页](docs/screenshots/builder-edit.png) |
| **生成器 · 生成导出** | **生成器 · 图片题编辑** |
| ![生成器生成页](docs/screenshots/builder-gen.png) | ![图片题编辑](docs/screenshots/builder-image.png) |
| **生成的检测页 · 冰川蓝** | **生成的检测页 · 深空黑** |
| ![生成的检测页](docs/screenshots/generated-quiz.png) | ![生成的检测页深色](docs/screenshots/generated-quiz-dark.png) |
| **移动端 · 检测页** | **移动端 · 生成器** |
| ![移动端检测页](docs/screenshots/generated-quiz-mobile.png) | ![移动端生成器](docs/screenshots/builder-mobile.png) |
| **兼容版 · 生成器（浅色）** | **兼容版 · 生成器（深色）** |
| ![兼容版生成器浅色](docs/screenshots/compat-builder.png) | ![兼容版生成器深色](docs/screenshots/compat-builder-dark.png) |
| **兼容版 · 生成的检测页（森林绿）** | **兼容版 · 生成的检测页（深空黑）** |
| ![兼容版检测页森林绿](docs/screenshots/compat-quiz.png) | ![兼容版检测页深空黑](docs/screenshots/compat-quiz-dark.png) |

---

## 工作流程

1. **① 导入题目** —— 粘贴文本，或选择 `.docx` / 文字版 `.pdf` / `.html` / `.txt` / `.md`；也可以回导之前生成的检测页 HTML。
2. **② 校对与答案** —— 在「题库概况」查看题量、题型分布、缺答案与问题题；逐题或批量修正题型、答案、解析、图片；用筛选器快速定位待处理项。
3. **③ 生成导出** —— 填写标题 / 副标题 / 来源说明，选择作答模式、主题与乱序等选项；预览无误后「生成并下载 HTML」。
4. **④ 分发与作答** —— 把生成的单个 HTML 发给学生或拷到 U 盘 / 机房电脑；学生双击打开即可练习或考试，进度存在本机浏览器。

> 生成后的检测页还可以回到 ① 重新导入，继续改选项、加新题，再重新生成。

---

## 快速开始

### 在线体验

直接打开 **<https://liurunzeeee-crypto.github.io/quizforge/>**（兼容版：<https://liurunzeeee-crypto.github.io/quizforge/compat.html>）。

- 不需要下载、不需要安装；
- 页面从 GitHub Pages 加载，但题目仍然只在你的浏览器里解析，不会上传；
- 需要离线使用或发给学生时，使用下面的单文件版本。

### 方式一：标准版单文件（离线使用）

1. 打开 [dist/题目检测生成器.html](dist/题目检测生成器.html)；
2. 在文件页点 **Download raw**（或右键「链接另存为」）下载这个 HTML；
3. 双击用 Chrome / Edge 打开；
4. 按页面提示导入题目。

> 正式版本建议从 **Releases** 下载。生成的自测页面同样是单个 HTML，可以直接发给学生，或拷到 U 盘 / 机房电脑。

### 方式二：兼容版单文件（旧电脑 / 旧版 Edge / 离线环境）

如果电脑较旧（例如 Windows 10 + Edge 92、只有集成显卡、完全断网），直接使用 **[dist/题目检测生成器-兼容版.html](dist/题目检测生成器-兼容版.html)**：

- 同样是单文件、零外链，双击即可用，**不需要 Node.js 或安装任何东西**；
- 静态轻量皮肤：实色卡片 + 静态渐变背景 + 细边框，关闭毛玻璃、动态极光与动画，核显上也能流畅滚动；
- 自动补齐旧内核缺少的 API（`structuredClone` / `Object.hasOwn` / `findLast` / `toSorted` 等），PDF 导入不会因浏览器版本报错；
- 功能与标准版完全一致，生成的检测页同样是静态皮肤，五套主题均保留，浅色 / 深色都可用；
- 线上镜像：<https://liurunzeeee-crypto.github.io/quizforge/compat.html>。

详细的环境体检对照、适配清单与截图见 **[docs/compat.md](docs/compat.md)**。

### 方式三：从源码构建

见 [构建与测试](#构建与测试)。需要 Node.js 20+，无需 `npm install`。

### 第一次用

1. 在 ① 页面点「导入文件」，选择 `.docx` 或**文字版** `.pdf`（也可直接粘贴文本）；
2. 等待解析完成，点「解析题目」；
3. 到 ② 核对答案、图片和题型；
4. 到 ③ 填写标题、选择模式与主题，点「生成并下载 HTML」。

页面内的「使用说明」折叠区有更详细的格式说明。

---

## 支持的输入格式

| 格式 | 文字 | 图片 | 说明 |
|---|---|---|---|
| `.docx` | ✅ | ✅ | 推荐；正文、表格、内嵌图片都可以提取 |
| 文字版 `.pdf` | ✅ | ✅ | 内置 PDF.js；扫描版 PDF 不支持 OCR |
| `.html` | ✅ | ✅ | 只读取内嵌 `data:image` 图片；外链图片离线不可读 |
| `.txt` / `.md` | ✅ | ❌ | 支持 UTF-8 / GBK；图片需手动粘贴 |
| 扫描版 PDF / 纯图片 | ❌ | — | 没有文字层，需要先 OCR |
| `.doc`（老 Word） | — | — | 请先在 Word 里另存为 `.docx` |

### 无序号题库规范

题干每行一个、选项每行一个的 Word / PDF 题库，不需要手工加题号或 `A. B. C. D.`：

```text
Question Group one: Choose the Correct answer
共享式网络中，采用______设备作为连接设备时，各用户共享带宽。
路由器
交换机
【集线器
中继器
```

- 题干按行尾特征识别：填空横线 `______`、行尾空括号 `（ ）` 或问号；
- 选项按换行切分，默认按 A / B / C / D… 编号（最多 8 个）；
- 行首 `【` 标记该选项是正确答案；同一题多个 `【` 会自动变为多选；
- 英文分组标题如 `Question Group one: Choose the Correct answer` 会被识别为分组（含 Multiple / True or False 字样时自动切换多选 / 判断题），不会并进题目。

**支持的答案标记写法：**

| 标记 | 位置 | 示例 |
|---|---|---|
| `【` | 选项行首 | `【集线器` |
| `√` `✓` `✔` `●` `◆` `★` `※` | 选项前缀或后缀 | `√ 集线器` / `集线器 √` |
| `（答案）` `(答案)` `[答案]` | 选项行尾 | `集线器（答案）` |
| `答案：B` / `答案：ACD` | 选项后单独一行 | `答案：ACD` |
| `解析：…` | 选项 / 答案之后 | `解析：集线器共享带宽…` |

> 无序号识别依赖上述行尾特征；如果题干没有任何填空线 / 空括号 / 问号，建议先补上题号，或导入后在 ② 中手动整理选项。

### 图片题是怎么工作的

Word / PDF / HTML 里的图片会被转成 `[图1]`、`[图2]` 这样的标记，放在原来的题干或选项文字里。生成检测页面时，标记会被替换成压缩后的内嵌图片：

- 题干图片 → 显示在题干下方；选项图片 → 显示在对应选项里；
- 点击图片可以放大查看；
- 图片自动压缩到最长边约 1400px（WebP / JPEG 择优），避免草稿超出浏览器存储上限；
- 图片资源按内容去重后存入题库 `assets`，随 JSON 草稿与检测页一起导出。

---

## 输出文件说明

生成出来的检测页面：

- 是**单个 HTML 文件**，图片、样式、脚本全部内嵌，不引用 CDN、字体或外部图片；
- 双击即可离线打开，可直接发给学生或拷到 U 盘 / 机房电脑；
- 支持练习 / 考试模式、题目与选项乱序、进度保存、答题卡、错题筛选、打印 / 存 PDF、移动端适配；
- 内嵌 JSON 包含 `title / subtitle / footer / theme / settings / questions / assets / generatedAt`，因此**可以被生成器重新导入**；
- 把生成好的检测页 `.html` 在 ① 页面点「导入文件」重新选入（或拖进输入框、粘贴源码），就能还原成可编辑的题库，继续改选项或加题后重新生成。

> 生成器本身约 2.1MB（因为内嵌了 PDF.js 与 33 个中文 CMap 数据）；生成出来的检测页面通常只有几十 KB，除非题目图片很多。

---

## 技术架构

QuizForge 是一个**无框架、无运行时依赖**的纯前端项目：核心逻辑使用原生 JavaScript（ES5 风格，少量 `async/await`），构建脚本只做字符串模板注入，不使用打包器，也没有任何 npm 依赖。

### 运行组件

| 模块 | 职责 |
|---|---|
| `src/app-core.js` | 状态与题库模型；`normalizeText`、题号分块、选项 / 答案 / 解析识别、无序号自动分段；检测页内嵌数据还原；图片资源与本地草稿 |
| `src/app-import.js` | 内置 ZIP 读取与纯 JS inflate（`DecompressionStream` 可用时优先使用）；OOXML 文本 / 表格 / 图片提取；HTML 富文本提取；图片插入 |
| `src/app-pdf.js` | 基于内嵌 PDF.js 的 PDF 导入：文本行重建、折行合并、页眉页脚 / 页码过滤、内嵌图片按页面坐标回填为 `[图N]` |
| `src/app-ui.js` | 界面渲染、编辑交互、解析报告、生成检测页（模板替换 + 主题变量注入）、题库 JSON 导入导出、流畅模式 |
| `src/quiz.js` | 生成页运行时：渲染、判分、模式切换、乱序、进度恢复、答题卡、键盘快捷键 |
| `src/quiz.html` / `src/quiz.css` | 生成页模板与样式（构建时内嵌为 `QUIZ_TEMPLATE`） |
| `src/compat.css` / `src/compat-quiz.css` / `src/compat-polyfills.js` | 兼容版的静态轻量皮肤与旧内核 API 补齐 |
| `vendor/pdfjs/` | PDF.js 3.11.174 主文件、worker 与中文 CMap（Apache-2.0） |

### 解析与生成管线

```text
输入文件 / 粘贴文本
   ├─ .docx      → ZIP → word/document.xml（+ rels / media）→ 段落 / 表格 / 图片 …… [图N]
   ├─ .pdf       → PDF.js 文本层 + 操作符列表 → 行重建 / 折行合并 / 页码过滤 → 文本 + [图N]
   ├─ .html      → 富文本提取（含 data:image）→ 文本 + [图N]
   └─ .txt/.md   → 编码解码（UTF-8 / GBK）
             ↓ normalizeText
   题号分块（1. / 1、/ (1) / 第1题 …） ── 无题号块 ──→ 无序号自动分段（题干特征 + 行切分）
             ↓
   extractOptions（A–H、括号 / 标点 / 两栏 / 错序归位）+ 答案 / 解析 / 章节题型 + 未归属片段
             ↓
   question 模型 { type, stem, options[], answer[], analysis, images[] } → 校对 → localStorage / JSON
             ↓ buildQuizHtml()
   quiz.html 模板 + 主题 CSS 变量 + 内嵌 JSON（转义 < > & 与 U+2028/2029）→ 单个 HTML
```

### 兼容性与性能要点

| 项 | 说明 |
|---|---|
| 目标浏览器 | Chrome / Edge 优先；Firefox / Safari 基本可用；旧版 Edge 92 / 360 极速自动进入流畅模式；兼容版面向 Chromium 92 级旧内核 |
| 离线 | 不发起任何远程请求；PDF.js、worker、CMap 全部内嵌；字体使用系统字体栈；纯 JS inflate 作为旧内核缺少 `DecompressionStream` 时的兜底 |
| 性能 | 流畅模式与兼容版关闭 `backdrop-filter` / `filter` / 混合模式 / 动画；PDF 按页异步解析；图片压缩至最长边约 1400px |
| 安全 | 模板占位使用函数返回值替换，避免 `$` 特殊替换；内嵌 JSON 转义 `<>&` 与行分隔符；导入 HTML 时只提取文本，不执行其中的脚本 |
| 兼容版 | 旧内核 API 补齐（`structuredClone` / `Object.hasOwn` / `findLast` / `toSorted` 等）+ 静态皮肤；详见 [docs/compat.md](docs/compat.md) |

---

## 隐私与安全

- 没有后端服务，没有账号系统，没有埋点；
- 导入的题目、答案、图片只存在于浏览器内存 / localStorage；
- PDF.js、解析器、生成器全部内嵌，**不发起网络请求**；
- 生成的检测页面同样不回传成绩，不加载任何远程资源；
- 清理浏览器数据会删除本地草稿，重要题库请定期「导出题库 JSON」备份。

> 注意：如果把本项目部署到 GitHub Pages，**页面本身**是从网络加载的，但题目内容仍然只在你的浏览器里处理，不会上传到服务器。

---

## 已知限制

- **扫描版 PDF / 纯图片试卷不做 OCR**：会提示先用 OCR 工具识别文字，或把题目截图逐题贴进选项。
- **PDF 特殊字体映射**：少数 PDF 使用未内置的 CMap，文字可能提取失败；建议用 Word 打开 PDF 另存为 DOCX 再导入。
- **PDF 复杂版式**：双栏、旋转页面、跨页表格、矢量图可能需要人工校对（折行与跨页选项已做自动合并）。
- **Word 自动编号**：题号 / 选项字母如果是 Word 自动编号而非普通文本，浏览器无法还原；建议在 Word 里转为纯文本。
- **EMF / WMF**：Word 里的矢量图浏览器无法直接显示，会被跳过并给出提示。
- **无序号题库**：依赖 `______` / 空括号 / 问号等行尾特征；不满足时请先补题号，或手动整理选项。
- **浏览器差异**：优先 Chrome / Edge；Safari / Firefox 基本可用，但文件保存、剪贴板行为可能略有差异。旧版 Edge 92 / 360 极速会自动进入流畅模式，也可点右上角 ⚡ 手动切换；`#perf=full` 可强制恢复完整效果。
- **不做云同步**：没有账号、没有跨设备进度；作答进度按检测页保存在答题者本机浏览器。
- **不附带题库**：仓库里的示例只用于演示导入 / 生成格式，不代表项目方题库；请自行确认示例内容的版权。

---

## 构建与测试

需要 Node.js 20+；**不需要 `npm install`**，项目没有 npm 依赖，PDF.js 已放在 `vendor/pdfjs/`。

```bash
npm run build          # 生成 dist/题目检测生成器.html 与 dist/题目检测生成器-兼容版.html
npm test               # 单元测试：解析器 + 解压 + 兼容版（无需浏览器）
npm run test:e2e       # 可选：标准版真实浏览器端到端测试（自动探测 Chrome / Edge，可用 CHROME_PATH 指定）
npm run test:compat    # 可选：兼容版端到端测试（模拟 Edge 92 缺失 API，并输出 docs 截图）
npm run validate       # 可选：Python + lxml 检查构建产物
```

| 命令 | 覆盖内容 | 当前规模 |
|---|---|---|
| `npm test` | `tests/core.test.mjs` 解析器；`tests/inflate.test.mjs` 解压；`tests/compat.test.mjs` 兼容版产物结构与 polyfill | 36 + 7 + 13 项 |
| `npm run test:e2e` | 标准版：DOCX / PDF / 图片导入、校对、生成、作答判分、考试模式、深色主题、无序号样例、检测页回导、乱序回归、移动端 | 80 项 |
| `npm run test:compat` | 兼容版：预删 `structuredClone` / `Object.hasOwn` / `findLast` / `toSorted` 等 API 后跑完整流程，输出 `docs/screenshots/compat-*.png` | 18 项 |

**构建过程**（`scripts/build.mjs`）：

1. `src/index.html` + `src/builder.css`（兼容版再追加 `src/compat.css`）→ Builder 外壳；
2. `src/app-*.js` → Builder 运行时（兼容版还会在 PDF.js 之前注入 `src/compat-polyfills.js`）；
3. `src/quiz.html` + `src/quiz.css`（兼容版再追加 `src/compat-quiz.css`）+ `src/quiz.js` → 生成页面模板；
4. `vendor/pdfjs/*` → 内嵌 PDF.js 主文件 + worker + 中文 CMap；
5. 全部装进 `dist/题目检测生成器.html` 与 `dist/题目检测生成器-兼容版.html`。

CI（`.github/workflows/ci.yml`）在每次 push / PR 时执行构建与单元测试；Pages 工作流（`.github/workflows/pages.yml`）把标准版部署为首页，兼容版部署为 `/compat.html`。

---

## 项目结构

```text
.
├─ src/                     # Builder 源码
│  ├─ index.html            # 外壳
│  ├─ builder.css           # Liquid Glass UI
│  ├─ compat.css            # 兼容版静态轻量皮肤（仅 html.compat 生效）
│  ├─ compat-quiz.css       # 兼容版生成页皮肤
│  ├─ compat-polyfills.js   # 兼容版旧内核 API 补齐
│  ├─ app-core.js           # 状态 / 题库模型 / 解析器 / 草稿
│  ├─ app-import.js         # DOCX / HTML / 图片导入
│  ├─ app-pdf.js            # 文字版 PDF 导入（PDF.js）
│  ├─ app-ui.js             # 界面 / 交互 / 生成
│  ├─ quiz.html             # 生成页面模板
│  ├─ quiz.css
│  └─ quiz.js
├─ scripts/build.mjs        # 单文件构建脚本（标准版 + 兼容版）
├─ tests/                   # 单元测试 / E2E / 兼容版测试 / 校验
├─ vendor/pdfjs/            # PDF.js 3.11.174（Apache-2.0）
├─ dist/                    # 构建产物：标准版 + 兼容版单文件 HTML
├─ docs/
│  ├─ compat.md             # 兼容版说明（环境体检报告对照）
│  └─ screenshots/          # README 与文档截图
├─ examples/                # 自编示例题库
├─ LICENSE                  # MIT（本项目代码）
├─ NOTICE                   # PDF.js 等第三方声明
└─ .github/                 # Issue 模板 / CI / Pages
```

---

## 路线图

- [x] V1.10：选项解析修复、Word/HTML 图片、Liquid Glass UI、单文件构建
- [x] V1.10：文字版 PDF 自动提取文字 + 图片
- [x] V1.10.1：Word 页码修复、GitHub Pages 在线预览、共创说明
- [x] V1.11：流畅模式、旧版 Edge / 360 兼容、检测页描边修复
- [x] V1.11.1：流畅模式覆盖全部毛玻璃、按真实帧率兜底识别
- [x] V1.12：无序号题库自动编号与答案标记识别、检测页 HTML 回导、选项乱序与主题修复
- [x] V1.13：独立兼容版（静态轻量皮肤、旧内核 API 补齐、深色对比度修正）
- [ ] 错题本导出 / 导入、成绩记录
- [ ] Anki / CSV 导出
- [ ] 更多题库模板与批量编辑
- [ ] 移动端体验优化
- [ ] 可选 OCR（独立模块，不塞进主文件）

---

## 贡献

欢迎提 Issue / PR，尤其是：

- 解析失败的题库格式（请提供**删改后的最小复现文本**，不要上传版权题库）；
- 新的题库排版样例；
- 浏览器兼容性问题；
- 文档、翻译、截图。

提交 PR 前请先运行 `npm test` 和 `npm run build`。详见 [CONTRIBUTING.md](CONTRIBUTING.md)。

**请勿**在 Issue / PR 中上传教材、真题、培训机构题库或含个人信息的文件。

---

## 共创说明

| 作者 | AI 编程助手 |
|:---:|:---:|
| <img src="https://github.com/liurunzeeee-crypto.png?size=160" width="88" height="88" alt="作者头像"><br>**[@liurunzeeee-crypto](https://github.com/liurunzeeee-crypto)**<br><sub>需求 / 设计 / 验证 / 发布</sub> | <img src="docs/screenshots/deepseek-avatar.png" width="88" height="88" alt="DeepSeek V4.1 Flash"><br>**DeepSeek V4.1 Flash**<br><sub>代码 / 文档 / 测试</sub> |

> AI 参与代码、文档和测试的起草与修改；需求、设计取舍、验证和最终发布由作者负责。

---

## 许可证与第三方

- 本项目源码：**MIT License**，见 [LICENSE](LICENSE)。
- 第三方组件：
  - PDF.js 3.11.174，Apache-2.0；
  - PDF.js 附带的中文 CMap 数据，Apache-2.0；
  - 完整声明见 [NOTICE](NOTICE) 和 `vendor/pdfjs/LICENSE`。
- 用户导入的题目、答案、图片版权归原权利人所有；本项目不提供题库，也不对用户导入内容的版权负责。

---

## English

**QuizForge** is an offline, single-file quiz builder for Chinese exam-prep and classroom use.

It turns Word (`.docx`), text-based PDF, HTML and plain-text question banks into a fully self-contained HTML quiz: import, automatically parse questions, options, answers and images (including unnumbered banks and answer markers such as `【`), review everything in a built-in browser editor, then export one HTML file that students can open offline. Generated quizzes can be re-imported for further editing. No server, no upload, no CDN, no account, no runtime dependencies. Scanned PDFs are not OCR'd.

Two editions are built from the same source: the **Standard** edition with a Liquid Glass UI, and a **Compatibility** edition (`dist/题目检测生成器-兼容版.html`) with a static lightweight skin and polyfills for older browsers (e.g. Edge 92) and integrated-GPU machines. See [docs/compat.md](docs/compat.md).

Built with assistance from **DeepSeek V4.1 Flash**; requirements, design decisions, and final review are the author's.
