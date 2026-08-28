# 运维忍者 OpsNinja — DevOps 刷题网站设计文档

- 日期:2026-08-28
- 状态:已获用户批准(设计三节均确认)
- 参考项目:cloudninja-aliyun(本地 `C:\Users\Todd\Documents\GitHub\cloudninja-aliyun`,MIT 协议)

## 1. 概述

**运维忍者 OpsNinja** 是一个纯静态的 DevOps 技术刷题网站,覆盖 **Kubernetes、Linux、Git、Jenkins、Terraform** 五个科目,提供练习模式、模拟考试、认证指南、每日一题与学习游戏。项目移植自参考项目 cloudninja-aliyun(阿里云认证刷题站)的答题引擎,并针对 DevOps 科目做泛化重构与视觉换肤。

## 2. 目标与非目标

### 目标
- 5 个科目的刷题与模拟考试(共 640 题,全部由 Claude 按官方文档/大纲编写)
- 完整复刻参考项目功能:练习/考试双模式、成绩单、暗亮主题、首页、每日一题、认证指南、Canvas 学习游戏、关于/联系页
- git 仓库 + GitHub Actions 自动发布 GitHub Pages

### 非目标(首版不做)
- 用户系统/登录/云端进度同步(纯 localStorage)
- 后端、数据库、排行榜
- 除 5 科外的其他科目(Docker、Ansible、Prometheus、Nginx 等留待后续)
- 题目导入工具(题库由 Claude 直接编写为 JS 文件)

## 3. 技术栈

- 纯静态:HTML + CSS + 原生 JavaScript,**无框架、无构建工具**
- CSS 自定义属性(CSS Variables)主题系统,暗色默认
- Google Fonts:Noto Sans SC + JetBrains Mono
- 本地运行:`python -m http.server 8080` 或直接打开 index.html
- 测试:Node 校验脚本 + Playwright E2E(与参考项目 outputs/ 同款)

## 4. 文件结构

```
devops-quiz/
├── index.html              # 首页:平台介绍、每日一题、5 科路径推荐
├── practice.html           # 科目列表(5 科,显示题数/时长/通过线)
├── quiz.html               # 答题核心(参考引擎重写为模块化结构)
├── certifications.html     # 认证指南
├── game.html               # Canvas 学习游戏(移植,换 DevOps 文案)
├── about.html              # 关于
├── contact.html            # 联系
├── style.css               # 全局样式 + CSS 变量主题系统(DevOps 换肤)
├── app.js                  # 共享导航/页脚/主题切换(移植 + 泛化)
├── exam-config.js          # 5 科考试统一配置
├── questions-bank.js       # 题库加载器(移植 + 泛化)
├── banks/
│   ├── questions-k8s.js        # Kubernetes   140 题
│   ├── questions-linux.js      # Linux         140 题
│   ├── questions-git.js        # Git           120 题
│   ├── questions-jenkins.js    # Jenkins       120 题
│   └── questions-terraform.js  # Terraform     120 题
├── outputs/
│   ├── verify-banks.js     # 题库格式校验脚本(Node)
│   └── e2e.js              # Playwright E2E 测试
├── .github/workflows/deploy.yml   # GitHub Pages 自动部署
├── README.md               # 使用说明、题库说明、免责声明
├── LICENSE                 # MIT(保留 cloudninja-aliyun 署名)
└── .gitignore
```

## 5. 题库数据格式

每题一个对象,格式统一(沿用参考项目):

```js
{
  id: 'k8s-001',            // 全库唯一,前缀=科目代码
  type: 'single',           // 'single' 单选 | 'multi' 多选 | 'judge' 判断
  difficulty: '简单',        // '简单' | '中等' | '困难'
  topic: '核心概念',         // 科目知识域名(见 §7)
  question: '题干',
  options: ['A 选项', 'B 选项', 'C 选项', 'D 选项'],
  correctAnswers: [0],      // 正确答案索引数组(判断题为 [0] 或 [1])
  explanation: '详细中文解析',
  ref: 'https://kubernetes.io/...'   // 官方文档链接
}
```

约束:
- 选项固定 4 个(判断题 2 个:正确/错误)
- 题型配比约:单选 60% / 多选 25% / 判断 15%
- 难度配比约:简单 40% / 中等 45% / 困难 15%
- 每科 `id` 前缀:`k8s-` / `linux-` / `git-` / `jenkins-` / `tf-`
- 每科独立文件,挂到全局变量:`K8S_QUESTIONS` / `LINUX_QUESTIONS` / `GIT_QUESTIONS` / `JENKINS_QUESTIONS` / `TERRAFORM_QUESTIONS`

## 6. 考试配置(exam-config.js)

| 科目 | exam 代码 | 抽题数 | 时长 | 通过线 | 对标 |
|------|----------|--------|------|--------|------|
| Kubernetes | `k8s` | 50 | 60 分钟 | 80 分 | CKA / CKAD |
| Linux | `linux` | 50 | 60 分钟 | 80 分 | RHCSA / RHCE |
| Git | `git` | 50 | 45 分钟 | 80 分 | — |
| Jenkins | `jenkins` | 50 | 60 分钟 | 80 分 | — |
| Terraform | `terraform` | 50 | 60 分钟 | 80 分 | Terraform Associate 003 |

- URL 直达:`quiz.html?exam=k8s&mode=practice` / `quiz.html?exam=k8s&mode=exam`
- 抽题数可被 URL 参数覆盖(参考项目支持 `?n=50`)

## 7. 科目知识域(topic 体系)

驱动双段抽题(§8)与成绩单按域分析。

- **Kubernetes**(10 域):核心概念、Pod 与容器、控制器与工作负载、Service 与网络、Ingress、存储、配置与 Secret、调度、安全与 RBAC、集群运维排障
- **Linux**(8 域):基础命令、文件与权限、文本处理、用户与进程、Shell 脚本、网络配置、systemd 与启动、存储与性能
- **Git**(7 域):基础概念、日常操作、分支与合并、变基与历史、撤销与恢复、远程协作、工作流与技巧
- **Jenkins**(7 域):核心概念、Pipeline 语法、声明式流水线、插件与凭据、分布式构建、CI/CD 实践、排障运维
- **Terraform**(7 域):IaC 概念、HCL 语法、Provider 与 Resource、依赖与元参数、State 管理、模块与工作区、CLI 与后端

双段抽题规则(沿用参考项目 `questions-bank.js` 思路):
1. **primary 池** = 该科除"基础/概念"类域外的全部核心域,优先随机抽取,目标 ≥35 题
2. **fill 池** = "基础/概念"类域(每科的第一个域),补足至 50 题
3. **兜底**:若某科题库不足,从该科全库去重补齐

每科独立抽题,不跨科混题。同场考试按题干文本去重。

## 8. 答题引擎(quiz.html)

行为与参考项目一致,代码模块化重写:

- **题型**:单选、多选(按选项集合精确匹配判分)、判断
- **练习模式**:每答一题立即判分,显示正确答案 + 解析 + ref 官方文档链接
- **考试模式**:
  - 倒计时(按 exam-config 时长),到点自动交卷
  - 答题卡导航(题号网格,可跳转,已答/未答状态区分)
  - 统一批改,成绩单
- **成绩单**:总分 + 通过/未通过 + 按知识域能力条形图 + 逐题回顾
- **抽题**:双段过滤 + 随机洗牌(§7),同场无重复题
- URL 参数:`exam`(科目代码)、`mode`(practice|exam)、`n`(抽题数)、`theme`(light|dark)

## 9. 视觉主题(DevOps 换肤)

- 沿用参考项目的 CSS 变量体系与主题切换逻辑,配色整体换为终端/运维风:
  - 深色默认:深蓝黑底 + Kubernetes 蓝 `#326CE5` 主色 + 终端绿 `#00C853` 点缀
  - `JetBrains Mono` 等宽字体强化命令/代码展示
  - 背景网格、发光渐变、滚动渐显动效保留(换配色)
- 主题偏好 localStorage 持久化;`?theme=light|dark` 强制指定
- 首页 Hero:5 科入口 + 总题数统计;每日一题按日期确定种子,当日固定

## 10. 错误处理

| 场景 | 行为 |
|------|------|
| URL 参数非法(如 `exam=xxx`) | 友好错误页 + 返回科目列表按钮 |
| 某科题库文件加载失败 | 该科入口置灰并提示,不影响其他科 |
| localStorage 不可用(隐私模式) | try/catch 降级,主题默认暗色,功能不崩 |
| 考试中刷新/关闭页面 | `beforeunload` 确认提示,防误触丢成绩 |
| 倒计时到点 | 自动交卷并进入成绩单 |
| 题库中存在格式异常题目 | 加载器过滤异常条目,控制台 warning |

## 11. 页面内容计划

### 首页(index.html)
- Hero:站名、slogan、5 科入口卡片、总题数统计(动态从题库计算)
- 每日一题:按日期种子从全库抽取,当日固定;内联答题 + 即时解析
- 学习路径推荐:按"容器方向 / 系统方向 / 自动化方向"分组推荐科目组合

### 科目列表(practice.html)
- 5 科卡片:题数、时长、通过线、题型配比
- 每科"练习模式"与"考试模式"两个入口

### 认证指南(certifications.html)
- **Kubernetes**:CKA、CKAD、CKS —— 认证介绍、知识域占比、考试形式、备考建议
- **Linux**:RHCSA、RHCE、LFCS
- **Terraform**:Terraform Associate 003
- **Git / Jenkins**:官方认证现状如实说明(Git 无官方认证;Jenkins CJE 已停办),以"学习路径"形式呈现
- 每个认证条目附"开始练习"入口直达对应科目

### 学习游戏(game.html)
- 移植参考项目 Canvas 小游戏,玩法不变,文案换 DevOps 主题

### 关于 / 联系(about.html / contact.html)
- 项目介绍、技术栈、开源说明(移植自参考项目结构)

## 12. 测试策略

1. **题库校验脚本 `outputs/verify-banks.js`**(Node 运行,无浏览器):
   - 每题格式:options 长度(单选/多选=4,判断=2)、correctAnswers 索引合法、非空(选项/解析/题干)、ref 为合法 URL、type 与 difficulty 取值合法、topic 在科目域白名单内、id 全库唯一
   - 全库按题干文本去重检测
   - 退出码非 0 表示校验失败
2. **Playwright E2E `outputs/e2e.js`**:
   - 练习模式全流程(选答 → 即时判分 → 解析展示 → 下一题)
   - 考试模式(倒计时显示、答题卡跳转、交卷、成绩单、按域分析)
   - 主题切换 + localStorage 持久化
   - URL 参数直达(合法/非法)
   - 每日一题(同日期两次访问题目一致)
3. **人工冒烟**:`python -m http.server 8080` 逐页检查(桌面 + 移动宽度)

## 13. 部署

1. 当前目录 `D:\AI-workspace\devops-quiz` 执行 `git init`,默认分支 `main`,首次提交
2. GitHub Actions `deploy.yml`:`actions/configure-pages` → `actions/upload-pages-artifact` → `actions/deploy-pages`,push 到 `main` 自动发布
3. `LICENSE`:MIT,注明引擎移植自 cloudninja-aliyun(MIT)
4. `README.md`:项目介绍、快速开始、题库构成、免责声明(各认证商标归原机构所有)

## 14. 里程碑(实现顺序)

1. 基础设施:git init、目录骨架、LICENSE、README、.gitignore、GitHub Actions
2. 引擎层:style.css 换肤、app.js 移植泛化、exam-config.js、questions-bank.js、quiz.html 重写、practice.html、index.html、about/contact
3. 内容层:banks/ 5 个题库文件(640 题)+ certifications.html + game.html
4. 验证层:verify-banks.js + e2e.js + 人工冒烟
5. 收尾:GitHub Pages 部署验证、README 完善

每个里程碑结束:校验脚本/测试全绿后才进入下一个里程碑。
