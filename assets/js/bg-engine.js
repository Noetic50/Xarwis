/**
 * XARWIS // LIGHTWEIGHT 60FPS CURSOR-REACTIVE BACKGROUND ENGINE
 * Single-Canvas Architecture:
 * - Cursor-reactive flowing cybernetic wave ribbons
 * - Smooth cursor energy aura & grid spotlight sync
 * - Interactive neural mesh with ATTRACT / VORTEX / WARP physics + click shockwaves
 */

(function () {
    'use strict';

    const canvas = document.getElementById('bg-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const root = document.documentElement;
    const coordEl = document.getElementById('hud-coords-readout');

    const state = {
        w: window.innerWidth,
        h: window.innerHeight,
        mouseX: window.innerWidth * 0.5,
        mouseY: window.innerHeight * 0.4,
        smoothX: window.innerWidth * 0.5,
        smoothY: window.innerHeight * 0.4,
        velX: 0,
        velY: 0,
        mode: localStorage.getItem('xarwis_bg_mode') || 'attract',
        time: 0,
        pointerActive: false
    };

    const PALETTE = [
        '0, 240, 255',    // Electric Cyan
        '56, 189, 248',   // Sky Cyan
        '139, 92, 246',   // Plasma Violet
        '217, 70, 239'    // Cyber Magenta
    ];

    let particles = [];
    let shockwaves = [];

    function syncModeButtons() {
        document.querySelectorAll('.hud-mode-btn').forEach((btn) => {
            btn.classList.toggle('active', btn.dataset.fieldMode === state.mode);
        });
    }
    syncModeButtons();

    document.querySelectorAll('.hud-mode-btn').forEach((btn) => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const m = btn.dataset.fieldMode;
            if (!m) return;
            state.mode = m;
            localStorage.setItem('xarwis_bg_mode', m);
            syncModeButtons();
            shockwaves.push({ x: state.w * 0.5, y: state.h * 0.5, r: 8, a: 0.8 });
        });
    });

    window.addEventListener('pointermove', (e) => {
        state.pointerActive = true;
        state.mouseX = e.clientX;
        state.mouseY = e.clientY;
        if (coordEl) {
            coordEl.textContent = `X:${String(Math.round(e.clientX)).padStart(4, '0')} Y:${String(Math.round(e.clientY)).padStart(4, '0')}`;
        }
    }, { passive: true });

    window.addEventListener('pointerdown', (e) => {
        shockwaves.push({ x: e.clientX, y: e.clientY, r: 6, a: 0.85 });
    }, { passive: true });

    function resize() {
        state.w = window.innerWidth;
        state.h = window.innerHeight;
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        canvas.width = Math.floor(state.w * dpr);
        canvas.height = Math.floor(state.h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const count = Math.min(68, Math.max(32, Math.floor((state.w * state.h) / 24000)));
        particles = Array.from({ length: count }, () => ({
            x: Math.random() * state.w,
            y: Math.random() * state.h,
            vx: (Math.random() - 0.5) * 0.55,
            vy: (Math.random() - 0.5) * 0.55,
            bvx: (Math.random() - 0.5) * 0.45,
            bvy: (Math.random() - 0.5) * 0.45,
            size: 1.4 + Math.random() * 1.8,
            rgb: PALETTE[Math.floor(Math.random() * PALETTE.length)]
        }));
    }

    function drawWaveRibbons() {
        const { w, h, smoothX, smoothY, time } = state;
        const nx = smoothX / Math.max(1, w);
        const ny = smoothY / Math.max(1, h);
        const speedBoost = Math.min(1.5, Math.hypot(state.velX, state.velY) * 0.04);

        for (let band = 0; band < 3; band++) {
            const baseY = h * (0.28 + band * 0.22);
            const amp = 26 + band * 14 + speedBoost * 22;
            const freq = 0.0045 + band * 0.0014;
            const phase = time * (0.9 + band * 0.35) + nx * 2.2;

            ctx.beginPath();
            const step = 36;
            for (let x = 0; x <= w + step; x += step) {
                const distToCursor = Math.abs(x - smoothX);
                const cursorPull = Math.exp(-distToCursor * 0.0038) * (smoothY - baseY) * 0.28;
                const y = baseY + Math.sin(x * freq + phase) * amp + cursorPull * (0.6 + ny * 0.4);
                if (x === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }

            ctx.strokeStyle = band === 0
                ? 'rgba(0, 240, 255, 0.14)'
                : band === 1
                    ? 'rgba(139, 92, 246, 0.13)'
                    : 'rgba(217, 70, 239, 0.10)';
            ctx.lineWidth = 1.5;
            ctx.stroke();
        }
    }

    let last = performance.now();
    function tick(now) {
        const dtMs = Math.min(40, now - last);
        last = now;
        state.time += dtMs * 0.001;

        const { w, h } = state;
        if (!state.pointerActive) {
            state.mouseX = w * (0.5 + Math.cos(state.time * 0.4) * 0.18);
            state.mouseY = h * (0.42 + Math.sin(state.time * 0.5) * 0.12);
        }

        const prevX = state.smoothX;
        const prevY = state.smoothY;
        state.smoothX += (state.mouseX - state.smoothX) * 0.16;
        state.smoothY += (state.mouseY - state.smoothY) * 0.16;
        state.velX = state.smoothX - prevX;
        state.velY = state.smoothY - prevY;

        root.style.setProperty('--cursor-x', `${state.smoothX.toFixed(1)}px`);
        root.style.setProperty('--cursor-y', `${state.smoothY.toFixed(1)}px`);

        ctx.clearRect(0, 0, w, h);

        // Cursor spotlight aura
        const aura = ctx.createRadialGradient(state.smoothX, state.smoothY, 0, state.smoothX, state.smoothY, 260);
        aura.addColorStop(0, 'rgba(0, 240, 255, 0.11)');
        aura.addColorStop(0.45, 'rgba(139, 92, 246, 0.05)');
        aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = aura;
        ctx.fillRect(state.smoothX - 260, state.smoothY - 260, 520, 520);

        // Flowing cursor-reactive wave ribbons
        drawWaveRibbons();

        const cx = state.smoothX;
        const cy = state.smoothY;
        const linkSq = 135 * 135;
        const cursorSq = 210 * 210;

        // Update particles
        for (let i = 0; i < particles.length; i++) {
            const p = particles[i];
            const dx = cx - p.x;
            const dy = cy - p.y;
            const dSq = dx * dx + dy * dy;

            if (dSq < 250 * 250 && dSq > 4) {
                const dist = Math.sqrt(dSq);
                const force = 1 - dist / 250;
                if (state.mode === 'attract') {
                    if (dist > 64) {
                        p.vx += (dx / dist) * force * 0.16;
                        p.vy += (dy / dist) * force * 0.16;
                    } else {
                        p.vx += (-dy / dist) * 0.24;
                        p.vy += (dx / dist) * 0.24;
                    }
                    p.vx += state.velX * force * 0.015;
                    p.vy += state.velY * force * 0.015;
                } else if (state.mode === 'vortex') {
                    p.vx += (-dy / dist) * force * 0.65;
                    p.vy += (dx / dist) * force * 0.65;
                } else {
                    p.vx -= (dx / dist) * force * 0.6;
                    p.vy -= (dy / dist) * force * 0.6;
                }
            }

            // Shockwaves
            for (let s = 0; s < shockwaves.length; s++) {
                const sw = shockwaves[s];
                const sdx = p.x - sw.x;
                const sdy = p.y - sw.y;
                const sdist = Math.hypot(sdx, sdy);
                if (Math.abs(sdist - sw.r) < 30 && sdist > 1) {
                    p.vx += (sdx / sdist) * 1.2;
                    p.vy += (sdy / sdist) * 1.2;
                }
            }

            p.vx = p.vx * 0.96 + p.bvx * 0.04;
            p.vy = p.vy * 0.96 + p.bvy * 0.04;
            p.x += p.vx;
            p.y += p.vy;

            if (p.x < -20) p.x = w + 20;
            else if (p.x > w + 20) p.x = -20;
            if (p.y < -20) p.y = h + 20;
            else if (p.y > h + 20) p.y = -20;
        }

        // Draw connections
        ctx.lineWidth = 0.85;
        for (let i = 0; i < particles.length; i++) {
            const a = particles[i];
            const cdx = cx - a.x;
            const cdy = cy - a.y;
            const cdSq = cdx * cdx + cdy * cdy;

            if (cdSq < cursorSq) {
                const alpha = (1 - Math.sqrt(cdSq) / 210) * 0.45;
                ctx.strokeStyle = `rgba(0, 240, 255, ${alpha.toFixed(2)})`;
                ctx.beginPath();
                ctx.moveTo(cx, cy);
                ctx.lineTo(a.x, a.y);
                ctx.stroke();
            }

            for (let j = i + 1; j < particles.length; j++) {
                const b = particles[j];
                const dx = a.x - b.x;
                const dy = a.y - b.y;
                const dSq = dx * dx + dy * dy;
                if (dSq < linkSq) {
                    const alpha = (1 - Math.sqrt(dSq) / 135) * 0.22;
                    ctx.strokeStyle = `rgba(56, 189, 248, ${alpha.toFixed(2)})`;
                    ctx.beginPath();
                    ctx.moveTo(a.x, a.y);
                    ctx.lineTo(b.x, b.y);
                    ctx.stroke();
                }
            }
        }

        // Draw nodes
        for (let i = 0; i < particles.length; i++) {
            const p = particles[i];
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(${p.rgb}, 0.78)`;
            ctx.fill();
        }

        // Draw click shockwaves
        for (let i = shockwaves.length - 1; i >= 0; i--) {
            const sw = shockwaves[i];
            sw.r += 10;
            sw.a *= 0.92;
            if (sw.a < 0.03) {
                shockwaves.splice(i, 1);
                continue;
            }
            ctx.beginPath();
            ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(0, 240, 255, ${sw.a.toFixed(2)})`;
            ctx.lineWidth = 1.4;
            ctx.stroke();
        }

        requestAnimationFrame(tick);
    }

    resize();
    window.addEventListener('resize', resize);
    requestAnimationFrame(tick);
})();
