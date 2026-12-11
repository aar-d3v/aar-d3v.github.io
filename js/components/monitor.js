// js/components/monitor.js
// Spatial Pro Display Live Preview Rig, On-Demand Canvas Orbit, & Scroll Isolation

(function initSpatialProDisplay() {
    let crtEnabled = true;
    let previousBodyOverflow = '';
    let vpRafId = null;

    const PROJECT_CONFIGS = {
        sinhra: {
            title: "SINHRA // LUXURY E-COMMERCE",
            url: "sinhra.com",
            engine: "LIVE SITE // SINHRA.COM",
            paneId: "pane-sinhra"
        },
        ahanzo_digital: {
            title: "AHANZO DIGITAL // COMMERCIAL PLATFORMS",
            url: "ahanzo.com",
            engine: "LIVE SITE // AHANZO.COM",
            paneId: "pane-ahanzo"
        },
        clatterbridge_vp: {
            title: "CLATTERBRIDGE VP // 1:1 CLINICAL STAGE",
            url: "ahamedalrashadhi.dev/clatterbridge-vp",
            engine: "GAME DEV // 1:1 SCALE",
            paneId: "pane-clatterbridge"
        },
        last_remnants: {
            title: "LAST REMNANTS : ECHOES OF TIME // 3D WORLD",
            url: "ahamedalrashadhi.dev/last-remnants",
            engine: "GAME DEV // IN-ENGINE GALLERY",
            paneId: "pane-last-remnants"
        },
        untrodden_realms: {
            title: "UNTRODDEN REALMS // 3-REALM EXPLORATION",
            url: "ahamedalrashadhi.dev/untrodden-realms",
            engine: "GAME DEV // IN-ENGINE GALLERY",
            paneId: "pane-untrodden-realms"
        },
        last_remnants_lvl2: {
            title: "LAST REMNANTS // LEVEL 2 FMP",
            url: "ahamedalrashadhi.dev/last-remnants-fmp",
            engine: "GAME DEV // IN-ENGINE GALLERY",
            paneId: "pane-last-remnants-lvl2"
        }
    };

    const overlay = document.getElementById('monitor-modal-overlay');
    const displayChassis = document.getElementById('spatial-pro-display');
    const scrollableArea = document.querySelector('.display-viewport-canvas-area');

    // Interactive 3D Canvas Orbit for Clatterbridge VP (runs ONLY when visible)
    const vpCanvas = document.getElementById('vp-live-canvas');
    const vpCtx = vpCanvas ? vpCanvas.getContext('2d') : null;
    let vpWidth = 0;
    let vpHeight = 0;
    let vpRot = 0;

    function resizeClatterbridgeCanvas() {
        if (!vpCanvas) return;
        const w = vpCanvas.offsetWidth;
        const h = vpCanvas.offsetHeight;
        if (w > 0 && h > 0) {
            vpWidth = vpCanvas.width = w;
            vpHeight = vpCanvas.height = h;
        }
    }

    function startClatterbridgeLoop() {
        if (!vpCanvas || !vpCtx) return;
        stopClatterbridgeLoop();

        requestAnimationFrame(() => {
            resizeClatterbridgeCanvas();

            function draw() {
                const isOpen = overlay && overlay.classList.contains('open');
                const pane = document.getElementById('pane-clatterbridge');
                if (!isOpen || !pane || !pane.classList.contains('active')) {
                    vpRafId = null;
                    return;
                }

                if (vpWidth === 0 || vpHeight === 0) {
                    resizeClatterbridgeCanvas();
                }

                vpCtx.clearRect(0, 0, vpWidth, vpHeight);
                vpRot += 0.007;

                const cx = vpWidth / 2;
                const cy = vpHeight / 2;
                const scale = Math.min(vpWidth / 420, vpHeight / 280);

                vpCtx.save();
                vpCtx.translate(cx, cy);
                vpCtx.scale(scale, scale);

                const cos = Math.cos(vpRot);
                const sin = Math.sin(vpRot);

                const isLight = document.documentElement.dataset.mood === 'light';
                const primaryHex = isLight ? '#D91E4E' : '#FF3366';
                const secondaryHex = isLight ? '#0077AA' : '#00D4FF';

                vpCtx.strokeStyle = isLight ? 'rgba(15, 20, 35, 0.18)' : 'rgba(255, 255, 255, 0.12)';
                vpCtx.lineWidth = 1;
                for (let i = -5; i <= 5; i++) {
                    vpCtx.beginPath();
                    vpCtx.moveTo(i * 30 * cos - 150 * sin, i * 15 + 40);
                    vpCtx.lineTo(i * 30 * cos + 150 * sin, i * 15 + 130);
                    vpCtx.stroke();
                }

                const safeX = 70 * cos;
                const safeY = 20 + 25 * sin;

                vpCtx.fillStyle = isLight ? 'rgba(217, 30, 78, 0.18)' : 'rgba(255, 51, 102, 0.2)';
                vpCtx.strokeStyle = primaryHex;
                vpCtx.lineWidth = 1.5;
                vpCtx.beginPath();
                vpCtx.rect(safeX - 40, safeY - 30, 80, 60);
                vpCtx.fill();
                vpCtx.stroke();

                vpCtx.fillStyle = primaryHex;
                vpCtx.font = '10px JetBrains Mono, monospace';
                vpCtx.fillText('LEAD SAFE [85CM / 110CM]', safeX - 65, safeY - 38);

                vpCtx.strokeStyle = secondaryHex;
                vpCtx.beginPath();
                vpCtx.moveTo(-100, 75);
                vpCtx.lineTo(safeX, safeY);
                vpCtx.stroke();
                vpCtx.fillStyle = secondaryHex;
                vpCtx.fillText('ICVFX TRACKER // ALIGNED', -110, 95);

                vpCtx.restore();
                vpRafId = requestAnimationFrame(draw);
            }
            vpRafId = requestAnimationFrame(draw);
        });
    }

    function stopClatterbridgeLoop() {
        if (vpRafId !== null) {
            cancelAnimationFrame(vpRafId);
            vpRafId = null;
        }
    }

    function openMonitor(projectId = 'sinhra') {
        if (!overlay) return;

        if (typeof window.syncGridIframes === 'function') {
            window.syncGridIframes(false);
        }

        previousBodyOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        overlay.classList.add('open');
        selectChannel(projectId);

        if (typeof gsap !== 'undefined' && displayChassis) {
            gsap.fromTo(displayChassis,
                { y: 30, opacity: 0, scale: 0.98 },
                { y: 0, opacity: 1, scale: 1, duration: 0.32, ease: "power3.out" }
            );
        }
    }

    function closeMonitor() {
        if (!overlay) return;
        overlay.classList.remove('open');
        stopClatterbridgeLoop();
        document.body.style.overflow = previousBodyOverflow;

        // Unload modal iframes on close to prevent background lock collisions
        overlay.querySelectorAll('iframe.live-site-iframe[data-src]').forEach(iframe => {
            iframe.removeAttribute('src');
        });
        if (typeof window.syncGridIframes === 'function') {
            window.syncGridIframes(true);
        }
    }

    function selectChannel(projectId) {
        if (!PROJECT_CONFIGS[projectId]) projectId = 'sinhra';
        const config = PROJECT_CONFIGS[projectId];

        const titleEl = document.getElementById('display-active-title');
        const urlEl = document.querySelector('.url-capsule .url-text');
        const statusEl = document.querySelector('.url-status-pings .live-engine-tag');
        if (titleEl) titleEl.textContent = config.title;
        if (urlEl) urlEl.textContent = config.url;
        if (statusEl) statusEl.textContent = config.engine;

        document.querySelectorAll('.preview-project-pane').forEach(pane => {
            pane.classList.remove('active');
        });
        const targetPane = document.getElementById(config.paneId);
        if (targetPane) {
            targetPane.classList.add('active');
            const iframe = targetPane.querySelector('iframe.live-site-iframe[data-src]');
            if (iframe && !iframe.getAttribute('src')) {
                iframe.setAttribute('src', iframe.getAttribute('data-src'));
            }
        }

        if (scrollableArea) {
            scrollableArea.scrollTop = 0;
        }

        if (projectId === 'clatterbridge_vp' && overlay && overlay.classList.contains('open')) {
            startClatterbridgeLoop();
        } else {
            stopClatterbridgeLoop();
        }
    }

    function initGallery(paneId) {
        const pane = document.getElementById(paneId);
        if (!pane) return;

        const stageImg = pane.querySelector('.remnants-stage-img');
        const counter = pane.querySelector('.remnants-counter');
        const thumbs = Array.from(pane.querySelectorAll('.remnants-thumb-btn'));
        const prevBtn = pane.querySelector('.remnants-prev');
        const nextBtn = pane.querySelector('.remnants-next');
        if (!stageImg || thumbs.length === 0) return;

        let currentIndex = 0;

        function showFrame(idx) {
            currentIndex = ((idx % thumbs.length) + thumbs.length) % thumbs.length;
            const activeThumb = thumbs[currentIndex];
            const src = activeThumb.getAttribute('data-src');
            if (src) stageImg.setAttribute('src', src);
            if (counter) counter.textContent = `FRAME ${String(currentIndex + 1).padStart(2, '0')} / ${String(thumbs.length).padStart(2, '0')}`;
            thumbs.forEach((btn, i) => btn.classList.toggle('active', i === currentIndex));
        }

        thumbs.forEach((btn, i) => btn.addEventListener('click', () => showFrame(i)));
        if (prevBtn) prevBtn.addEventListener('click', () => showFrame(currentIndex - 1));
        if (nextBtn) nextBtn.addEventListener('click', () => showFrame(currentIndex + 1));
    }

    function initSinhraActions() {
        let cartCount = 0;
        const countBadge = document.getElementById('sinhra-cart-badge');

        document.querySelectorAll('.sinhra-add-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                cartCount++;
                if (countBadge) countBadge.textContent = `ARCHIVE (${cartCount})`;
                btn.textContent = "[ ADDED TO ARCHIVE ]";
                btn.style.borderColor = "var(--accent)";
                btn.style.color = "var(--accent)";
                setTimeout(() => {
                    btn.textContent = "[ ADD TO ARCHIVE ]";
                    btn.style.borderColor = "";
                    btn.style.color = "";
                }, 1200);

                if (window.triggerHUDToast) {
                    window.triggerHUDToast("[ SINHRA // ITEM ADDED TO CART ]");
                }
            });
        });
    }

    document.addEventListener("DOMContentLoaded", () => {
        document.querySelectorAll('.mode-btn[data-device]').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.mode-btn[data-device]').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');

                const mode = btn.getAttribute('data-device') || 'desktop';
                if (displayChassis) {
                    displayChassis.classList.remove('view-desktop', 'view-tablet', 'view-mobile');
                    displayChassis.classList.add(`view-${mode}`);
                    setTimeout(resizeClatterbridgeCanvas, 420);
                }
            });
        });

        const crtBtn = document.getElementById('btn-crt-switch');
        const crtScan = document.querySelector('.display-crt-scanline');
        if (crtBtn && crtScan) {
            crtBtn.addEventListener('click', () => {
                crtEnabled = !crtEnabled;
                crtScan.classList.toggle('disabled', !crtEnabled);
                crtBtn.textContent = `CRT: [${crtEnabled ? 'ON' : 'OFF'}]`;
                crtBtn.classList.toggle('active', crtEnabled);
            });
        }

        const closeBtn = document.querySelector('.btn-close-display');
        if (closeBtn) closeBtn.addEventListener('click', closeMonitor);

        if (overlay) {
            overlay.addEventListener('click', (e) => {
                if (e.target === overlay) closeMonitor();
            });
        }

        document.addEventListener('keydown', (e) => {
            if (document.querySelector('.spatial-lightbox.open')) return;
            if (e.key === 'Escape' && overlay && overlay.classList.contains('open')) {
                closeMonitor();
            }
        });

        window.addEventListener('resize', () => {
            if (overlay && overlay.classList.contains('open')) {
                resizeClatterbridgeCanvas();
            }
        });

        if (scrollableArea) {
            scrollableArea.addEventListener('wheel', (e) => {
                e.stopPropagation();
            }, { passive: true });
        }

        initSinhraActions();
        initGallery('pane-last-remnants');
        initGallery('pane-untrodden-realms');
        initGallery('pane-last-remnants-lvl2');

        window.openProjectMonitor = openMonitor;
        window.closeProjectMonitor = closeMonitor;
        window.selectMonitorChannel = selectChannel;
    });
})();
