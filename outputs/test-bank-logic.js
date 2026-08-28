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
