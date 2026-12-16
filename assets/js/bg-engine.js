/**
 * XARWIS // ULTRA-LIGHTWEIGHT CURSOR-REACTIVE BACKGROUND ENGINE
 * Engineered for silent laptop thermals & zero lag:
 * - DPR=1 canvas scaling (4x fewer pixels on HiDPI screens)
 * - 30 FPS smart frame limiter + automatic pause when tab is hidden
 * - Pre-rendered cursor aura sprite (zero per-frame gradient allocation)
 * - Zero DOM/CSS-variable mutations inside the render loop
 */

(function () {
    'use strict';

    const canvas = document.getElementById('bg-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const coordEl = document.getElementById('hud-coords-readout');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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
        pointerActive: false,
        rafId: 0
    };

    const PALETTE = [
        '0, 240, 255',
        '56, 189, 248',
        '139, 92, 246',
        '217, 70, 239'
    ];

    // Pre-render the radial cursor glow once onto a small offscreen canvas
    const auraSize = 440;
    const auraHalf = auraSize * 0.5;
    const auraSprite = document.createElement('canvas');
    auraSprite.width = auraSize;
    auraSprite.height = auraSize;
    const auraCtx = auraSprite.getContext('2d');
    if (auraCtx) {
        const g = auraCtx.createRadialGradient(auraHalf, auraHalf, 0, auraHalf, auraHalf, auraHalf);
        g.addColorStop(0, 'rgba(0, 240, 255, 0.11)');
        g.addColorStop(0.45, 'rgba(139, 92, 246, 0.05)');
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        auraCtx.fillStyle = g;
        auraCtx.fillRect(0, 0, auraSize, auraSize);
    }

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
            shockwaves.push({ x: state.w * 0.5, y: state.h * 0.5, r: 8, a: 0.75 });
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
        shockwaves.push({ x: e.clientX, y: e.clientY, r: 6, a: 0.75 });
    }, { passive: true });

    function resize() {
        state.w = window.innerWidth;
        state.h = window.innerHeight;
        // Render at native 1x resolution so HiDPI laptops don't render 4x pixels
        canvas.width = state.w;
        canvas.height = state.h;

        const count = Math.min(36, Math.max(20, Math.floor((state.w * state.h) / 42000)));
        particles = Array.from({ length: count }, () => ({
            x: Math.random() * state.w,
            y: Math.random() * state.h,
            vx: (Math.random() - 0.5) * 0.55,
            vy: (Math.random() - 0.5) * 0.55,
            bvx: (Math.random() - 0.5) * 0.45,
            bvy: (Math.random() - 0.5) * 0.45,
            size: 1.5 + Math.random() * 1.6,
            rgb: PALETTE[Math.floor(Math.random() * PALETTE.length)]
        }));
    }

    function drawWaveRibbons() {
        const { w, h, smoothX, smoothY, time } = state;
        const nx = smoothX / Math.max(1, w);
        const ny = smoothY / Math.max(1, h);
        const speedBoost = Math.min(1.2, Math.hypot(state.velX, state.velY) * 0.035);
        const colors = [
            'rgba(0, 240, 255, 0.13)',
            'rgba(139, 92, 246, 0.11)',
            'rgba(217, 70, 239, 0.08)'
        ];

        ctx.lineWidth = 1.4;
        for (let band = 0; band < 3; band++) {
            const baseY = h * (0.28 + band * 0.22);
            const amp = 24 + band * 12 + speedBoost * 18;
            const freq = 0.0045 + band * 0.0014;
            const phase = time * (0.85 + band * 0.3) + nx * 2.0;

            ctx.beginPath();
            const step = 68;
            for (let x = 0; x <= w + step; x += step) {
                const distToCursor = Math.abs(x - smoothX);
                const cursorPull = distToCursor < 420
                    ? Math.exp(-distToCursor * 0.0045) * (smoothY - baseY) * 0.26 * (0.6 + ny * 0.4)
                    : 0;
                const y = baseY + Math.sin(x * freq + phase) * amp + cursorPull;
                if (x === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }
            ctx.strokeStyle = colors[band];
            ctx.stroke();
        }
    }

    const FRAME_INTERVAL = 33; // ~30 FPS cap for cool laptop thermals + smooth feel
    let lastDraw = performance.now();

    function tick(now) {
        if (document.hidden) {
            state.rafId = 0;
            return;
        }
        state.rafId = requestAnimationFrame(tick);

        const delta = now - lastDraw;
        if (delta < FRAME_INTERVAL) return;
        lastDraw = now - (delta % FRAME_INTERVAL);
        state.time += Math.min(0.06, delta * 0.001);

        const { w, h } = state;
        if (!state.pointerActive) {
            state.mouseX = w * (0.5 + Math.cos(state.time * 0.4) * 0.16);
            state.mouseY = h * (0.42 + Math.sin(state.time * 0.5) * 0.1);
        }

        const prevX = state.smoothX;
        const prevY = state.smoothY;
        state.smoothX += (state.mouseX - state.smoothX) * 0.22;
        state.smoothY += (state.mouseY - state.smoothY) * 0.22;
        state.velX = state.smoothX - prevX;
        state.velY = state.smoothY - prevY;

        ctx.clearRect(0, 0, w, h);

        // Draw pre-rendered cursor spotlight sprite
        ctx.drawImage(auraSprite, state.smoothX - auraHalf, state.smoothY - auraHalf);

        // Draw cursor-reactive wave ribbons
        drawWaveRibbons();

        const cx = state.smoothX;
        const cy = state.smoothY;
        const linkSq = 145 * 145;
        const cursorSq = 215 * 215;

        for (let i = 0; i < particles.length; i++) {
            const p = particles[i];
            const dx = cx - p.x;
            const dy = cy - p.y;
            const dSq = dx * dx + dy * dy;

            if (dSq < 62500 && dSq > 4) {
                const dist = Math.sqrt(dSq);
                const force = 1 - dist / 250;
                if (state.mode === 'attract') {
                    if (dist > 64) {
                        p.vx += (dx / dist) * force * 0.24;
                        p.vy += (dy / dist) * force * 0.24;
                    } else {
                        p.vx += (-dy / dist) * 0.3;
                        p.vy += (dx / dist) * 0.3;
                    }
                    p.vx += state.velX * force * 0.02;
                    p.vy += state.velY * force * 0.02;
                } else if (state.mode === 'vortex') {
                    p.vx += (-dy / dist) * force * 0.82;
                    p.vy += (dx / dist) * force * 0.82;
                } else {
                    p.vx -= (dx / dist) * force * 0.78;
                    p.vy -= (dy / dist) * force * 0.78;
                }
            }

            for (let s = 0; s < shockwaves.length; s++) {
                const sw = shockwaves[s];
                const sdx = p.x - sw.x;
                const sdy = p.y - sw.y;
                const sdist = Math.hypot(sdx, sdy);
                if (Math.abs(sdist - sw.r) < 32 && sdist > 1) {
                    p.vx += (sdx / sdist) * 1.4;
                    p.vy += (sdy / sdist) * 1.4;
                }
            }

            p.vx = p.vx * 0.94 + p.bvx * 0.06;
            p.vy = p.vy * 0.94 + p.bvy * 0.06;
            p.x += p.vx * 1.5;
            p.y += p.vy * 1.5;

            if (p.x < -20) p.x = w + 20;
            else if (p.x > w + 20) p.x = -20;
            if (p.y < -20) p.y = h + 20;
            else if (p.y > h + 20) p.y = -20;
        }

        ctx.lineWidth = 0.9;
        for (let i = 0; i < particles.length; i++) {
            const a = particles[i];
            const cdx = cx - a.x;
            const cdy = cy - a.y;
            const cdSq = cdx * cdx + cdy * cdy;

            if (cdSq < cursorSq) {
                const alpha = (1 - Math.sqrt(cdSq) / 215) * 0.48;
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
                    const alpha = (1 - Math.sqrt(dSq) / 145) * 0.24;
                    ctx.strokeStyle = `rgba(56, 189, 248, ${alpha.toFixed(2)})`;
                    ctx.beginPath();
                    ctx.moveTo(a.x, a.y);
                    ctx.lineTo(b.x, b.y);
                    ctx.stroke();
                }
            }
        }

        for (let i = 0; i < particles.length; i++) {
            const p = particles[i];
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(${p.rgb}, 0.8)`;
            ctx.fill();
        }

        for (let i = shockwaves.length - 1; i >= 0; i--) {
            const sw = shockwaves[i];
            sw.r += 14;
            sw.a *= 0.88;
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
    }

    function startLoop() {
        if (reducedMotion || state.rafId) return;
        lastDraw = performance.now();
        state.rafId = requestAnimationFrame(tick);
    }

    document.addEventListener('visibilitychange', () => {
        if (!document.hidden) startLoop();
    });

    resize();
    window.addEventListener('resize', resize);
    startLoop();
})();
