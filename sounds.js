const Sounds = (() => {
  let ctx = null;

  function getCtx() {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    // Resume if suspended (browser autoplay policy)
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function blob({ pitch = 1, volume = 0.35, duration = 0.18 } = {}) {
    const ac  = getCtx();
    const now = ac.currentTime;

    // Slight random pitch variation so every click feels alive
    const base = (320 + Math.random() * 120) * pitch;

    const osc  = ac.createOscillator();
    const gain = ac.createGain();

    // Soft lowpass to round off the tone
    const filter = ac.createBiquadFilter();
    filter.type            = 'lowpass';
    filter.frequency.value = 1800;

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);

    osc.type = 'sine';
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 0.38, now + duration);

    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  // Exposed variants
  return {
    tap:     ()  => blob({ pitch: 1,    volume: 0.3,  duration: 0.15 }),
    correct: ()  => blob({ pitch: 1.6,  volume: 0.4,  duration: 0.22 }),
    wrong:   ()  => blob({ pitch: 0.55, volume: 0.35, duration: 0.20 }),
    start:   ()  => blob({ pitch: 1.25, volume: 0.38, duration: 0.18 }),
  };
})();

// Play a tap blob on every button click across the whole page
document.addEventListener('click', e => {
  if (e.target.closest('button, .btn-level, .counter-card, a.back-link')) {
    Sounds.tap();
  }
}, true);
