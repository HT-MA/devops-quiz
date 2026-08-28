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
/* 科目代码 → id 前缀(terraform 科目代码为 terraform,前缀按 spec 为 tf-) */
const ID_PREFIX = { k8s: 'k8s', linux: 'linux', git: 'git', jenkins: 'jenkins', terraform: 'tf' };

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
        if (!String(q.id).startsWith(ID_PREFIX[code] + '-')) {
            errors.push(`${label}: id 前缀应为 ${ID_PREFIX[code]}-`);
        }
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
        if (!r.stats) {
            console.log(`\n===== ${code} =====`);
            console.log('[ERROR] 题库为空');
            ok = false;
            continue;
        }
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
