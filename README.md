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
