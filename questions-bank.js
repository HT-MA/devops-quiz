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

/* 由 {科目代码: 题目数组} 构建全库(归一化 + 去重;格式异常题目过滤并告警) */
function buildBank(subjectMap) {
    const list = [];
    for (const [code, questions] of Object.entries(subjectMap)) {
        if (!Array.isArray(questions)) continue;
        for (const q of questions) {
            const check = isValidQuestion(q, code);
            if (!check.ok) {
                console.warn(`[opsninja] 过滤异常题目 ${code}:${q && q.id} — ${check.errors.join('; ')}`);
                continue;
            }
            list.push(normalizeQ(q, code));
        }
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
