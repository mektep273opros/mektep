/**
 * CANVAS-АНИМАЦИЯ НОЧНОГО НЕБА (СНЕГ + МЕРЦАЮЩИЕ ЗВЕЗДЫ)
 * + СИНТЕЗАТОР МЯГКИХ НОВОГОДНИХ ЗВУКОВ (WEB AUDIO API, БЕЗ MP3)
 */

export function initWinterSky(canvas) {
  if (!canvas) return () => {};
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  let width = 0;
  let height = 0;
  let dpr = 1;
  let rafId = 0;
  let resizeTimer = null;

  const prefersReducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let stars = [];
  let snowflakes = [];

  function createParticles() {
    const area = width * height;
    const starCount = Math.min(130, Math.max(45, Math.floor(area / 14000)));
    const flakeCount = prefersReducedMotion
      ? 35
      : Math.min(140, Math.max(50, Math.floor(area / 11500)));

    stars = Array.from({ length: starCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height * 0.85,
      r: Math.random() * 1.5 + 0.4,
      baseAlpha: Math.random() * 0.55 + 0.25,
      phase: Math.random() * Math.PI * 2,
      speed: Math.random() * 0.018 + 0.006,
      tint: Math.random() > 0.78 ? '255, 232, 175' : '220, 238, 255',
    }));

    snowflakes = Array.from({ length: flakeCount }, () => {
      const layer = Math.random(); // 0 = дальние мелкие, 1 = ближние крупные
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        r: 1.0 + layer * 2.8,
        speedY: (0.28 + layer * 0.95) * (prefersReducedMotion ? 0.35 : 1),
        driftAmp: 0.2 + layer * 0.65,
        driftFreq: 0.006 + Math.random() * 0.014,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.25 + layer * 0.6,
      };
    });
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    createParticles();
  }

  function onResize() {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resize, 150);
  }

  let tick = 0;

  function draw() {
    tick += 1;
    ctx.clearRect(0, 0, width, height);

    // Мерцающие звезды
    for (let i = 0; i < stars.length; i += 1) {
      const s = stars[i];
      const twinkle = 0.55 + 0.45 * Math.sin(tick * s.speed + s.phase);
      const alpha = s.baseAlpha * twinkle;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${s.tint}, ${alpha.toFixed(3)})`;
      ctx.fill();
    }

    // Падающие снежинки
    for (let i = 0; i < snowflakes.length; i += 1) {
      const f = snowflakes[i];
      f.y += f.speedY;
      f.x += Math.sin(tick * f.driftFreq + f.phase) * f.driftAmp;

      if (f.y > height + 8) {
        f.y = -8;
        f.x = Math.random() * width;
      }
      if (f.x > width + 8) f.x = -8;
      if (f.x < -8) f.x = width + 8;

      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(240, 248, 255, ${f.alpha.toFixed(3)})`;
      ctx.fill();
    }

    rafId = requestAnimationFrame(draw);
  }

  resize();
  window.addEventListener('resize', onResize, { passive: true });
  rafId = requestAnimationFrame(draw);

  return () => {
    cancelAnimationFrame(rafId);
    window.removeEventListener('resize', onResize);
    clearTimeout(resizeTimer);
  };
}

/**
 * Синтезатор мягких новогодних звуков через Web Audio API.
 * По умолчанию звук ВЫКЛЮЧЕН.
 */
class FestiveSoundFX {
  constructor() {
    this.enabled = false;
    this.ctx = null;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  isEnabled() {
    return this.enabled;
  }

  setEnabled(value) {
    this.enabled = Boolean(value);
    if (this.enabled) {
      this.ensureContext();
      this.playTone(1046.5, 0.25, 0.06, 'sine');
    }
    return this.enabled;
  }

  toggle() {
    return this.setEnabled(!this.enabled);
  }

  playTone(freq, duration = 0.45, peakGain = 0.07, type = 'sine', delay = 0) {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.04);
  }

  /** Мягкий перезвон стеклянного шарика при выборе учителя */
  playSelect() {
    if (!this.enabled) return;
    this.playTone(1318.5, 0.5, 0.065, 'sine', 0);      // E6
    this.playTone(2637.0, 0.35, 0.02, 'triangle', 0); // обертон
    this.playTone(1567.98, 0.55, 0.05, 'sine', 0.06); // G6
  }

  /** Нежный звук снятия выбора */
  playDeselect() {
    if (!this.enabled) return;
    this.playTone(987.77, 0.28, 0.045, 'sine', 0);   // B5
    this.playTone(783.99, 0.32, 0.035, 'sine', 0.05); // G5
  }

  /** Мягкое предупреждение при попытке выбрать 6-го учителя */
  playLimit() {
    if (!this.enabled) return;
    this.playTone(392.0, 0.16, 0.05, 'triangle', 0);
    this.playTone(329.63, 0.22, 0.045, 'triangle', 0.08);
  }

  /** Волшебный новогодний арпеджио-перезвон после отправки голоса */
  playSuccess() {
    if (!this.enabled) return;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
    notes.forEach((freq, idx) => {
      const delay = idx * 0.075;
      this.playTone(freq, 0.85, 0.06, 'sine', delay);
      this.playTone(freq * 2, 0.45, 0.018, 'triangle', delay);
    });
  }
}

export const soundFX = new FestiveSoundFX();
