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
