/**
 * XARWIS // MULTI-PAGE INTERACTIVITY, DELAYED CTA & LEAD RELAY CONTROLLER
 */

(function () {
    'use strict';

    /**
     * Paste your deployed Cloudflare Worker URL here once set up
     * (see SETUP_PRIVATE_GITHUB_LEADS.md) to save form submissions directly
     * into a private GitHub repository folder that only you can view.
     */
    const LEAD_RELAY_ENDPOINT = 'https://xarwis-enquiries.sabzarahmaddar50.workers.dev';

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
        let ringRaf = 0;

        function followRing() {
            rx += (tx - rx) * 0.28;
            ry += (ty - ry) * 0.28;
            ring.style.transform = `translate3d(${rx}px, ${ry}px, 0) translate(-50%, -50%)`;
            if (Math.abs(tx - rx) > 0.35 || Math.abs(ty - ry) > 0.35) {
                ringRaf = requestAnimationFrame(followRing);
            } else {
                ring.style.transform = `translate3d(${tx}px, ${ty}px, 0) translate(-50%, -50%)`;
                ringRaf = 0;
            }
        }

        window.addEventListener('pointermove', (e) => {
            tx = e.clientX;
            ty = e.clientY;
            dot.style.transform = `translate3d(${tx}px, ${ty}px, 0) translate(-50%, -50%)`;
            if (!ringRaf) ringRaf = requestAnimationFrame(followRing);
        }, { passive: true });

        window.addEventListener('pointerdown', () => document.body.classList.add('cursor-down'));
        window.addEventListener('pointerup', () => document.body.classList.remove('cursor-down'));

        const hoverSel = 'a, button, .holo-card, .hud-mode-btn, .faq-question, input, select, textarea';
        document.addEventListener('mouseover', (e) => {
            if (e.target.closest(hoverSel)) document.body.classList.add('cursor-hover');
        });
        document.addEventListener('mouseout', (e) => {
            if (e.target.closest(hoverSel)) document.body.classList.remove('cursor-hover');
        });
    }

    /* ======================================================================
       2. LIGHTWEIGHT HOLOGRAPHIC CARD SPOTLIGHT (Zero Layout Thrash)
       ====================================================================== */
    if (isFinePointer) {
        document.querySelectorAll('.holo-card').forEach((card) => {
            let pending = false;
            let cx = 0;
            let cy = 0;
            card.addEventListener('pointermove', (e) => {
                const r = card.getBoundingClientRect();
                cx = e.clientX - r.left;
                cy = e.clientY - r.top;
                if (!pending) {
                    pending = true;
                    requestAnimationFrame(() => {
                        card.style.setProperty('--card-x', `${cx}px`);
                        card.style.setProperty('--card-y', `${cy}px`);
                        pending = false;
                    });
                }
            }, { passive: true });
        });
    }

    /* ======================================================================
       3. TEXT SCRAMBLE & KPI COUNTERS
       ====================================================================== */
    const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%';
    document.querySelectorAll('[data-scramble]').forEach((el) => {
        const target = el.textContent.trim();
        const start = performance.now();
        const dur = 600;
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
        const dur = 1000;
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
       5. DELAYED SERVICE INQUIRY PROMPT (Displays after a few seconds)
       ====================================================================== */
    const isContactPage = window.location.pathname.toLowerCase().includes('contact');
    const rootPrefix = window.location.pathname.includes('/blog/') ? '../' : '';
    if (!isContactPage && sessionStorage.getItem('xarwis_prompt_dismissed') !== '1') {
        const toast = document.createElement('aside');
        toast.className = 'lead-prompt-toast';
        toast.setAttribute('aria-label', 'Service Inquiry Prompt');
        toast.innerHTML = `
            <div class="lead-prompt-head">
                <span class="lead-prompt-badge"><span class="live-dot"></span><span>QUICK CONNECT</span></span>
                <button type="button" class="lead-prompt-close" aria-label="Dismiss"><i class="fas fa-times"></i></button>
            </div>
            <p>Interested in any of these services? Click below to fill out our quick contact form.</p>
            <a href="${rootPrefix}contact.html" class="lead-prompt-link">
                <span>Fill Contact Form</span>
                <i class="fas fa-arrow-right"></i>
            </a>
        `;
        document.body.appendChild(toast);

        toast.querySelector('.lead-prompt-close').addEventListener('click', () => {
            toast.classList.remove('visible');
            sessionStorage.setItem('xarwis_prompt_dismissed', '1');
        });

        setTimeout(() => {
            toast.classList.add('visible');
        }, 4500);
    }

    /* ======================================================================
       6. CONTACT FORM SUBMISSION (Private GitHub Relay + Mailto Fallback)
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

        contactForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const submitBtn = contactForm.querySelector('button[type="submit"]');
            const statusEl = document.getElementById('form-status-msg');
            const name = document.getElementById('contact-name')?.value.trim() || '';
            const email = document.getElementById('contact-email')?.value.trim() || '';
            const company = document.getElementById('contact-company')?.value.trim() || '';
            const service = selectEl?.value.trim() || '';
            const notes = document.getElementById('contact-notes')?.value.trim() || '';

            if (!name || !email || !email.includes('@') || !company || !service || !notes) {
                if (statusEl) {
                    statusEl.style.color = '#f87171';
                    statusEl.textContent = 'Please fill out all required fields before submitting.';
                }
                return;
            }
            if (statusEl) statusEl.style.color = '';

            const payload = {
                name,
                email,
                company,
                service,
                notes,
                hp: document.getElementById('contact-hp')?.value || '',
                submittedAt: new Date().toISOString(),
                source: window.location.href
            };

            const mailSubject = encodeURIComponent(`[Xarwis Inquiry] ${service} — ${company || name}`);
            const mailBody = encodeURIComponent(
                `Name: ${name}\nWork Email: ${email}\nCompany: ${company || 'N/A'}\nService: ${service}\nDetails: ${notes || 'N/A'}`
            );
            const mailtoUrl = `mailto:info@Xarwis.com?subject=${mailSubject}&body=${mailBody}`;

            if (LEAD_RELAY_ENDPOINT) {
                try {
                    if (submitBtn) submitBtn.disabled = true;
                    if (statusEl) statusEl.textContent = 'Sending your enquiry, please wait...';

                    const res = await fetch(LEAD_RELAY_ENDPOINT, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(payload)
                    });

                    if (!res.ok) throw new Error(`HTTP ${res.status}`);

                    contactForm.style.display = 'none';
                    const successBox = document.getElementById('form-success');
                    successBox?.classList.add('active');
                    const headingEl = successBox?.querySelector('h3');
                    if (headingEl) headingEl.textContent = 'Enquiry Sent';
                    const mailLink = document.getElementById('form-direct-mail');
                    if (mailLink) {
                        mailLink.setAttribute('href', mailtoUrl);
                        mailLink.className = 'btn-cyber-outline';
                        mailLink.innerHTML = '<i class="fas fa-envelope"></i><span>Email info@Xarwis.com Directly</span>';
                    }
                    const detailEl = document.getElementById('form-success-detail');
                    if (detailEl) {
                        detailEl.textContent = `Thank you, ${name}${company ? ` (${company})` : ''}. Your inquiry for ${service} has been sent to our team—our team will follow up at ${email}.`;
                    }
                    return;
                } catch (err) {
                    if (statusEl) {
                        statusEl.textContent = 'Unable to send automatically right now — please use the direct email option below.';
                    }
                } finally {
                    if (submitBtn) submitBtn.disabled = false;
                }
            }

            // Fallback when direct submission is unavailable
            contactForm.style.display = 'none';
            document.getElementById('form-success')?.classList.add('active');
            const detailEl = document.getElementById('form-success-detail');
            const mailLink = document.getElementById('form-direct-mail');
            if (mailLink) mailLink.setAttribute('href', mailtoUrl);
            if (detailEl) {
                detailEl.textContent = `Thank you, ${name}${company ? ` (${company})` : ''}. Your inquiry for ${service} is ready — click below to send it directly to info@Xarwis.com.`;
            }
        });
    }

    /* ======================================================================
       7. INTERACTIVE FAQ ACCORDION (Pricing Page)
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
    /* ======================================================================
       8. BLOG DIRECTORY & ARTICLE READER (blog.html + posts/posts.json)
       ====================================================================== */
    const blogFeed = document.getElementById('blog-feed');
    if (blogFeed) {
        const filterBar = document.getElementById('blog-filter-bar');
        const params = new URLSearchParams(window.location.search);
        const activeSlug = params.get('post');
        let allPosts = [];

        function makeEl(tag, className, text) {
            const el = document.createElement(tag);
            if (className) el.className = className;
            if (text !== undefined) el.textContent = text;
            return el;
        }

        function renderPostList(category) {
            blogFeed.innerHTML = '';
            const items = category === 'All'
                ? allPosts
                : allPosts.filter((p) => p.category === category);

            if (!items.length) {
                const empty = makeEl('div', 'holo-card linear-block');
                empty.appendChild(makeEl('p', '', 'No articles published in this category yet.'));
                blogFeed.appendChild(empty);
                return;
            }

            items.forEach((post, index) => {
                const card = makeEl('a', 'holo-card expand-card');
                card.href = `blog/${encodeURIComponent(post.slug)}.html`;

                const meta = makeEl('div', 'blog-meta-row');
                meta.appendChild(makeEl('span', 'blog-tag', post.category));
                meta.appendChild(makeEl('span', '', post.date));
                meta.appendChild(makeEl('span', '', post.readTime || '4 min read'));

                const title = makeEl('h3', '', `${String(index + 1).padStart(2, '0')} // ${post.title}`);
                title.style.marginTop = '0.65rem';

                const summary = makeEl('p', '', post.summary);

                const ctaRow = makeEl('div', 'expand-cta-row');
                ctaRow.appendChild(makeEl('span', '', 'READ FULL ARTICLE'));
                const icon = makeEl('i', 'fas fa-arrow-right');
                ctaRow.appendChild(icon);

                card.appendChild(meta);
                card.appendChild(title);
                card.appendChild(summary);
                card.appendChild(ctaRow);
                blogFeed.appendChild(card);
            });
        }

        function renderSinglePost(post) {
            if (filterBar) filterBar.style.display = 'none';
            blogFeed.innerHTML = '';

            const backWrap = makeEl('div', 'breadcrumb-trail');
            const backLink = makeEl('a', '', '← Back to All Articles');
            backLink.href = 'blog.html';
            backWrap.appendChild(backLink);
            blogFeed.appendChild(backWrap);

            const article = makeEl('article', 'holo-card linear-block');
            const meta = makeEl('div', 'blog-meta-row');
            meta.appendChild(makeEl('span', 'blog-tag', post.category));
            meta.appendChild(makeEl('span', '', post.date));
            meta.appendChild(makeEl('span', '', post.readTime || '4 min read'));
            article.appendChild(meta);

            const h2 = makeEl('h2', '', post.title);
            h2.style.fontSize = 'clamp(1.6rem, 3vw, 2.2rem)';
            article.appendChild(h2);

            const lead = makeEl('p', '', post.summary);
            lead.style.color = '#e2e8f0';
            article.appendChild(lead);

            const body = makeEl('div', 'blog-article-body');
            (post.sections || []).forEach((sec) => {
                if (sec.heading) body.appendChild(makeEl('h2', '', sec.heading));
                (sec.paragraphs || []).forEach((pText) => {
                    body.appendChild(makeEl('p', '', pText));
                });
                if (sec.bullets && sec.bullets.length) {
                    const ul = document.createElement('ul');
                    sec.bullets.forEach((bText) => {
                        const li = document.createElement('li');
                        const check = makeEl('i', 'fas fa-check-circle');
                        li.appendChild(check);
                        li.appendChild(makeEl('span', '', bText));
                        ul.appendChild(li);
                    });
                    body.appendChild(ul);
                }
                if (sec.table && sec.table.headers && sec.table.rows) {
                    const wrap = makeEl('div', 'data-table-wrap');
                    const table = makeEl('table', 'cyber-table');
                    const thead = document.createElement('thead');
                    const headTr = document.createElement('tr');
                    sec.table.headers.forEach((hText) => {
                        headTr.appendChild(makeEl('th', '', hText));
                    });
                    thead.appendChild(headTr);
                    table.appendChild(thead);

                    const tbody = document.createElement('tbody');
                    sec.table.rows.forEach((row) => {
                        const tr = document.createElement('tr');
                        row.forEach((cell) => {
                            tr.appendChild(makeEl('td', '', cell));
                        });
                        tbody.appendChild(tr);
                    });
                    table.appendChild(tbody);
                    wrap.appendChild(table);
                    body.appendChild(wrap);
                }
                if (sec.code) {
                    body.appendChild(makeEl('pre', 'code-blueprint', sec.code));
                }
                if (sec.callout) {
                    body.appendChild(makeEl('div', 'insight-callout', sec.callout));
                }
            });
            article.appendChild(body);

            const ctaRow = makeEl('div', 'cta-row');
            const contactBtn = makeEl('a', 'btn-cyber');
            contactBtn.href = 'contact.html';
            contactBtn.textContent = 'Discuss This With Xarwis →';
            const allBtn = makeEl('a', 'btn-cyber-outline');
            allBtn.href = 'blog.html';
            allBtn.textContent = 'All Blog Posts';
            ctaRow.appendChild(contactBtn);
            ctaRow.appendChild(allBtn);
            article.appendChild(ctaRow);

            blogFeed.appendChild(article);
            document.title = `${post.title} | Xarwis Blog`;
        }

        fetch('posts/posts.json?v=10')
            .then((r) => {
                if (!r.ok) throw new Error(`HTTP ${r.status}`);
                return r.json();
            })
            .then((posts) => {
                allPosts = Array.isArray(posts)
                    ? posts.slice().sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))
                    : [];

                if (activeSlug) {
                    const match = allPosts.find((p) => p.slug === activeSlug);
                    if (match) {
                        renderSinglePost(match);
                        return;
                    }
                }
                renderPostList('All');
            })
            .catch(() => {
                blogFeed.innerHTML = '';
                const errCard = makeEl('div', 'holo-card linear-block');
                errCard.appendChild(makeEl('p', '', 'Unable to load articles right now. Make sure you are viewing via http:// or https:// (e.g. GitHub Pages or localhost).'));
                blogFeed.appendChild(errCard);
            });

        if (filterBar) {
            filterBar.querySelectorAll('.blog-filter-btn').forEach((btn) => {
                btn.addEventListener('click', () => {
                    filterBar.querySelectorAll('.blog-filter-btn').forEach((b) => b.classList.remove('active'));
                    btn.classList.add('active');
                    renderPostList(btn.dataset.category || 'All');
                });
            });
        }
    }
})();
