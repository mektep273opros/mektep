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

const BG_MUSIC_SRC = './audio/bg-music.mp3';
const BG_MUSIC_TARGET_VOLUME = 0.35;
const BG_MUSIC_FADE_MS = 1200;
const BG_MUSIC_START_SEC = 10;
const SOUND_PREF_KEY = 'mektep_sound_enabled_v1';
const UNLOCK_EVENTS = ['pointerdown', 'touchstart', 'click', 'keydown'];

/**
 * Синтезатор мягких новогодних звуков (Web Audio API)
 * + фоновая новогодняя музыка (audio/bg-music.mp3) с «умным» автозапуском.
 * По умолчанию звук ВКЛЮЧЁН (если пользователь не выключил его в текущей сессии).
 */
class FestiveSoundFX {
  constructor() {
    let savedOff = false;
    try {
      savedOff = sessionStorage.getItem(SOUND_PREF_KEY) === '0';
    } catch {
      savedOff = false;
    }

    this.enabled = !savedOff;
    this.ctx = null;
    this.audio = null;
    this.bgUnavailable = false;
    this.isBgPlaying = false;
    this.hasAppliedInitialOffset = false;
    this.pausedByVisibility = false;
    this.fadeRafId = 0;
    this.unlockListenersAttached = false;
    this.visibilityBound = false;
    this.listeners = new Set();

    this._handleFirstInteract = this._handleFirstInteract.bind(this);
    this._handleVisibilityChange = this._handleVisibilityChange.bind(this);
  }

  onChange(fn) {
    if (typeof fn !== 'function') return () => {};
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  notifyChange() {
    const payload = { enabled: this.enabled, playing: this.isBgPlaying };
    this.listeners.forEach((fn) => {
      try {
        fn(payload);
      } catch {
        // ignore listener errors
      }
    });
  }

  isMusicPlaying() {
    return Boolean(this.enabled && this.isBgPlaying && !this.bgUnavailable);
  }

  setAudioVolume(audio, vol) {
    try {
      audio.volume = Math.max(0, Math.min(1, vol));
    } catch {
      // На iOS Safari свойство volume может быть доступно только для чтения
    }
  }

  applyStartOffset(force = false) {
    if (!this.audio || this.bgUnavailable) return;
    if (this.audio.readyState < 1) return;
    if (force || !this.hasAppliedInitialOffset || this.audio.currentTime < BG_MUSIC_START_SEC - 0.5) {
      try {
        if (!Number.isFinite(this.audio.duration) || this.audio.duration > BG_MUSIC_START_SEC) {
          this.audio.currentTime = BG_MUSIC_START_SEC;
        }
        this.hasAppliedInitialOffset = true;
      } catch {
        // повторим при loadedmetadata / playing
      }
    }
  }

  ensureBgAudio() {
    if (this.bgUnavailable) return null;
    if (this.audio) return this.audio;

    const audio = new Audio(BG_MUSIC_SRC);
    audio.loop = true;
    audio.preload = 'auto';
    audio.playsInline = true;
    audio.setAttribute('playsinline', '');
    audio.setAttribute('webkit-playsinline', '');
    this.setAudioVolume(audio, 0);

    audio.addEventListener('loadedmetadata', () => {
      this.applyStartOffset(false);
    });

    audio.addEventListener('playing', () => {
      this.applyStartOffset(false);
      this.isBgPlaying = true;
      this.notifyChange();
    });

    audio.addEventListener('pause', () => {
      this.isBgPlaying = false;
      this.notifyChange();
    });

    audio.addEventListener('timeupdate', () => {
      if (!audio.paused && audio.currentTime < BG_MUSIC_START_SEC - 0.5) {
        this.applyStartOffset(true);
      }
    });

    audio.addEventListener('error', () => {
      this.bgUnavailable = true;
      this.stopFade();
      this.detachUnlockListeners();
      this.isBgPlaying = false;
      this.notifyChange();
    });

    this.audio = audio;
    return audio;
  }

  stopFade() {
    if (this.fadeRafId) {
      cancelAnimationFrame(this.fadeRafId);
      this.fadeRafId = 0;
    }
  }

  fadeInBgMusic() {
    this.stopFade();
    if (!this.audio || !this.enabled || this.audio.paused) return;

    this.setAudioVolume(this.audio, 0);
    const start = performance.now();

    const step = (now) => {
      if (!this.enabled || !this.audio || this.audio.paused) {
        this.fadeRafId = 0;
        return;
      }
      const progress = Math.min(1, (now - start) / BG_MUSIC_FADE_MS);
      this.setAudioVolume(this.audio, progress * BG_MUSIC_TARGET_VOLUME);
      if (progress < 1) {
        this.fadeRafId = requestAnimationFrame(step);
      } else {
        this.fadeRafId = 0;
      }
    };

    this.fadeRafId = requestAnimationFrame(step);
  }

  startBgMusic() {
    if (!this.enabled || this.bgUnavailable || document.hidden) {
      return Promise.resolve(false);
    }

    const audio = this.ensureBgAudio();
    if (!audio) return Promise.resolve(false);

    if (!audio.paused) {
      this.isBgPlaying = true;
      this.notifyChange();
      return Promise.resolve(true);
    }

    this.applyStartOffset(false);
    this.setAudioVolume(audio, 0);

    let playPromise;
    try {
      playPromise = audio.play();
    } catch (err) {
      this.isBgPlaying = false;
      if (err && err.name === 'NotSupportedError') {
        this.bgUnavailable = true;
        this.detachUnlockListeners();
      } else if (this.enabled && !this.bgUnavailable) {
        this.attachUnlockListeners();
      }
      this.notifyChange();
      return Promise.resolve(false);
    }

    if (playPromise && typeof playPromise.then === 'function') {
      return playPromise
        .then(() => {
          if (!this.enabled || document.hidden) {
            audio.pause();
            return false;
          }
          this.applyStartOffset(false);
          this.isBgPlaying = true;
          this.detachUnlockListeners();
          this.fadeInBgMusic();
          this.notifyChange();
          return true;
        })
        .catch((err) => {
          this.isBgPlaying = false;
          if (err && err.name === 'NotSupportedError') {
            this.bgUnavailable = true;
            this.detachUnlockListeners();
          } else if (this.enabled && !this.bgUnavailable) {
            this.attachUnlockListeners();
          }
          this.notifyChange();
          return false;
        });
    }

    this.applyStartOffset(false);
    this.isBgPlaying = true;
    this.detachUnlockListeners();
    this.fadeInBgMusic();
    this.notifyChange();
    return Promise.resolve(true);
  }

  pauseBgMusic() {
    this.stopFade();
    if (this.audio && !this.audio.paused) {
      this.audio.pause();
    }
    this.isBgPlaying = false;
    this.notifyChange();
  }

  attachUnlockListeners() {
    if (this.unlockListenersAttached || !this.enabled || this.bgUnavailable) return;
    this.unlockListenersAttached = true;
    UNLOCK_EVENTS.forEach((evt) => {
      document.addEventListener(evt, this._handleFirstInteract, { once: true, capture: true });
    });
  }

  detachUnlockListeners() {
    if (!this.unlockListenersAttached) return;
    this.unlockListenersAttached = false;
    UNLOCK_EVENTS.forEach((evt) => {
      document.removeEventListener(evt, this._handleFirstInteract, { capture: true });
    });
  }

  _handleFirstInteract(ev) {
    if (!this.enabled || this.bgUnavailable) {
      this.detachUnlockListeners();
      return;
    }
    if (ev && ev.target && typeof ev.target.closest === 'function' && ev.target.closest('#sound-toggle')) {
      return;
    }
    this.ensureContext();
    this.startBgMusic();
  }

  bindVisibilityListener() {
    if (this.visibilityBound) return;
    this.visibilityBound = true;
    document.addEventListener('visibilitychange', this._handleVisibilityChange);
  }

  _handleVisibilityChange() {
    if (document.hidden) {
      if (this.audio && !this.audio.paused) {
        this.pausedByVisibility = true;
        this.pauseBgMusic();
      }
    } else if (this.pausedByVisibility && this.enabled && !this.bgUnavailable) {
      this.pausedByVisibility = false;
      this.startBgMusic();
    }
  }

  initBackgroundMusic() {
    this.bindVisibilityListener();
    if (this.enabled && !this.bgUnavailable) {
      this.ensureBgAudio();
      this.startBgMusic();
    }
    this.notifyChange();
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

  setEnabled(value, { persist = true, playFeedback = true } = {}) {
    this.enabled = Boolean(value);
    if (persist) {
      try {
        sessionStorage.setItem(SOUND_PREF_KEY, this.enabled ? '1' : '0');
      } catch {
        // ignore storage errors
      }
    }
    if (this.enabled) {
      this.pausedByVisibility = false;
      this.ensureContext();
      if (playFeedback) {
        this.playTone(1046.5, 0.25, 0.06, 'sine');
      }
      this.startBgMusic();
    } else {
      this.pausedByVisibility = false;
      this.detachUnlockListeners();
      this.pauseBgMusic();
    }
    this.notifyChange();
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
