// js/components/cursor.js
// Precision Trailing Crosshair Cursor with Physics-Lerp Damping

(function initCrosshairCursor() {
    // Graceful Exit on Mobile / Touch Screens
    if (window.matchMedia("(pointer: coarse)").matches || window.matchMedia("(hover: none)").matches) {
        return;
    }

    const dot = document.createElement("div");
    dot.className = "telemetry-cursor-dot";
    document.body.appendChild(dot);

    const ring = document.createElement("div");
    ring.className = "telemetry-cursor-ring";
    document.body.appendChild(ring);

    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let ringX = mouseX;
    let ringY = mouseY;
    let isVisible = false;

    window.addEventListener("mousemove", (e) => {
        mouseX = e.clientX;
        mouseY = e.clientY;
        
        dot.style.transform = `translate(${mouseX}px, ${mouseY}px)`;
        
        if (!isVisible) {
            isVisible = true;
            dot.classList.remove("hidden");
            ring.classList.remove("hidden");
        }
    });

    document.addEventListener("mouseleave", () => {
        dot.classList.add("hidden");
        ring.classList.add("hidden");
        isVisible = false;
    });

    document.addEventListener("mouseenter", () => {
        dot.classList.remove("hidden");
        ring.classList.remove("hidden");
        isVisible = true;
    });

    // 60FPS Physics Lerp Loop
    function updatePhysics() {
        const lerpFactor = 0.22;
        ringX += (mouseX - ringX) * lerpFactor;
        ringY += (mouseY - ringY) * lerpFactor;

        ring.style.transform = `translate(${ringX}px, ${ringY}px)`;
        requestAnimationFrame(updatePhysics);
    }
    requestAnimationFrame(updatePhysics);

    // Dynamic Target-Lock on Interactive Elements
    const targetSelectors = "a, button, .project-node, .filter-btn, .btn-brutalist, .copy-trigger-wrap, [data-copy]";
    
    document.addEventListener("mouseover", (e) => {
        if (e.target.closest(targetSelectors)) {
            ring.classList.add("active");
        }
    });

    document.addEventListener("mouseout", (e) => {
        if (e.target.closest(targetSelectors) && !e.relatedTarget?.closest(targetSelectors)) {
            ring.classList.remove("active");
        }
    });
})();
