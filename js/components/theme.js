// js/components/theme.js
// 3-Stop Light / Sunset / Dark Theme Switcher + Web Audio Soundscapes

(function initSpatialTheme() {
    const SOUND_CHOICE = {
        light: 'chime',
        sunset: 'hum',
        dark: 'deepbell'
    };

    const KEY = 'aar-theme';
    const SOUND_KEY = 'aar-theme-sound';

    function read(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
    function write(key, val) { try { localStorage.setItem(key, val); } catch (e) {} }

    // Inject compact 3-stop toggle into .brand-telemetry inside nav.master-hud
    const brandContainer = document.querySelector('nav.master-hud .brand-telemetry');
    if (!brandContainer) return;

    const toggle = document.createElement('div');
    toggle.className = 'theme-toggle';
    toggle.setAttribute('role', 'radiogroup');
    toggle.setAttribute('aria-label', 'Color theme');
    toggle.innerHTML = `
        <span class="theme-toggle__knob" aria-hidden="true">
            <span class="theme-toggle__face">
                <svg class="theme-glyph theme-glyph--sun" viewBox="0 0 48 48">
                    <defs>
                        <radialGradient id="aar-sun-core" cx="40%" cy="35%" r="70%">
                            <stop offset="0" stop-color="#FFE9B8" />
                            <stop offset="1" stop-color="#E2A06E" />
                        </radialGradient>
                    </defs>
                    <g class="sun-rays">
                        <g transform="rotate(0 24 24)"><line class="ray" style="--n:0" x1="24" y1="4" x2="24" y2="9.5" /></g>
                        <g transform="rotate(45 24 24)"><line class="ray" style="--n:1" x1="24" y1="4" x2="24" y2="9.5" /></g>
                        <g transform="rotate(90 24 24)"><line class="ray" style="--n:2" x1="24" y1="4" x2="24" y2="9.5" /></g>
                        <g transform="rotate(135 24 24)"><line class="ray" style="--n:3" x1="24" y1="4" x2="24" y2="9.5" /></g>
                        <g transform="rotate(180 24 24)"><line class="ray" style="--n:4" x1="24" y1="4" x2="24" y2="9.5" /></g>
                        <g transform="rotate(225 24 24)"><line class="ray" style="--n:5" x1="24" y1="4" x2="24" y2="9.5" /></g>
                        <g transform="rotate(270 24 24)"><line class="ray" style="--n:6" x1="24" y1="4" x2="24" y2="9.5" /></g>
                        <g transform="rotate(315 24 24)"><line class="ray" style="--n:7" x1="24" y1="4" x2="24" y2="9.5" /></g>
                    </g>
                    <circle class="sun-core" cx="24" cy="24" r="9.5" fill="url(#aar-sun-core)" />
                </svg>

                <svg class="theme-glyph theme-glyph--moon" viewBox="0 0 48 48">
                    <defs>
                        <linearGradient id="aar-moon-fill" x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0" stop-color="#F6F6F4" />
                            <stop offset="1" stop-color="#AB8CF0" />
                        </linearGradient>
                    </defs>
                    <g transform="translate(4 7) scale(1.5)">
                        <path class="moon-body" d="M19.5 14.6A8 8 0 0 1 9.4 4.5a8 8 0 1 0 10.1 10.1Z" fill="url(#aar-moon-fill)" />
                    </g>
                    <path class="star" style="--d:0" d="M37 6.5Q37 10 40.5 10Q37 10 37 13.5Q37 10 33.5 10Q37 10 37 6.5Z" />
                    <path class="star" style="--d:1" d="M42 19Q42 21 44 21Q42 21 42 23Q42 21 40 21Q42 21 42 19Z" />
                    <path class="star" style="--d:2" d="M31 17.5Q31 19 32.5 19Q31 19 31 20.5Q31 19 29.5 19Q31 19 31 17.5Z" />
                    <path class="star" style="--d:3" d="M41 31Q41 32.5 42.5 32.5Q41 32.5 41 34Q41 32.5 39.5 32.5Q41 32.5 41 31Z" />
                </svg>

                <svg class="theme-glyph theme-glyph--sunset" viewBox="0 0 48 48">
                    <defs>
                        <radialGradient id="aar-sunset-glow" cx="50%" cy="50%" r="50%">
                            <stop offset="0" stop-color="#F3C98A" stop-opacity="0.95" />
                            <stop offset="0.45" stop-color="#E66A63" stop-opacity="0.5" />
                            <stop offset="1" stop-color="#B4607E" stop-opacity="0" />
                        </radialGradient>
                        <linearGradient id="aar-sunset-sun" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0" stop-color="#F6D898" />
                            <stop offset="1" stop-color="#E66A63" />
                        </linearGradient>
                        <clipPath id="aar-sunset-sky">
                            <rect x="0" y="0" width="48" height="30" />
                        </clipPath>
                    </defs>
                    <circle class="sunset-glow" cx="24" cy="30" r="21" fill="url(#aar-sunset-glow)" />
                    <g clip-path="url(#aar-sunset-sky)">
                        <circle class="sunset-sun" cx="24" cy="30" r="10" fill="url(#aar-sunset-sun)" />
                    </g>
                    <line class="sunset-line" x1="7" y1="30" x2="41" y2="30" />
                    <line class="sunset-ripple" style="--n:0" x1="14" y1="35" x2="34" y2="35" />
                    <line class="sunset-ripple" style="--n:1" x1="19" y1="39.5" x2="29" y2="39.5" />
                </svg>
            </span>
        </span>

        <button type="button" class="theme-toggle__stop" role="radio" aria-checked="false" tabindex="-1" data-mood="light" aria-label="Light theme" title="Light theme">
            <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" />
            </svg>
        </button>
        <button type="button" class="theme-toggle__stop" role="radio" aria-checked="false" tabindex="-1" data-mood="sunset" aria-label="Sunset theme" title="Sunset theme">
            <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M7 17a5 5 0 0 1 10 0" />
                <path d="M2.5 17h19M5.5 20.5h13M12 5.5V8M5.3 9.8l1.6 1.6M18.7 9.8l-1.6 1.6" />
            </svg>
        </button>
        <button type="button" class="theme-toggle__stop" role="radio" aria-checked="true" tabindex="0" data-mood="dark" aria-label="Dark theme" title="Dark theme">
            <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M19.5 14.6A8 8 0 0 1 9.4 4.5a8 8 0 1 0 10.1 10.1Z" />
            </svg>
        </button>
    `;

    brandContainer.appendChild(toggle);

    const root = document.documentElement;
    const face = toggle.querySelector('.theme-toggle__face');
    const stops = Array.from(toggle.querySelectorAll('.theme-toggle__stop'));
    const moods = stops.map(s => s.dataset.mood);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

    // Web Audio Synthesizer for Theme Transitions
    let ctx = null;
    let master = null;

    function audio() {
        if (!ctx) {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return null;
            ctx = new AC();
            master = ctx.createGain();
            master.gain.value = 0.5;
            master.connect(ctx.destination);
        }
        if (ctx.state !== 'running') ctx.resume();
        return ctx;
    }

    function tone(freq, at, length, opts = {}) {
        const t = ctx.currentTime + at;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = opts.type || 'sine';
        osc.frequency.setValueAtTime(freq, t);
        if (opts.glide) osc.frequency.exponentialRampToValueAtTime(freq * opts.glide, t + length);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(opts.level || 0.07, t + (opts.attack || 0.01));
        gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
        osc.connect(gain);
        gain.connect(opts.into || master);
        osc.start(t);
        osc.stop(t + length + 0.05);
    }

    function bell(freq, at, length, level) {
        [[1, 1], [2.01, 0.45], [3.02, 0.22], [4.17, 0.12]].forEach(([mul, amp]) => {
            tone(freq * mul, at, (length / mul) * 1.5, { level: level * amp, attack: 0.005 });
        });
    }

    function warmFilter(open, length) {
        const t = ctx.currentTime;
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(350, t);
        filter.frequency.exponentialRampToValueAtTime(open, t + length * 0.4);
        filter.frequency.exponentialRampToValueAtTime(500, t + length);
        filter.connect(master);
        return filter;
    }

    const SOUNDS = {
        chime() {
            [1046.5, 1318.5, 1568, 2093].forEach((f, n) => {
                tone(f, 0.16 + n * 0.07, 0.85, { level: 0.055 });
                tone(f * 2, 0.16 + n * 0.07, 0.35, { level: 0.012 });
            });
        },
        hum() {
            const filter = warmFilter(900, 2.0);
            [130.8, 196, 261.6].forEach((f, n) => {
                tone(f, 0.1, 2.0, { level: 0.065 - n * 0.015, attack: 0.5, into: filter });
            });
        },
        deepbell() {
            bell(196, 0.12, 2.2, 0.08);
            tone(98, 0.12, 1.8, { level: 0.035, attack: 0.05 });
        }
    };

    function playMoodSound(mood) {
        const audioOn = window.telemetryAudio ? window.telemetryAudio.enabled : (read(SOUND_KEY) !== 'off');
        if (!audioOn || !audio()) return;
        const fn = SOUNDS[SOUND_CHOICE[mood]];
        if (!fn) return;
        if (ctx.state === 'running') fn();
        else ctx.resume().then(fn, fn);
    }

    function setMood(mood, animate) {
        const from = moods.indexOf(root.dataset.mood);
        const i = moods.indexOf(mood);
        if (i < 0 || i === from) return;

        root.dataset.mood = mood;
        toggle.style.setProperty('--i', i);
        stops.forEach((s, n) => {
            s.setAttribute('aria-checked', n === i ? 'true' : 'false');
            s.tabIndex = n === i ? 0 : -1;
        });
        write(KEY, mood);
        if (!animate) return;

        playMoodSound(mood);

        if (face && face.animate && !reduced.matches) {
            const stretch = 1 + 0.16 * Math.abs(i - from);
            face.animate(
                [
                    { transform: 'scale(1, 1)' },
                    { transform: `scale(${stretch}, ${2 - stretch})`, offset: 0.45 },
                    { transform: 'scale(0.96, 1.04)', offset: 0.8 },
                    { transform: 'scale(1, 1)' }
                ],
                { duration: 640, easing: 'ease-in-out' }
            );
        }
    }

    stops.forEach(s => {
        s.addEventListener('click', (e) => {
            e.stopPropagation();
            setMood(s.dataset.mood, true);
        });
    });

    toggle.addEventListener('keydown', (e) => {
        const i = moods.indexOf(root.dataset.mood);
        const nextMap = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: moods.length - 1 };
        let next = nextMap[e.key];
        if (next === undefined) return;
        e.preventDefault();
        next = (next + moods.length) % moods.length;
        setMood(moods[next], true);
        stops[next].focus();
    });

    // Default to 'dark' unless user previously picked 'light' or 'sunset'
    const saved = read(KEY);
    const start = moods.includes(saved) ? saved : 'dark';
    root.classList.add('is-instant');
    setMood(start, false);
    requestAnimationFrame(() => {
        requestAnimationFrame(() => root.classList.remove('is-instant'));
    });
})();
