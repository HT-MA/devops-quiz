# 运维忍者 OpsNinja — DevOps 刷题网站实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 构建一个纯静态 DevOps 刷题网站「运维忍者 OpsNinja」,覆盖 Kubernetes/Linux/Git/Jenkins/Terraform 五科共 640 题,含练习/考试双模式、认证指南、每日一题与学习游戏,并自动发布 GitHub Pages。

**Architecture:** 纯静态 HTML + CSS + 原生 JS,无框架无构建。答题引擎移植自参考项目 cloudninja-aliyun(本地 `C:\Users\Todd\Documents\GitHub\cloudninja-aliyun`,MIT)并泛化重构:科目配置(exam-config.js)→ 题库加载与抽题逻辑(questions-bank.js,UMD 导出供 Node 测试)→ 答题引擎(quiz.html 内联)。所有含纯逻辑的 JS 用 UMD 模式导出,使 Node 可直接测试;浏览器按 script 标签顺序加载。

**Tech Stack:** HTML5 + CSS Variables 主题系统 + 原生 JS;Node v24 测试脚本(node assert,无测试框架);Playwright 1.62.1 E2E;GitHub Actions Pages 部署。

## Global Constraints

- 纯静态:无框架、无构建工具;本地 `python -m http.server 8080` 预览(或直接打开 index.html)
- 站名「运维忍者 OpsNinja」;字体 Noto Sans SC + JetBrains Mono(Google Fonts)
- 主题:暗色默认;主色 Kubernetes 蓝 `#326CE5`、点缀终端绿 `#00C853`(暗色主题下 accent 用其亮色变体 `#4d8bff` 保证深底可读性,亮色主题用 `#326CE5` 精确主色);localStorage 持久化;`?theme=light|dark` 强制指定;localStorage 不可用时 try/catch 静默降级
- 题库 schema(每题一个对象):`id`(全库唯一,科目前缀 + 数字,如 `k8s-001`)、`type`(`single`|`multi`|`judge`)、`difficulty`(`简单`|`中等`|`困难`)、`topic`(科目知识域白名单内)、`question`、`options`(单选/多选 4 个,判断 2 个)、`correctAnswers`(索引数组;单选/判断 1 个,多选 ≥2)、`explanation`(中文,≥10 字)、`ref`(完整 http(s) URL)
- 题型配比:单选 60% / 多选 25% / 判断 15%;难度配比:简单 40% / 中等 45% / 困难 15%(verify-banks 容差 ±4)
- 题库总量 640:Kubernetes 140、Linux 140、Git 120、Jenkins 120、Terraform 120
- 考试配置:抽题 50;时长 k8s/linux/jenkins/terraform 60 分钟、git 45 分钟;通过线统一 80 分
- 知识域白名单(每科第一个域为"基础/概念"类 fill 域):见 questions-bank.js `SUBJECT_CONFIG`
- 双段抽题:核心域(白名单除第一个域)优先抽 `count*70%`(50 题时 =35),fill 域补齐,兜底该科全库去重补齐;每科独立抽题,同场按题干去重
- 错误处理:URL 参数非法 → 友好错误页 + 返回链接;某科题库文件缺失 → 该科入口置灰,不影响其他科;localStorage 不可用 → 降级;考试中刷新/关闭 → `beforeunload` 确认;倒计时到点 → 自动交卷;题库中格式异常题目 → 加载器过滤 + 控制台 warning
- 题库文件全局变量:`K8S_QUESTIONS` / `LINUX_QUESTIONS` / `GIT_QUESTIONS` / `JENKINS_QUESTIONS` / `TERRAFORM_QUESTIONS`,并 UMD 导出供 Node 校验
- 浏览器 script 加载顺序(所有页面):`app.js` → `exam-config.js` →(可选 `certs-data.js`)→ `banks/questions-*.js` ×5 → `questions-bank.js` → 页面内联脚本
- Node ≥ 18(本机 v24.19.0);Playwright 锁定 `1.62.1`(本机 ms-playwright 浏览器缓存已就绪);若 launch 报 "Executable doesn't exist" 则执行 `npx playwright install chromium`
- git:全局身份已配置(Todd),直接 `git commit`;提交信息 `feat:`/`docs:` 前缀 + 结尾 `Co-Authored-By: Claude <noreply@anthropic.com>`
- 参考项目根路径(移植任务的复制源):`C:\Users\Todd\Documents\GitHub\cloudninja-aliyun`(Git Bash 写法 `/c/Users/Todd/Documents/GitHub/cloudninja-aliyun`)

## 文件结构总览

```
devops-quiz/
├── index.html / practice.html / quiz.html / certifications.html
├── game.html / about.html / contact.html
├── style.css / app.js / exam-config.js / certs-data.js / questions-bank.js
├── banks/questions-{k8s,linux,git,jenkins,terraform}.js
├── outputs/{verify-banks.js, e2e.js, smoke.js, test-exam-config.js, test-bank-logic.js, test-verify-banks.js}
├── package.json / .gitignore / LICENSE / README.md
├── .github/workflows/deploy.yml
└── docs/superpowers/{specs,plans}/
```

---

### Task 1: 仓库基础设施(LICENSE / .gitignore / package.json / README / GitHub Actions)

**Files:**
- Create: `.gitignore`, `package.json`, `LICENSE`, `README.md`, `.github/workflows/deploy.yml`

**Interfaces:**
- Consumes: 无(纯脚手架)
- Produces: `npm test`、`npm run verify`、`npm run e2e`、`npm run serve` 脚本;Playwright 本地依赖供 Task 7/18 使用;GitHub Pages 工作流供仓库推送后自动部署

- [ ] **Step 1: 创建 .gitignore**

```bash
cat > .gitignore <<'EOF'
node_modules/
__pycache__/
*.log
.DS_Store
outputs/*.png
EOF
```

- [ ] **Step 2: 创建 package.json**

```json
{
  "name": "opsninja-quiz",
  "version": "1.0.0",
  "private": true,
  "description": "运维忍者 OpsNinja — 免费 DevOps 刷题网站(Kubernetes / Linux / Git / Jenkins / Terraform)",
  "scripts": {
    "test": "node outputs/test-exam-config.js && node outputs/test-bank-logic.js && node outputs/test-verify-banks.js",
    "verify": "node outputs/verify-banks.js",
    "e2e": "node outputs/e2e.js",
    "serve": "python -m http.server 8080"
  },
  "devDependencies": {
    "playwright": "1.62.1"
  }
}
```

- [ ] **Step 3: 创建 LICENSE(标准 MIT 全文,版权行如下)**

```text
MIT License

Copyright (c) 2026 运维忍者 OpsNinja contributors

答题引擎部分移植自 cloudninja-aliyun (MIT License, Copyright (c) 2025-2026
其贡献者),特此声明并保留其原始版权。

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

- [ ] **Step 4: 创建 .github/workflows/deploy.yml**

```yaml
name: Deploy to GitHub Pages

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: true

jobs:
  deploy:
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    runs-on: ubuntu-latest
    steps:
      - name: Checkout
        uses: actions/checkout@v4
      - name: Configure Pages
        uses: actions/configure-pages@v5
      - name: Upload artifact
        uses: actions/upload-pages-artifact@v3
        with:
          path: .
      - name: Deploy
        id: deployment
        uses: actions/deploy-pages@v4
```

- [ ] **Step 5: 创建 README.md(初版,Task 19 收尾时按最终题数校准)**

````markdown
# 运维忍者 OpsNinja — DevOps 刷题网站

免费开源的 DevOps 技术刷题平台,覆盖 **Kubernetes / Linux / Git / Jenkins / Terraform** 五个科目,提供练习模式(即时反馈)、模拟考试(计时批改)、认证指南、每日一题与学习游戏。

## ✨ 功能特性

- **5 个科目 / 640+ 道题目**:每科独立题库,按官方文档与认证大纲编写
- **两种答题模式**:
  - **练习模式**:每题即时判分,显示正确答案、详细解析与官方文档链接
  - **考试模式**:倒计时(60/45 分钟)、答题卡导航、统一批改、成绩单与按知识域分析
- **三种题型**:单选题、多选题、判断题
- **暗色 / 亮色主题**:暗色默认(终端风),偏好自动保存
- **认证指南**:CKA / CKAD / CKS / RHCSA / RHCE / LFCS / Terraform Associate + Git、Jenkins 学习路径
- **学习游戏**:Canvas 街机小游戏,学习间隙放松

## 🚀 快速开始

纯静态站点,无需构建:

```bash
python -m http.server 8080
```

访问 `http://localhost:8080`,或直接用浏览器打开 `index.html`。

### 直接答题

| 科目 | 练习模式 | 考试模式 |
|------|---------|---------|
| Kubernetes | `quiz.html?exam=k8s&mode=practice` | `quiz.html?exam=k8s&mode=exam` |
| Linux | `quiz.html?exam=linux&mode=practice` | `quiz.html?exam=linux&mode=exam` |
| Git | `quiz.html?exam=git&mode=practice` | `quiz.html?exam=git&mode=exam` |
| Jenkins | `quiz.html?exam=jenkins&mode=practice` | `quiz.html?exam=jenkins&mode=exam` |
| Terraform | `quiz.html?exam=terraform&mode=practice` | `quiz.html?exam=terraform&mode=exam` |

可用 `&n=10` 覆盖抽题数,`&theme=light|dark` 强制主题。

## 🧪 开发与测试

```bash
npm install          # 安装 Playwright(仅开发依赖)
npm test             # Node 单元测试(exam-config / bank-logic / verify-banks)
npm run verify       # 全库格式与配比校验
npm run e2e          # Playwright 端到端(需先 npm run serve)
```

## ⚠️ 声明

CKA/CKAD/CKS、RHCSA/RHCE、LFCS、Terraform Associate 等均为各自机构的商标。本项目为独立学习备考工具,与任何认证机构无关联;认证信息仅供参考,以官方最新公布为准。

## 📄 License

MIT。答题引擎移植自 [cloudninja-aliyun](https://github.com)(MIT)。
````

- [ ] **Step 6: 安装依赖并验证**

```bash
npm install
```

Expected: `node_modules/` 生成,`npx playwright --version` 输出 `Version 1.62.1`。
若后续 Playwright launch 报 "Executable doesn't exist",执行 `npx playwright install chromium`。

- [ ] **Step 7: 提交**

```bash
git add .gitignore package.json package-lock.json LICENSE README.md .github/
git commit -m "chore: 仓库基础设施(LICENSE/README/package.json/GitHub Pages 工作流)

Co-Authored-By: Claude <noreply@anthropic.com>"
```

---

### Task 2: exam-config.js — 五科考试统一配置(TDD)

**Files:**
- Create: `exam-config.js`
- Test: `outputs/test-exam-config.js`

**Interfaces:**
- Consumes: 无
- Produces: 全局 `EXAM_META`(浏览器)、`module.exports = { EXAM_META, EXAM_SUPPORTED }`(Node)。被 Task 3/7/8/9/17 消费。字段:`name`、`qcount`(50)、`duration`(分钟)、`passScore`(80)、`cert`(对标文案或 null)、`desc`(卡片描述)

- [ ] **Step 1: 写失败测试 outputs/test-exam-config.js**

```js
/* 运维忍者 — exam-config 配置校验(Node) */
const assert = require('assert');
const { EXAM_META, EXAM_SUPPORTED } = require('../exam-config.js');

assert.deepStrictEqual(EXAM_SUPPORTED, ['k8s', 'linux', 'git', 'jenkins', 'terraform']);

assert.strictEqual(EXAM_META.k8s.qcount, 50);
assert.strictEqual(EXAM_META.k8s.duration, 60);
assert.strictEqual(EXAM_META.k8s.passScore, 80);
assert.strictEqual(EXAM_META.linux.duration, 60);
assert.strictEqual(EXAM_META.git.duration, 45);
assert.strictEqual(EXAM_META.jenkins.duration, 60);
assert.strictEqual(EXAM_META.terraform.duration, 60);

for (const code of EXAM_SUPPORTED) {
    const m = EXAM_META[code];
    assert.strictEqual(typeof m.name, 'string');
    assert.strictEqual(typeof m.desc, 'string');
    assert.ok(m.cert === null || typeof m.cert === 'string', `${code}.cert 应为字符串或 null`);
    assert.strictEqual(m.qcount, 50);
    assert.strictEqual(m.passScore, 80);
}
console.log('✔ test-exam-config 全部通过');
```

- [ ] **Step 2: 运行确认失败**

Run: `node outputs/test-exam-config.js`
Expected: FAIL,`Error: Cannot find module '../exam-config.js'`

- [ ] **Step 3: 实现 exam-config.js**

```js
/* ============================================================
 * 运维忍者 OpsNinja — 科目考试统一配置(practice / quiz / certifications 共用)
 * 时长与通过线为本站模拟考试设定,对标对应官方认证风格。
 * 每个科目抽 50 题;Git 45 分钟,其余 60 分钟;通过线统一 80 分。
 * ============================================================ */

const EXAM_META = {
    'k8s':       { name: 'Kubernetes', qcount: 50, duration: 60, passScore: 80, cert: '对标 CKA / CKAD', desc: 'Pod、控制器、Service、Ingress、存储、调度、RBAC——覆盖 CKA/CKAD 大纲的容器编排全域题库' },
    'linux':     { name: 'Linux',       qcount: 50, duration: 60, passScore: 80, cert: '对标 RHCSA / RHCE', desc: '从基础命令、文件权限到 systemd、存储与性能排查,覆盖 Linux 运维核心技能' },
    'git':       { name: 'Git',         qcount: 50, duration: 45, passScore: 80, cert: null, desc: '分支合并、变基、撤销恢复与远程协作,覆盖日常到高级的 Git 工作流' },
    'jenkins':   { name: 'Jenkins',     qcount: 50, duration: 60, passScore: 80, cert: null, desc: 'Pipeline 语法、声明式流水线、插件凭据、分布式构建与 CI/CD 实践' },
    'terraform': { name: 'Terraform',   qcount: 50, duration: 60, passScore: 80, cert: '对标 Terraform Associate 003', desc: 'HCL 语法、State 管理、模块与工作区、远程后端——IaC 全流程考点' }
};

/* 当前已开放练习的科目(practice / certifications 据此判断是否显示"开始练习") */
const EXAM_SUPPORTED = Object.keys(EXAM_META);

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { EXAM_META, EXAM_SUPPORTED };
}
```

- [ ] **Step 4: 运行确认通过**

Run: `node outputs/test-exam-config.js`
Expected: `✔ test-exam-config 全部通过`

- [ ] **Step 5: 提交**

```bash
git add exam-config.js outputs/test-exam-config.js
git commit -m "feat: 五科考试统一配置 exam-config

Co-Authored-By: Claude <noreply@anthropic.com>"
```

---

### Task 3: questions-bank.js — 题库加载器与抽题逻辑(TDD,核心)

**Files:**
- Create: `questions-bank.js`
- Test: `outputs/test-bank-logic.js`

**Interfaces:**
- Consumes: 独立于 EXAM_META;浏览器端读取全局 `K8S_QUESTIONS` 等(banks/*.js 由 Task 12-16 提供)
- Produces(浏览器全局 + Node `module.exports`):
  - `SUBJECT_CONFIG`: `{ [科目]: { bankVar, domains[] } }`
  - `TYPE_MAP`: `{ single: '单选题', multi: '多选题', judge: '判断题' }`
  - `normalizeQ(q, subject)` → 归一化题目
  - `dedupeQuestions(list)` → 按题干去重
  - `shuffleArray(arr)` → Fisher-Yates 洗牌(返回新数组)
  - `buildBank(subjectMap)` → 全库(归一化+去重)
  - `getQuestionsForExam(examCode, bank, n, extraQuestions)` → 双段抽题;n 默认 50;未知科目返回 `[]`
  - `getQuestionOfTheDay(bank, dateStr)` → 日期种子选题;空库返回 `null`
  - `isValidQuestion(q, subjectCode)` → `{ ok, errors[] }`
  - `QUESTION_BANK`(浏览器端全库)

- [ ] **Step 1: 写失败测试 outputs/test-bank-logic.js**

```js
/* 运维忍者 — 题库加载器逻辑测试(Node) */
const assert = require('assert');
const B = require('../questions-bank.js');

const mk = (id, topic, over) => Object.assign({
    id, type: 'single', difficulty: '简单', topic,
    question: `题目 ${id} 的题干`,
    options: ['甲', '乙', '丙', '丁'],
    correctAnswers: [0],
    explanation: `这是关于 ${id} 的详细解析内容,足够长。`,
    ref: 'https://example.com/docs'
}, over);

const k8sBank = [
    mk('k8s-001', '核心概念'), mk('k8s-002', '核心概念'), mk('k8s-003', '核心概念'),
    mk('k8s-004', 'Pod 与容器'), mk('k8s-005', 'Pod 与容器'),
    mk('k8s-006', 'Service 与网络'), mk('k8s-007', 'Service 与网络'),
    mk('k8s-008', '存储'), mk('k8s-009', '安全与 RBAC'), mk('k8s-010', '集群运维排障')
];
const linuxBank = [mk('linux-001', '基础命令'), mk('linux-002', '文件与权限')];
const bank = B.buildBank({ k8s: k8sBank, linux: linuxBank });

/* 1. buildBank:归一化 + subject 注入 */
assert.strictEqual(bank.length, 12);
assert.ok(bank.every(q => q.type === '单选题'));
assert.strictEqual(bank.filter(q => q.subject === 'k8s').length, 10);

/* 2. 按题干去重(保留先出现的) */
const duped = B.buildBank({ k8s: [...k8sBank, { ...k8sBank[0], id: 'k8s-999' }] });
assert.strictEqual(duped.length, 10);

/* 3. 双段抽题:n=5 → 核心域 ≥ ceil(5*0.7)=4,同场无重复 */
const exam = B.getQuestionsForExam('k8s', bank, 5);
assert.strictEqual(exam.length, 5);
const coreTopics = B.SUBJECT_CONFIG.k8s.domains.slice(1);
assert.ok(exam.filter(q => coreTopics.includes(q.topic)).length >= 4);
assert.strictEqual(new Set(exam.map(q => q.question)).size, 5);

/* 4. 科目隔离:linux 考试不含 k8s 题 */
const linuxExam = B.getQuestionsForExam('linux', bank, 2);
assert.strictEqual(linuxExam.length, 2);
assert.ok(linuxExam.every(q => q.subject === 'linux'));

/* 5. n 超限 → 返回该科全库 */
assert.strictEqual(B.getQuestionsForExam('k8s', bank, 999).length, 10);

/* 6. 未知科目 → 空数组 */
assert.deepStrictEqual(B.getQuestionsForExam('nope', bank, 5), []);

/* 7. 每日一题:同日期确定;空库返回 null */
const d1 = B.getQuestionOfTheDay(bank, '2026-08-28');
const d2 = B.getQuestionOfTheDay(bank, '2026-08-28');
assert.strictEqual(d1.id, d2.id);
assert.strictEqual(B.getQuestionOfTheDay([], '2026-08-28'), null);
assert.ok(B.getQuestionOfTheDay(bank, '2026-09-01').id);

/* 8. isValidQuestion */
assert.strictEqual(B.isValidQuestion(k8sBank[0], 'k8s').ok, true);
assert.strictEqual(B.isValidQuestion({ ...k8sBank[0], id: 'bad' }, 'k8s').ok, false);
assert.strictEqual(B.isValidQuestion({ ...k8sBank[0], type: 'judge', options: ['正确', '错误'] }, 'k8s').ok, true);
assert.strictEqual(B.isValidQuestion({ ...k8sBank[0], type: 'multi', correctAnswers: [0] }, 'k8s').ok, false);
assert.strictEqual(B.isValidQuestion({ ...k8sBank[0], topic: '不存在的域' }, 'k8s').ok, false);
assert.strictEqual(B.isValidQuestion({ ...k8sBank[0], ref: 'docs/foo' }, 'k8s').ok, false);
assert.strictEqual(B.isValidQuestion({ ...k8sBank[0], correctAnswers: [9] }, 'k8s').ok, false);

console.log('✔ test-bank-logic 全部通过');
```

- [ ] **Step 2: 运行确认失败**

Run: `node outputs/test-bank-logic.js`
Expected: FAIL,`Cannot find module '../questions-bank.js'`

- [ ] **Step 3: 实现 questions-bank.js**

```js
/* ============================================================
 * 运维忍者 OpsNinja — 统一题库加载器
 * 合并 banks/ 下全部科目题库:统一格式、按题干去重、
 * 按科目知识域双段过滤抽取模拟考题、每日一题(按日期种子)。
 * 浏览器以全局变量加载 banks/*.js 后构建 QUESTION_BANK;
 * Node 测试通过 buildBank(subjectMap) 构建同构题库。
 * ============================================================ */

const TYPE_MAP = { 'single': '单选题', 'multi': '多选题', 'judge': '判断题' };

/* 科目 → 题库全局变量 与 知识域白名单(第一个域为"基础/概念"类 fill 域) */
const SUBJECT_CONFIG = {
    k8s: {
        bankVar: 'K8S_QUESTIONS',
        domains: ['核心概念', 'Pod 与容器', '控制器与工作负载', 'Service 与网络', 'Ingress',
                  '存储', '配置与 Secret', '调度', '安全与 RBAC', '集群运维排障']
    },
    linux: {
        bankVar: 'LINUX_QUESTIONS',
        domains: ['基础命令', '文件与权限', '文本处理', '用户与进程', 'Shell 脚本',
                  '网络配置', 'systemd 与启动', '存储与性能']
    },
    git: {
        bankVar: 'GIT_QUESTIONS',
        domains: ['基础概念', '日常操作', '分支与合并', '变基与历史', '撤销与恢复',
                  '远程协作', '工作流与技巧']
    },
    jenkins: {
        bankVar: 'JENKINS_QUESTIONS',
        domains: ['核心概念', 'Pipeline 语法', '声明式流水线', '插件与凭据', '分布式构建',
                  'CI/CD 实践', '排障运维']
    },
    terraform: {
        bankVar: 'TERRAFORM_QUESTIONS',
        domains: ['IaC 概念', 'HCL 语法', 'Provider 与 Resource', '依赖与元参数',
                  'State 管理', '模块与工作区', 'CLI 与后端']
    }
};

/* 统一题目格式 */
function normalizeQ(q, subject) {
    return {
        id: q.id,
        subject: subject,
        topic: q.topic,
        difficulty: q.difficulty,
        type: TYPE_MAP[q.type] || q.type,
        question: q.question,
        options: q.options,
        correctAnswers: q.correctAnswers,
        explanation: q.explanation,
        ref: q.ref
    };
}

/* 按题干文本去重(保留先出现的题目),空题干一并过滤 */
function dedupeQuestions(list) {
    const seen = new Set();
    const result = [];
    for (const q of list) {
        const key = String(q.question).trim();
        if (!key || seen.has(key)) continue;
        seen.add(key);
        result.push(q);
    }
    return result;
}

/* Fisher-Yates 洗牌(返回新数组) */
function shuffleArray(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

/* 由 {科目代码: 题目数组} 构建全库(归一化 + 去重) */
function buildBank(subjectMap) {
    const list = [];
    for (const [code, questions] of Object.entries(subjectMap)) {
        if (!Array.isArray(questions)) continue;
        for (const q of questions) list.push(normalizeQ(q, code));
    }
    return dedupeQuestions(list);
}

/* 双段过滤抽题:
 * 1) primary = 该科核心域(白名单除第一个基础域),优先抽 count*70%
 * 2) fill = 基础域,补齐
 * 3) 兜底 = 该科全库去重补齐(题库规模极小时)
 * 每科独立抽题,不跨科混题。 */
function getQuestionsForExam(examCode, bank, n, extraQuestions) {
    const cfg = SUBJECT_CONFIG[examCode];
    if (!cfg) return [];
    const all = dedupeQuestions([
        ...(extraQuestions || []).map(q => normalizeQ(q, examCode)),
        ...bank.filter(q => q.subject === examCode)
    ]);
    const count = Math.min(n || 50, all.length);
    if (count === 0) return [];

    const coreDomains = cfg.domains.slice(1);
    const primaryPool = shuffleArray(all.filter(q => coreDomains.includes(q.topic)));
    const fillPool = shuffleArray(all.filter(q => !coreDomains.includes(q.topic)));

    const minPrimary = Math.min(Math.max(1, Math.ceil(count * 0.7)), primaryPool.length);
    const picked = primaryPool.slice(0, minPrimary);
    const seen = new Set(picked.map(q => String(q.question).trim()));
    for (const q of fillPool) {
        if (picked.length >= count) break;
        const k = String(q.question).trim();
        if (seen.has(k)) continue;
        seen.add(k); picked.push(q);
    }
    for (const q of shuffleArray(all)) {
        if (picked.length >= count) break;
        const k = String(q.question).trim();
        if (seen.has(k)) continue;
        seen.add(k); picked.push(q);
    }
    return picked.slice(0, count);
}

/* 每日一题:按日期字符串('YYYY-MM-DD')做确定性种子,当日固定 */
function getQuestionOfTheDay(bank, dateStr) {
    if (!Array.isArray(bank) || bank.length === 0) return null;
    let h = 0;
    for (let i = 0; i < dateStr.length; i++) {
        h = (h * 31 + dateStr.charCodeAt(i)) >>> 0;
    }
    return bank[h % bank.length];
}

/* 题目格式校验(verify-banks.js 与浏览器加载器共用) */
function isValidQuestion(q, subjectCode) {
    const errors = [];
    const cfg = SUBJECT_CONFIG[subjectCode];
    if (!q || typeof q !== 'object') return { ok: false, errors: ['题目不是对象'] };
    if (typeof q.id !== 'string' || !/^[a-z0-9]+-\d{3,}$/.test(q.id)) {
        errors.push(`id 格式非法: ${q.id}(应为 科目代码-数字,如 k8s-001)`);
    }
    if (!['single', 'multi', 'judge'].includes(q.type)) errors.push(`type 非法: ${q.type}`);
    if (!['简单', '中等', '困难'].includes(q.difficulty)) errors.push(`difficulty 非法: ${q.difficulty}`);
    if (cfg && !cfg.domains.includes(q.topic)) errors.push(`topic 不在 ${subjectCode} 域白名单: ${q.topic}`);
    if (typeof q.question !== 'string' || q.question.trim().length < 5) errors.push('题干为空或过短');
    if (!Array.isArray(q.options)) {
        errors.push('options 不是数组');
    } else {
        const expect = q.type === 'judge' ? 2 : 4;
        if (q.options.length !== expect) errors.push(`options 长度应为 ${expect},实际 ${q.options.length}`);
        if (q.options.some(o => typeof o !== 'string' || !o.trim())) errors.push('存在空选项');
    }
    if (!Array.isArray(q.correctAnswers) || q.correctAnswers.length === 0) {
        errors.push('correctAnswers 为空');
    } else {
        if (q.type === 'multi') {
            if (q.correctAnswers.length < 2) errors.push('多选题答案数应 ≥2');
        } else if (q.correctAnswers.length !== 1) {
            errors.push('单选/判断题答案数应为 1');
        }
        if (Array.isArray(q.options)) {
            q.correctAnswers.forEach(a => {
                if (!Number.isInteger(a) || a < 0 || a >= q.options.length) errors.push(`答案索引越界: ${a}`);
            });
        }
    }
    if (typeof q.explanation !== 'string' || q.explanation.trim().length < 10) errors.push('解析为空或过短');
    if (typeof q.ref !== 'string' || !/^https?:\/\/[\w.-]/.test(q.ref)) errors.push('ref 必须是完整 http(s) URL');
    return { ok: errors.length === 0, errors };
}

/* 浏览器端:从 banks/*.js 的全局变量构建全库 */
const QUESTION_BANK = (typeof window !== 'undefined')
    ? buildBank(Object.fromEntries(Object.entries(SUBJECT_CONFIG).map(([code, cfg]) => [code, window[cfg.bankVar] || []])))
    : [];

if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        TYPE_MAP, SUBJECT_CONFIG, normalizeQ, dedupeQuestions, shuffleArray,
        buildBank, getQuestionsForExam, getQuestionOfTheDay, isValidQuestion
    };
}
```

- [ ] **Step 4: 运行确认通过**

Run: `node outputs/test-bank-logic.js`
Expected: `✔ test-bank-logic 全部通过`

- [ ] **Step 5: 提交**

```bash
git add questions-bank.js outputs/test-bank-logic.js
git commit -m "feat: 题库加载器与双段抽题逻辑 questions-bank

Co-Authored-By: Claude <noreply@anthropic.com>"
```

---

### Task 4: verify-banks.js — 全库校验脚本(TDD)

**Files:**
- Create: `outputs/verify-banks.js`
- Test: `outputs/test-verify-banks.js`

**Interfaces:**
- Consumes: `require('../questions-bank.js')` 的 `isValidQuestion`;`require('../banks/questions-*.js')`(Task 12-16 提供;文件缺失只 warn 不报错)
- Produces: `module.exports = { verifyBank }`;`verifyBank(code, questions)` → `{ ok, errors[], warnings[], stats: { total, typeCount, diffCount, topicCount } }`;CLI 退出码 0=通过 / 1=失败

- [ ] **Step 1: 写失败测试 outputs/test-verify-banks.js**

```js
/* 运维忍者 — verifyBank 校验逻辑测试(Node) */
const assert = require('assert');
const { verifyBank } = require('./verify-banks.js');

const mk = (id, topic, over) => Object.assign({
    id, type: 'single', difficulty: '简单', topic,
    question: `题目 ${id} 的题干`,
    options: ['甲', '乙', '丙', '丁'],
    correctAnswers: [0],
    explanation: `这是关于 ${id} 的详细解析内容,足够长。`,
    ref: 'https://example.com/docs'
}, over);

/* 好题集(题型 5/2/1,难度 4/3/1,共 8 题,配比容差 ±4 内必然通过) */
const good = [
    mk('k8s-001', 'Pod 与容器'), mk('k8s-002', 'Pod 与容器'), mk('k8s-003', 'Service 与网络'),
    mk('k8s-004', '存储'), mk('k8s-005', '安全与 RBAC'),
    mk('k8s-006', 'Ingress', { type: 'multi', correctAnswers: [0, 1], difficulty: '中等' }),
    mk('k8s-007', '调度', { type: 'multi', correctAnswers: [0, 2], difficulty: '中等' }),
    mk('k8s-008', '集群运维排障', { type: 'judge', options: ['正确', '错误'], difficulty: '困难' })
];
const r = verifyBank('k8s', good);
assert.strictEqual(r.ok, true, JSON.stringify(r.errors));
assert.strictEqual(r.stats.total, 8);
assert.strictEqual(r.stats.typeCount.judge, 1);

/* 逐类缺陷都要被抓到 */
const cases = [
    ['id 非法', { id: 'bad' }],
    ['id 重复', { id: 'k8s-001', question: '另一道题的题干' }],
    ['题干重复', { id: 'k8s-099', question: '题目 k8s-001 的题干' }],
    ['判断 4 选项', { id: 'k8s-099', type: 'judge', question: '判断四选项题干', correctAnswers: [0] }],
    ['多选 1 答案', { id: 'k8s-099', type: 'multi', question: '多选一答案题干', correctAnswers: [0] }],
    ['索引越界', { id: 'k8s-099', question: '越界题干', correctAnswers: [7] }],
    ['topic 越界', { id: 'k8s-099', question: '域外题干', topic: '不存在的域' }],
    ['缺 ref', { id: 'k8s-099', question: '无引用题干', ref: undefined }]
];
for (const [name, patch] of cases) {
    const bad = [...good, mk('k8s-099', '存储', patch)];
    const rr = verifyBank('k8s', bad);
    assert.strictEqual(rr.ok, false, `应检出缺陷: ${name}`);
}

/* 空题库 */
assert.strictEqual(verifyBank('k8s', []).ok, false);

console.log('✔ test-verify-banks 全部通过');
```

- [ ] **Step 2: 运行确认失败**

Run: `node outputs/test-verify-banks.js`
Expected: FAIL,`Cannot find module './verify-banks.js'`

- [ ] **Step 3: 实现 outputs/verify-banks.js**

```js
/* ============================================================
 * 运维忍者 OpsNinja — 题库校验脚本(Node)
 * 用法: node outputs/verify-banks.js
 * 校验 banks/ 下全部科目题库:格式、id 唯一、域白名单、
 * 跨科目题干去重、题型/难度配比,全部通过退出码为 0。
 * 某科题库文件不存在时仅告警(便于逐科增量开发)。
 * ============================================================ */
const path = require('path');
const fs = require('fs');
const { isValidQuestion } = require('../questions-bank.js');

const BANK_FILES = {
    k8s: path.join(__dirname, '..', 'banks', 'questions-k8s.js'),
    linux: path.join(__dirname, '..', 'banks', 'questions-linux.js'),
    git: path.join(__dirname, '..', 'banks', 'questions-git.js'),
    jenkins: path.join(__dirname, '..', 'banks', 'questions-jenkins.js'),
    terraform: path.join(__dirname, '..', 'banks', 'questions-terraform.js')
};

const TYPE_TARGETS = { single: 0.60, multi: 0.25, judge: 0.15 };
const DIFF_TARGETS = { '简单': 0.40, '中等': 0.45, '困难': 0.15 };
const TOLERANCE = 4; /* 配比容差(题数) */

function verifyBank(code, questions) {
    const errors = [];
    const warnings = [];
    if (!Array.isArray(questions) || questions.length === 0) {
        return { ok: false, errors: [`${code}: 题库为空`], warnings, stats: null };
    }
    const ids = new Set();
    const texts = new Set();
    const typeCount = { single: 0, multi: 0, judge: 0 };
    const diffCount = { '简单': 0, '中等': 0, '困难': 0 };
    const topicCount = {};

    questions.forEach((q, i) => {
        const label = `${code} #${i} (${q && q.id})`;
        if (!q || typeof q !== 'object') { errors.push(`${label}: 题目不是对象`); return; }
        const check = isValidQuestion(q, code);
        if (!check.ok) errors.push(...check.errors.map(e => `${label}: ${e}`));
        if (ids.has(q.id)) errors.push(`${label}: id 重复: ${q.id}`);
        ids.add(q.id);
        const key = String(q.question).trim();
        if (texts.has(key)) errors.push(`${label}: 题干与同库其他题重复`);
        texts.add(key);
        typeCount[q.type] = (typeCount[q.type] || 0) + 1;
        diffCount[q.difficulty] = (diffCount[q.difficulty] || 0) + 1;
        topicCount[q.topic] = (topicCount[q.topic] || 0) + 1;
    });

    const total = questions.length;
    for (const [t, ratio] of Object.entries(TYPE_TARGETS)) {
        const target = Math.round(total * ratio);
        if (Math.abs((typeCount[t] || 0) - target) > TOLERANCE) {
            errors.push(`题型配比 ${t}: 期望 ${target}±${TOLERANCE},实际 ${typeCount[t] || 0}`);
        }
    }
    for (const [d, ratio] of Object.entries(DIFF_TARGETS)) {
        const target = Math.round(total * ratio);
        if (Math.abs((diffCount[d] || 0) - target) > TOLERANCE) {
            errors.push(`难度配比 ${d}: 期望 ${target}±${TOLERANCE},实际 ${diffCount[d] || 0}`);
        }
    }
    return { ok: errors.length === 0, errors, warnings, stats: { total, typeCount, diffCount, topicCount } };
}

function main() {
    let ok = true;
    const allTexts = new Map();
    for (const [code, file] of Object.entries(BANK_FILES)) {
        if (!fs.existsSync(file)) {
            console.log(`[warn] ${code}: 题库文件不存在(跳过) — ${path.relative(process.cwd(), file)}`);
            continue;
        }
        let questions;
        try { questions = require(file); } catch (e) {
            console.error(`[ERROR] ${code}: 题库文件加载失败 — ${e.message}`);
            ok = false; continue;
        }
        const r = verifyBank(code, questions);
        console.log(`\n===== ${code} =====`);
        console.log(`总题数: ${r.stats.total} | 题型: ${JSON.stringify(r.stats.typeCount)} | 难度: ${JSON.stringify(r.stats.diffCount)}`);
        console.log(`知识域: ${Object.entries(r.stats.topicCount).map(([t, c]) => `${t} ${c}`).join(', ')}`);
        r.warnings.forEach(w => console.log(`  [warn] ${w}`));
        r.errors.forEach(e => console.log(`  [ERROR] ${e}`));
        if (!r.ok) ok = false;
        questions.forEach(q => {
            const key = String(q.question).trim();
            if (!allTexts.has(key)) allTexts.set(key, []);
            allTexts.get(key).push(code);
        });
    }
    const dupes = [...allTexts.entries()].filter(([, codes]) => new Set(codes).size > 1);
    if (dupes.length) {
        ok = false;
        console.log('\n===== 跨科目重复题干 =====');
        dupes.forEach(([text, codes]) => console.log(`  [ERROR] ${codes.join(' + ')}: ${text.slice(0, 50)}`));
    }
    console.log(ok ? '\n✔ 全部题库校验通过' : '\n✘ 题库校验未通过');
    process.exit(ok ? 0 : 1);
}

if (require.main === module) main();
module.exports = { verifyBank };
```

- [ ] **Step 4: 运行确认通过**

Run: `node outputs/test-verify-banks.js`
Expected: `✔ test-verify-banks 全部通过`

- [ ] **Step 5: 提交**

```bash
git add outputs/verify-banks.js outputs/test-verify-banks.js
git commit -m "feat: 全库校验脚本 verify-banks(Node)

Co-Authored-By: Claude <noreply@anthropic.com>"
```

---

### Task 5: style.css — DevOps 终端风换肤

**Files:**
- Create: `style.css`(复制参考项目 + 替换配色)

**Interfaces:**
- Consumes: 无
- Produces: 全站样式与 CSS 变量体系(暗色默认,`[data-theme="light"]` 亮色覆盖),被所有 HTML 页面消费

- [ ] **Step 1: 复制参考样式**

```bash
cp /c/Users/Todd/Documents/GitHub/cloudninja-aliyun/style.css style.css
```

- [ ] **Step 2: 替换 `:root` 暗色变量块**

将文件开头的 `:root { ... }`(以 `--nav-bg: rgba(7,11,20,0.7);` 行结尾)整体替换为:

```css
:root {
    --bg-0: #0a0e1a;
    --bg-1: #10182b;
    --bg-2: #16203a;
    --bg-3: #1e2a4a;
    --border: rgba(255,255,255,0.06);
    --border-hi: rgba(77,139,255,0.25);
    --accent: #4d8bff;
    --accent-dim: rgba(77,139,255,0.15);
    --accent-glow: rgba(77,139,255,0.4);
    --warm: #ff7a00;
    --warm-dim: rgba(255,122,0,0.15);
    --green: #00c853;
    --red: #ff6480;
    --red-dim: rgba(255,100,128,0.1);
    --text-0: #f0f5ff;
    --text-1: #a8b8d0;
    --text-2: #6b7d99;
    --text-3: #3d4a63;
    --radius: 14px;
    --radius-sm: 8px;
    --max-w: 1200px;
    --font-sans: 'Noto Sans SC', -apple-system, BlinkMacSystemFont, sans-serif;
    --font-mono: 'JetBrains Mono', 'Fira Code', monospace;
    --nav-bg: rgba(10,14,26,0.7);
    --option-bg: rgba(255,255,255,0.02);
}
```

- [ ] **Step 3: 替换 `[data-theme="light"]` 亮色变量块**

将 `[data-theme="light"] { ... }` 块整体替换为:

```css
[data-theme="light"] {
    --bg-0: #f5f7fa;
    --bg-1: #ffffff;
    --bg-2: #eef2f7;
    --bg-3: #e2e8f0;
    --border: rgba(0,0,0,0.08);
    --border-hi: rgba(50,108,229,0.25);
    --accent: #326ce5;
    --accent-dim: rgba(50,108,229,0.1);
    --accent-glow: rgba(50,108,229,0.3);
    --warm: #d96500;
    --warm-dim: rgba(217,101,0,0.1);
    --green: #00873e;
    --red: #e0406a;
    --red-dim: rgba(224,64,106,0.08);
    --text-0: #1a202c;
    --text-1: #4a5568;
    --text-2: #718096;
    --text-3: #a0aec0;
    --nav-bg: rgba(255,255,255,0.8);
    --option-bg: rgba(0,0,0,0.02);
}
```

> 说明:暗色主题 `--accent` 用 K8s 蓝的亮色变体 `#4d8bff`(深底可读性),亮色主题用精确主色 `#326ce5`;`--green` 亮色用 `#00873e`(终端绿 #00C853 在白底对比度不足)。此为设计文档 §9 的落地细化。

- [ ] **Step 4: 全局替换散落的硬编码旧色**

```bash
sed -i \
  -e 's/#00e0ff/#4d8bff/g' \
  -e 's/#0099cc/#326ce5/g' \
  -e 's/#0099ff/#326ce5/g' \
  -e 's/#00ff9d/#00c853/g' \
  -e 's/rgba(0,224,255,/rgba(77,139,255,/g' \
  -e 's/rgba(0, 224, 255, /rgba(77, 139, 255, /g' \
  -e 's/rgba(0,255,157,/rgba(0,200,83,/g' \
  -e 's/rgba(0, 255, 157, /rgba(0, 200, 83, /g' \
  style.css
```

- [ ] **Step 5: 验证无残留旧色**

```bash
grep -c '#00e0ff\|#0099cc\|#0099ff\|#00ff9d\|rgba(0,224,255\|rgba(0, 224, 255\|rgba(0,255,157\|rgba(0, 255, 157' style.css; grep -c '#4d8bff\|#326ce5\|#00c853' style.css
```

Expected: 第一行输出 `0`;第二行输出 `≥1`。
若第一行非 0,定位残留行并按其语义替换:青色系 → `#4d8bff` / `rgba(77,139,255,*`;绿色系 → `#00c853` / `rgba(0,200,83,*`,替换后重跑本步。

- [ ] **Step 6: 提交**

```bash
git add style.css
git commit -m "feat: style.css 终端风换肤(K8s 蓝 + 终端绿)

Co-Authored-By: Claude <noreply@anthropic.com>"
```

---

### Task 6: app.js — 共享导航/页脚/主题(移植 + 泛化)

**Files:**
- Create: `app.js`(复制参考项目 + 重写 navHTML/footerHTML/LIGHT_CSS + localStorage 防护)

**Interfaces:**
- Consumes: 无
- Produces: 浏览器全局 `toggleTheme()`;向 `#nav`/`#footer` 注入导航与页脚;暗亮主题切换与持久化;滚动效果/移动菜单/滚动渐显;被所有页面消费

- [ ] **Step 1: 复制参考 app.js**

```bash
cp /c/Users/Todd/Documents/GitHub/cloudninja-aliyun/app.js app.js
```

- [ ] **Step 2: 替换 LIGHT_CSS 常量**

将 `const LIGHT_CSS = \`...\`;`(从 `[data-theme="light"] {` 开始到最后一个 `.theme-toggle .icon-sun` 规则为止)整体替换为:

```js
const LIGHT_CSS = `
[data-theme="light"] {
    --bg-0: #f5f7fa !important;
    --bg-1: #ffffff !important;
    --bg-2: #eef2f7 !important;
    --bg-3: #e2e8f0 !important;
    --border: rgba(0,0,0,0.08) !important;
    --border-hi: rgba(50,108,229,0.25) !important;
    --accent: #326ce5 !important;
    --accent-dim: rgba(50,108,229,0.1) !important;
    --accent-glow: rgba(50,108,229,0.3) !important;
    --warm: #d96500 !important;
    --warm-dim: rgba(217,101,0,0.1) !important;
    --green: #00873e !important;
    --red: #e0406a !important;
    --red-dim: rgba(224,64,106,0.08) !important;
    --text-0: #1a202c !important;
    --text-1: #4a5568 !important;
    --text-2: #718096 !important;
    --text-3: #a0aec0 !important;
    --nav-bg: rgba(255,255,255,0.8) !important;
    --option-bg: rgba(0,0,0,0.02) !important;
}
[data-theme="light"] .bg-grid {
    background-image:
        linear-gradient(rgba(50,108,229,0.04) 1px, transparent 1px),
        linear-gradient(90deg, rgba(50,108,229,0.04) 1px, transparent 1px) !important;
}
[data-theme="light"] .bg-glow {
    background:
        radial-gradient(ellipse 600px 400px at 15% 10%, rgba(50,108,229,0.06), transparent),
        radial-gradient(ellipse 500px 500px at 85% 70%, rgba(217,101,0,0.04), transparent) !important;
}
[data-theme="light"] .hero-bg {
    background:
        radial-gradient(ellipse 700px 500px at 20% 40%, rgba(50,108,229,0.08), transparent 60%),
        radial-gradient(ellipse 500px 400px at 80% 30%, rgba(217,101,0,0.04), transparent 60%) !important;
}
[data-theme="light"] .page-header-bg {
    background:
        radial-gradient(ellipse 600px 400px at 30% 50%, rgba(50,108,229,0.06), transparent 60%),
        radial-gradient(ellipse 400px 300px at 80% 30%, rgba(217,101,0,0.03), transparent 60%) !important;
}
[data-theme="light"] .quiz-explanation { background: rgba(50,108,229,0.05) !important; }
[data-theme="light"] .logo-text {
    background: linear-gradient(90deg, var(--text-0), var(--accent)) !important;
    -webkit-background-clip: text !important; -webkit-text-fill-color: transparent !important;
}
[data-theme="light"] .hero h1 .accent {
    background: linear-gradient(135deg, var(--accent), #326ce5) !important;
    -webkit-background-clip: text !important; -webkit-text-fill-color: transparent !important;
}
[data-theme="light"] .hero-stat .num,
[data-theme="light"] .qotd-date .day,
[data-theme="light"] .quiz-results .score-number {
    background: linear-gradient(135deg, var(--accent), #326ce5) !important;
    -webkit-background-clip: text !important; -webkit-text-fill-color: transparent !important;
}
[data-theme="light"] .quiz-progress-fill { background: linear-gradient(90deg, var(--accent), #326ce5) !important; }
[data-theme="light"] .domain-bar-fill { background: linear-gradient(90deg, var(--accent), #326ce5) !important; }
[data-theme="light"] .theme-toggle .icon-sun { display: block !important; }
[data-theme="light"] .theme-toggle .icon-moon { display: none !important; }
`;
```

- [ ] **Step 3: 替换 navHTML 常量(品牌与链接全部换成 OpsNinja)**

```js
const navHTML = `
<div class="nav-inner">
    <a href="index.html" class="logo">
        <div class="logo-icon">⚙️</div>
        <div>
            <div class="logo-text">运维忍者</div>
            <div class="logo-sub">OpsNinja</div>
        </div>
    </a>
    <div class="nav-links" id="navLinks">
        <a href="index.html">首页</a>
        <a href="practice.html">刷题中心</a>
        <a href="certifications.html">认证指南</a>
        <a href="index.html#qotd">每日一题</a>
        <a href="game.html">学习游戏</a>
        <a href="about.html">关于</a>
        <a href="practice.html" class="nav-cta">开始练习</a>
    </div>
    <div class="nav-right">
        <button class="theme-toggle" id="themeToggle" title="切换主题" aria-label="切换主题" onclick="toggleTheme()">
            <span class="icon-moon">🌙</span>
            <span class="icon-sun">☀️</span>
        </button>
        <button class="mobile-toggle" id="mobileToggle">☰</button>
    </div>
</div>
`;
```

- [ ] **Step 4: 替换 footerHTML 常量**

```js
const footerHTML = `
<div class="container">
    <div class="footer-inner">
        <div class="footer-brand">
            <div class="logo">
                <div class="logo-icon">⚙️</div>
                <div>
                    <div class="logo-text">运维忍者</div>
                    <div class="logo-sub">OpsNinja</div>
                </div>
            </div>
            <p>覆盖 Kubernetes、Linux、Git、Jenkins、Terraform 的免费 DevOps 刷题平台——练习模式即时反馈,考试模式模拟实战,每道题都附官方文档参考。你的 DevOps 精进之路,从这里开始。</p>
        </div>
        <div class="footer-links">
            <div class="footer-col">
                <h5>刷题科目</h5>
                <a href="practice.html?exam=k8s">Kubernetes</a>
                <a href="practice.html?exam=linux">Linux</a>
                <a href="practice.html?exam=git">Git</a>
                <a href="practice.html?exam=jenkins">Jenkins</a>
                <a href="practice.html?exam=terraform">Terraform</a>
            </div>
            <div class="footer-col">
                <h5>认证指南</h5>
                <a href="certifications.html?cert=cka">CKA / CKAD / CKS</a>
                <a href="certifications.html?cert=rhcsa">RHCSA / RHCE</a>
                <a href="certifications.html?cert=tf-associate">Terraform Associate</a>
                <a href="certifications.html?cert=git-path">Git 学习路径</a>
            </div>
            <div class="footer-col">
                <h5>资源</h5>
                <a href="index.html#qotd">每日一题</a>
                <a href="game.html">学习游戏</a>
                <a href="about.html">关于我们</a>
                <a href="contact.html">联系我们</a>
            </div>
        </div>
    </div>
    <div class="footer-bottom">
        <p>© 2026 运维忍者 OpsNinja — 保留所有权利</p>
        <p>CKA、RHCSA、Terraform Associate 等均为各自机构的商标,本站与任何认证机构无关联</p>
    </div>
</div>
`;
```

- [ ] **Step 5: localStorage 防护(隐私模式降级不崩)**

将文件开头的主题 IIFE 与 `toggleTheme` 函数替换为:

```js
/* localStorage 不可用(隐私模式)时静默降级,不影响功能 */
function safeGet(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
function safeSet(key, val) { try { localStorage.setItem(key, val); } catch (e) { /* 降级:不持久化 */ } }

// Apply saved theme before anything renders (only if not already set by inline head script)
(function() {
    if (document.documentElement.getAttribute('data-theme')) return;
    const saved = safeGet('theme');
    if (saved === 'light') {
        document.documentElement.setAttribute('data-theme', 'light');
    }
})();

// Global theme toggle function (callable from inline onclick)
function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', next);
    safeSet('theme', next);
}
```

- [ ] **Step 6: 验证**

```bash
node --check app.js && grep -c '云忍者' app.js; grep -c 'OpsNinja' app.js
```

Expected: `node --check` 无输出(语法通过);`云忍者` 计数 `0`;`OpsNinja` 计数 `≥2`

- [ ] **Step 7: 提交**

```bash
git add app.js
git commit -m "feat: app.js 共享导航/页脚/主题移植为运维忍者品牌

Co-Authored-By: Claude <noreply@anthropic.com>"
```

---

### Task 7: quiz.html — 答题引擎重写(核心页面)+ smoke.js 工具

**Files:**
- Create: `quiz.html`(复制参考项目骨架 + 全面改写内联引擎)、`outputs/smoke.js`(Playwright 页面冒烟工具,后续任务复用)

**Interfaces:**
- Consumes: `EXAM_META`(Task 2)、`QUESTION_BANK`、`getQuestionsForExam`(Task 3)、banks ×5(Task 12-16,缺失时引擎展示"题库未加载"友好页)、app.js 导航/主题(Task 6)
- Produces: `window.__QUIZ_STATE__`(供 E2E 读取 state.questions.length 等);URL 接口 `quiz.html?exam=<code>&mode=practice|exam&n=<num>`

- [ ] **Step 1: 复制参考 quiz.html**

```bash
cp /c/Users/Todd/Documents/GitHub/cloudninja-aliyun/quiz.html quiz.html
```

- [ ] **Step 2: 替换 head 区(title / meta / 内联主题脚本加 try/catch)**

- `<title>答题中 | 云忍者</title>` → `<title>答题中 | 运维忍者</title>`
- meta description/keywords → `答题中 | 运维忍者 — DevOps 在线刷题,练习模式即时反馈,考试模式计时批改,覆盖 Kubernetes、Linux、Git、Jenkins、Terraform。`
- 内联脚本 `<script>const t=new URLSearchParams(location.search).get('theme')||localStorage.getItem('theme');if(t==='light')document.documentElement.setAttribute('data-theme','light');</script>`
  替换为 `<script>try{const t=new URLSearchParams(location.search).get('theme')||localStorage.getItem('theme');if(t==='light')document.documentElement.setAttribute('data-theme','light');}catch(e){}</script>`

- [ ] **Step 3: 替换页面专属 `<style>` 块中的残留旧色**

- `background: rgba(0,255,157,0.12);` → `background: rgba(0,200,83,0.12);`
- `border-color: rgba(0,255,157,0.3);` → `border-color: rgba(0,200,83,0.3);`

- [ ] **Step 4: 替换底部 script 标签列表**

```html
<script src="app.js"></script>
<script src="exam-config.js"></script>
<script src="banks/questions-k8s.js"></script>
<script src="banks/questions-linux.js"></script>
<script src="banks/questions-git.js"></script>
<script src="banks/questions-jenkins.js"></script>
<script src="banks/questions-terraform.js"></script>
<script src="questions-bank.js"></script>
```

- [ ] **Step 5: 整段替换内联答题引擎(从 `/* ===== 精选题库...` 到文件末尾 `</script>` 前的全部内联 JS)**

新引擎完整代码:

```js
/* ============================================================
 * 运维忍者 OpsNinja — DevOps 刷题答题系统
 * 支持练习模式(即时反馈)与考试模式(计时统一批改)
 * 依赖: EXAM_META(exam-config.js)、QUESTION_BANK(questions-bank.js)
 * ============================================================ */

/* ===== 运行状态(挂到 window 供 E2E 测试读取) ===== */
const state = {
    examCode: null,
    mode: 'practice',
    currentIndex: 0,
    userAnswers: [],
    submitted: [],
    finished: false,
    timeLeft: 0,
    timerId: null,
    questions: []
};
window.__QUIZ_STATE__ = state;

/* ===== 工具函数 ===== */
const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(window.location.search);
const formatTime = (s) => {
    const m = Math.floor(s / 60).toString().padStart(2, '0');
    const sec = (s % 60).toString().padStart(2, '0');
    return `${m}:${sec}`;
};
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));

const isAnswerCorrect = (q, ua) => {
    if (!ua || ua.length === 0) return false;
    if (q.type === '多选题') {
        if (ua.length !== q.correctAnswers.length) return false;
        return ua.every(a => q.correctAnswers.includes(a));
    }
    return ua[0] === q.correctAnswers[0];
};

/* ===== 初始化 ===== */
function init() {
    state.examCode = params.get('exam') || 'k8s';
    state.mode = (params.get('mode') === 'exam') ? 'exam' : 'practice';

    const meta = EXAM_META[state.examCode];

    /* 未知科目:友好提示 */
    if (!meta) {
        $('crumbExam').textContent = '未找到科目';
        $('pageTitle').textContent = '未找到该科目';
        $('examMeta').textContent = `未找到 "${state.examCode}" 对应的科目配置,请从刷题中心重新选择。`;
        $('quizTimer').textContent = '--:--';
        $('quizTimer').classList.add('no-timer');
        $('quizNav').style.display = 'none';
        $('questionArea').innerHTML = `
            <div class="quiz-empty">
                <h2>未找到该科目</h2>
                <p>「${esc(state.examCode)}」不存在或尚未开放,请从刷题中心选择已有科目。</p>
                <a class="quiz-nav-btn primary" href="practice.html">返回刷题中心</a>
            </div>`;
        return;
    }

    const nParam = parseInt(params.get('n'), 10);
    const n = Number.isInteger(nParam) && nParam > 0 ? nParam : meta.qcount;
    state.questions = getQuestionsForExam(state.examCode, QUESTION_BANK, n);

    /* 题库为空(文件缺失/加载失败) */
    if (state.questions.length === 0) {
        $('crumbExam').textContent = meta.name;
        $('pageTitle').textContent = meta.name;
        $('examMeta').textContent = '该科目题库加载失败或暂无题目,请稍后再试。';
        $('quizTimer').textContent = '--:--';
        $('quizTimer').classList.add('no-timer');
        $('quizNav').style.display = 'none';
        $('questionArea').innerHTML = `
            <div class="quiz-empty">
                <h2>题库未加载</h2>
                <p>「${esc(meta.name)}」的题库文件加载失败,不影响其他科目,请稍后刷新重试。</p>
                <a class="quiz-nav-btn primary" href="practice.html">返回刷题中心</a>
            </div>`;
        return;
    }

    const Qs = state.questions;
    const topics = [...new Set(Qs.map(q => q.topic))].join(' / ');

    $('crumbExam').textContent = meta.name;
    $('pageTitle').innerHTML = `${meta.name}<span class="quiz-mode-badge ${state.mode}" id="modeBadge">${state.mode === 'practice' ? '练习模式' : '考试模式'}</span>`;
    const certPart = meta.cert ? `<span class="cert-level level-aca">${meta.cert}</span> &nbsp; ` : '';
    $('examMeta').innerHTML = `${certPart}本场题数:<strong>${Qs.length}</strong> 题 &nbsp;·&nbsp; 知识域:${topics}`;

    state.userAnswers = new Array(Qs.length).fill(null);
    state.submitted = new Array(Qs.length).fill(false);
    state.currentIndex = 0;

    const timerEl = $('quizTimer');
    if (state.mode === 'exam') {
        state.timeLeft = Math.round(meta.duration * 60 * Qs.length / meta.qcount);
        timerEl.textContent = formatTime(state.timeLeft);
        startTimer();
    } else {
        timerEl.textContent = '不计时';
        timerEl.classList.add('no-timer');
    }

    $('quizNav').style.display = 'flex';
    renderQuestion();
    updateProgress();
    bindNav();

    /* 考试中误刷新/关闭页面防护 */
    window.addEventListener('beforeunload', (e) => {
        if (state.mode === 'exam' && !state.finished) {
            e.preventDefault();
            e.returnValue = '';
        }
    });
}

/* ===== 计时器 ===== */
function startTimer() {
    if (state.timerId) clearInterval(state.timerId);
    state.timerId = setInterval(() => {
        state.timeLeft--;
        const el = $('quizTimer');
        el.textContent = formatTime(state.timeLeft);
        el.classList.toggle('warning', state.timeLeft <= 300 && state.timeLeft > 60);
        el.classList.toggle('danger', state.timeLeft <= 60);
        if (state.timeLeft <= 0) {
            clearInterval(state.timerId);
            alert('考试时间到,系统将自动交卷。');
            finishExam();
        }
    }, 1000);
}

/* ===== 渲染当前题目 ===== */
function renderQuestion() {
    const i = state.currentIndex;
    const q = state.questions[i];
    const ua = state.userAnswers[i];
    const isSubmitted = state.submitted[i];
    const showResult = isSubmitted || state.finished;

    const optionLetters = ['A', 'B', 'C', 'D', 'E', 'F'];
    let optionsHTML = '';
    q.options.forEach((opt, idx) => {
        let cls = 'quiz-option';
        const isSelected = ua && ua.includes(idx);
        if (showResult) {
            cls += ' disabled';
            if (q.correctAnswers.includes(idx)) cls += ' correct';
            if (isSelected && !q.correctAnswers.includes(idx)) cls += ' wrong';
        } else if (isSelected) {
            cls += ' selected';
        }
        optionsHTML += `
            <div class="${cls}" data-idx="${idx}" onclick="selectOption(${idx})">
                <span class="key">${optionLetters[idx]}</span>
                <span>${esc(opt)}</span>
            </div>`;
    });

    let explanationHTML = '';
    if (showResult) {
        const correct = isAnswerCorrect(q, ua);
        const correctLetters = q.correctAnswers.map(a => optionLetters[a]).join('、');
        explanationHTML = `
            <div class="quiz-explanation">
                <h4>${correct ? '回答正确' : '回答错误'} · 正确答案:${correctLetters}</h4>
                <p>${esc(q.explanation)}</p>
                <div class="ref">📖 参考:<a href="${esc(q.ref)}" target="_blank" rel="noopener" style="color:var(--accent);text-decoration:underline;">${esc(q.ref)}</a></div>
            </div>`;
    }

    const diffColor = q.difficulty === '简单' ? 'var(--green)' : q.difficulty === '中等' ? 'var(--warm)' : 'var(--red)';

    $('questionArea').innerHTML = `
        <div class="quiz-question">
            <div class="quiz-q-meta">
                <span class="quiz-q-tag difficulty" style="color:${diffColor}">${esc(q.difficulty)}</span>
                <span class="quiz-q-tag topic">${esc(q.topic)}</span>
                <span class="quiz-q-tag type">${esc(q.type)}</span>
                <span class="quiz-q-number">第 ${i + 1} 题 / 共 ${state.questions.length} 题</span>
            </div>
            <h2>${esc(q.question)}</h2>
            <div class="quiz-options">${optionsHTML}</div>
            ${explanationHTML}
        </div>`;

    updateNavButtons();
}

/* ===== 选择选项 ===== */
function selectOption(idx) {
    const i = state.currentIndex;
    if (state.submitted[i] || state.finished) return;
    const q = state.questions[i];
    if (q.type === '多选题') {
        if (!state.userAnswers[i]) state.userAnswers[i] = [];
        const pos = state.userAnswers[i].indexOf(idx);
        if (pos >= 0) {
            state.userAnswers[i].splice(pos, 1);
            if (state.userAnswers[i].length === 0) state.userAnswers[i] = null;
        } else {
            state.userAnswers[i].push(idx);
        }
    } else {
        state.userAnswers[i] = [idx];
    }
    renderQuestion();
    updateProgress();
}

/* ===== 进度条 ===== */
function updateProgress() {
    const total = state.questions.length;
    const answered = state.userAnswers.filter(a => a && a.length > 0).length;
    const pct = (answered / total) * 100;
    $('progressFill').style.width = pct + '%';
    $('progressText').textContent = `已答 ${answered} / ${total}`;
}

/* ===== 导航按钮 ===== */
function updateNavButtons() {
    const i = state.currentIndex;
    const last = state.questions.length - 1;
    $('prevBtn').disabled = (i === 0);

    const actionBtn = $('actionBtn');
    const reviewBtn = $('reviewBtn');
    reviewBtn.style.display = 'none';

    if (state.finished) {
        reviewBtn.style.display = '';
        reviewBtn.textContent = '← 返回成绩单';
        reviewBtn.onclick = () => renderResults();
        actionBtn.textContent = (i === last) ? '已是最后一题' : '下一题 →';
        actionBtn.disabled = (i === last);
        return;
    }

    if (state.mode === 'practice') {
        if (!state.submitted[i]) {
            actionBtn.textContent = '提交本题 ✓';
            actionBtn.disabled = (!state.userAnswers[i] || state.userAnswers[i].length === 0);
        } else {
            if (i === last) {
                actionBtn.textContent = '查看成绩 📊';
            } else {
                actionBtn.textContent = '下一题 →';
            }
            actionBtn.disabled = false;
        }
    } else {
        if (i === last) {
            actionBtn.textContent = '交卷 📤';
        } else {
            actionBtn.textContent = '下一题 →';
        }
        actionBtn.disabled = false;
    }
}

/* ===== 绑定导航 ===== */
function bindNav() {
    $('prevBtn').addEventListener('click', () => {
        if (state.currentIndex > 0) {
            state.currentIndex--;
            renderQuestion();
        }
    });

    $('actionBtn').addEventListener('click', () => {
        const i = state.currentIndex;
        const last = state.questions.length - 1;

        if (state.finished) {
            if (i === last) {
                renderResults();
            } else {
                state.currentIndex++;
                renderQuestion();
            }
            return;
        }

        if (state.mode === 'practice') {
            if (!state.submitted[i]) {
                if (!state.userAnswers[i] || state.userAnswers[i].length === 0) return;
                state.submitted[i] = true;
                renderQuestion();
            } else {
                if (i === last) {
                    finishExam();
                } else {
                    state.currentIndex++;
                    renderQuestion();
                }
            }
        } else {
            if (i === last) {
                const unanswered = state.userAnswers.filter(a => !a || a.length === 0).length;
                if (unanswered > 0) {
                    if (!confirm(`还有 ${unanswered} 题未作答,确定交卷吗?`)) return;
                } else {
                    if (!confirm('确定交卷吗?交卷后将统一批改并显示成绩。')) return;
                }
                finishExam();
            } else {
                state.currentIndex++;
                renderQuestion();
            }
        }
    });
}

/* ===== 交卷 / 显示成绩 ===== */
function finishExam() {
    if (state.timerId) { clearInterval(state.timerId); state.timerId = null; }
    /* 交卷后所有题进入"已批改"状态,renderQuestion 依据 state.finished 展示正确/错误与解析 */
    state.finished = true;
    renderResults();
}

/* ===== 成绩单 ===== */
function renderResults() {
    const total = state.questions.length;
    const meta = EXAM_META[state.examCode] || { passScore: 80 };
    let correct = 0, wrong = 0;
    state.questions.forEach((q, i) => {
        const ua = state.userAnswers[i];
        if (!ua || ua.length === 0) wrong++;
        else if (isAnswerCorrect(q, ua)) correct++;
        else wrong++;
    });

    const score = Math.round((correct / total) * 100);
    const pct = score;
    const passScore = meta.passScore;
    const passed = score >= passScore;

    const r = 90;
    const circ = 2 * Math.PI * r;
    const offset = circ * (1 - pct / 100);
    const ringColor = passed ? 'var(--green)' : (score >= 60 ? 'var(--accent)' : 'var(--red)');
    const verdict = passed
        ? `恭喜,你的成绩已达到本站通过线(${passScore} 分),继续保持!`
        : (score >= 60
            ? `成绩接近通过线,再针对薄弱知识点加强练习即可通关。`
            : `成绩未达通过线,建议回到练习模式逐题突破并复习相关官方文档。`);

    const optionLetters = ['A', 'B', 'C', 'D', 'E', 'F'];
    let pillsHTML = '';
    state.questions.forEach((q, i) => {
        const ua = state.userAnswers[i];
        let pcls = 'quiz-review-pill';
        let title = `第 ${i + 1} 题`;
        if (!ua || ua.length === 0) {
            pcls += ' wrong';
            title += ' · 未作答';
        } else if (isAnswerCorrect(q, ua)) {
            pcls += ' correct';
            title += ' · 正确';
        } else {
            pcls += ' wrong';
            const userLetters = ua.map(a => optionLetters[a]).join('');
            const correctLetters = q.correctAnswers.map(a => optionLetters[a]).join('');
            title += ` · 错误(你选 ${userLetters},正确 ${correctLetters})`;
        }
        pillsHTML += `<div class="${pcls}" title="${title}" onclick="jumpTo(${i})">${i + 1}</div>`;
    });

    $('quizNav').style.display = 'none';
    $('questionArea').innerHTML = `
        <div class="quiz-results">
            <div class="score-ring">
                <svg width="200" height="200">
                    <circle class="bg" cx="100" cy="100" r="${r}" fill="none" stroke-width="12"></circle>
                    <circle class="fg" cx="100" cy="100" r="${r}" fill="none" stroke-width="12"
                        stroke-linecap="round"
                        stroke-dasharray="${circ}"
                        stroke-dashoffset="${circ}"
                        style="stroke:${ringColor};"></circle>
                </svg>
                <div class="score-text">
                    <div class="score-number" id="scoreNumber">0</div>
                    <div class="score-label">/ 100 分</div>
                </div>
            </div>
            <h2>${passed ? '通关达成' : '继续努力'}</h2>
            <p class="verdict">${verdict}</p>
            <div class="stats">
                <div class="stat">
                    <div class="stat-num" style="color:var(--green)">${correct}</div>
                    <div class="stat-label">答对</div>
                </div>
                <div class="stat">
                    <div class="stat-num" style="color:var(--red)">${wrong}</div>
                    <div class="stat-label">答错 / 未答</div>
                </div>
                <div class="stat">
                    <div class="stat-num">${total}</div>
                    <div class="stat-label">总题数</div>
                </div>
                <div class="stat">
                    <div class="stat-num" style="color:${passed ? 'var(--green)' : 'var(--warm)'}">${passed ? '通过' : '未通过'}</div>
                    <div class="stat-label">评定</div>
                </div>
            </div>

            <div style="font-size:14px;color:var(--text-2);margin-bottom:8px;">点击题号可查看每题解析</div>
            <div class="quiz-review-list">${pillsHTML}</div>

            <div class="actions">
                <a class="quiz-nav-btn primary" href="quiz.html?exam=${state.examCode}&mode=practice">重做(练习模式)</a>
                <a class="quiz-nav-btn" href="quiz.html?exam=${state.examCode}&mode=exam">重做(考试模式)</a>
                <a class="quiz-nav-btn" href="practice.html">返回刷题中心</a>
            </div>
        </div>`;

    animateScore(score);
    animateRing(offset);
}

function animateScore(target) {
    const el = $('scoreNumber');
    let cur = 0;
    const step = Math.max(1, Math.ceil(target / 40));
    const t = setInterval(() => {
        cur += step;
        if (cur >= target) { cur = target; clearInterval(t); }
        el.textContent = cur;
    }, 30);
}

function animateRing(finalOffset) {
    const fg = document.querySelector('.quiz-results .score-ring .fg');
    if (!fg) return;
    requestAnimationFrame(() => {
        requestAnimationFrame(() => {
            fg.style.strokeDashoffset = finalOffset;
        });
    });
}

/* ===== 题号回顾跳转 ===== */
function jumpTo(idx) {
    state.currentIndex = idx;
    renderQuestion();
    $('quizNav').style.display = 'flex';
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ===== 启动 ===== */
document.addEventListener('DOMContentLoaded', init);
```

- [ ] **Step 6: 创建 outputs/smoke.js(Playwright 页面冒烟工具)**

```js
/* 运维忍者 — 页面冒烟检查(Node + Playwright)
 * 用法: node outputs/smoke.js <url>
 * 加载页面,收集 console error / pageerror;无错误输出 OK 且退出码 0。
 */
try { require('playwright'); } catch (e) {
    process.stdout.write('SKIP: playwright 包不可用(先 npm install)\n');
    process.exit(2);
}
const { chromium } = require('playwright');

(async () => {
    const url = process.argv[2];
    if (!url) { console.error('用法: node outputs/smoke.js <url>'); process.exit(1); }
    const browser = await chromium.launch();
    const page = await browser.newPage();
    const errors = [];
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', e => errors.push(String(e)));
    await page.goto(url, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);
    if (errors.length) {
        console.error(`FAIL ${url}\n` + errors.join('\n'));
        process.exit(1);
    }
    console.log(`OK ${url}`);
    await browser.close();
})();
```

- [ ] **Step 7: 验证(题库尚未就绪,验证"友好错误页"路径)**

```bash
cd /d/AI-workspace/devops-quiz && python -m http.server 8080 >/dev/null 2>&1 & SRV=$!; sleep 1
node outputs/smoke.js "http://127.0.0.1:8080/quiz.html?exam=xxx"
node outputs/smoke.js "http://127.0.0.1:8080/quiz.html?exam=k8s&mode=practice"
kill $SRV
```

Expected: 两条均 `OK`(第一条命中"未找到该科目"页,第二条命中"题库未加载"页,均无 console error;两条退出码 0)。
若 Playwright launch 报 "Executable doesn't exist",执行 `npx playwright install chromium` 后重跑。

- [ ] **Step 8: 提交**

```bash
git add quiz.html outputs/smoke.js
git commit -m "feat: quiz.html 答题引擎重写 + Playwright 页面冒烟工具

Co-Authored-By: Claude <noreply@anthropic.com>"
```

---

### Task 8: practice.html — 刷题中心(科目列表)

**Files:**
- Create: `practice.html`(全新文件)

**Interfaces:**
- Consumes: `EXAM_META`(Task 2)、`QUESTION_BANK`(Task 3,统计每科题数)、app.js(Task 6);`?exam=<code>` 参数高亮定位(页脚链接使用)
- Produces: 5 科卡片(题数/时长/通过线、练习+考试入口),题库缺失科目置灰;供 E2E 断言 `.exam-card` 数量

- [ ] **Step 1: 写 practice.html**

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="description" content="运维忍者刷题中心 — Kubernetes、Linux、Git、Jenkins、Terraform 五大科目,练习模式即时反馈,考试模式计时批改,免费在线刷题。">
    <title>刷题中心 | 运维忍者</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@300;400;500;700;900&family=JetBrains+Mono:wght@400;600;700&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="style.css">
<script>try{const t=new URLSearchParams(location.search).get('theme')||localStorage.getItem('theme');if(t==='light')document.documentElement.setAttribute('data-theme','light');}catch(e){}</script>
</head>
<body>

<div class="bg-grid"></div>
<div class="bg-glow"></div>

<!-- ===== Navigation ===== -->
<nav id="nav"></nav>

<!-- ===== Page Header ===== -->
<header class="page-header">
    <div class="page-header-bg"></div>
    <div class="container">
        <div class="breadcrumb">
            <a href="index.html">首页</a>
            <span class="sep">/</span>
            <span>刷题中心</span>
        </div>
        <h1>刷题中心</h1>
        <p>选择科目,开始练习。支持即时反馈和计时考试两种模式。</p>
    </div>
</header>

<!-- ===== Subjects ===== -->
<section class="section" style="padding-top: 40px;">
    <div class="container">
        <div class="exam-grid" id="examGrid"></div>

        <!-- Mode tips -->
        <div class="qotd-wrap reveal" style="margin-top: 64px; grid-template-columns: auto 1fr; gap: 32px;">
            <div class="qotd-date">
                <div class="month">MODE</div>
                <div class="day">02</div>
                <div class="label">两种模式</div>
            </div>
            <div class="qotd-content">
                <div class="qotd-tag">如何选择模式</div>
                <h3 style="font-size:20px;font-weight:700;margin-bottom:16px;">练习模式 vs 考试模式</h3>
                <p style="font-size:15px;color:var(--text-1);line-height:1.9;margin-bottom:12px;">
                    <strong style="color:var(--accent);">练习模式:</strong>答完每一题立即查看正确答案和详细解析,支持前后翻阅,不计时。适合复习阶段巩固知识点。
                </p>
                <p style="font-size:15px;color:var(--text-1);line-height:1.9;">
                    <strong style="color:var(--warm);">考试模式:</strong>模拟真实考场,全程计时(60 分钟,Git 45 分钟),答完所有题后统一批改并展示成绩单与环形分数图。适合考前冲刺自测。
                </p>
            </div>
        </div>

    </div>
</section>

<!-- ===== Footer ===== -->
<footer id="footer"></footer>

<script src="app.js"></script>
<script src="exam-config.js"></script>
<script src="banks/questions-k8s.js"></script>
<script src="banks/questions-linux.js"></script>
<script src="banks/questions-git.js"></script>
<script src="banks/questions-jenkins.js"></script>
<script src="banks/questions-terraform.js"></script>
<script src="questions-bank.js"></script>
<script>
/* ===== 科目卡片(数据驱动,题库缺失时置灰) ===== */
(function renderSubjects() {
    const grid = document.getElementById('examGrid');
    let html = '';
    for (const [code, meta] of Object.entries(EXAM_META)) {
        const count = QUESTION_BANK.filter(q => q.subject === code).length;
        const broken = count === 0;
        html += `
        <div class="exam-card reveal${broken ? ' broken' : ''}" data-exam="${code}">
            <div class="exam-card-head">
                <div>
                    <h3>${meta.name}</h3>
                    <div class="exam-code">${meta.cert || 'DevOps 技能'}</div>
                </div>
                ${broken ? '<span class="cert-level level-ace">题库未加载</span>' : `<span class="cert-level level-aca">${count} 题</span>`}
            </div>
            <div class="exam-desc">${meta.desc}</div>
            <div class="exam-meta">
                <div class="exam-meta-item">题数 <strong style="color:var(--text-0)">${broken ? '—' : count}</strong></div>
                <div class="exam-meta-item">时长 <strong style="color:var(--text-0)">${meta.duration}min</strong></div>
                <div class="exam-meta-item">通过线 <strong style="color:var(--green)">${meta.passScore}</strong></div>
            </div>
            ${broken
                ? '<div class="exam-actions"><span style="font-size:13px;color:var(--text-2);padding:10px 0;">该科目题库文件加载失败,不影响其他科目,请稍后刷新重试。</span></div>'
                : `<div class="exam-actions">
                    <a class="exam-btn-practice" href="quiz.html?exam=${code}&mode=practice">练习模式</a>
                    <a class="exam-btn-exam" href="quiz.html?exam=${code}&mode=exam">考试模式</a>
                </div>`}
        </div>`;
    }
    grid.innerHTML = html;

    /* 从 URL 定位科目(页脚等入口跳转) */
    const examParam = new URLSearchParams(location.search).get('exam');
    if (examParam && EXAM_META[examParam]) {
        const target = document.querySelector(`#examGrid .exam-card[data-exam="${examParam}"]`);
        if (target) {
            target.classList.add('highlighted');
            target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    }
})();

/* ===== 滚动渐显 ===== */
const obs = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) entry.target.classList.add('in');
    });
}, { threshold: 0.1 });
document.querySelectorAll('.reveal').forEach(el => obs.observe(el));
</script>

</body>
</html>
```

- [ ] **Step 2: 验证**

```bash
cd /d/AI-workspace/devops-quiz && python -m http.server 8080 >/dev/null 2>&1 & SRV=$!; sleep 1
node outputs/smoke.js "http://127.0.0.1:8080/practice.html"
kill $SRV
```

Expected: `OK`(题库未就绪时 5 张卡片均显示"题库未加载"置灰态,无 console error)

- [ ] **Step 3: 提交**

```bash
git add practice.html
git commit -m "feat: practice.html 刷题中心科目列表

Co-Authored-By: Claude <noreply@anthropic.com>"
```

---

### Task 9: certs-data.js + index.html — 首页与认证数据

**Files:**
- Create: `certs-data.js`(认证数据,index 与 certifications 共用)、`index.html`

**Interfaces:**
- Consumes: `QUESTION_BANK`、`getQuestionOfTheDay`(Task 3)、`EXAM_META`(Task 2)、app.js(Task 6)
- Produces: 全局 `CERTS` 数组(Task 17 certifications.html 复用;UMD 导出);URL 锚点 `index.html#qotd`;每日一题(单/判断题,日期种子)

- [ ] **Step 1: 创建 certs-data.js**

```js
/* ============================================================
 * 运维忍者 OpsNinja — 认证与学习路径数据(index / certifications 共用)
 * 信息以官方最新公布为准,落库前逐一核对 officialUrl。
 * ============================================================ */
const CERTS = [
    { id: 'cka', group: 'k8s', name: 'CKA — Kubernetes 管理员认证', org: 'CNCF / Linux Foundation',
      time: '2 小时实操', format: '在线实操,PSI 监考', pass: '66%', price: '$395',
      validity: '2 年', subject: 'k8s',
      domains: ['集群架构、安装与配置(25%)', '工作负载与调度(15%)', '服务与网络(20%)', '存储(10%)', '排障(30%)'],
      desc: '面向 Kubernetes 集群管理员的权威认证,全程上机操作,考察真实集群的部署、配置与排障能力。',
      tips: ['熟练 kubectl 命令与 YAML 资源清单编写', '重点练习排障类场景(30% 权重)', '考试环境开放官方文档,善用搜索'],
      officialUrl: 'https://training.linuxfoundation.org/certification/certified-kubernetes-administrator-cka/' },
    { id: 'ckad', group: 'k8s', name: 'CKAD — Kubernetes 应用开发者认证', org: 'CNCF / Linux Foundation',
      time: '2 小时实操', format: '在线实操,PSI 监考', pass: '66%', price: '$395',
      validity: '2 年', subject: 'k8s',
      domains: ['应用设计与构建(20%)', '应用部署(20%)', '可观测性与维护(15%)', '应用环境、配置与安全(25%)', '服务与网络(20%)'],
      desc: '面向应用开发者的 Kubernetes 认证,考察在 K8s 上设计、构建、部署应用的能力。',
      tips: ['熟悉 Deployment、ConfigMap、Secret 的日常操作', '掌握探针、资源限制与滚动更新', '熟练多容器 Pod 与 Job/CronJob 场景'],
      officialUrl: 'https://training.linuxfoundation.org/certification/certified-kubernetes-application-developer-ckad/' },
    { id: 'cks', group: 'k8s', name: 'CKS — Kubernetes 安全专家认证', org: 'CNCF / Linux Foundation',
      time: '2 小时实操', format: '在线实操,PSI 监考', pass: '67%', price: '$395',
      validity: '2 年', subject: 'k8s',
      domains: ['集群安装加固(15%)', '集群强化(15%)', '系统加固(15%)', '最小化微服务漏洞(20%)', '供应链安全(20%)', '监控、日志与运行时安全(15%)'],
      desc: '面向安全工程师的 K8s 专项认证,覆盖集群全栈安全防护。需先通过 CKA。',
      tips: ['先考 CKA(前提认证)', '掌握 RBAC、NetworkPolicy、Pod Security', '熟悉镜像扫描与运行时安全工具'],
      officialUrl: 'https://training.linuxfoundation.org/certification/certified-kubernetes-security-specialist-cks/' },
    { id: 'rhcsa', group: 'linux', name: 'RHCSA — Red Hat 系统管理员认证', org: 'Red Hat',
      time: '3 小时实操', format: '实验室上机操作', pass: '70% (210/300)', price: '约 $500(地区差异)',
      validity: '3 年', subject: 'linux',
      domains: ['基础命令与文件操作', '用户与权限管理', '系统启动与 systemd', '存储与 LVM', '网络配置与防火墙', '容器与调度任务'],
      desc: 'Linux 运维领域认可度最高的入门认证之一,全部为上机实操题。',
      tips: ['全程上机,务必在真实环境反复练习', '熟练 firewalld、SELinux 基础操作', '掌握 autofs、LVM、VDO 等存储考点'],
      officialUrl: 'https://www.redhat.com/en/services/training/ex200-red-hat-certified-system-administrator-rhcsa-exam' },
    { id: 'rhce', group: 'linux', name: 'RHCE — Red Hat 认证工程师认证', org: 'Red Hat',
      time: '3.5 小时实操', format: '实验室上机操作', pass: '70% (210/300)', price: '约 $500(地区差异)',
      validity: '3 年', subject: 'linux',
      domains: ['Ansible 自动化(Playbook、角色)', '系统角色与批量管理', '自动化配置管理'],
      desc: 'RHCSA 之上的进阶认证,当前版本以 Ansible 自动化为主线。需先通过 RHCSA。',
      tips: ['先考 RHCSA(前提认证)', '熟练编写 Playbook 与使用 system roles', '练习批量部署与配置管理场景'],
      officialUrl: 'https://www.redhat.com/en/services/training/ex294-red-hat-certified-engineer-rhce-exam' },
    { id: 'lfcs', group: 'linux', name: 'LFCS — Linux Foundation 认证系统管理员', org: 'Linux Foundation',
      time: '2 小时实操', format: '在线实操,PSI 监考', pass: '66%', price: '$395',
      validity: '3 年', subject: 'linux',
      domains: ['基本命令', '操作运行中的系统', '用户与组管理', '网络', '服务配置', '存储管理'],
      desc: 'Linux Foundation 的系统管理员认证,发行版中立(Ubuntu/CentOS 可选)。',
      tips: ['选择自己熟悉的发行版报名', '覆盖 systemd 服务管理与网络排障', '与 RHCSA 考点高度重合,可同步备考'],
      officialUrl: 'https://training.linuxfoundation.org/certification/linux-foundation-certified-sysadmin-lfcs/' },
    { id: 'tf-associate', group: 'terraform', name: 'Terraform Associate 003', org: 'HashiCorp',
      time: '1 小时', format: '在线选择+填空题,PSI 监考', pass: '官方未公布(常见口径 70%)', price: '$70.50',
      validity: '2 年', subject: 'terraform',
      domains: ['IaC 概念(12%)', 'Terraform 基础与工作流(23%)', 'Terraform 配置(37%)', '模块与状态(14%)', 'Terraform Cloud/Enterprise(14%)'],
      desc: 'HashiCorp 官方认证,考察 IaC 理念与 Terraform 工作流、语法、State 管理。',
      tips: ['熟悉 CLI 工作流:init / plan / apply / destroy', '掌握 state 锁定、远程后端与模块化', '理解 provider 版本约束与敏感数据保护'],
      officialUrl: 'https://developer.hashicorp.com/certifications/infrastructure-automation' },
    { id: 'git-path', group: 'path', name: 'Git 学习路径', org: '无官方认证',
      time: '—', format: '—', pass: '—', price: '免费',
      validity: '—', subject: 'git',
      domains: ['版本控制基础', '分支与合并', '变基与历史整理', '撤销与恢复', '远程协作与工作流'],
      desc: 'Git 目前没有权威官方认证。本站学习路径按日常开发与协作的实际技能组织:从基础概念到团队工作流。',
      tips: ['从本站 Git 科目练习开始,覆盖全部 7 个知识域', '结合 git-scm.com 官方 Pro Git 书籍学习', '在真实仓库中练习分支、rebase 与冲突解决'],
      officialUrl: 'https://git-scm.com/doc' },
    { id: 'jenkins-path', group: 'path', name: 'Jenkins 学习路径', org: 'CJE 认证已停办',
      time: '—', format: '—', pass: '—', price: '免费',
      validity: '—', subject: 'jenkins',
      domains: ['Pipeline 即代码', '声明式流水线', '插件与凭据管理', '分布式构建', 'CI/CD 实践'],
      desc: 'Jenkins 官方认证(CJE)已停办。本站学习路径聚焦 Jenkins 在现代 CI/CD 中的实际应用能力。',
      tips: ['从本站 Jenkins 科目练习开始,覆盖全部 7 个知识域', '阅读 jenkins.io 官方 Pipeline 文档', '搭一个本地 Jenkins,跑通一条真实流水线'],
      officialUrl: 'https://www.jenkins.io/doc/' }
];

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { CERTS };
}
```

- [ ] **Step 2: 创建 index.html**

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="description" content="运维忍者 OpsNinja — 免费 DevOps 刷题平台。Kubernetes、Linux、Git、Jenkins、Terraform 五大科目,详细解析、认证指南,助你掌握 DevOps 核心技能。">
    <meta name="keywords" content="DevOps, Kubernetes, Linux, Git, Jenkins, Terraform, 刷题, 模拟考试, 运维忍者">
    <title>运维忍者 — DevOps 刷题平台 | 免费模拟考试</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@300;400;500;700;900&family=JetBrains+Mono:wght@400;600;700&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="style.css">
<script>try{const t=new URLSearchParams(location.search).get('theme')||localStorage.getItem('theme');if(t==='light')document.documentElement.setAttribute('data-theme','light');}catch(e){}</script>
</head>
<body>

<div class="bg-grid"></div>
<div class="bg-glow"></div>

<!-- ===== Navigation ===== -->
<nav id="nav"></nav>

<!-- ===== Hero ===== -->
<section class="hero">
    <div class="hero-bg"></div>
    <div class="hero-particles" id="particles"></div>
    <div class="container">
        <div class="hero-content">
            <div class="hero-badge">
                <span class="dot"></span>
                全新上线 · Kubernetes / Linux / Git / Jenkins / Terraform
            </div>
            <h1>
                掌握 DevOps 核心技能<br>
                <span class="accent">一次通关</span><br>
                <span class="strike">拒绝死记硬背</span>
            </h1>
            <p>免费模拟考试、详细解析、认证指南——覆盖五大 DevOps 技术栈。练习模式即时反馈,考试模式模拟实战。无需注册,立即开始。</p>
            <div class="hero-actions">
                <a href="practice.html" class="btn-primary">开始练习 →</a>
                <a href="certifications.html" class="btn-secondary">浏览认证</a>
            </div>
            <div class="hero-stats">
                <div class="hero-stat">
                    <div class="num" data-target="5">0</div>
                    <div class="label">技术科目</div>
                </div>
                <div class="hero-stat">
                    <div class="num" data-target="640" id="totalQStat">0</div>
                    <div class="label">+ 精选题目</div>
                </div>
                <div class="hero-stat">
                    <div class="num" data-target="100">0</div>
                    <div class="label">% 免费</div>
                </div>
                <div class="hero-stat">
                    <div class="num" data-target="0">0</div>
                    <div class="label">元 · 注册费用</div>
                </div>
            </div>
        </div>
    </div>
</section>

<!-- ===== Features ===== -->
<section class="section" id="features">
    <div class="container">
        <div class="section-header reveal">
            <span class="section-tag">核心功能</span>
            <h2 class="section-title">你需要的一切,都在这里</h2>
            <p class="section-sub">从即时反馈到计时模拟,从领域分析到专家解析——全方位备考体验</p>
        </div>
        <div class="features-grid">
            <a href="practice.html" class="feature-card reveal" style="text-decoration:none;color:inherit">
                <div class="feature-icon">⚡</div>
                <h3>即时反馈</h3>
                <p>练习模式下每答一题立即查看正确答案和详细解析,包含官方文档参考链接</p>
            </a>
            <a href="practice.html" class="feature-card reveal" style="text-decoration:none;color:inherit">
                <div class="feature-icon">⏱️</div>
                <h3>计时考试模式</h3>
                <p>模拟真实考试环境,倒计时 + 答题卡导航,让你提前适应考场节奏,消除紧张感</p>
            </a>
            <a href="practice.html" class="feature-card reveal" style="text-decoration:none;color:inherit">
                <div class="feature-icon">📊</div>
                <h3>按域分析</h3>
                <p>题目按知识域组织,成绩单定位薄弱环节,让复习更有针对性</p>
            </a>
            <a href="practice.html" class="feature-card reveal" style="text-decoration:none;color:inherit">
                <div class="feature-icon">🎓</div>
                <h3>专家解析</h3>
                <p>每道题都附带专家级解释,深入讲解原理与最佳实践,不只是背答案</p>
            </a>
        </div>
    </div>
</section>

<!-- ===== Question of the Day ===== -->
<section class="section" id="qotd" style="padding-top: 0;">
    <div class="container">
        <div class="qotd-wrap reveal">
            <div class="qotd-date">
                <div class="month" id="qotdMonth">—</div>
                <div class="day" id="qotdDay">—</div>
                <div class="label">每日一题</div>
            </div>
            <div class="qotd-content">
                <div class="qotd-tag" id="qotdTag"></div>
                <h3 id="qotdQuestion"></h3>
                <div class="qotd-options" id="qotdOptions"></div>
                <div class="qotd-explain" id="qotdExplain"></div>
            </div>
        </div>
    </div>
</section>

<!-- ===== Game Promo ===== -->
<section class="section" id="game" style="padding-top: 0;">
    <div class="container">
        <div class="game-banner reveal">
            <div class="game-visual">🎮</div>
            <div class="game-text">
                <h3>学习累了?来玩一局</h3>
                <p>躲避生产事故、收集部署徽章——一个有趣的街机小游戏,放松一下大脑,你值得休息</p>
                <a href="game.html" class="btn-primary">开始游戏 →</a>
            </div>
        </div>
    </div>
</section>

<!-- ===== Certifications ===== -->
<section class="section" id="certifications">
    <div class="container">
        <div class="section-header reveal">
            <span class="section-tag">认证体系</span>
            <h2 class="section-title">DevOps 认证全览</h2>
            <p class="section-sub">从 Kubernetes 到 Linux 到 IaC,找到适合你的认证路径</p>
        </div>

        <div class="cert-filter reveal">
            <button class="filter-btn active" data-group="all">全部</button>
            <button class="filter-btn" data-group="k8s">Kubernetes</button>
            <button class="filter-btn" data-group="linux">Linux</button>
            <button class="filter-btn" data-group="terraform">Terraform</button>
            <button class="filter-btn" data-group="path">学习路径</button>
        </div>

        <div class="cert-table-wrap reveal">
            <table class="cert-table" id="certTable">
                <thead>
                    <tr>
                        <th>认证名称</th>
                        <th>机构</th>
                        <th>形式</th>
                        <th>时长</th>
                        <th>通过线</th>
                        <th>费用</th>
                    </tr>
                </thead>
                <tbody id="certTbody"></tbody>
            </table>
        </div>
    </div>
</section>

<!-- ===== Learning Paths ===== -->
<section class="section" style="padding-top: 0;">
    <div class="container">
        <div class="section-header reveal">
            <span class="section-tag">学习路径</span>
            <h2 class="section-title">你应该先刷哪科?</h2>
            <p class="section-sub">根据你的经验和目标,选择最合适的科目组合</p>
        </div>
        <div class="paths-grid">
            <a href="practice.html?exam=k8s" class="path-card reveal" style="text-decoration:none;color:inherit">
                <div class="path-icon">☸️</div>
                <h4>容器方向</h4>
                <div class="exp">对标 CKA / CKAD</div>
                <p>从 <strong>Kubernetes</strong> 科目开始,掌握容器编排核心;搭配 <strong>Git</strong> 科目夯实协作基础,是云原生岗位的标配技能组合。</p>
                <div class="cert-rec">K8s + Git →</div>
            </a>
            <a href="practice.html?exam=linux" class="path-card reveal" style="text-decoration:none;color:inherit">
                <div class="path-icon">🐧</div>
                <h4>系统方向</h4>
                <div class="exp">对标 RHCSA / RHCE</div>
                <p>从 <strong>Linux</strong> 科目开始,覆盖命令、权限、systemd、存储与性能排查——一切 DevOps 的地基。</p>
                <div class="cert-rec">Linux →</div>
            </a>
            <a href="practice.html?exam=terraform" class="path-card reveal" style="text-decoration:none;color:inherit">
                <div class="path-icon">🏗️</div>
                <h4>自动化方向</h4>
                <div class="exp">IaC + CI/CD</div>
                <p><strong>Terraform</strong> 管基础设施即代码,<strong>Jenkins</strong> 管持续集成与交付——自动化工程师的核心武器库。</p>
                <div class="cert-rec">Terraform + Jenkins →</div>
            </a>
        </div>
    </div>
</section>

<!-- ===== About ===== -->
<section class="section" id="about" style="padding-top: 0;">
    <div class="container">
        <div class="section-header reveal">
            <span class="section-tag">关于我们</span>
            <h2 class="section-title">为学习者而生</h2>
        </div>
        <div style="max-width: 680px; margin: 0 auto; text-align: center;" class="reveal">
            <p style="font-size: 17px; color: var(--text-1); line-height: 1.8;">
                运维忍者致力于让 DevOps 学习对所有人触手可及。无论你是初涉运维的新手,还是准备挑战 CKA 的资深工程师,
                我们的免费模拟考试与认证指南都能为你提供通关所需的一切。
            </p>
            <p style="font-size: 17px; color: var(--text-1); line-height: 1.8; margin-top: 16px;">
                无需注册,直接开始练习。
            </p>
            <div style="margin-top: 32px;">
                <a href="practice.html" class="btn-primary">开始你的 DevOps 之旅 →</a>
            </div>
        </div>
    </div>
</section>

<!-- ===== Footer ===== -->
<footer id="footer"></footer>

<script src="app.js"></script>
<script src="exam-config.js"></script>
<script src="certs-data.js"></script>
<script src="banks/questions-k8s.js"></script>
<script src="banks/questions-linux.js"></script>
<script src="banks/questions-git.js"></script>
<script src="banks/questions-jenkins.js"></script>
<script src="banks/questions-terraform.js"></script>
<script src="questions-bank.js"></script>
<script>
    // ===== Particles =====
    const particlesContainer = document.getElementById('particles');
    for (let i = 0; i < 20; i++) {
        const p = document.createElement('div');
        p.className = 'particle';
        p.style.left = Math.random() * 100 + '%';
        p.style.animationDelay = Math.random() * 15 + 's';
        p.style.animationDuration = (10 + Math.random() * 10) + 's';
        const size = 2 + Math.random() * 4;
        p.style.width = size + 'px';
        p.style.height = size + 'px';
        particlesContainer.appendChild(p);
    }

    // ===== 总题数统计(数据驱动) =====
    if (QUESTION_BANK.length > 0) {
        document.getElementById('totalQStat').dataset.target = QUESTION_BANK.length;
    }

    // ===== Counter animation =====
    const counters = document.querySelectorAll('.hero-stat .num');
    const animateCounter = (el) => {
        const target = parseInt(el.dataset.target);
        if (target === 0) { el.textContent = '0'; return; }
        let current = 0;
        const step = Math.ceil(target / 50);
        const timer = setInterval(() => {
            current += step;
            if (current >= target) { current = target; clearInterval(timer); }
            el.textContent = current;
        }, 30);
    };

    // ===== Scroll reveal =====
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('in');
                if (entry.target.classList.contains('hero-stat')) {
                    animateCounter(entry.target.querySelector('.num'));
                }
            }
        });
    }, { threshold: 0.15 });
    document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
    document.querySelectorAll('.hero-stat').forEach(el => observer.observe(el));

    // ===== 每日一题(数据驱动,按日期种子,当日固定;仅单/判断题) =====
    const QOTD_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];
    const today = new Date().toISOString().slice(0, 10);
    const qotdPool = QUESTION_BANK.filter(q => q.type !== '多选题');
    const QOTD = getQuestionOfTheDay(qotdPool, today);

    (function renderQOTD() {
        const monthNames = ['JANUARY','FEBRUARY','MARCH','APRIL','MAY','JUNE','JULY','AUGUST','SEPTEMBER','OCTOBER','NOVEMBER','DECEMBER'];
        const d = new Date();
        document.getElementById('qotdMonth').textContent = monthNames[d.getMonth()];
        document.getElementById('qotdDay').textContent = String(d.getDate()).padStart(2, '0');
        if (!QOTD) {
            document.getElementById('qotdTag').textContent = '题库未加载';
            document.getElementById('qotdQuestion').textContent = '题库尚未就绪,请刷新页面重试。';
            document.getElementById('qotdOptions').innerHTML = '';
            return;
        }
        document.getElementById('qotdTag').textContent = `🔥 ${QOTD.subject.toUpperCase()} · ${QOTD.topic} · ${QOTD.type}`;
        document.getElementById('qotdQuestion').textContent = QOTD.question;
        document.getElementById('qotdOptions').innerHTML = QOTD.options.map((opt, i) =>
            `<div class="qotd-option" data-idx="${i}" onclick="checkAnswer(this)">
                <span class="key">${QOTD_LETTERS[i]}</span> ${opt}
            </div>`
        ).join('');
        const correctLetter = QOTD_LETTERS[QOTD.correctAnswers[0]];
        document.getElementById('qotdExplain').innerHTML =
            `<strong>✅ 正确答案:${correctLetter}. ${QOTD.options[QOTD.correctAnswers[0]]}</strong><br><br>
            ${QOTD.explanation}<br><br>
            📖 参考:<a href="${QOTD.ref}" target="_blank" rel="noopener" style="color:var(--accent);text-decoration:underline;">${QOTD.ref}</a>`;
    })();

    // ===== QOTD interaction =====
    function checkAnswer(el) {
        if (!QOTD) return;
        document.querySelectorAll('.qotd-option').forEach(opt => {
            opt.style.pointerEvents = 'none';
            const idx = parseInt(opt.dataset.idx, 10);
            if (idx === QOTD.correctAnswers[0]) opt.classList.add('correct');
            else if (opt === el) opt.classList.add('wrong');
        });
        document.getElementById('qotdExplain').classList.add('show');
    }

    // ===== 认证表(数据驱动) =====
    (function renderCertTable() {
        const tbody = document.getElementById('certTbody');
        tbody.innerHTML = CERTS.map(c => `
            <tr data-group="${c.group}" onclick="window.location.href='certifications.html?cert=${c.id}'">
                <td class="cert-name">${c.name}</td>
                <td class="cert-code">${c.org}</td>
                <td>${c.format}</td>
                <td>${c.time}</td>
                <td>${c.pass}</td>
                <td class="cert-price">${c.price}</td>
            </tr>`).join('');
    })();

    // ===== Cert filter =====
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            const group = btn.dataset.group;
            document.querySelectorAll('#certTbody tr').forEach(row => {
                row.style.display = (group === 'all' || row.dataset.group === group) ? '' : 'none';
            });
        });
    });
</script>

</body>
</html>
```

- [ ] **Step 3: 验证**

```bash
cd /d/AI-workspace/devops-quiz && python -m http.server 8080 >/dev/null 2>&1 & SRV=$!; sleep 1
node outputs/smoke.js "http://127.0.0.1:8080/index.html"
kill $SRV
```

Expected: `OK`(题库未就绪时每日一题显示"题库未加载"占位,认证表正常渲染 9 行)

- [ ] **Step 4: 提交**

```bash
git add certs-data.js index.html
git commit -m "feat: 首页 + 认证数据(每日一题/认证全览/学习路径)

Co-Authored-By: Claude <noreply@anthropic.com>"
```

---

### Task 10: game.html — Canvas 学习游戏移植

**Files:**
- Create: `game.html`(复制参考项目 + 文案/配色替换)

**Interfaces:**
- Consumes: app.js(Task 6)、style.css(Task 5)
- Produces: 无对外接口(独立游戏页)

- [ ] **Step 1: 复制参考 game.html**

```bash
cp /c/Users/Todd/Documents/GitHub/cloudninja-aliyun/game.html game.html
```

- [ ] **Step 2: 品牌与文案替换(逐条 Edit)**

| 旧文案 | 新文案 |
|--------|--------|
| `云忍者大冒险`(title、h1、遮罩标题三处) | `运维忍者大冒险` |
| `学习游戏 \| 云忍者` | `学习游戏 \| 运维忍者` |
| `云忍者大冒险 — 躲避宕机、收集认证徽章的街机学习小游戏,放松大脑的同时感受云计算乐趣。` | `运维忍者大冒险 — 躲避生产事故、收集部署徽章的街机学习小游戏,放松大脑的同时感受 DevOps 乐趣。` |
| `躲避宕机、收集认证徽章、击败 Boss` | `躲避生产事故、收集部署徽章` |
| `认证徽章 — 加 10 分` | `部署徽章 — 加 10 分` |
| `学习书本 — 加 5 分` | `技术文档 — 加 5 分` |
| `炸弹 — 减 1 条命` | `生产事故 — 减 1 条命` |
| `宕机警告 — 减 5 分` | `告警风暴 — 减 5 分` |
| 注释 `// 认证徽章` / `// 炸弹` / `// 宕机警告` | `// 部署徽章` / `// 生产事故` / `// 告警风暴` |

- [ ] **Step 3: Canvas 硬编码颜色替换(对齐新调色板)**

```bash
sed -i \
  -e 's/#00e0ff/#4d8bff/g' \
  -e 's/#00ff9d/#00c853/g' \
  -e 's/rgba(0,224,255,/rgba(77,139,255,/g' \
  -e 's/rgba(0, 224, 255, /rgba(77, 139, 255, /g' \
  game.html
```

- [ ] **Step 4: head 内联主题脚本加 try/catch(与 quiz.html 相同的替换)**

`<script>const t=new URLSearchParams(location.search).get('theme')||localStorage.getItem('theme');if(t==='light')document.documentElement.setAttribute('data-theme','light');</script>`
→ `<script>try{const t=new URLSearchParams(location.search).get('theme')||localStorage.getItem('theme');if(t==='light')document.documentElement.setAttribute('data-theme','light');}catch(e){}</script>`

- [ ] **Step 5: 验证**

```bash
grep -c '云忍者\|阿里云' game.html; grep -c '运维忍者' game.html; grep -c '#00e0ff' game.html
cd /d/AI-workspace/devops-quiz && python -m http.server 8080 >/dev/null 2>&1 & SRV=$!; sleep 1
node outputs/smoke.js "http://127.0.0.1:8080/game.html"
kill $SRV
```

Expected: 第一个 grep `0`;第二个 `≥3`;第三个 `0`;smoke `OK`

- [ ] **Step 6: 提交**

```bash
git add game.html
git commit -m "feat: 学习游戏移植(运维忍者大冒险)

Co-Authored-By: Claude <noreply@anthropic.com>"
```

---

### Task 11: about.html + contact.html — 关于/联系页移植

**Files:**
- Create: `about.html`、`contact.html`(复制参考项目 + 品牌替换)

**Interfaces:**
- Consumes: app.js(Task 6)、style.css(Task 5)
- Produces: 无对外接口

- [ ] **Step 1: 复制两个页面**

```bash
cp /c/Users/Todd/Documents/GitHub/cloudninja-aliyun/about.html about.html
cp /c/Users/Todd/Documents/GitHub/cloudninja-aliyun/contact.html contact.html
```

- [ ] **Step 2: 全局品牌替换(两个文件各执行一次)**

```bash
for f in about.html contact.html; do
  sed -i \
    -e 's/云忍者/运维忍者/g' \
    -e 's/CloudNinja/OpsNinja/g' \
    -e 's/阿里云认证/DevOps 技能/g' \
    -e 's/阿里云/DevOps 技术栈/g' \
    -e 's/云计算学习者/DevOps 学习者/g' \
    -e 's/云计算世界/DevOps 世界/g' \
    -e 's/云计算/DevOps/g' \
    -e 's/云端精进/DevOps 精进/g' \
    -e 's/#0099ff/#326ce5/g' \
    "$f"
done
```

- [ ] **Step 3: about.html 逐条内容修订(数据与文案必须真实)**

| 位置(参考文件原文片段) | 替换为 |
|--------|--------|
| `为中文云计算学习者打造的阿里云认证备考平台`(Step 2 后为"DevOps")段落 | `运维忍者是一个为中文工程师打造的 DevOps 刷题平台。我们相信,优质的学习资源不应该被付费墙阻挡——每个人都值得拥有公平、高效、专业的备考体验。` |
| 使命卡片 `让阿里云认证培训对所有人触手可及,无论地域、背景或预算...` | `让 DevOps 学习对所有人触手可及,无论地域、背景或预算,每位学习者都能获得专业级的刷题资源。` |
| 愿景卡片 `成为中文云计算学习者的首选备考平台...` | `成为中文 DevOps 学习者的首选刷题平台,让每一个想进入云原生世界的人,都能在这里找到通往成功的路径。` |
| 核心理由 `真实题库 — 紧贴阿里云官方考试大纲...` | `真实题库 — 题目按 CKA/CKAD/RHCSA/Terraform Associate 等官方大纲与文档编写,覆盖真实考点` |
| 核心理由 `持续更新 — 紧跟阿里云产品迭代和考试大纲变化...` | `持续更新 — 紧跟 Kubernetes、Git、Jenkins、Terraform 版本演进与认证大纲变化` |
| 数据统计四格 `data-target="20" 认证方向` / `1000 精选题目` / `5000 学习用户` / `98 好评率` | `data-target="5" 技术科目` / `data-target="640" 精选题目` / `data-target="2" 答题模式` / `data-target="100" data-suffix="%" 免费开源` |
| CTA `准备好开始你的认证之旅了吗?` | `准备好开始你的 DevOps 之旅了吗?` |

- [ ] **Step 4: contact.html 内容修订(不虚构联系方式)**

阅读参考文件后执行:所有"邮箱/电话/微信/QQ"等具体联系方式替换为:
- 邮箱占位 → `GitHub Issues:https://github.com/<你的仓库地址>/issues(推送到 GitHub 后生效)`
- 其余联系渠道一律删除或替换为"关注 GitHub 仓库"
- 页面主旨句改为:`题库纠错、内容建议,欢迎通过 GitHub Issues 提交。`

- [ ] **Step 5: 验证**

```bash
grep -c '云忍者\|CloudNinja' about.html contact.html
cd /d/AI-workspace/devops-quiz && python -m http.server 8080 >/dev/null 2>&1 & SRV=$!; sleep 1
node outputs/smoke.js "http://127.0.0.1:8080/about.html"
node outputs/smoke.js "http://127.0.0.1:8080/contact.html"
kill $SRV
```

Expected: grep 输出两行 `0 0`(或每文件 0);两条 smoke 均 `OK`

- [ ] **Step 6: 提交**

```bash
git add about.html contact.html
git commit -m "feat: 关于/联系页移植为运维忍者品牌

Co-Authored-By: Claude <noreply@anthropic.com>"
```

---

### Task 12: banks/questions-k8s.js — Kubernetes 题库(140 题)

**Files:**
- Create: `banks/questions-k8s.js`

**Interfaces:**
- Consumes: 无
- Produces: 全局 `K8S_QUESTIONS` + `module.exports`;被 questions-bank.js、verify-banks.js 消费

**内容规格(必须精确达成,verify-banks 会校验):**
- 总量 140;题型:单选 84 / 多选 35 / 判断 21;难度:简单 56 / 中等 63 / 困难 21;id `k8s-001` ~ `k8s-140`
- 知识域分布:

| 域 | 题数 | 覆盖要点 |
|----|------|---------|
| 核心概念(fill 域) | 20 | 控制平面组件(kube-apiserver/scheduler/controller-manager/etcd)、Node 组件(kubelet/kube-proxy)、Pod 生命周期、命名空间、标签与选择器、注解、API 资源与对象模型 |
| Pod 与容器 | 18 | Pod 多容器模式(sidecar/init)、镜像拉取策略、探针(liveness/readiness/startup)、资源 requests/limits、重启策略、Pod 安全上下文 |
| 控制器与工作负载 | 18 | Deployment/ReplicaSet 滚动更新与回滚、StatefulSet 有状态应用、DaemonSet、Job/CronJob、HPA 伸缩 |
| Service 与网络 | 16 | ClusterIP/NodePort/LoadBalancer、Endpoints、kube-proxy 模式、DNS(CoreDNS)、NetworkPolicy 基础 |
| Ingress | 12 | Ingress 控制器、规则与路径、TLS、IngressClass、与 Service 的关系 |
| 存储 | 14 | PV/PVC、StorageClass 动态供给、emptyDir/hostPath、ConfigMap/Secret 挂载(基础)、卷访问模式 |
| 配置与 Secret | 12 | ConfigMap 用法、Secret 类型、envFrom、不可变 Secret、敏感数据保护 |
| 调度 | 12 | nodeSelector、亲和性/反亲和性、污点与容忍、拓扑分布约束、调度器原理 |
| 安全与 RBAC | 10 | ServiceAccount、Role/ClusterRole、RoleBinding、K8s API 认证授权流程、Pod Security 基础 |
| 集群运维排障 | 8 | 常见故障排查思路(kubectl describe/logs/events)、证书过期、节点 NotReady、升级流程概念 |

- 判断题 options 固定 `['正确', '错误']`,`correctAnswers: [0]` 表"正确"、`[1]` 表"错误"
- ref 用 kubernetes.io 官方文档(`https://kubernetes.io/docs/...`、`https://kubernetes.io/zh-cn/docs/...` 均可,优先中文版)
- 参考示例(直接作为 k8s-001 使用):

```js
{
    id: 'k8s-001',
    type: 'single',
    difficulty: '简单',
    topic: '核心概念',
    question: 'Kubernetes 中负责将未调度的 Pod 分配到具体 Node 上运行的控制平面组件是哪个?',
    options: ['kube-controller-manager', 'kube-scheduler', 'kubelet', 'kube-proxy'],
    correctAnswers: [1],
    explanation: 'kube-scheduler 是控制平面组件之一,负责监听未被调度的 Pod,根据资源需求、亲和性、污点容忍等策略为 Pod 选择最合适的 Node。kube-controller-manager 运行各种控制器(如 Deployment、Node 控制器);kubelet 是运行在每个 Node 上的代理,负责执行调度器分配的任务并管理容器生命周期;kube-proxy 负责 Service 的网络代理与负载均衡。',
    ref: 'https://kubernetes.io/zh-cn/docs/concepts/overview/components/'
}
```

**文件模板:**

```js
/* ============================================================
 * 运维忍者 OpsNinja — Kubernetes 题库(140 题)
 * 域分布:核心概念 20 / Pod 与容器 18 / 控制器与工作负载 18 /
 *        Service 与网络 16 / Ingress 12 / 存储 14 /
 *        配置与 Secret 12 / 调度 12 / 安全与 RBAC 10 / 集群运维排障 8
 * 题型:单选 84 / 多选 35 / 判断 21;难度:简单 56 / 中等 63 / 困难 21
 * 每题含题干、4 选项(判断题 2 个)、答案索引数组、中文解析、官方文档 ref
 * ============================================================ */
const K8S_QUESTIONS = [
    /* 逐题填写,id 连续 k8s-001 ~ k8s-140 */
];

if (typeof module !== 'undefined' && module.exports) {
    module.exports = K8S_QUESTIONS;
}
```

- [ ] **Step 1: 编写 140 道题**

按上述规格编写完整题库文件。要求:题干具体、有场景感,选项均似是而非(干扰项要有典型错误依据),解析 ≥2 句且讲原理,ref 指向对应官方文档页。判断题分布在各域,不用"显然正确/显然错误"的送分表述。

- [ ] **Step 2: 运行校验**

Run: `node outputs/verify-banks.js`
Expected: `===== k8s =====` 段落总题数 140,无 `[ERROR]`;其他科目显示 `[warn] 题库文件不存在(跳过)` 属正常;最终 `✔ 全部题库校验通过`,退出码 0。

- [ ] **Step 3: 提交**

```bash
git add banks/questions-k8s.js
git commit -m "feat: Kubernetes 题库 140 题

Co-Authored-By: Claude <noreply@anthropic.com>"
```

---

### Task 13: banks/questions-linux.js — Linux 题库(140 题)

**Files:**
- Create: `banks/questions-linux.js`

**Interfaces:**
- Produces: 全局 `LINUX_QUESTIONS` + `module.exports`

**内容规格:**
- 总量 140;题型:单选 84 / 多选 35 / 判断 21;难度:简单 56 / 中等 63 / 困难 21;id `linux-001` ~ `linux-140`
- 知识域分布:

| 域 | 题数 | 覆盖要点 |
|----|------|---------|
| 基础命令(fill 域) | 24 | ls/cd/cp/mv/rm 细节、通配符与扩展、管道与重定向、命令帮助(man/--help)、文件类型判别、常见错误码 |
| 文件与权限 | 20 | rwx 语义与数字表示、chmod/chown/chgrp、umask、SUID/SGID/sticky、ACL、硬链接与软链接 |
| 文本处理 | 16 | grep 常用选项、sed 替换/删除、awk 按列处理、sort/uniq/wc、cut/tr、正则基础 |
| 用户与进程 | 16 | 用户/组配置文件(passwd/shadow/group)、useradd/usermod、进程状态(ps/top)、信号(kill -9 等)、nice 优先级、jobs/fg/bg |
| Shell 脚本 | 18 | 变量与引号、条件判断(test/[[]])、循环、函数、参数($1/$@)、退出码、shebang、set -e/-u |
| 网络配置 | 14 | ip 命令(替代 ifconfig)、路由与默认网关、DNS 配置(/etc/resolv.conf)、ss/netstat、firewalld 基础、端口与协议 |
| systemd 与启动 | 14 | systemctl 常用操作、Unit 类型(service/timer)、journalctl 日志、启动目标(target)、开机自启、systemd 与 SysVinit 对比 |
| 存储与性能 | 18 | 分区与挂载(fdisk/mount/fstab)、LVM(pv/vg/lv)、文件系统(ext4/xfs)、df/du、inode、swap、性能排查(top/iotop/free) |

- 判断题 options 固定 `['正确', '错误']`;ref 用 man7.org、access.redhat.com、kernel.org 或发行版官方文档(完整 URL)
- 示例(直接作为 linux-001):

```js
{
    id: 'linux-001',
    type: 'single',
    difficulty: '简单',
    topic: '基础命令',
    question: '在 Linux 中,将命令的标准错误重定向到与标准输出相同的位置,最规范的写法是?',
    options: ['command > file 2> file', 'command 2>&1 > file', 'command > file 2>&1', 'command &> file > file'],
    correctAnswers: [2],
    explanation: '`command > file 2>&1` 先将标准输出重定向到 file,再把标准错误复制到当前标准输出指向的位置(file),两路输出合并写入同一文件且不会交错覆盖。选项 A 的两个重定向各自独立打开文件,会互相覆盖;选项 B 顺序反了,2>&1 先执行时标准输出仍指向终端,标准错误不会被写入 file;选项 D 语法错误。',
    ref: 'https://www.gnu.org/software/bash/manual/html_node/Redirections.html'
}
```

- [ ] **Step 1: 编写 140 道题**(规格同上)
- [ ] **Step 2: 运行校验**

Run: `node outputs/verify-banks.js`
Expected: linux 段落 140 题无 `[ERROR]`,整体 `✔`,退出码 0。

- [ ] **Step 3: 提交**

```bash
git add banks/questions-linux.js
git commit -m "feat: Linux 题库 140 题

Co-Authored-By: Claude <noreply@anthropic.com>"
```

---

### Task 14: banks/questions-git.js — Git 题库(120 题)

**Files:**
- Create: `banks/questions-git.js`

**Interfaces:**
- Produces: 全局 `GIT_QUESTIONS` + `module.exports`

**内容规格:**
- 总量 120;题型:单选 72 / 多选 30 / 判断 18;难度:简单 48 / 中等 54 / 困难 18;id `git-001` ~ `git-120`
- 知识域分布:

| 域 | 题数 | 覆盖要点 |
|----|------|---------|
| 基础概念(fill 域) | 18 | 工作区/暂存区/版本库、Git 对象(blob/tree/commit)、快照与差异、git 配置层级(local/global/system)、哈希与引用 |
| 日常操作 | 24 | init/clone、add/commit 细节、status 解读、log 查看与格式化、diff 用法、stash 暂存、.gitignore |
| 分支与合并 | 20 | 分支创建切换、merge(快进/三方合并)、合并冲突解决、分支删除、分支策略(Git Flow 基础)、HEAD 概念 |
| 变基与历史 | 14 | rebase 原理与用法、交互式 rebase(squash/reword)、rebase 与 merge 对比、cherry-pick、reflog 保底 |
| 撤销与恢复 | 16 | reset --soft/--mixed/--hard、checkout 恢复文件、restore 命令、revert、reflog 找回丢失提交、amend |
| 远程协作 | 16 | remote 管理、push/pull/fetch 区别、追踪分支、pull request 流程、标签管理、远程分支删除 |
| 工作流与技巧 | 12 | Git Flow/GitHub Flow/主干开发、子模块、大文件管理(LFS 概念)、钩子(hooks)、别名与高级 log |

- ref 用 git-scm.com 官方文档/Pro Git(完整 URL)
- 示例(直接作为 git-001):

```js
{
    id: 'git-001',
    type: 'single',
    difficulty: '简单',
    topic: '基础概念',
    question: 'Git 中"暂存区(staging area)"的作用是什么?',
    options: ['保存已推送的远程提交', '介于工作区与版本库之间,存放准备纳入下一次提交的内容', '存放所有历史版本的压缩归档', '保存本地配置与凭据'],
    correctAnswers: [1],
    explanation: '暂存区(索引)是工作区与版本库之间的过渡层:`git add` 把工作区的修改放入暂存区,`git commit` 再把暂存区内容固化为一次提交。它让开发者可以选择性地决定哪些改动进入下一次提交。选项 A 描述的是远程仓库;选项 C 描述的是 .git 目录中的对象库;选项 D 描述的是配置文件。',
    ref: 'https://git-scm.com/book/zh/v2/Git-基础-记录每次更新到仓库'
}
```

- [ ] **Step 1: 编写 120 道题**(规格同上)
- [ ] **Step 2: 运行校验**

Run: `node outputs/verify-banks.js`
Expected: git 段落 120 题无 `[ERROR]`,整体 `✔`,退出码 0。

- [ ] **Step 3: 提交**

```bash
git add banks/questions-git.js
git commit -m "feat: Git 题库 120 题

Co-Authored-By: Claude <noreply@anthropic.com>"
```

---

### Task 15: banks/questions-jenkins.js — Jenkins 题库(120 题)

**Files:**
- Create: `banks/questions-jenkins.js`

**Interfaces:**
- Produces: 全局 `JENKINS_QUESTIONS` + `module.exports`

**内容规格:**
- 总量 120;题型:单选 72 / 多选 30 / 判断 18;难度:简单 48 / 中等 54 / 18 困难;id `jenkins-001` ~ `jenkins-120`
- 知识域分布:

| 域 | 题数 | 覆盖要点 |
|----|------|---------|
| 核心概念(fill 域) | 20 | 持续集成/持续交付/持续部署定义与区别、Jenkins 架构(master/agent)、任务类型(Freestyle/Pipeline/多分支)、构建触发方式、插件体系 |
| Pipeline 语法 | 24 | 脚本式与声明式区别、pipeline 代码块结构、agent 指令、environment、工具链、Groovy 基础语法、共享库(概念) |
| 声明式流水线 | 20 | stages/steps、post 条件(always/success/failure)、when 条件、parameters、input 人工审批、parallel 并行、timeout/retry |
| 插件与凭据 | 16 | 常用插件(Git/Blue Ocean/SonarQube)、凭据类型(用户名密码/SSH/Secret text)、凭据绑定 withCredentials、全局工具配置 |
| 分布式构建 | 12 | agent 类型(static/cloud)、标签(label)路由、节点管理、负载与容量、主从通信 |
| CI/CD 实践 | 16 | 构建产物归档 artifact、与 Git 集成(webhook/polling)、制品库发布、多环境部署策略、流水线质量(单元测试/代码扫描门禁) |
| 排障运维 | 12 | 构建失败排查思路、日志查看(console)、磁盘清理、备份与恢复、权限与安全(授权策略)、升级注意 |

- ref 用 jenkins.io 官方文档(完整 URL)
- 示例(直接作为 jenkins-001):

```js
{
    id: 'jenkins-001',
    type: 'single',
    difficulty: '简单',
    topic: '核心概念',
    question: '关于持续集成(CI)与持续交付(CD),以下说法正确的是?',
    options: [
        'CI 指每次代码提交后自动构建并测试;CD 指在此之上自动或半自动地发布到生产',
        'CI 与 CD 是同一概念,只是叫法不同',
        'CI 只负责代码审查,不包含构建与测试',
        'CD 必须实现全自动生产发布,不能有人工审批环节'
    ],
    correctAnswers: [0],
    explanation: '持续集成(CI)指开发者频繁提交代码后,系统自动完成构建与测试,尽早发现问题;持续交付(Continuous Delivery)在 CI 基础上保证代码随时处于可发布状态,发布动作常带人工审批;持续部署(Continuous Deployment)则进一步将发布到生产也全自动化。选项 B 混淆概念;选项 C 把 CI 等同于代码审查;选项 D 描述的是持续部署而非持续交付的硬性要求。',
    ref: 'https://www.jenkins.io/doc/book/pipeline/'
}
```

- [ ] **Step 1: 编写 120 道题**(规格同上)
- [ ] **Step 2: 运行校验**

Run: `node outputs/verify-banks.js`
Expected: jenkins 段落 120 题无 `[ERROR]`,整体 `✔`,退出码 0。

- [ ] **Step 3: 提交**

```bash
git add banks/questions-jenkins.js
git commit -m "feat: Jenkins 题库 120 题

Co-Authored-By: Claude <noreply@anthropic.com>"
```

---

### Task 16: banks/questions-terraform.js — Terraform 题库(120 题)

**Files:**
- Create: `banks/questions-terraform.js`

**Interfaces:**
- Produces: 全局 `TERRAFORM_QUESTIONS` + `module.exports`

**内容规格:**
- 总量 120;题型:单选 72 / 多选 30 / 判断 18;难度:简单 48 / 中等 54 / 困难 18;id `tf-001` ~ `tf-120`
- 知识域分布:

| 域 | 题数 | 覆盖要点 |
|----|------|---------|
| IaC 概念(fill 域) | 18 | 基础设施即代码定义与收益、声明式 vs 命令式、Terraform 与其他工具(CloudFormation/Ansible/Pulumi)定位、不可变基础设施 |
| HCL 语法 | 22 | block 结构、变量类型(string/number/bool/list/map/set)、变量引用、表达式与函数、for 表达式、splat、count 与 for_each 语法 |
| Provider 与 Resource | 20 | provider 配置与版本约束、resource 声明与引用、data source、依赖关系(显式 depends_on/隐式引用)、本地值 locals、输出 output |
| 依赖与元参数 | 12 | depends_on、count/for_each 选择、lifecycle(create_before_destroy/prevent_destroy/ignore_changes)、资源寻址语法 |
| State 管理 | 18 | state 作用与内容、本地后端、远程后端(s3/azurerm/gcs)、状态锁、state 命令(mv/rm/list)、refresh、敏感数据保护 |
| 模块与工作区 | 16 | 模块结构、根模块与子模块、模块输入输出、module 调用、workspace 用途、模块注册表 |
| CLI 与后端 | 14 | init/plan/apply/destroy 工作流、plan 输出解读、-target/-var/-var-file 选项、fmt/validate/import、workspace 命令、apply 自动审批 -auto-approve |

- ref 用 developer.hashicorp.com/terraform 官方文档(完整 URL)
- 示例(直接作为 tf-001):

```js
{
    id: 'tf-001',
    type: 'single',
    difficulty: '简单',
    topic: 'IaC 概念',
    question: '关于 Terraform 的执行方式,以下说法正确的是?',
    options: [
        'Terraform 使用声明式语法,描述期望的最终状态,由执行引擎计算出与当前状态的差异并收敛',
        'Terraform 使用命令式脚本,逐步执行用户编写的每条指令',
        'Terraform 只能管理云资源,不能管理本地或第三方服务',
        'Terraform 每次 apply 都会重建全部资源'
    ],
    correctAnswers: [0],
    explanation: 'Terraform 是声明式 IaC 工具:配置描述"期望状态",`terraform plan` 将配置与 state 中的当前状态对比生成执行计划,`terraform apply` 只创建/修改/销毁存在差异的资源,而非全量重建。通过 provider 机制,Terraform 可管理云平台、本地服务乃至任意 HTTP API。选项 B 描述的是 Ansible 等命令式工具;选项 C 低估了 provider 生态;选项 D 错误,Terraform 只收敛差异。',
    ref: 'https://developer.hashicorp.com/terraform/intro'
}
```

- [ ] **Step 1: 编写 120 道题**(规格同上)
- [ ] **Step 2: 运行校验**

Run: `node outputs/verify-banks.js`
Expected: terraform 段落 120 题无 `[ERROR]`,整体 `✔`,退出码 0。

- [ ] **Step 3: 提交**

```bash
git add banks/questions-terraform.js
git commit -m "feat: Terraform 题库 120 题

Co-Authored-By: Claude <noreply@anthropic.com>"
```

---

### Task 17: certifications.html — 认证指南页

**Files:**
- Create: `certifications.html`(全新文件,复用 certs-data.js)

**Interfaces:**
- Consumes: `CERTS`(Task 9 certs-data.js)、`EXAM_META`(Task 2)、app.js(Task 6);`?cert=<id>` 定位详情卡
- Produces: 认证全览表 + 详情卡(简介/考试形式/知识域/备考建议/开始练习入口);`#cert-<id>` 锚点

- [ ] **Step 1: 创建 certifications.html**

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="description" content="运维忍者认证指南 — CKA、CKAD、CKS、RHCSA、RHCE、LFCS、Terraform Associate 认证介绍、知识域分布与备考建议,附 Git、Jenkins 学习路径。">
    <title>认证指南 | 运维忍者</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@300;400;500;700;900&family=JetBrains+Mono:wght@400;600;700&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="style.css">
<script>try{const t=new URLSearchParams(location.search).get('theme')||localStorage.getItem('theme');if(t==='light')document.documentElement.setAttribute('data-theme','light');}catch(e){}</script>
</head>
<body>

<div class="bg-grid"></div>
<div class="bg-glow"></div>

<!-- ===== Navigation ===== -->
<nav id="nav"></nav>

<!-- ===== Page Header ===== -->
<header class="page-header">
    <div class="page-header-bg"></div>
    <div class="container">
        <div class="breadcrumb">
            <a href="index.html">首页</a>
            <span class="sep">/</span>
            <span>认证指南</span>
        </div>
        <h1>DevOps 认证指南</h1>
        <p>CKA / CKAD / CKS · RHCSA / RHCE / LFCS · Terraform Associate,及 Git、Jenkins 学习路径</p>
    </div>
</header>

<!-- ===== Overview table ===== -->
<section class="section" style="padding-top: 40px;">
    <div class="container">
        <div class="cert-filter reveal">
            <button class="filter-btn active" data-group="all">全部</button>
            <button class="filter-btn" data-group="k8s">Kubernetes</button>
            <button class="filter-btn" data-group="linux">Linux</button>
            <button class="filter-btn" data-group="terraform">Terraform</button>
            <button class="filter-btn" data-group="path">学习路径</button>
        </div>
        <div class="cert-table-wrap reveal">
            <table class="cert-table" id="certTable">
                <thead>
                    <tr>
                        <th>认证名称</th>
                        <th>机构</th>
                        <th>形式</th>
                        <th>时长</th>
                        <th>通过线</th>
                        <th>费用</th>
                    </tr>
                </thead>
                <tbody id="certTbody"></tbody>
            </table>
        </div>
        <p class="reveal" style="margin-top:16px;font-size:13px;color:var(--text-2);text-align:center;">
            ⚠️ 以上信息可能随官方政策调整,请以各官方页面为准(详情卡内附官网链接)。所有认证均为各机构商标,本站与任何认证机构无关联。
        </p>
    </div>
</section>

<!-- ===== Detail cards ===== -->
<section class="section" style="padding-top: 20px;">
    <div class="container">
        <div class="exam-grid" id="certDetailGrid"></div>
    </div>
</section>

<!-- ===== Footer ===== -->
<footer id="footer"></footer>

<script src="app.js"></script>
<script src="exam-config.js"></script>
<script src="certs-data.js"></script>
<script>
/* ===== 概览表 ===== */
(function renderTable() {
    const tbody = document.getElementById('certTbody');
    tbody.innerHTML = CERTS.map(c => `
        <tr data-group="${c.group}" onclick="location.hash='cert-${c.id}';document.getElementById('cert-${c.id}').scrollIntoView({behavior:'smooth'});">
            <td class="cert-name">${c.name}</td>
            <td class="cert-code">${c.org}</td>
            <td>${c.format}</td>
            <td>${c.time}</td>
            <td>${c.pass}</td>
            <td class="cert-price">${c.price}</td>
        </tr>`).join('');
})();

/* ===== 过滤 ===== */
document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const group = btn.dataset.group;
        document.querySelectorAll('#certTbody tr').forEach(row => {
            row.style.display = (group === 'all' || row.dataset.group === group) ? '' : 'none';
        });
        document.querySelectorAll('#certDetailGrid .exam-card').forEach(card => {
            card.style.display = (group === 'all' || card.dataset.group === group) ? '' : 'none';
        });
    });
});

/* ===== 详情卡 ===== */
(function renderDetails() {
    const grid = document.getElementById('certDetailGrid');
    grid.innerHTML = CERTS.map(c => `
        <div class="exam-card reveal" id="cert-${c.id}" data-group="${c.group}">
            <div class="exam-card-head">
                <div>
                    <h3>${c.name}</h3>
                    <div class="exam-code">${c.org} · 有效期 ${c.validity}</div>
                </div>
                <span class="cert-level level-aca">${c.price}</span>
            </div>
            <div class="exam-desc">${c.desc}</div>
            <div class="exam-meta">
                <div class="exam-meta-item">形式 <strong style="color:var(--text-0)">${c.format}</strong></div>
                <div class="exam-meta-item">时长 <strong style="color:var(--text-0)">${c.time}</strong></div>
                <div class="exam-meta-item">通过线 <strong style="color:var(--green)">${c.pass}</strong></div>
            </div>
            <div style="font-size:14px;color:var(--text-1);line-height:1.9;margin:4px 0 12px;">
                <strong style="color:var(--text-0);">知识域:</strong><br>
                ${c.domains.map(d => `· ${d}`).join('<br>')}
            </div>
            <div style="font-size:14px;color:var(--text-1);line-height:1.9;margin-bottom:16px;">
                <strong style="color:var(--text-0);">备考建议:</strong><br>
                ${c.tips.map(t => `· ${t}`).join('<br>')}
            </div>
            <div class="exam-actions">
                <a class="exam-btn-practice" href="quiz.html?exam=${c.subject}&mode=practice">开始练习</a>
                <a class="exam-btn-exam" href="${c.officialUrl}" target="_blank" rel="noopener">官方页面 ↗</a>
            </div>
        </div>`).join('');
})();

/* ===== URL 定位: ?cert=<id> 滚动到对应详情卡 ===== */
(function locateCert() {
    const certParam = new URLSearchParams(location.search).get('cert');
    if (certParam) {
        const target = document.getElementById('cert-' + certParam);
        if (target) {
            target.classList.add('highlighted');
            setTimeout(() => target.scrollIntoView({ behavior: 'smooth', block: 'center' }), 200);
        }
    }
})();

/* ===== 滚动渐显 ===== */
const obs = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) entry.target.classList.add('in');
    });
}, { threshold: 0.1 });
document.querySelectorAll('.reveal').forEach(el => obs.observe(el));
</script>

</body>
</html>
```

- [ ] **Step 2: 验证**

```bash
cd /d/AI-workspace/devops-quiz && python -m http.server 8080 >/dev/null 2>&1 & SRV=$!; sleep 1
node outputs/smoke.js "http://127.0.0.1:8080/certifications.html"
node outputs/smoke.js "http://127.0.0.1:8080/certifications.html?cert=cka"
kill $SRV
```

Expected: 两条均 `OK`

- [ ] **Step 3: 提交**

```bash
git add certifications.html
git commit -m "feat: certifications.html 认证指南页

Co-Authored-By: Claude <noreply@anthropic.com>"
```

---

### Task 18: outputs/e2e.js — Playwright 端到端测试

**Files:**
- Create: `outputs/e2e.js`

**Interfaces:**
- Consumes: 全部页面与题库(前序所有 Task);本地服务 `http://127.0.0.1:8080`(用 `python -m http.server 8080` 提供)
- Produces: 场景逐条 PASS/FAIL 输出;全绿退出码 0,任一失败退出码 1,playwright 缺失退出码 2

- [ ] **Step 1: 创建 outputs/e2e.js**

```js
/* ============================================================
 * 运维忍者 OpsNinja — 端到端测试(Node + Playwright)
 * 用法: 先启动 python -m http.server 8080,再 node outputs/e2e.js
 * 场景:练习模式全流程 / 考试模式交卷 / 主题持久化 /
 *      URL 参数直达(合法/非法) / 每日一题当日固定 / 抽题数校验
 * ============================================================ */
try { require('playwright'); } catch (e) {
    process.stdout.write('SKIP: playwright 包不可用\n');
    process.exit(2);
}
const { chromium } = require('playwright');

const BASE = 'http://127.0.0.1:8080';
const results = [];

function record(name, ok, detail) {
    results.push({ name, ok, detail });
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
}

(async () => {
    const browser = await chromium.launch();
    const context = await browser.newContext();

    /* ---- 1. 练习模式全流程 ---- */
    {
        const page = await context.newPage();
        const consoleErrors = [];
        page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()); });
        await page.goto(`${BASE}/quiz.html?exam=git&mode=practice&n=5`, { waitUntil: 'networkidle' });
        await page.waitForSelector('.quiz-option');
        const qCount = await page.evaluate(() => window.__QUIZ_STATE__.questions.length);
        record('练习:抽题数 5', qCount === 5, `实际 ${qCount}`);
        await page.click('.quiz-option');
        await page.click('#actionBtn'); // 提交本题
        await page.waitForSelector('.quiz-explanation');
        const expText = await page.textContent('.quiz-explanation');
        record('练习:提交后显示解析', /回答正确|回答错误/.test(expText) && /正确答案/.test(expText));
        const progress = await page.textContent('#progressText');
        record('练习:进度更新', progress.includes('1 / 5'), progress.trim());
        record('练习:无 console error', consoleErrors.length === 0, consoleErrors.join('; ').slice(0, 120));
        await page.close();
    }

    /* ---- 2. 考试模式:计时 + 交卷 + 成绩单 ---- */
    {
        const page = await context.newPage();
        page.on('dialog', d => d.accept()); // 自动确认交卷弹窗
        await page.goto(`${BASE}/quiz.html?exam=terraform&mode=exam&n=5`, { waitUntil: 'networkidle' });
        const timer = await page.textContent('#quizTimer');
        record('考试:计时器显示', /^\d{2}:\d{2}$/.test(timer.trim()), timer.trim());
        for (let i = 0; i < 5; i++) {
            await page.waitForSelector('.quiz-option');
            await page.click('.quiz-option');
            await page.click('#actionBtn');
            if (i === 4) {
                await page.waitForSelector('.quiz-results');
            } else {
                await page.waitForTimeout(120);
            }
        }
        const scoreText = await page.textContent('.score-number');
        record('考试:成绩单出现', /^\d+$/.test(scoreText.trim()), `得分 ${scoreText.trim()}`);
        const verdict = await page.textContent('.verdict');
        record('考试:评定文案', /通过线|继续努力|通关达成/.test(verdict), verdict.trim().slice(0, 60));
        const pillCount = await page.$$eval('.quiz-review-pill', els => els.length);
        record('考试:题号回顾 5 枚', pillCount === 5, `实际 ${pillCount}`);
        await page.close();
    }

    /* ---- 3. 主题切换 + 持久化 ---- */
    {
        const page = await context.newPage();
        await page.goto(`${BASE}/index.html`, { waitUntil: 'networkidle' });
        const before = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
        await page.click('#themeToggle');
        const after = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
        record('主题:点击切换', before !== after, `${before} → ${after}`);
        await page.reload({ waitUntil: 'networkidle' });
        const persisted = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
        record('主题:localStorage 持久化', persisted === after, `重载后 ${persisted}`);
        /* 恢复暗色默认,避免影响后续场景断言 */
        if (persisted === 'light') await page.click('#themeToggle');
        await page.close();
    }

    /* ---- 4. URL 参数:合法直达 ---- */
    {
        const page = await context.newPage();
        await page.goto(`${BASE}/quiz.html?exam=k8s&mode=practice`, { waitUntil: 'networkidle' });
        const h1 = await page.textContent('#pageTitle');
        record('URL:exam=k8s 直达', h1.includes('Kubernetes'), h1.trim().slice(0, 40));
        const n50 = await page.evaluate(() => window.__QUIZ_STATE__.questions.length);
        record('URL:默认抽题 50', n50 === 50, `实际 ${n50}`);
        await page.close();
    }

    /* ---- 5. URL 参数:非法 → 友好错误页 ---- */
    {
        const page = await context.newPage();
        await page.goto(`${BASE}/quiz.html?exam=xxx&mode=practice`, { waitUntil: 'networkidle' });
        await page.waitForSelector('.quiz-empty');
        const emptyText = await page.textContent('.quiz-empty');
        const backLink = await page.$eval('.quiz-empty a', el => el.getAttribute('href'));
        record('URL:非法科目错误页', emptyText.includes('未找到该科目') && backLink === 'practice.html');
        await page.close();
    }

    /* ---- 6. 每日一题:同日期两次访问题目一致 ---- */
    {
        const page = await context.newPage();
        await page.goto(`${BASE}/index.html`, { waitUntil: 'networkidle' });
        const q1 = await page.textContent('#qotdQuestion');
        await page.reload({ waitUntil: 'networkidle' });
        const q2 = await page.textContent('#qotdQuestion');
        record('每日一题:当日固定', q1.trim().length > 5 && q1 === q2, q1.trim().slice(0, 40));
        await page.click('.qotd-option');
        await page.waitForTimeout(200);
        const shown = await page.evaluate(() => document.getElementById('qotdExplain').classList.contains('show'));
        record('每日一题:作答显示解析', shown);
        await page.close();
    }

    /* ---- 7. 刷题中心:5 科卡片齐全且无置灰 ---- */
    {
        const page = await context.newPage();
        await page.goto(`${BASE}/practice.html`, { waitUntil: 'networkidle' });
        const cards = await page.$$eval('.exam-card', els => els.map(e => ({ exam: e.dataset.exam, broken: e.classList.contains('broken') })));
        record('刷题中心:5 科卡片', cards.length === 5, `实际 ${cards.length}`);
        record('刷题中心:全部题库就绪', cards.every(c => !c.broken), JSON.stringify(cards));
        const practiceLinks = await page.$$eval('.exam-btn-practice', els => els.map(e => e.getAttribute('href')));
        record('刷题中心:练习入口正确', practiceLinks.every(h => /^quiz\.html\?exam=(k8s|linux|git|jenkins|terraform)&mode=practice$/.test(h)), practiceLinks.join(' '));
        await page.close();
    }

    await browser.close();

    const failed = results.filter(r => !r.ok);
    console.log(`\n===== E2E 汇总:${results.length - failed.length}/${results.length} 通过 =====`);
    process.exit(failed.length ? 1 : 0);
})();
```

- [ ] **Step 2: 运行全部单元测试与 E2E**

```bash
cd /d/AI-workspace/devops-quiz
npm test
python -m http.server 8080 >/dev/null 2>&1 & SRV=$!; sleep 1
node outputs/e2e.js; RC=$?
kill $SRV
exit $RC
```

Expected: `npm test` 三段 `✔`;E2E 全部 `PASS`,汇总 `18/18 通过`,退出码 0。
若失败:按 FAIL 场景修复对应页面/题库后重跑,不得放宽断言。

- [ ] **Step 3: 提交**

```bash
git add outputs/e2e.js
git commit -m "test: Playwright 端到端测试(7 场景 18 断言)

Co-Authored-By: Claude <noreply@anthropic.com>"
```

---

### Task 19: 全站收尾 — 全量校验、冒烟、README 校准、部署说明

**Files:**
- Modify: `README.md`(按最终题数校准)

**Interfaces:**
- Consumes: 全部前序交付物
- Produces: 全绿测试记录;最终 README;干净的 main 分支

- [ ] **Step 1: 全量题库校验(确认 640 题、五科齐全)**

Run: `node outputs/verify-banks.js`
Expected: 五科段落全部出现(无 `[warn] 题库文件不存在`),总题数 140/140/120/120/120,`✔ 全部题库校验通过`,退出码 0。

- [ ] **Step 2: 全量单元测试 + E2E 复跑**

```bash
cd /d/AI-workspace/devops-quiz
npm test
python -m http.server 8080 >/dev/null 2>&1 & SRV=$!; sleep 1
node outputs/e2e.js; RC=$?
kill $SRV
exit $RC
```

Expected: 全部通过。

- [ ] **Step 3: 全站逐页冒烟**

```bash
cd /d/AI-workspace/devops-quiz && python -m http.server 8080 >/dev/null 2>&1 & SRV=$!; sleep 1
for u in "index.html" "practice.html" "quiz.html?exam=k8s&mode=practice" "quiz.html?exam=linux&mode=exam&n=5" "quiz.html?exam=git&mode=practice&n=5" "quiz.html?exam=jenkins&mode=practice&n=5" "quiz.html?exam=terraform&mode=practice&n=5" "certifications.html" "game.html" "about.html" "contact.html"; do
  node outputs/smoke.js "http://127.0.0.1:8080/$u" || { kill $SRV; exit 1; }
done
kill $SRV
```

Expected: 11 条全部 `OK`。

- [ ] **Step 4: README 校准**

检查 `README.md` 中"640+ 道题目"与实际题库总数一致。运行:

```bash
node -e "const b=require('./questions-bank.js');console.log(b.buildBank({k8s:require('./banks/questions-k8s.js'),linux:require('./banks/questions-linux.js'),git:require('./banks/questions-git.js'),jenkins:require('./banks/questions-jenkins.js'),terraform:require('./banks/questions-terraform.js')}).length)"
```

Expected: 输出 `640`。若不一致(有跨科去重时可能略少),按实际数字更新 README 中"640+ 道题目"。

- [ ] **Step 5: 最终提交**

```bash
git add -A
git status
git commit -m "docs: 收尾校准 README 与最终校验

Co-Authored-By: Claude <noreply@anthropic.com>"
```

Expected: `git status` 干净。

- [ ] **Step 6: 部署说明(交付后执行)**

将仓库推送到 GitHub(`git remote add origin <仓库地址> && git push -u origin main`)后,GitHub Actions 自动发布 GitHub Pages。仓库 Settings → Pages 无需手动配置(工作流已含 configure-pages)。README 中补充一句部署指引:`推送 main 分支后,站点自动发布到 https://<用户名>.github.io/<仓库名>/`。

---

## Self-Review 记录

1. **Spec 覆盖对照**:§2 目标(640 题/双模式/主题/指南/游戏/部署)→ Task 12-16、7、5-6、17、10、1/19 ✓;§4 文件结构 → 全部任务一一落位 ✓;§5 schema → Task 3 isValidQuestion + Task 4 校验 ✓;§6 考试配置 → Task 2 ✓;§7 知识域/双段抽题 → Task 3 SUBJECT_CONFIG/getQuestionsForExam ✓;§8 引擎 → Task 7 ✓;§9 主题 → Task 5/6 ✓;§10 错误处理 → quiz 友好错误页(Task 7)、practice 置灰(Task 8)、localStorage 防护(Task 6)、beforeunload(Task 7)、倒计时自动交卷(Task 7)、格式异常过滤(dedupeQuestions 过滤空题干)+ verify 校验 ✓;§11 页面内容 → Task 8/9/10/11/17 ✓;§12 测试 → Task 2/3/4(单测)、Task 18(E2E)、Task 19(冒烟)✓;§13 部署 → Task 1/19 ✓;§14 里程碑顺序 = 任务顺序 ✓
2. **占位符扫描**:无 TBD/TODO;"按规格编写题目"类步骤的规格(域×题数表、题型/难度数、示例题、模板)均在任务内完整给出,内容本身是创作型交付,由 verify-banks 机器校验兜底 ✓
3. **类型一致性**:`getQuestionsForExam(examCode, bank, n, extraQuestions)` 在 Task 3 定义、Task 7 按 `getQuestionsForExam(examCode, QUESTION_BANK, n)` 调用 ✓;`getQuestionOfTheDay(bank, dateStr)` Task 3 定义、Task 9 调用 ✓;`EXAM_META` 字段 name/qcount/duration/passScore/cert/desc 在 Task 2 定义,Task 7/8/17 使用一致 ✓;`CERTS` 字段 id/group/name/org/time/format/pass/price/validity/subject/domains/desc/tips/officialUrl 在 Task 9 定义,Task 17 渲染使用一致 ✓;`window.__QUIZ_STATE__` Task 7 定义、Task 18 读取一致 ✓
