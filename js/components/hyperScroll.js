// js/components/hyperScroll.js
// Hyper Scroll Engine: Viewport-Responsive 3D Infinite Warp Tunnel,
// Virtual Momentum Physics, Dynamic Velocity FOV, & Autopilot Cruise

(function initHyperScrollModule() {
    let isActive = false;
    let animationFrameId = null;

    const CONFIG = {
        itemCount: 16,
        starCount: 160,
        zGap: 800,
        loopSize: 0,
        camSpeed: 2.5
    };
    CONFIG.loopSize = CONFIG.itemCount * CONFIG.zGap;

    const SPATIAL_KEYWORDS = [
        "GAME DEV",
        "FULL-STACK",
        "SPATIAL",
        "WEB DEV",
        "VIRTUAL PRODUCTION",
        "COMMERCE",
        "1:1 SCALE",
        "REAL-TIME"
    ];

    const state = {
        scroll: 0,
        velocity: 0,
        targetSpeed: 0,
        mouseX: 0,
        mouseY: 0,
        isAutopilot: false
    };

    let world = null;
    let viewport = null;
    let portalHero = null;
    const items = [];

    function computeItemLayout(item) {
        const vw = window.innerWidth;
        const vh = window.innerHeight;

        if (item.type === 'card') {
            if (vw < 768) {
                // Keep cards centered on mobile phones so they never clip off-screen
                item.x = 0;
                item.y = item.side * Math.min(vh * 0.03, 18);
                item.rot = item.side * 1.5;
            } else {
                // Scale corridor width smoothly from tablet up to 4K TV
                item.x = item.side * Math.min(vw * 0.24, 680);
                item.y = Math.sin(item.index) * Math.min(vh * 0.08, 90);
                item.rot = item.side * 4.5;
            }
        } else if (item.type === 'star') {
            const spreadX = Math.max(2400, vw * 1.5);
            const spreadY = Math.max(2000, vh * 1.6);
            item.x = item.normX * spreadX;
            item.y = item.normY * spreadY;
        }
    }

    function buildScene(projects) {
        if (!world) return;
        world.innerHTML = '';
        items.length = 0;

        let projIndex = 0;

        for (let i = 0; i < CONFIG.itemCount; i++) {
            const el = document.createElement('div');
            el.className = 'hyper-item';

            const isText = (i % 2 === 1);

            if (isText) {
                const txt = document.createElement('div');
                txt.className = 'hyper-big-text';
                txt.innerText = SPATIAL_KEYWORDS[Math.floor(i / 2) % SPATIAL_KEYWORDS.length];
                el.appendChild(txt);

                const item = {
                    el,
                    type: 'text',
                    index: i,
                    x: 0,
                    y: 0,
                    rot: (Math.random() - 0.5) * 6,
                    baseZ: -(i + 1) * CONFIG.zGap
                };
                items.push(item);
            } else if (projects.length > 0) {
                const project = projects[projIndex % projects.length];
                projIndex++;

                const card = document.createElement('div');
                card.className = 'hyper-card';
                card.setAttribute('data-project-id', project.id);

                const isGameDev = project.category_filter === 'gamedev' || project.category_filter === 'ue5';
                const divisionLabel = isGameDev ? 'GAME DEV' : 'WEB DEV';
                const divisionColor = isGameDev ? 'var(--accent)' : 'var(--accent-secondary)';

                card.innerHTML = `
                    <div class="hyper-card-header">
                        <span class="hyper-card-id">${project.databank_id}</span>
                        <span class="hyper-card-category" style="color: ${divisionColor};">${divisionLabel}</span>
                    </div>

                    <div class="hyper-card-media-preview">
                        <img 
                            src="${project.media}" 
                            alt="${project.media_alt}" 
                            loading="lazy"
                            onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';"
                        >
                        <div class="hyper-card-fallback" style="display: none;">
                            <span style="color: var(--accent); font-size: 1.1rem; margin-bottom: 0.2rem;">⌖</span>
                            <span>[ ${project.engine} ]</span>
                        </div>
                    </div>

                    <h2>${project.title}</h2>
                    <p class="hyper-card-desc">${project.summary}</p>

                    <div class="hyper-card-footer">
                        <span>ROLE: <strong>${project.role}</strong></span>
                        <span>CORE: <strong>${project.engine}</strong></span>
                    </div>

                    <button class="hyper-card-cta">[ 🖥️ PREVIEW IN PRO DISPLAY ↗ ]</button>
                    <div class="hyper-card-watermark">0${projIndex}</div>
                `;

                card.addEventListener('click', (e) => {
                    e.stopPropagation();
                    if (typeof window.openProjectMonitor === 'function') {
                        window.openProjectMonitor(project.id);
                    }
                });

                el.appendChild(card);

                const side = (projIndex % 2 === 1) ? -1 : 1;
                const item = {
                    el,
                    type: 'card',
                    index: i,
                    side,
                    x: 0,
                    y: 0,
                    rot: 0,
                    baseZ: -(i + 1) * CONFIG.zGap
                };
                computeItemLayout(item);
                items.push(item);
            }

            world.appendChild(el);
        }

        // Add 3D Warp Stars with normalized coordinates for responsive resize
        for (let i = 0; i < CONFIG.starCount; i++) {
            const el = document.createElement('div');
            el.className = 'hyper-star';
            world.appendChild(el);

            const item = {
                el,
                type: 'star',
                normX: Math.random() - 0.5,
                normY: Math.random() - 0.5,
                x: 0,
                y: 0,
                baseZ: -Math.random() * CONFIG.loopSize
            };
            computeItemLayout(item);
            items.push(item);
        }
    }

    function toggleAutopilot(forceState = null) {
        state.isAutopilot = (forceState !== null) ? forceState : !state.isAutopilot;
        updateAutopilotUI(state.isAutopilot);
    }

    function updateAutopilotUI(active) {
        const dockBtn = document.getElementById('dock-autopilot-btn');
        const label = active ? '[ ⚡ CRUISE: ON ]' : '[ ⚡ CRUISE: OFF ]';

        if (dockBtn) {
            dockBtn.textContent = label;
            dockBtn.classList.toggle('active', active);
        }
    }

    let lastTime = 0;
    function renderLoop(time) {
        if (!isActive) return;

        const modal = document.getElementById('monitor-modal-overlay');
        const isModalOpen = modal && modal.classList.contains('open');

        const delta = time - lastTime;
        lastTime = time;
        const fpsEl = document.getElementById('fps-readout');
        if (fpsEl && time % 12 < 1) {
            fpsEl.textContent = Math.min(Math.round(1000 / (delta || 16)), 60);
        }

        if (state.isAutopilot && !isModalOpen) {
            state.targetSpeed = 2.4;
        }

        state.velocity += (state.targetSpeed - state.velocity) * 0.12;

        if (!isModalOpen) {
            state.scroll += state.velocity;
            if (!state.isAutopilot) {
                state.targetSpeed *= 0.92;
            }
        }

        if (state.scroll < 0) state.scroll = 0;
        if (state.scroll > CONFIG.loopSize * 1000) state.scroll = 0;

        if (portalHero && !document.body.classList.contains('tunnel-hud-active')) {
            if (state.scroll > 30) {
                portalHero.classList.add('tunnel-active');
                if (viewport) viewport.classList.remove('at-hero');
            } else {
                portalHero.classList.remove('tunnel-active');
                if (viewport) viewport.classList.add('at-hero');
            }
        } else if (viewport) {
            viewport.classList.remove('at-hero');
        }

        const velEl = document.getElementById('vel-readout');
        const coordEl = document.getElementById('coord-readout');
        const fovEl = document.getElementById('fov-readout');

        if (velEl) velEl.textContent = Math.abs(state.velocity).toFixed(2);
        if (coordEl) coordEl.textContent = `${Math.abs(state.scroll).toFixed(0)}`;

        const tiltX = state.mouseY * 4.5 - state.velocity * 0.3;
        const tiltY = state.mouseX * 4.5;
        if (world) {
            world.style.transform = `rotateX(${tiltX}deg) rotateY(${tiltY}deg)`;
        }

        // Viewport-proportional dynamic FOV (scales from mobile up to 4K TV)
        const baseFov = Math.max(850, Math.min(window.innerWidth * 0.62, 1800));
        const minFov = baseFov * 0.42;
        const fov = Math.max(minFov, baseFov - Math.min(Math.abs(state.velocity) * (baseFov * 0.014), baseFov - minFov));
        if (viewport) {
            viewport.style.perspective = `${fov}px`;
        }
        if (fovEl) fovEl.textContent = `${Math.round(fov)}px`;

        const cameraZ = state.scroll * CONFIG.camSpeed;
        const modC = CONFIG.loopSize;

        for (let i = 0; i < items.length; i++) {
            const item = items[i];
            const relZ = item.baseZ + cameraZ;
            let vizZ = ((relZ % modC) + modC) % modC;
            if (vizZ > 450) vizZ -= modC;

            let alpha = 1;
            if (vizZ < -3200) {
                alpha = 0;
            } else if (vizZ < -2200) {
                alpha = (vizZ + 3200) / 1000;
            }

            if (vizZ > 120 && item.type !== 'star') {
                alpha = 1 - ((vizZ - 120) / 330);
            }
            if (alpha < 0) alpha = 0;
            item.el.style.opacity = alpha;
            item.el.style.visibility = alpha <= 0.01 ? 'hidden' : 'visible';

            if (item.type === 'card') {
                const isInteractive = alpha > 0.12 && vizZ <= 240 && !(viewport && viewport.classList.contains('at-hero'));
                item.el.style.pointerEvents = isInteractive ? 'auto' : 'none';
                item.el.style.zIndex = Math.round(vizZ + 4000);
            } else {
                item.el.style.pointerEvents = 'none';
            }

            if (alpha > 0) {
                let transform = `translate3d(${item.x}px, ${item.y}px, ${vizZ}px)`;

                if (item.type === 'star') {
                    const stretch = Math.max(1, Math.min(1 + Math.abs(state.velocity) * 0.15, 14));
                    transform += ` scale3d(1, 1, ${stretch})`;
                } else if (item.type === 'text') {
                    transform += ` rotateZ(${item.rot}deg)`;
                    if (Math.abs(state.velocity) > 0.8) {
                        const offset = Math.min(state.velocity * 2.2, 18);
                        item.el.style.textShadow = `${offset}px 0 #FF3366, ${-offset}px 0 #00D4FF`;
                    } else {
                        item.el.style.textShadow = 'none';
                    }
                } else {
                    const float = Math.sin(time * 0.0012 + item.x) * 4;
                    transform += ` rotateZ(${item.rot}deg) rotateY(${float}deg)`;
                }

                item.el.style.transform = transform;
            }
        }

        animationFrameId = requestAnimationFrame(renderLoop);
    }

    function startHyperScroll() {
        if (!viewport || !world) return;
        isActive = true;
        viewport.classList.remove('hidden');
        document.body.classList.add('tunnel-hud-active');

        cancelAnimationFrame(animationFrameId);
        animationFrameId = requestAnimationFrame(renderLoop);
    }

    function stopHyperScroll() {
        isActive = false;
        state.isAutopilot = false;
        updateAutopilotUI(false);
        if (viewport) viewport.classList.add('hidden');
        document.body.classList.remove('tunnel-hud-active');

        cancelAnimationFrame(animationFrameId);
    }

    async function init() {
        viewport = document.getElementById('hyper-viewport');
        world = document.getElementById('hyper-world');
        portalHero = document.getElementById('portal-hero');

        if (!viewport || !world) return;

        let projects = [];
        try {
            const res = await fetch('data/database.json');
            const data = await res.json();
            projects = data.projects || [];
        } catch (e) {
            console.warn('HyperScroll: Fallback to static project list');
        }

        buildScene(projects);

        // Recalculate 3D positions when resizing between mobile, desktop, and 4K/TV
        window.addEventListener('resize', () => {
            for (let i = 0; i < items.length; i++) {
                computeItemLayout(items[i]);
            }
        });

        window.addEventListener('mousemove', (e) => {
            state.mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
            state.mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
        });

        window.addEventListener('wheel', (e) => {
            if (!isActive) return;
            const modal = document.getElementById('monitor-modal-overlay');
            if (modal && modal.classList.contains('open')) return;

            if (state.isAutopilot) {
                state.isAutopilot = false;
                updateAutopilotUI(false);
            }

            const delta = e.deltaY;
            state.targetSpeed += Math.sign(delta) * Math.min(Math.abs(delta) * 0.05, 4.5);
        }, { passive: true });

        let touchStartY = 0;
        window.addEventListener('touchstart', (e) => {
            if (!isActive) return;
            const modal = document.getElementById('monitor-modal-overlay');
            if (modal && modal.classList.contains('open')) return;

            if (e.touches && e.touches[0]) {
                touchStartY = e.touches[0].clientY;
            }
            if (state.isAutopilot) {
                state.isAutopilot = false;
                updateAutopilotUI(false);
            }
        }, { passive: true });

        window.addEventListener('touchmove', (e) => {
            if (!isActive) return;
            const modal = document.getElementById('monitor-modal-overlay');
            if (modal && modal.classList.contains('open')) return;

            if (e.touches && e.touches[0]) {
                const currentY = e.touches[0].clientY;
                const deltaY = touchStartY - currentY;
                touchStartY = currentY;
                state.targetSpeed += deltaY * 0.12;
            }
        }, { passive: true });

        window.addEventListener('keydown', (e) => {
            if (!isActive) return;
            const modal = document.getElementById('monitor-modal-overlay');
            if (modal && modal.classList.contains('open')) return;

            if (e.code === 'Space') {
                e.preventDefault();
                toggleAutopilot();
            } else if (e.code === 'ArrowDown' || e.code === 'PageDown') {
                e.preventDefault();
                state.isAutopilot = false;
                updateAutopilotUI(false);
                state.targetSpeed += 3.2;
            } else if (e.code === 'ArrowUp' || e.code === 'PageUp') {
                e.preventDefault();
                state.isAutopilot = false;
                updateAutopilotUI(false);
                state.targetSpeed -= 3.2;
            }
        });

        const homeSections = document.getElementById('home-portfolio-sections');
        const tunnelExitBtn = document.getElementById('tunnel-exit-btn');

        function enterHomeTunnel() {
            if (!viewport) return;
            document.body.style.overflow = 'hidden';
            viewport.classList.remove('at-hero');
            if (portalHero) portalHero.classList.add('tunnel-active');
            if (homeSections) homeSections.classList.add('tunnel-active');
            if (tunnelExitBtn) tunnelExitBtn.classList.add('visible');
            if (typeof window.syncGridIframes === 'function') window.syncGridIframes(false);
            state.scroll = Math.max(state.scroll, 180);
            state.targetSpeed = 3.5;
            startHyperScroll();
        }

        function exitHomeTunnel() {
            stopHyperScroll();
            document.body.style.overflow = '';
            if (viewport) viewport.classList.add('at-hero');
            if (portalHero) portalHero.classList.remove('tunnel-active');
            if (homeSections) homeSections.classList.remove('tunnel-active');
            if (tunnelExitBtn) tunnelExitBtn.classList.remove('visible');
            if (typeof window.syncGridIframes === 'function') window.syncGridIframes(true);
        }

        const heroEnterBtn = document.getElementById('hero-enter-warp');
        if (heroEnterBtn) {
            heroEnterBtn.addEventListener('click', () => {
                enterHomeTunnel();
            });
        }

        if (tunnelExitBtn) {
            tunnelExitBtn.addEventListener('click', () => {
                exitHomeTunnel();
            });
        }

        window.addEventListener('keydown', (e) => {
            if (e.code === 'Escape' && isActive && !document.getElementById('btn-tunnel-view')) {
                const modal = document.getElementById('monitor-modal-overlay');
                if (modal && modal.classList.contains('open')) return;
                exitHomeTunnel();
            }
        });

        const heroMonitorBtn = document.getElementById('hero-open-monitor');
        if (heroMonitorBtn) {
            heroMonitorBtn.addEventListener('click', () => {
                if (typeof window.openProjectMonitor === 'function') {
                    window.openProjectMonitor('clatterbridge_vp');
                }
            });
        }

        const dockAutopilotBtn = document.getElementById('dock-autopilot-btn');
        if (dockAutopilotBtn) {
            dockAutopilotBtn.addEventListener('click', () => toggleAutopilot());
        }

        const dockMonitorBtn = document.getElementById('dock-monitor-btn');
        if (dockMonitorBtn) {
            dockMonitorBtn.addEventListener('click', () => {
                if (typeof window.openProjectMonitor === 'function') {
                    window.openProjectMonitor('clatterbridge_vp');
                }
            });
        }

        // View Mode Switcher Listeners (projects.html)
        const btnTunnel = document.getElementById('btn-tunnel-view');
        const btnMonitor = document.getElementById('btn-monitor-view');
        const btnGrid = document.getElementById('btn-grid-view');
        const gridSection = document.getElementById('grid-view-section');
        const pageMain = document.querySelector('main.page-container');

        function setMode(mode) {
            if (btnTunnel) btnTunnel.classList.remove('active');
            if (btnMonitor) btnMonitor.classList.remove('active');
            if (btnGrid) btnGrid.classList.remove('active');

            if (mode === 'tunnel') {
                if (btnTunnel) btnTunnel.classList.add('active');
                if (gridSection) gridSection.style.display = 'none';
                if (pageMain) pageMain.classList.add('tunnel-mode-header');
                if (typeof window.syncGridIframes === 'function') window.syncGridIframes(false);
                startHyperScroll();
                window.location.hash = 'tunnel';
            } else if (mode === 'monitor') {
                // Keep underlying view active; just open the Pro Display workstation
                if (btnGrid && gridSection && gridSection.style.display === 'block') {
                    btnGrid.classList.add('active');
                } else if (btnTunnel) {
                    btnTunnel.classList.add('active');
                }
                if (typeof window.openProjectMonitor === 'function') {
                    window.openProjectMonitor('clatterbridge_vp');
                }
            } else {
                if (btnGrid) btnGrid.classList.add('active');
                if (gridSection) gridSection.style.display = 'block';
                if (pageMain) pageMain.classList.remove('tunnel-mode-header');
                if (typeof window.syncGridIframes === 'function') window.syncGridIframes(true);
                stopHyperScroll();
                window.location.hash = 'grid';
                window.scrollTo({ top: 0, behavior: 'smooth' });
            }
        }

        if (btnTunnel) btnTunnel.addEventListener('click', () => setMode('tunnel'));
        if (btnMonitor) btnMonitor.addEventListener('click', () => setMode('monitor'));
        if (btnGrid) btnGrid.addEventListener('click', () => setMode('grid'));

        const hash = window.location.hash.toLowerCase();
        if (hash === '#grid' && btnGrid) {
            setMode('grid');
        } else if (hash === '#monitor' && btnMonitor) {
            if (btnGrid) setMode('grid');
            setMode('monitor');
        } else {
            if (btnTunnel) {
                setMode('tunnel');
            }
            // On index.html, keep normal scrollable portfolio active until user enters 3D tunnel
        }
    }

    document.addEventListener("DOMContentLoaded", init);
    window.launchHyperTunnel = startHyperScroll;
    window.exitHyperTunnel = stopHyperScroll;
    window.toggleHyperAutopilot = toggleAutopilot;
})();
