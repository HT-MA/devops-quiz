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
