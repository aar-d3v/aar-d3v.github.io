// js/core.js
// Persistent Global Engine: Responsive Spatial Wireframe Mesh, Live Liverpool GMT Clock,
// WebAudio FX, GSAP Entry, & Toast System

class TelemetryAudio {
    constructor() {
        this.ctx = null;
        this.enabled = false;
    }

    init() {
        if (!this.ctx) {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if (AudioContext) {
                this.ctx = new AudioContext();
            }
        }
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    }

    toggle() {
        this.enabled = !this.enabled;
        if (this.enabled) this.init();
        return this.enabled;
    }

    playClick() {
        if (!this.enabled || !this.ctx) return;
        try {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = "sine";
            osc.frequency.setValueAtTime(1400, this.ctx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(300, this.ctx.currentTime + 0.04);
            gain.gain.setValueAtTime(0.04, this.ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.04);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start();
            osc.stop(this.ctx.currentTime + 0.04);
        } catch (e) {
            // Audio error safety
        }
    }
}

const telemetryAudio = new TelemetryAudio();
window.telemetryAudio = telemetryAudio;

// 2. Interactive Canvas Wireframe Spatial Mesh (#webgl-surface)
function initSpatialMeshCanvas() {
    const canvas = document.getElementById('webgl-surface');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const mouse = { x: -1000, y: -1000, active: false };
    const nodes = [];

    class SpatialNode {
        constructor() {
            this.x = Math.random() * width;
            this.y = Math.random() * height;
            this.vx = (Math.random() - 0.5) * 0.45;
            this.vy = (Math.random() - 0.5) * 0.45;
            this.radius = Math.max(1.2, Math.min(width / 1200, 2.5));
        }

        update() {
            this.x += this.vx;
            this.y += this.vy;

            if (this.x < 0 || this.x > width) this.vx *= -1;
            if (this.y < 0 || this.y > height) this.vy *= -1;

            if (mouse.active) {
                const dx = this.x - mouse.x;
                const dy = this.y - mouse.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                const maxDist = Math.max(160, width * 0.1);
                if (dist > 0 && dist < maxDist) {
                    const force = (1 - dist / maxDist) * 1.8;
                    this.x += (dx / dist) * force;
                    this.y += (dy / dist) * force;
                }
            }
        }

        draw(nodeColor) {
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
            ctx.fillStyle = nodeColor;
            ctx.fill();
        }
    }

    function syncNodes() {
        width = canvas.width = window.innerWidth;
        height = canvas.height = window.innerHeight;
        // Scale node density proportionally from mobile (30) up to 4K TV (140)
        const targetCount = Math.max(28, Math.min(Math.round((width * height) / 26000), 140));
        while (nodes.length < targetCount) nodes.push(new SpatialNode());
        if (nodes.length > targetCount) nodes.length = targetCount;
    }

    window.addEventListener('resize', syncNodes);
    syncNodes();

    window.addEventListener('mousemove', (e) => {
        mouse.x = e.clientX;
        mouse.y = e.clientY;
        mouse.active = true;
    });

    window.addEventListener('mouseleave', () => {
        mouse.active = false;
    });

    function getMeshPalette() {
        const mood = document.documentElement.dataset.mood;
        if (mood === 'light') {
            return { node: 'rgba(217, 30, 78, 0.72)', lineRgb: '15, 20, 35', lineAlpha: 0.14 };
        }
        if (mood === 'sunset') {
            return { node: 'rgba(255, 107, 74, 0.72)', lineRgb: '255, 184, 77', lineAlpha: 0.18 };
        }
        return { node: 'rgba(255, 51, 102, 0.65)', lineRgb: '255, 255, 255', lineAlpha: 0.16 };
    }

    function animate() {
        ctx.clearRect(0, 0, width, height);
        const palette = getMeshPalette();

        for (let i = 0; i < nodes.length; i++) {
            nodes[i].update();
            nodes[i].draw(palette.node);
        }

        const maxConnectionDist = Math.max(120, Math.min(width * 0.11, 260));
        for (let i = 0; i < nodes.length; i++) {
            for (let j = i + 1; j < nodes.length; j++) {
                const dx = nodes[i].x - nodes[j].x;
                const dy = nodes[i].y - nodes[j].y;
                const dist = Math.sqrt(dx * dx + dy * dy);

                if (dist < maxConnectionDist) {
                    const alpha = (1 - dist / maxConnectionDist) * palette.lineAlpha;
                    ctx.beginPath();
                    ctx.strokeStyle = `rgba(${palette.lineRgb}, ${alpha})`;
                    ctx.lineWidth = width >= 2560 ? 1 : 0.65;
                    ctx.moveTo(nodes[i].x, nodes[i].y);
                    ctx.lineTo(nodes[j].x, nodes[j].y);
                    ctx.stroke();
                }
            }
        }

        requestAnimationFrame(animate);
    }
    animate();
}

// 3. Live Liverpool GMT Clock
function initLiverpoolClock() {
    const clock = document.querySelector('[data-live-clock]');
    if (!clock) return;

    function tick() {
        const now = new Date();
        const formatter = new Intl.DateTimeFormat('en-GB', {
            timeZone: 'Europe/London',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false
        });
        clock.textContent = `${formatter.format(now)} GMT`;
    }

    tick();
    setInterval(tick, 1000);
}

// 4. Clipboard System with HUD Toast
function initClipboardAndToast() {
    let toast = document.getElementById('hud-toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'hud-toast';
        toast.className = 'hud-toast';
        toast.innerHTML = `<span class="hud-toast-dot"></span><span id="hud-toast-msg">[ COPIED TO CLIPBOARD ]</span>`;
        document.body.appendChild(toast);
    }

    let toastTimer = null;
    function showToast(msg = "[ COPIED TO CLIPBOARD ]") {
        const msgEl = document.getElementById('hud-toast-msg');
        if (msgEl) msgEl.textContent = msg;
        toast.classList.add('active');
        telemetryAudio.playClick();

        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
            toast.classList.remove('active');
        }, 2200);
    }

    document.querySelectorAll('[data-copy-value]').forEach(el => {
        el.addEventListener('click', async (e) => {
            e.preventDefault();
            const val = el.getAttribute('data-copy-value') || 'hello@ahamedalrashadhi.dev';
            try {
                await navigator.clipboard.writeText(val);
                showToast(`[ PROTOCOL COPIED // ${val} ]`);
            } catch (err) {
                showToast(`[ PROTOCOL // ${val} ]`);
            }
        });
    });

    window.triggerHUDToast = showToast;
}

// 5. HUD Audio Toggle Button (Single Central Click Sound Handler)
function initAudioToggle() {
    const btn = document.querySelector('[data-audio-toggle]');
    if (!btn) return;

    btn.addEventListener('click', () => {
        const isActive = telemetryAudio.toggle();
        btn.textContent = `AUDIO: [${isActive ? 'ON' : 'OFF'}]`;
        btn.classList.toggle('active', isActive);
    });

    document.addEventListener('click', (e) => {
        if (e.target.closest('a, button, .project-node, .filter-btn, .hyper-card, .tab-pill, .mode-btn')) {
            telemetryAudio.playClick();
        }
    });
}

// 6. GSAP Choreographed Entry
function initGSAPEntry() {
    if (typeof gsap === 'undefined') return;

    const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

    if (document.querySelector('nav.master-hud')) {
        tl.from('nav.master-hud', {
            y: -40,
            opacity: 0,
            duration: 0.65
        });
    }

    if (document.querySelector('.hero-display-title')) {
        tl.from('.hero-display-title', {
            y: 50,
            opacity: 0,
            stagger: 0.1,
            duration: 0.75,
            ease: "expo.out"
        }, "-=0.35");
    }

    if (document.querySelector('.hero-actions-row')) {
        tl.from('.hero-actions-row .btn-brutalist', {
            y: 16,
            opacity: 0,
            stagger: 0.08,
            duration: 0.45
        }, "-=0.3");
    }
}

document.addEventListener("DOMContentLoaded", () => {
    initSpatialMeshCanvas();
    initLiverpoolClock();
    initClipboardAndToast();
    initAudioToggle();
    initGSAPEntry();
});
