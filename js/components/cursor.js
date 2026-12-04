// js/components/cursor.js
// Spatial Vector Scope & Magnetic Corner-Bracket Lock Cursor

(function initSpatialVectorCursor() {
    if (
        window.matchMedia("(pointer: coarse)").matches ||
        window.matchMedia("(hover: none)").matches ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
        return;
    }

    const core = document.createElement("div");
    core.className = "spatial-cursor-core spatial-cursor-hidden";
    document.body.appendChild(core);

    const brackets = {
        tl: document.createElement("div"),
        tr: document.createElement("div"),
        bl: document.createElement("div"),
        br: document.createElement("div")
    };

    Object.entries(brackets).forEach(([key, el]) => {
        el.className = `spatial-bracket ${key} spatial-cursor-hidden`;
        document.body.appendChild(el);
    });

    const tag = document.createElement("div");
    tag.className = "spatial-cursor-tag spatial-cursor-hidden";
    document.body.appendChild(tag);

    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let prevX = mouseX;
    let prevY = mouseY;
    let velX = 0;
    let velY = 0;
    let isVisible = false;
    let isPressed = false;
    let lockedEl = null;

    // Smoothed corner coordinates
    const corners = {
        tl: { x: mouseX - 14, y: mouseY - 14 },
        tr: { x: mouseX + 14, y: mouseY - 14 },
        bl: { x: mouseX - 14, y: mouseY + 14 },
        br: { x: mouseX + 14, y: mouseY + 14 }
    };

    let tagX = mouseX + 18;
    let tagY = mouseY + 18;

    const targetSelectors =
        "a, button, .project-node, .hyper-card, .filter-btn, .btn-brutalist, .dock-btn, .view-mode-btn, .copy-trigger-wrap, .mode-btn, .remnants-stage-img";

    function getActionLabel(el) {
        if (!el) return "";
        if (el.matches(".remnants-stage-img")) return "[ ZOOM ⌖ ]";
        if (el.matches(".copy-trigger-wrap, [data-copy-value]")) return "[ COPY ]";
        if (el.matches(".project-node, .hyper-card, .preview-in-monitor-btn, .hyper-card-cta")) return "[ INSPECT ]";
        if (el.matches("a")) return "[ NAV ↗ ]";
        return "[ EXECUTE ]";
    }

    function setVisibility(visible) {
        isVisible = visible;
        const method = visible ? "remove" : "add";
        core.classList[method]("spatial-cursor-hidden");
        tag.classList[method]("spatial-cursor-hidden");
        Object.values(brackets).forEach(el => el.classList[method]("spatial-cursor-hidden"));
    }

    window.addEventListener("mousemove", (e) => {
        mouseX = e.clientX;
        mouseY = e.clientY;
        if (!isVisible) setVisibility(true);
    }, { passive: true });

    document.addEventListener("mouseleave", () => setVisibility(false));
    document.addEventListener("mouseenter", () => setVisibility(true));

    document.addEventListener("mousedown", (e) => {
        isPressed = true;
        if (!isVisible) return;

        // Spawn kinetic diamond pulse
        const pulse = document.createElement("div");
        pulse.className = "spatial-cursor-pulse";
        pulse.style.left = `${e.clientX}px`;
        pulse.style.top = `${e.clientY}px`;
        document.body.appendChild(pulse);
        setTimeout(() => pulse.remove(), 440);
    });

    document.addEventListener("mouseup", () => {
        isPressed = false;
    });

    document.addEventListener("mouseover", (e) => {
        const target = e.target.closest(targetSelectors);
        if (target) {
            lockedEl = target;
            core.classList.add("locked");
            tag.classList.add("locked");
            tag.textContent = getActionLabel(target);
            Object.values(brackets).forEach(el => el.classList.add("locked"));
        }
    });

    document.addEventListener("mouseout", (e) => {
        if (lockedEl && (!e.relatedTarget || !e.relatedTarget.closest(targetSelectors))) {
            lockedEl = null;
            core.classList.remove("locked");
            tag.classList.remove("locked");
            Object.values(brackets).forEach(el => el.classList.remove("locked"));
        }
    });

    function animate() {
        // Compute smoothed velocity for dynamic aperture & core tilt
        const dx = mouseX - prevX;
        const dy = mouseY - prevY;
        prevX = mouseX;
        prevY = mouseY;

        velX += (dx - velX) * 0.25;
        velY += (dy - velY) * 0.25;
        const speed = Math.min(Math.hypot(velX, velY), 40);

        // 0ms-lag Core Crosshair with subtle velocity banking & press recoil
        const bankDeg = Math.max(-24, Math.min(24, velX * 0.65));
        const coreScale = isPressed ? 0.65 : (lockedEl ? 1.15 : 1);
        const lockSpin = lockedEl ? 45 : 0;
        core.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0) rotate(${bankDeg + lockSpin}deg) scale(${coreScale})`;

        // Determine target corners: Element Bounds Lock vs. Velocity-Adaptive Aperture
        let tTL, tTR, tBL, tBR;
        let tTagX = mouseX + 18;
        let tTagY = mouseY + 18;

        if (lockedEl && document.contains(lockedEl)) {
            const rect = lockedEl.getBoundingClientRect();
            const isReasonableSize = rect.width > 0 && rect.height > 0 && rect.width < 680 && rect.height < 680;

            if (isReasonableSize) {
                const pad = isPressed ? 2 : 6;
                tTL = { x: rect.left - pad, y: rect.top - pad };
                tTR = { x: rect.right + pad, y: rect.top - pad };
                tBL = { x: rect.left - pad, y: rect.bottom + pad };
                tBR = { x: rect.right + pad, y: rect.bottom + pad };
                tTagX = Math.min(rect.left, window.innerWidth - 90);
                tTagY = Math.max(8, rect.top - 18);
            } else {
                const r = isPressed ? 12 : 22;
                tTL = { x: mouseX - r, y: mouseY - r };
                tTR = { x: mouseX + r, y: mouseY - r };
                tBL = { x: mouseX - r, y: mouseY + r };
                tBR = { x: mouseX + r, y: mouseY + r };
            }
        } else {
            const aperture = (isPressed ? 9 : 14) + speed * 0.45;
            tTL = { x: mouseX - aperture, y: mouseY - aperture };
            tTR = { x: mouseX + aperture, y: mouseY - aperture };
            tBL = { x: mouseX - aperture, y: mouseY + aperture };
            tBR = { x: mouseX + aperture, y: mouseY + aperture };

            if (isVisible) {
                tag.textContent = `${String(Math.round(mouseX)).padStart(4, "0")}:${String(Math.round(mouseY)).padStart(4, "0")}`;
            }
        }

        // Spring-lerp each corner independently on GPU
        const k = lockedEl ? 0.28 : 0.22;
        const targets = { tl: tTL, tr: tTR, bl: tBL, br: tBR };

        Object.keys(corners).forEach((key) => {
            corners[key].x += (targets[key].x - corners[key].x) * k;
            corners[key].y += (targets[key].y - corners[key].y) * k;
            brackets[key].style.transform = `translate3d(${corners[key].x}px, ${corners[key].y}px, 0)`;
        });

        // Smoothly follow tag
        tagX += (tTagX - tagX) * 0.24;
        tagY += (tTagY - tagY) * 0.24;
        tag.style.transform = `translate3d(${Math.min(tagX, window.innerWidth - 95)}px, ${Math.min(tagY, window.innerHeight - 24)}px, 0)`;

        requestAnimationFrame(animate);
    }

    requestAnimationFrame(animate);
})();
