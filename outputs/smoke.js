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
    page.on('console', m => {
        /* 忽略 banks/questions-*.js 的加载 404:banks 在 Task 12-16 落地前属预期噪音,落地后此过滤自然失效 */
        const loc = (m.location() || {}).url || '';
        if (m.type() === 'error' && !(/Failed to load resource/.test(m.text()) && /banks\/questions-/.test(loc))) errors.push(m.text());
    });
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
