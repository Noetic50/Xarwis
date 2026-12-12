/**
 * XARWIS // LIGHTWEIGHT MULTI-PAGE INTERACTIVITY CONTROLLER
 */

(function () {
    'use strict';

    const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    /* ======================================================================
       1. CUSTOM HUD CURSOR
       ====================================================================== */
    const dot = document.getElementById('hud-cursor-dot');
    const ring = document.getElementById('hud-cursor-ring');

    if (isFinePointer && dot && ring) {
        document.body.classList.add('hud-cursor-active');
        let tx = window.innerWidth * 0.5;
        let ty = window.innerHeight * 0.5;
        let rx = tx;
        let ry = ty;

        window.addEventListener('pointermove', (e) => {
            tx = e.clientX;
            ty = e.clientY;
            dot.style.left = `${tx}px`;
            dot.style.top = `${ty}px`;
        }, { passive: true });

        window.addEventListener('pointerdown', () => document.body.classList.add('cursor-down'));
        window.addEventListener('pointerup', () => document.body.classList.remove('cursor-down'));

        document.addEventListener('mouseover', (e) => {
            if (e.target.closest('a, button, .holo-card, .engine-tab, .hud-mode-btn, .faq-question, input, select, textarea')) {
                document.body.classList.add('cursor-hover');
            }
        });
        document.addEventListener('mouseout', (e) => {
            if (e.target.closest('a, button, .holo-card, .engine-tab, .hud-mode-btn, .faq-question, input, select, textarea')) {
                document.body.classList.remove('cursor-hover');
            }
        });

        function followRing() {
            rx += (tx - rx) * 0.22;
            ry += (ty - ry) * 0.22;
            ring.style.left = `${rx}px`;
            ring.style.top = `${ry}px`;
            requestAnimationFrame(followRing);
        }
        requestAnimationFrame(followRing);
    }

    /* ======================================================================
       2. HOLOGRAPHIC CARD SPOTLIGHT + 3D TILT + HERO CORE PARALLAX
       ====================================================================== */
    if (isFinePointer) {
        document.querySelectorAll('.holo-card').forEach((card) => {
            const enableTilt = card.hasAttribute('data-tilt');
            card.addEventListener('pointermove', (e) => {
                const r = card.getBoundingClientRect();
                const x = e.clientX - r.left;
                const y = e.clientY - r.top;
                card.style.setProperty('--card-x', `${x}px`);
                card.style.setProperty('--card-y', `${y}px`);
                if (enableTilt) {
                    const rx = ((y / r.height) - 0.5) * -7;
                    const ry = ((x / r.width) - 0.5) * 7;
                    card.style.transform = `perspective(800px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-3px)`;
                }
            });
            card.addEventListener('pointerleave', () => {
                if (enableTilt) card.style.transform = '';
            });
        });

        const holoCore = document.getElementById('holo-core-wrapper');
        if (holoCore) {
            window.addEventListener('pointermove', (e) => {
                const nx = (e.clientX / window.innerWidth) - 0.5;
                const ny = (e.clientY / window.innerHeight) - 0.5;
                holoCore.style.transform = `rotateX(${(-ny * 14).toFixed(2)}deg) rotateY(${(nx * 16).toFixed(2)}deg)`;
            }, { passive: true });
        }
    }

    /* ======================================================================
       3. TEXT SCRAMBLE & KPI COUNTERS
       ====================================================================== */
    const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%';
    document.querySelectorAll('[data-scramble]').forEach((el) => {
        const target = el.textContent.trim();
        const start = performance.now();
        const dur = 650;
        function step(now) {
            const p = Math.min(1, (now - start) / dur);
            const rev = Math.floor(p * target.length);
            let out = '';
            for (let i = 0; i < target.length; i++) {
                if (target[i] === ' ') out += ' ';
                else if (i < rev) out += target[i];
                else out += GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
            }
            el.textContent = out;
            if (p < 1) requestAnimationFrame(step);
            else el.textContent = target;
        }
        requestAnimationFrame(step);
    });

    document.querySelectorAll('[data-count-to]').forEach((el) => {
        const target = parseFloat(el.dataset.countTo || '0');
        const prefix = el.dataset.prefix || '';
        const suffix = el.dataset.suffix || '';
        const start = performance.now();
        const dur = 1100;
        function tick(now) {
            const t = Math.min(1, (now - start) / dur);
            const eased = 1 - Math.pow(1 - t, 3);
            el.textContent = `${prefix}${Math.round(target * eased)}${suffix}`;
            if (t < 1) requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
    });

    /* ======================================================================
       4. MOBILE NAVIGATION TOGGLE
       ====================================================================== */
    const mobileToggle = document.getElementById('mobile-menu-toggle');
    const navLinks = document.getElementById('nav-links');
    if (mobileToggle && navLinks) {
        mobileToggle.addEventListener('click', () => navLinks.classList.toggle('mobile-open'));
    }

    /* ======================================================================
       5. LIVE HERO TELEMETRY LOG (Home Page)
       ====================================================================== */
    const terminalLog = document.getElementById('hero-terminal-log');
    if (terminalLog) {
        const entries = [
            '<span class="hl">[N8N-ENGINE]</span> Scraped ICP + Intent synced to CRM &rarr; <span class="ok">Auto-Enriched</span>',
            '<span class="hl">[OUTBOUND]</span> LinkedIn + Email cadence active &rarr; <span class="ok">Demo Booked</span>',
            '<span class="hl">[MAIL-SHIELD]</span> Isolated domain &amp; DMARC verified &rarr; <span class="ok">Inbox Placed</span>',
            '<span class="hl">[AI-FLOW]</span> Cross-platform trigger fired &rarr; <span class="ok">24/7 Autonomous</span>'
        ];
        let idx = 0;
        setInterval(() => {
            idx = (idx + 1) % entries.length;
            terminalLog.innerHTML = entries[idx];
        }, 3000);
    }

    /* ======================================================================
       6. INTERACTIVE ENGINE CONSOLE TABS (Solutions Page)
       ====================================================================== */
    const engineTitle = document.getElementById('engine-title');
    if (engineTitle) {
        const ENGINE_DATA = {
            bd: {
                title: 'Full-Stack ICP Lead Generation Engine',
                desc: 'We architect a complete outbound setup built around your exact Ideal Customer Profile—combining targeted scraping, real-time intent signals, cold email, and LinkedIn outreach into one cohesive pipeline.',
                checks: [
                    'Custom ICP mapping with automated web scraping & enrichment',
                    'Intent-based triggers to reach prospects actively in-market',
                    'Coordinated LinkedIn outreach + cold email outbound setup'
                ],
                nodes: [
                    { icon: 'fa-crosshairs', label: 'ICP Model' },
                    { icon: 'fa-spider', label: 'Scrape + Intent' },
                    { icon: 'fa-share-nodes', label: 'LinkedIn + Mail' },
                    { icon: 'fa-calendar-check', label: 'Booked SQLs' }
                ],
                stats: [
                    { val: 'ICP-FIT', label: 'Precision Lists' },
                    { val: 'OMNI', label: 'Email + LinkedIn' },
                    { val: '100%', label: 'Done-For-You' }
                ]
            },
            ai: {
                title: 'Autonomous n8n & AI Automation Engine',
                desc: 'Built on n8n and intelligent AI agents to create a self-running revenue engine—cross-connecting data between scrapers, enrichment APIs, outreach tools, calendars, and your CRM automatically.',
                checks: [
                    'Custom n8n workflows that run autonomously 24/7',
                    'Cross-system data sync connecting scrapers, AI & CRM',
                    'AI lead scoring, reply triage, and instant calendar routing'
                ],
                nodes: [
                    { icon: 'fa-bolt', label: 'Trigger' },
                    { icon: 'fa-diagram-project', label: 'n8n Router' },
                    { icon: 'fa-brain', label: 'AI Enrich' },
                    { icon: 'fa-database', label: 'CRM Sync' }
                ],
                stats: [
                    { val: 'n8n', label: 'Self-Running Core' },
                    { val: '24/7', label: 'Zero Manual Work' },
                    { val: 'SYNC', label: 'Cross-Data Flow' }
                ]
            },
            email: {
                title: 'Isolated Cold Email Infrastructure (Managed End-to-End)',
                desc: 'We handle everything from separate lookalike domains and multi-provider DNS alignment to gradual warm-up, micro-segmented personalization, and proactive domain rotation—protecting your main brand.',
                checks: [
                    'Separate, replaceable domains & isolated workspace tenants',
                    'Full SPF, DKIM, DMARC alignment & gradual warm-up ramps',
                    'Daily health monitoring & clean domain retirement when needed'
                ],
                nodes: [
                    { icon: 'fa-shield-halved', label: 'Isolated Infra' },
                    { icon: 'fa-fire-flame-curved', label: 'Gradual Warmup' },
                    { icon: 'fa-paper-plane', label: 'Micro-Segment' },
                    { icon: 'fa-rotate', label: 'Auto-Protect' }
                ],
                stats: [
                    { val: 'ZERO', label: 'Main Domain Risk' },
                    { val: 'FULL', label: 'DNS Alignment' },
                    { val: '24/7', label: 'Inbox Monitoring' }
                ]
            }
        };

        const engineDesc = document.getElementById('engine-desc');
        const engineList = document.getElementById('engine-checklist');
        const engineFlow = document.getElementById('engine-flow');
        const engineStats = document.getElementById('engine-stats');

        function renderEngine(key) {
            const d = ENGINE_DATA[key];
            if (!d) return;
            engineTitle.textContent = d.title;
            engineDesc.textContent = d.desc;
            engineList.innerHTML = d.checks.map((c) => `<li><i class="fas fa-check-circle"></i><span>${c}</span></li>`).join('');
            engineFlow.innerHTML = d.nodes.map((n, i) => `
                <div class="pipe-node"><i class="fas ${n.icon}"></i><span>${n.label}</span></div>
                ${i < d.nodes.length - 1 ? '<div class="pipe-connector"></div>' : ''}
            `).join('');
            engineStats.innerHTML = d.stats.map((s) => `<div class="engine-stat"><strong>${s.val}</strong><span>${s.label}</span></div>`).join('');
        }

        document.querySelectorAll('.engine-tab').forEach((tab) => {
            tab.addEventListener('click', () => {
                document.querySelectorAll('.engine-tab').forEach((t) => t.classList.remove('active'));
                tab.classList.add('active');
                renderEngine(tab.dataset.engine);
            });
        });
        renderEngine('bd');
    }

    /* ======================================================================
       7. CONTACT FORM HANDLER (Contact Page)
       ====================================================================== */
    const contactForm = document.getElementById('xarwis-contact-form');
    if (contactForm) {
        const params = new URLSearchParams(window.location.search);
        const planParam = params.get('plan');
        const selectEl = document.getElementById('modal-service');
        if (planParam && selectEl) {
            Array.from(selectEl.options).forEach((opt) => {
                if (opt.value.toLowerCase().includes(planParam.toLowerCase())) {
                    selectEl.value = opt.value;
                }
            });
        }

        contactForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const name = document.getElementById('contact-name')?.value.trim();
            const email = document.getElementById('contact-email')?.value.trim();
            const company = document.getElementById('contact-company')?.value.trim();
            const service = selectEl?.value || 'Growth Solutions';

            contactForm.style.display = 'none';
            const successBox = document.getElementById('form-success');
            const detailEl = document.getElementById('form-success-detail');
            if (successBox) successBox.classList.add('active');
            if (detailEl) {
                detailEl.textContent = `Request logged for ${name || 'your team'}${company ? ` (${company})` : ''} — ${service}. Our New York team will follow up at ${email} or via info@Xarwis.com.`;
            }
        });
    }
    /* ======================================================================
       8. INTERACTIVE FAQ ACCORDION (Pricing Page)
       ====================================================================== */
    document.querySelectorAll('.faq-question').forEach((btn) => {
        btn.addEventListener('click', () => {
            const item = btn.closest('.faq-item');
            if (!item) return;
            const wasOpen = item.classList.contains('open');
            document.querySelectorAll('.faq-item').forEach((el) => el.classList.remove('open'));
            if (!wasOpen) item.classList.add('open');
        });
    });
})();
