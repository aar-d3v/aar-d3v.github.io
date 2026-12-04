// js/components/imageViewer.js
// Spatial Telemetry Lightbox: Screen-Aligned Pan & Zoom Inspector

(function initSpatialImageViewer() {
    let lightbox = null;
    let stage = null;
    let imgWrap = null;
    let imgEl = null;
    let badgeEl = null;
    let captionEl = null;
    let zoomEl = null;

    let frames = [];
    let activeIndex = 0;

    // Transform state (GPU translate3d + scale)
    let scale = 1;
    let panX = 0;
    let panY = 0;
    let isDragging = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let startPanX = 0;
    let startPanY = 0;

    function buildLightbox() {
        if (lightbox) return;

        lightbox = document.createElement('div');
        lightbox.className = 'spatial-lightbox';
        lightbox.setAttribute('role', 'dialog');
        lightbox.setAttribute('aria-modal', 'true');
        lightbox.innerHTML = `
            <header class="slb-topbar">
                <div class="slb-meta">
                    <span class="slb-badge">FRAME 01 / 01</span>
                    <span class="slb-caption">IN-ENGINE VIEWPORT</span>
                </div>
                <div class="slb-controls">
                    <button type="button" class="slb-btn" data-slb-action="zoom-out">[ - ]</button>
                    <span class="slb-zoom-readout">100%</span>
                    <button type="button" class="slb-btn" data-slb-action="zoom-in">[ + ]</button>
                    <button type="button" class="slb-btn" data-slb-action="fit">[ FIT ]</button>
                    <button type="button" class="slb-btn close" data-slb-action="close">[ ESC / CLOSE ]</button>
                </div>
            </header>

            <div class="slb-stage">
                <span class="slb-reticle tl" aria-hidden="true"></span>
                <span class="slb-reticle tr" aria-hidden="true"></span>
                <span class="slb-reticle bl" aria-hidden="true"></span>
                <span class="slb-reticle br" aria-hidden="true"></span>
                <div class="slb-image-wrap">
                    <img class="slb-img" src="" alt="Zoomed screenshot">
                </div>
            </div>

            <footer class="slb-bottombar">
                <span class="slb-hint">SCROLL OR DOUBLE-CLICK TO ZOOM • DRAG TO PAN • ARROW KEYS TO STEP</span>
                <div class="slb-nav-arrows">
                    <button type="button" class="slb-btn" data-slb-action="prev">[ &lt; PREV ]</button>
                    <button type="button" class="slb-btn" data-slb-action="next">[ NEXT &gt; ]</button>
                </div>
            </footer>
        `;

        document.body.appendChild(lightbox);

        stage = lightbox.querySelector('.slb-stage');
        imgWrap = lightbox.querySelector('.slb-image-wrap');
        imgEl = lightbox.querySelector('.slb-img');
        badgeEl = lightbox.querySelector('.slb-badge');
        captionEl = lightbox.querySelector('.slb-caption');
        zoomEl = lightbox.querySelector('.slb-zoom-readout');

        // Button actions
        lightbox.querySelectorAll('[data-slb-action]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const action = btn.getAttribute('data-slb-action');
                if (action === 'close') close();
                else if (action === 'fit') resetTransform(true);
                else if (action === 'zoom-in') setZoom(scale + 0.5);
                else if (action === 'zoom-out') setZoom(scale - 0.5);
                else if (action === 'prev') stepFrame(-1);
                else if (action === 'next') stepFrame(1);
            });
        });

        // Mouse wheel zoom inside stage
        stage.addEventListener('wheel', (e) => {
            e.preventDefault();
            e.stopPropagation();
            const delta = e.deltaY < 0 ? 0.25 : -0.25;
            setZoom(scale + delta, e.clientX, e.clientY);
        }, { passive: false });

        // Double-click toggle zoom (100% <-> 220%)
        stage.addEventListener('dblclick', (e) => {
            e.stopPropagation();
            if (scale > 1.1) {
                resetTransform(true);
            } else {
                setZoom(2.2, e.clientX, e.clientY);
            }
        });

        // Pointer drag pan
        stage.addEventListener('pointerdown', (e) => {
            if (scale <= 1) return;
            isDragging = true;
            dragStartX = e.clientX;
            dragStartY = e.clientY;
            startPanX = panX;
            startPanY = panY;
            stage.setPointerCapture(e.pointerId);
            imgWrap.style.transition = 'none';
        });

        stage.addEventListener('pointermove', (e) => {
            if (!isDragging) return;
            panX = startPanX + (e.clientX - dragStartX);
            panY = startPanY + (e.clientY - dragStartY);
            clampPan();
            applyTransform();
        });

        const endDrag = (e) => {
            if (!isDragging) return;
            isDragging = false;
            try { stage.releasePointerCapture(e.pointerId); } catch (_) {}
        };
        stage.addEventListener('pointerup', endDrag);
        stage.addEventListener('pointercancel', endDrag);

        // Close on backdrop click when at 100% fit
        stage.addEventListener('click', (e) => {
            if (e.target === stage && scale === 1) {
                close();
            }
        });

        document.addEventListener('keydown', (e) => {
            if (!lightbox || !lightbox.classList.contains('open')) return;
            if (e.key === 'Escape') {
                e.stopPropagation();
                close();
            } else if (e.key === 'ArrowLeft') {
                stepFrame(-1);
            } else if (e.key === 'ArrowRight') {
                stepFrame(1);
            } else if (e.key === '+' || e.key === '=') {
                setZoom(scale + 0.4);
            } else if (e.key === '-') {
                setZoom(scale - 0.4);
            } else if (e.key === '0') {
                resetTransform(true);
            }
        });

        window.addEventListener('resize', () => {
            if (lightbox && lightbox.classList.contains('open')) {
                clampPan();
                applyTransform();
            }
        });
    }

    function clampPan() {
        if (!stage || !imgEl || scale <= 1) {
            panX = 0;
            panY = 0;
            return;
        }
        const rect = imgEl.getBoundingClientRect();
        const unscaledW = rect.width / scale;
        const unscaledH = rect.height / scale;
        const maxX = Math.max(0, (unscaledW * scale - stage.clientWidth * 0.85) / 2);
        const maxY = Math.max(0, (unscaledH * scale - stage.clientHeight * 0.85) / 2);
        panX = Math.max(-maxX, Math.min(maxX, panX));
        panY = Math.max(-maxY, Math.min(maxY, panY));
    }

    function applyTransform() {
        if (!imgWrap) return;
        imgWrap.style.transform = `translate3d(${panX}px, ${panY}px, 0) scale(${scale})`;
        if (zoomEl) zoomEl.textContent = `${Math.round(scale * 100)}%`;
        if (stage) stage.style.cursor = scale > 1 ? (isDragging ? 'grabbing' : 'grab') : 'zoom-in';
    }

    function resetTransform(animate = false) {
        scale = 1;
        panX = 0;
        panY = 0;
        if (imgWrap) {
            imgWrap.style.transition = animate ? 'transform 0.24s cubic-bezier(0.16, 1, 0.3, 1)' : 'none';
        }
        applyTransform();
    }

    function setZoom(nextScale, originX = null, originY = null) {
        const clamped = Math.max(1, Math.min(4, Number(nextScale.toFixed(2))));
        if (clamped === 1) {
            resetTransform(true);
            return;
        }

        if (originX !== null && originY !== null && stage) {
            const rect = stage.getBoundingClientRect();
            const cx = rect.left + rect.width / 2;
            const cy = rect.top + rect.height / 2;
            const ratio = clamped / scale;
            panX = (panX - (originX - cx)) * ratio + (originX - cx);
            panY = (panY - (originY - cy)) * ratio + (originY - cy);
        }

        scale = clamped;
        if (imgWrap) {
            imgWrap.style.transition = 'transform 0.16s cubic-bezier(0.16, 1, 0.3, 1)';
        }
        clampPan();
        applyTransform();
    }

    function showFrame(idx) {
        if (!frames.length) return;
        activeIndex = ((idx % frames.length) + frames.length) % frames.length;
        const item = frames[activeIndex];
        resetTransform(false);
        if (imgEl) {
            imgEl.setAttribute('src', item.src);
            imgEl.setAttribute('alt', item.alt || 'Gallery screenshot');
        }
        if (badgeEl) {
            badgeEl.textContent = `FRAME ${String(activeIndex + 1).padStart(2, '0')} / ${String(frames.length).padStart(2, '0')}`;
        }
        if (captionEl) {
            captionEl.textContent = item.alt || 'IN-ENGINE VIEWPORT';
        }
    }

    function stepFrame(delta) {
        showFrame(activeIndex + delta);
    }

    function open(frameList, startIdx = 0) {
        buildLightbox();
        frames = frameList;
        showFrame(startIdx);
        lightbox.classList.add('open');
    }

    function close() {
        if (!lightbox) return;
        lightbox.classList.remove('open');
        resetTransform(false);
    }

    // Hook into all in-engine gallery stages & inject [ ⌖ ZOOM ] button
    function wireGalleries() {
        document.querySelectorAll('.remnants-showcase-layout').forEach(layout => {
            const stageImg = layout.querySelector('.remnants-stage-img');
            const hudNav = layout.querySelector('.remnants-nav-group');
            const thumbBtns = Array.from(layout.querySelectorAll('.remnants-thumb-btn'));
            if (!stageImg || thumbBtns.length === 0) return;

            const galleryFrames = thumbBtns.map(btn => {
                const thumbImg = btn.querySelector('img');
                return {
                    src: btn.getAttribute('data-src'),
                    alt: thumbImg ? thumbImg.getAttribute('alt') : ''
                };
            });

            const launchCurrent = () => {
                const currentIdx = Math.max(0, thumbBtns.findIndex(b => b.classList.contains('active')));
                open(galleryFrames, currentIdx);
            };

            stageImg.addEventListener('click', (e) => {
                e.stopPropagation();
                launchCurrent();
            });

            if (hudNav && !hudNav.querySelector('.remnants-zoom-btn')) {
                const zoomBtn = document.createElement('button');
                zoomBtn.type = 'button';
                zoomBtn.className = 'remnants-nav-btn remnants-zoom-btn';
                zoomBtn.textContent = '[ ⌖ ZOOM ]';
                zoomBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    launchCurrent();
                });
                hudNav.appendChild(zoomBtn);
            }
        });
    }

    document.addEventListener('DOMContentLoaded', wireGalleries);
    window.openSpatialImageViewer = open;
})();
