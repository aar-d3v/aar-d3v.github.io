/* ==========================================================================
   COMPONENT: 3-STOP TELEMETRY MOOD ENGINE (DARK / SUNSET / LIGHT)
   ========================================================================== */

(function initThemeEngine() {
  const STORAGE_KEY = 'aar_spatial_mood';
  const MOODS = ['dark', 'sunset', 'light'];
  const root = document.documentElement;

  const ICONS = {
    dark: `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="square" aria-hidden="true">
        <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z"/>
      </svg>
    `,
    sunset: `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="square" aria-hidden="true">
        <path d="M12 4v3M4.9 8.9l2.1 2.1M19.1 8.9l-2.1 2.1"/>
        <path d="M7 16a5 5 0 0 1 10 0"/>
        <line x1="3" y1="16" x2="21" y2="16"/>
        <line x1="6" y1="20" x2="18" y2="20"/>
      </svg>
    `,
    light: `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="square" aria-hidden="true">
        <circle cx="12" cy="12" r="4"/>
        <g class="sun-rays">
          <line x1="12" y1="2.5" x2="12" y2="5"/>
          <line x1="12" y1="19" x2="12" y2="21.5"/>
          <line x1="2.5" y1="12" x2="5" y2="12"/>
          <line x1="19" y1="12" x2="21.5" y2="12"/>
          <line x1="5.3" y1="5.3" x2="7.1" y2="7.1"/>
          <line x1="16.9" y1="16.9" x2="18.7" y2="18.7"/>
          <line x1="18.7" y1="5.3" x2="16.9" y2="7.1"/>
          <line x1="7.1" y1="16.9" x2="5.3" y2="18.7"/>
        </g>
      </svg>
    `
  };

  let audioCtx = null;
  function playMoodCue(mood) {
    try {
      if (window.spatialSound && window.spatialSound.enabled === false) return;
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === 'suspended') audioCtx.resume();

      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);

      if (mood === 'light') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(587.33, now);
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.14);
      } else if (mood === 'sunset') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(329.63, now);
        osc.frequency.exponentialRampToValueAtTime(261.63, now + 0.16);
      } else {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(146.83, now + 0.18);
      }

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.035, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);

      osc.start(now);
      osc.stop(now + 0.22);
    } catch (_) {
      // Audio playback optional
    }
  }

  function applyMood(mood, withAudio = false) {
    const validMood = MOODS.includes(mood) ? mood : 'dark';
    if (validMood === 'dark') {
      root.removeAttribute('data-mood');
    } else {
      root.setAttribute('data-mood', validMood);
    }

    try {
      localStorage.setItem(STORAGE_KEY, validMood);
    } catch (_) {
      // Storage may be restricted
    }

    document.querySelectorAll('.theme-mood-btn').forEach((btn) => {
      const active = btn.dataset.moodBtn === validMood;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    if (withAudio) playMoodCue(validMood);

    window.dispatchEvent(new CustomEvent('spatial:moodchange', { detail: { mood: validMood } }));
  }

  function mountThemeRail() {
    if (document.querySelector('.theme-hud-rail')) return;

    const rail = document.createElement('aside');
    rail.className = 'theme-hud-rail';
    rail.setAttribute('aria-label', 'Atmosphere Theme Switcher');

    const tag = document.createElement('span');
    tag.className = 'theme-rail-tag';
    tag.textContent = 'LUM';
    rail.appendChild(tag);

    const labels = {
      dark: 'DARK // VOID',
      sunset: 'SUNSET // DUSK',
      light: 'LIGHT // DAY'
    };

    MOODS.forEach((mood) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'theme-mood-btn';
      btn.dataset.moodBtn = mood;
      btn.dataset.label = labels[mood];
      btn.setAttribute('aria-label', `Switch theme to ${mood}`);
      btn.setAttribute('aria-pressed', 'false');
      btn.innerHTML = ICONS[mood];
      btn.addEventListener('click', () => applyMood(mood, true));
      rail.appendChild(btn);
    });

    document.body.appendChild(rail);
  }

  function bootstrap() {
    let savedMood = 'dark';
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (MOODS.includes(stored)) savedMood = stored;
    } catch (_) {
      savedMood = 'dark';
    }

    if (document.readyState === 'loading') {
      applyMood(savedMood, false);
      document.addEventListener('DOMContentLoaded', () => {
        mountThemeRail();
        applyMood(savedMood, false);
      });
    } else {
      mountThemeRail();
      applyMood(savedMood, false);
    }
  }

  window.setSpatialMood = (mood) => applyMood(mood, true);
  bootstrap();
})();
