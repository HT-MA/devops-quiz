// ===== Shared Navigation & Footer =====
// This file is loaded on every page to inject the nav and footer

/* localStorage 不可用(隐私模式)时静默降级,不影响功能 */
function safeGet(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
function safeSet(key, val) { try { localStorage.setItem(key, val); } catch (e) { /* 降级:不持久化 */ } }

// Apply saved theme before anything renders (only if not already set by inline head script)
(function() {
    if (document.documentElement.getAttribute('data-theme')) return;
    const saved = safeGet('theme');
    if (saved === 'light') {
        document.documentElement.setAttribute('data-theme', 'light');
    }
})();

// Global theme toggle function (callable from inline onclick)
function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', next);
    safeSet('theme', next);
}

// Fallback: directly inject light theme CSS variables (bypasses any CSS caching issues)
const LIGHT_CSS = `
[data-theme="light"] {
    --bg-0: #f5f7fa !important;
    --bg-1: #ffffff !important;
    --bg-2: #eef2f7 !important;
    --bg-3: #e2e8f0 !important;
    --border: rgba(0,0,0,0.08) !important;
    --border-hi: rgba(50,108,229,0.25) !important;
    --accent: #326ce5 !important;
    --accent-dim: rgba(50,108,229,0.1) !important;
    --accent-glow: rgba(50,108,229,0.3) !important;
    --warm: #d96500 !important;
    --warm-dim: rgba(217,101,0,0.1) !important;
    --green: #00873e !important;
    --red: #e0406a !important;
    --red-dim: rgba(224,64,106,0.08) !important;
    --text-0: #1a202c !important;
    --text-1: #4a5568 !important;
    --text-2: #718096 !important;
    --text-3: #a0aec0 !important;
    --nav-bg: rgba(255,255,255,0.8) !important;
    --option-bg: rgba(0,0,0,0.02) !important;
}
[data-theme="light"] .bg-grid {
    background-image:
        linear-gradient(rgba(50,108,229,0.04) 1px, transparent 1px),
        linear-gradient(90deg, rgba(50,108,229,0.04) 1px, transparent 1px) !important;
}
[data-theme="light"] .bg-glow {
    background:
        radial-gradient(ellipse 600px 400px at 15% 10%, rgba(50,108,229,0.06), transparent),
        radial-gradient(ellipse 500px 500px at 85% 70%, rgba(217,101,0,0.04), transparent) !important;
}
[data-theme="light"] .hero-bg {
    background:
        radial-gradient(ellipse 700px 500px at 20% 40%, rgba(50,108,229,0.08), transparent 60%),
        radial-gradient(ellipse 500px 400px at 80% 30%, rgba(217,101,0,0.04), transparent 60%) !important;
}
[data-theme="light"] .page-header-bg {
    background:
        radial-gradient(ellipse 600px 400px at 30% 50%, rgba(50,108,229,0.06), transparent 60%),
        radial-gradient(ellipse 400px 300px at 80% 30%, rgba(217,101,0,0.03), transparent 60%) !important;
}
[data-theme="light"] .quiz-explanation { background: rgba(50,108,229,0.05) !important; }
[data-theme="light"] .logo-text {
    background: linear-gradient(90deg, var(--text-0), var(--accent)) !important;
    -webkit-background-clip: text !important; -webkit-text-fill-color: transparent !important;
}
[data-theme="light"] .hero h1 .accent {
    background: linear-gradient(135deg, var(--accent), #326ce5) !important;
    -webkit-background-clip: text !important; -webkit-text-fill-color: transparent !important;
}
[data-theme="light"] .hero-stat .num,
[data-theme="light"] .qotd-date .day,
[data-theme="light"] .quiz-results .score-number {
    background: linear-gradient(135deg, var(--accent), #326ce5) !important;
    -webkit-background-clip: text !important; -webkit-text-fill-color: transparent !important;
}
[data-theme="light"] .quiz-progress-fill { background: linear-gradient(90deg, var(--accent), #326ce5) !important; }
[data-theme="light"] .domain-bar-fill { background: linear-gradient(90deg, var(--accent), #326ce5) !important; }
[data-theme="light"] .theme-toggle .icon-sun { display: block !important; }
[data-theme="light"] .theme-toggle .icon-moon { display: none !important; }
`;
const styleEl = document.createElement('style');
styleEl.textContent = LIGHT_CSS;
document.head.appendChild(styleEl);

const navHTML = `
<div class="nav-inner">
    <a href="index.html" class="logo">
        <div class="logo-icon">⚙️</div>
        <div>
            <div class="logo-text">运维忍者</div>
            <div class="logo-sub">OpsNinja</div>
        </div>
    </a>
    <div class="nav-links" id="navLinks">
        <a href="index.html">首页</a>
        <a href="practice.html">刷题中心</a>
        <a href="certifications.html">认证指南</a>
        <a href="index.html#qotd">每日一题</a>
        <a href="game.html">学习游戏</a>
        <a href="about.html">关于</a>
        <a href="practice.html" class="nav-cta">开始练习</a>
    </div>
    <div class="nav-right">
        <button class="theme-toggle" id="themeToggle" title="切换主题" aria-label="切换主题" onclick="toggleTheme()">
            <span class="icon-moon">🌙</span>
            <span class="icon-sun">☀️</span>
        </button>
        <button class="mobile-toggle" id="mobileToggle">☰</button>
    </div>
</div>
`;

const footerHTML = `
<div class="container">
    <div class="footer-inner">
        <div class="footer-brand">
            <div class="logo">
                <div class="logo-icon">⚙️</div>
                <div>
                    <div class="logo-text">运维忍者</div>
                    <div class="logo-sub">OpsNinja</div>
                </div>
            </div>
            <p>覆盖 Kubernetes、Linux、Git、Jenkins、Terraform 的免费 DevOps 刷题平台——练习模式即时反馈,考试模式模拟实战,每道题都附官方文档参考。你的 DevOps 精进之路,从这里开始。</p>
        </div>
        <div class="footer-links">
            <div class="footer-col">
                <h5>刷题科目</h5>
                <a href="practice.html?exam=k8s">Kubernetes</a>
                <a href="practice.html?exam=linux">Linux</a>
                <a href="practice.html?exam=git">Git</a>
                <a href="practice.html?exam=jenkins">Jenkins</a>
                <a href="practice.html?exam=terraform">Terraform</a>
            </div>
            <div class="footer-col">
                <h5>认证指南</h5>
                <a href="certifications.html?cert=cka">CKA / CKAD / CKS</a>
                <a href="certifications.html?cert=rhcsa">RHCSA / RHCE</a>
                <a href="certifications.html?cert=tf-associate">Terraform Associate</a>
                <a href="certifications.html?cert=git-path">Git 学习路径</a>
            </div>
            <div class="footer-col">
                <h5>资源</h5>
                <a href="index.html#qotd">每日一题</a>
                <a href="game.html">学习游戏</a>
                <a href="about.html">关于我们</a>
                <a href="contact.html">联系我们</a>
            </div>
        </div>
    </div>
    <div class="footer-bottom">
        <p>© 2026 运维忍者 OpsNinja — 保留所有权利</p>
        <p>CKA、RHCSA、Terraform Associate 等均为各自机构的商标,本站与任何认证机构无关联</p>
    </div>
</div>
`;

// Inject nav and footer
document.addEventListener('DOMContentLoaded', () => {
    const nav = document.getElementById('nav');
    if (nav) nav.innerHTML = navHTML;

    const footer = document.getElementById('footer');
    if (footer) footer.innerHTML = footerHTML;

    // Nav scroll effect
    const navEl = document.getElementById('nav');
    window.addEventListener('scroll', () => {
        if (navEl) navEl.classList.toggle('scrolled', window.scrollY > 20);
    });

    // Mobile menu toggle
    const mobileToggle = document.getElementById('mobileToggle');
    const navLinks = document.getElementById('navLinks');
    if (mobileToggle) {
        mobileToggle.addEventListener('click', () => {
            navLinks.classList.toggle('open');
        });
    }

    // Highlight active nav link
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    document.querySelectorAll('.nav-links a').forEach(link => {
        const linkPage = link.getAttribute('href').split('?')[0];
        if (linkPage === currentPage) {
            link.classList.add('active');
        }
    });

    // Scroll reveal
    const revealObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('in');
            }
        });
    }, { threshold: 0.15 });
    document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));
});
