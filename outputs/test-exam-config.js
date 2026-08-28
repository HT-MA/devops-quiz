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
