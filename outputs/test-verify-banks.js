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
    ['缺 ref', { id: 'k8s-099', question: '无引用题干', ref: undefined }],
    ['id 前缀不符', { id: 'linux-099' }]
];
for (const [name, patch] of cases) {
    const bad = [...good, mk('k8s-099', '存储', patch)];
    const rr = verifyBank('k8s', bad);
    assert.strictEqual(rr.ok, false, `应检出缺陷: ${name}`);
}

/* 空题库 */
assert.strictEqual(verifyBank('k8s', []).ok, false);

console.log('✔ test-verify-banks 全部通过');
