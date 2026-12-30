/* ==========================================================================
   Monika's Cinematic Scroll-Driven Birthday Website
   Reusable SceneSequenceController · GSAP ScrollTrigger · Audio Engine
   Vanilla ES6+ · Mobile-First · Zero Flicker · Progressive Lazy Loading
   ========================================================================== */

(() => {
  "use strict";

  const REDUCED_MOTION = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const IS_MOBILE_QUERY = window.matchMedia("(max-width: 767px)");

  // Exact 9:16 fallback manifest generated from assets/video/video(9 by16)/{1..6}.mp4
  // Ensures seamless playback even if opened via file:// without fetch()
  const FALLBACK_MANIFEST = {
    orientation: "portrait-9x16",
    desktopBreakpoint: 768,
    scenes: {
      scene1: { id: "scene1", frameCount: 60,  fallback: "assets/images/gift-closed.jpg",  desktop: { basePath: "assets/frames/scene1/", width: 720, height: 1280 }, mobile: { basePath: "assets/frames-mobile/scene1/", width: 480, height: 854 } },
      scene2: { id: "scene2", frameCount: 96,  fallback: "assets/images/gift-open.jpg",    desktop: { basePath: "assets/frames/scene2/", width: 720, height: 1280 }, mobile: { basePath: "assets/frames-mobile/scene2/", width: 480, height: 854 } },
      scene3: { id: "scene3", frameCount: 60,  fallback: "assets/images/hero-cake.jpg",    desktop: { basePath: "assets/frames/scene3/", width: 720, height: 1280 }, mobile: { basePath: "assets/frames-mobile/scene3/", width: 480, height: 854 } },
      scene4: { id: "scene4", frameCount: 104, fallback: "assets/images/gift-open.jpg",    desktop: { basePath: "assets/frames/scene4/", width: 720, height: 1280 }, mobile: { basePath: "assets/frames-mobile/scene4/", width: 480, height: 854 } },
      scene5: { id: "scene5", frameCount: 132, fallback: "assets/images/wish-cake.jpg",    desktop: { basePath: "assets/frames/scene5/", width: 720, height: 1280 }, mobile: { basePath: "assets/frames-mobile/scene5/", width: 480, height: 854 } },
      scene6: { id: "scene6", frameCount: 110, fallback: "assets/images/closing-heart.jpg", desktop: { basePath: "assets/frames/scene6/", width: 720, height: 1280 }, mobile: { basePath: "assets/frames-mobile/scene6/", width: 480, height: 854 } },
    },
  };

  const SCENE_ORDER = ["scene1", "scene2", "scene3", "scene4", "scene5", "scene6"];

  // DOM Hooks
  const preloader = document.getElementById("preloader");
  const preloaderFill = document.getElementById("preloader-fill");
  const preloaderMeta = document.getElementById("preloader-meta");
  const progressBar = document.getElementById("scroll-progress-bar");
  const announcer = document.getElementById("live-announcer");
  const chapterDots = Array.from(document.querySelectorAll(".chapter-dot"));

  const openSurpriseBtn = document.getElementById("open-surprise-btn");
  const toggleLetterBtn = document.getElementById("toggle-letter-btn");
  const closeLetterBtn = document.getElementById("close-letter-btn");
  const letterDrawer = document.getElementById("letter-drawer");

  const wishPrompt = document.getElementById("wish-prompt");
  const wishDone = document.getElementById("wish-done");
  const makeWishBtn = document.getElementById("make-wish-btn");
  const relightBtn = document.getElementById("relight-btn");
  const replayBtn = document.getElementById("replay-journey-btn");

  const musicToggleBtn = document.getElementById("music-toggle");
  const musicMuteBtn = document.getElementById("music-mute-btn");
  const musicStatusLabel = document.getElementById("music-status-label");

  const starCanvas = document.getElementById("starfield-canvas");
  const celebCanvas = document.getElementById("celebration-canvas");

  function padFrame(index1Based) {
    return `frame_${String(index1Based).padStart(4, "0")}.webp`;
  }

  function announce(msg) {
    if (!announcer) return;
    announcer.textContent = "";
    requestAnimationFrame(() => {
      announcer.textContent = msg;
    });
  }

  function clamp01(v) {
    return Math.min(1, Math.max(0, v));
  }

  /* ========================================================================
     1. Audio Engine — Optional MP3 + Graceful Web Audio Celesta Fallback
        Smooth volume fades · No forced autoplay · Non-overlapping SFX
     ======================================================================== */

  class BirthdayAudioEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.isPlaying = false;
      this.isMuted = false;
      this.synthTimer = null;
      this.noteIndex = 0;
      this.lastSfxTime = 0;
      this.fadeRaf = null;
      this.bgmVolume = 0.62;
      this.sfxVolume = 0.65;

      // Directly wire generated stereo MP3 soundtrack & SFX (works on http(s) AND file://)
      this.bgmEl = new Audio("assets/audio/birthday-music.mp3");
      this.bgmEl.loop = true;
      this.bgmEl.preload = "auto";
      this.bgmEl.volume = 0;

      this.popEl = new Audio("assets/audio/surprise-pop.mp3");
      this.popEl.preload = "auto";
      this.popEl.volume = this.sfxVolume;

      this.sparkleEl = new Audio("assets/audio/wish-sparkle.mp3");
      this.sparkleEl.preload = "auto";
      this.sparkleEl.volume = this.sfxVolume;

      this.hasExternal = { bgm: true, pop: true, sparkle: true };
      this.usingExternal = true;

      this.bgmEl.addEventListener("error", () => {
        this.hasExternal.bgm = false;
        this.usingExternal = false;
      });
      this.popEl.addEventListener("error", () => {
        this.hasExternal.pop = false;
      });
      this.sparkleEl.addEventListener("error", () => {
        this.hasExternal.sparkle = false;
      });
    }

    ensureContext() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.isMuted ? 0 : 0.0001;
        this.masterGain.connect(this.ctx.destination);
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    fadeGain(target, durationSec = 0.8) {
      if (this.masterGain && this.ctx) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
        this.masterGain.gain.linearRampToValueAtTime(target, now + durationSec);
      }
      if (this.bgmEl) {
        if (this.fadeRaf) cancelAnimationFrame(this.fadeRaf);
        const startVol = this.bgmEl.volume;
        const clampedTarget = Math.max(0, Math.min(1, target));
        const startTime = performance.now();
        const ms = Math.max(40, durationSec * 1000);
        const tick = (t) => {
          const p = clamp01((t - startTime) / ms);
          this.bgmEl.volume = startVol + (clampedTarget - startVol) * p;
          if (p < 1) this.fadeRaf = requestAnimationFrame(tick);
          else this.fadeRaf = null;
        };
        this.fadeRaf = requestAnimationFrame(tick);
      }
    }

    playCelestaNote(freq, startTime, duration = 1.6, volume = 0.2) {
      const ctx = this.ctx;
      if (!ctx || !this.masterGain) return;

      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      const overGain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, startTime);

      overtone.type = "triangle";
      overtone.frequency.setValueAtTime(freq * 2, startTime);

      overGain.gain.setValueAtTime(0.055, startTime);
      overGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration * 0.52);

      filter.type = "lowpass";
      filter.frequency.setValueAtTime(2700, startTime);

      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(volume, startTime + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      osc.connect(filter);
      overtone.connect(overGain);
      overGain.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      osc.start(startTime);
      overtone.start(startTime);
      osc.stop(startTime + duration + 0.04);
      overtone.stop(startTime + duration + 0.04);
    }

    startSynthLoop() {
      if (this.synthTimer) return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      const F3 = 174.61, G3 = 196.0, Bb3 = 233.08, C4 = 261.63, D4 = 293.66;
      const E4 = 329.63, F4 = 349.23, G4 = 392.0, A4 = 440.0, Bb4 = 466.16, C5 = 523.25;

      const phrase = [
        [C4, 0.7, F3], [C4, 0.35, null], [D4, 1.0, F3], [C4, 1.0, F3], [F4, 1.0, A4 * 0.5], [E4, 1.9, C4 * 0.5],
        [C4, 0.7, C4 * 0.5], [C4, 0.35, null], [D4, 1.0, G3], [C4, 1.0, Bb3], [G4, 1.0, C4], [F4, 1.9, F3],
        [C4, 0.7, F3], [C4, 0.35, null], [C5, 1.0, F4 * 0.5], [A4, 1.0, C4], [F4, 1.0, A4 * 0.5], [E4, 1.0, Bb3], [D4, 1.4, Bb3],
        [Bb4, 0.7, Bb3], [Bb4, 0.35, null], [A4, 1.0, F3], [F4, 1.0, C4], [G4, 1.0, C4], [F4, 2.3, F3],
        [null, 1.3, null],
      ];

      const beatMs = 460;
      const tick = () => {
        if (!this.isPlaying || this.usingExternal) return;
        const [melody, beats, bass] = phrase[this.noteIndex];
        const now = this.ctx.currentTime + 0.03;
        if (melody) this.playCelestaNote(melody, now, Math.max(1.2, beats * 1.15), 0.16);
        if (bass) this.playCelestaNote(bass, now, Math.max(1.6, beats * 1.5), 0.085);
        this.noteIndex = (this.noteIndex + 1) % phrase.length;
        this.synthTimer = window.setTimeout(tick, beats * beatMs);
      };
      tick();
    }

    stopSynthLoop() {
      if (this.synthTimer) {
        clearTimeout(this.synthTimer);
        this.synthTimer = null;
      }
    }

    play() {
      if (this.isPlaying) return;
      this.isPlaying = true;
      const targetVol = this.isMuted ? 0 : this.bgmVolume;

      if (this.bgmEl && this.hasExternal.bgm) {
        this.usingExternal = true;
        this.bgmEl.play()
          .then(() => this.fadeGain(targetVol, 1.0))
          .catch(() => {
            this.usingExternal = false;
            this.ensureContext();
            this.fadeGain(targetVol, 0.9);
            this.startSynthLoop();
          });
      } else {
        this.usingExternal = false;
        this.ensureContext();
        this.fadeGain(targetVol, 0.9);
        this.startSynthLoop();
      }
      this.updateUI();
    }

    pause() {
      this.isPlaying = false;
      this.fadeGain(0, 0.35);
      this.stopSynthLoop();
      if (this.bgmEl) {
        window.setTimeout(() => {
          if (!this.isPlaying) this.bgmEl.pause();
        }, 360);
      }
      this.updateUI();
    }

    togglePlay() {
      if (this.isPlaying) {
        this.pause();
        announce("Background music paused");
      } else {
        if (this.isMuted) this.setMuted(false);
        this.play();
        announce("Background music playing");
      }
    }

    setMuted(muted) {
      this.isMuted = muted;
      this.fadeGain(muted ? 0 : this.isPlaying ? this.bgmVolume : 0, 0.25);
      if (this.popEl) this.popEl.volume = muted ? 0 : this.sfxVolume;
      if (this.sparkleEl) this.sparkleEl.volume = muted ? 0 : this.sfxVolume;
      this.updateUI();
    }

    toggleMute() {
      this.setMuted(!this.isMuted);
      announce(this.isMuted ? "Sound muted" : "Sound unmuted");
    }

    canTriggerSfx(cooldownMs = 550) {
      const now = performance.now();
      if (this.isMuted || now - this.lastSfxTime < cooldownMs) return false;
      this.lastSfxTime = now;
      return true;
    }

    playGiftChime() {
      if (!this.canTriggerSfx(600)) return;
      if (this.popEl && this.hasExternal.pop) {
        this.popEl.currentTime = 0;
        this.popEl.volume = this.sfxVolume;
        this.popEl.play().catch(() => {});
        return;
      }
      const ctx = this.ensureContext();
      if (!ctx) return;
      this.fadeGain(this.bgmVolume, 0.12);
      const now = ctx.currentTime + 0.02;
      [349.23, 440.0, 523.25, 659.25, 698.46, 880.0, 1046.5].forEach((freq, i) => {
        this.playCelestaNote(freq, now + i * 0.068, 1.8, 0.14);
      });
    }

    playWishSparkle() {
      if (!this.canTriggerSfx(650)) return;
      if (this.sparkleEl && this.hasExternal.sparkle) {
        this.sparkleEl.currentTime = 0;
        this.sparkleEl.volume = this.sfxVolume;
        this.sparkleEl.play().catch(() => {});
        return;
      }
      const ctx = this.ensureContext();
      if (!ctx) return;
      this.fadeGain(this.bgmVolume, 0.12);
      const now = ctx.currentTime + 0.02;

      // Soft airy candle breath whoosh
      const size = Math.floor(ctx.sampleRate * 0.46);
      const buf = ctx.createBuffer(1, size, ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < size; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / size);
      const noise = ctx.createBufferSource();
      noise.buffer = buf;

      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(920, now);
      filter.frequency.exponentialRampToValueAtTime(280, now + 0.46);
      filter.Q.value = 1.6;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.2, now + 0.06);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.46);

      noise.connect(filter);
      filter.connect(g);
      g.connect(this.masterGain);
      noise.start(now);

      [587.33, 698.46, 880.0, 1046.5, 1396.91].forEach((freq, i) => {
        this.playCelestaNote(freq, now + 0.14 + i * 0.075, 1.9, 0.11);
      });
    }

    updateUI() {
      musicToggleBtn?.classList.toggle("is-playing", this.isPlaying);
      musicToggleBtn?.classList.toggle("is-paused", !this.isPlaying);
      musicToggleBtn?.classList.toggle("is-muted", this.isMuted);
      musicToggleBtn?.setAttribute("aria-pressed", String(this.isPlaying));
      musicToggleBtn?.setAttribute(
        "aria-label",
        this.isPlaying ? "Pause birthday background music" : "Play birthday background music"
      );
      if (musicStatusLabel) musicStatusLabel.textContent = this.isPlaying ? "Playing" : "Music";
      musicMuteBtn?.classList.toggle("is-muted", this.isMuted);
      musicMuteBtn?.setAttribute("aria-pressed", String(this.isMuted));
      musicMuteBtn?.setAttribute("aria-label", this.isMuted ? "Unmute sound" : "Mute sound");
    }
  }

  const audio = new BirthdayAudioEngine();
  musicToggleBtn?.addEventListener("click", () => audio.togglePlay());
  musicMuteBtn?.addEventListener("click", () => audio.toggleMute());

  /* ========================================================================
     2. Ambient Starfield & One-Shot Sparkle Burst Canvases
     ======================================================================== */

  function initStarfield() {
    if (!starCanvas) return;
    const ctx = starCanvas.getContext("2d");
    if (!ctx) return;
    let width = 0, height = 0, stars = [], raf = null;
    const palette = ["#FCF4EA", "#ECC896", "#E8B3B0", "#D6B496"];

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      starCanvas.width = Math.floor(width * dpr);
      starCanvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(90, Math.max(40, Math.floor((width * height) / 15000)));
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 1.3 + 0.35,
        c: palette[Math.floor(Math.random() * palette.length)],
        p: Math.random() * Math.PI * 2,
        s: 0.0006 + Math.random() * 0.001,
        a: 0.25 + Math.random() * 0.45,
      }));
    }

    function draw(t) {
      ctx.clearRect(0, 0, width, height);
      for (const s of stars) {
        const tw = REDUCED_MOTION ? 0.85 : 0.45 + 0.55 * Math.sin(t * s.s + s.p);
        ctx.globalAlpha = s.a * tw;
        ctx.fillStyle = s.c;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (!REDUCED_MOTION) raf = requestAnimationFrame(draw);
    }

    resize();
    REDUCED_MOTION ? draw(0) : (raf = requestAnimationFrame(draw));

    let rt;
    window.addEventListener("resize", () => {
      clearTimeout(rt);
      rt = setTimeout(() => {
        resize();
        if (REDUCED_MOTION) draw(0);
      }, 200);
    });
    window.addEventListener("beforeunload", () => raf && cancelAnimationFrame(raf));
  }

  let burstParticles = [];
  let burstRaf = null;

  function resizeBurstCanvas() {
    if (!celebCanvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    celebCanvas.width = Math.floor(window.innerWidth * dpr);
    celebCanvas.height = Math.floor(window.innerHeight * dpr);
    const ctx = celebCanvas.getContext("2d");
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function launchBurst(x, y, { count = 56, spread = 1.3, power = 10.5 } = {}) {
    if (REDUCED_MOTION || !celebCanvas) return;
    const ctx = celebCanvas.getContext("2d");
    if (!ctx) return;
    resizeBurstCanvas();
    const colors = ["#ECC896", "#F7E6C9", "#E8B3B0", "#FCF4EA"];

    for (let i = 0; i < count; i++) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * spread;
      const speed = (0.38 + Math.random() * 0.85) * power;
      const life = 68 + Math.random() * 48;
      burstParticles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - Math.random() * 2,
        size: 4.5 + Math.random() * 5.5,
        color: colors[i % colors.length],
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.2,
        life, maxLife: life,
        star: Math.random() < 0.55,
      });
    }

    if (!burstRaf) {
      const tick = () => {
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
        for (let i = burstParticles.length - 1; i >= 0; i--) {
          const p = burstParticles[i];
          if (--p.life <= 0) {
            burstParticles.splice(i, 1);
            continue;
          }
          p.vx *= 0.985;
          p.vy = p.vy * 0.985 + 0.1;
          p.x += p.vx;
          p.y += p.vy;
          p.rot += p.vr;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.globalAlpha = Math.min(1, p.life / (p.maxLife * 0.42));
          ctx.fillStyle = p.color;
          if (p.star) {
            const s = p.size;
            ctx.beginPath();
            ctx.moveTo(0, -s);
            ctx.quadraticCurveTo(0, 0, s, 0);
            ctx.quadraticCurveTo(0, 0, 0, s);
            ctx.quadraticCurveTo(0, 0, -s, 0);
            ctx.quadraticCurveTo(0, 0, 0, -s);
            ctx.closePath();
            ctx.fill();
          } else {
            ctx.fillRect(-p.size * 0.5, -p.size * 0.25, p.size, p.size * 0.5);
          }
          ctx.restore();
        }
        if (burstParticles.length > 0) {
          burstRaf = requestAnimationFrame(tick);
        } else {
          ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
          burstRaf = null;
        }
      };
      burstRaf = requestAnimationFrame(tick);
    }
  }

  /* ========================================================================
     3. Bounded Concurrent Frame Loader Queue
        Keeps mobile connections smooth & responsive without overloading RAM
     ======================================================================== */

  class FrameLoaderQueue {
    constructor(maxConcurrent = 6) {
      this.maxConcurrent = maxConcurrent;
      this.active = 0;
      this.queue = [];
    }

    setLimit(n) {
      this.maxConcurrent = n;
    }

    enqueue(task, priority = 0) {
      this.queue.push({ task, priority });
      this.queue.sort((a, b) => b.priority - a.priority);
      this.drain();
    }

    clearByOwner(ownerId) {
      this.queue = this.queue.filter((item) => item.task.ownerId !== ownerId);
    }

    drain() {
      while (this.active < this.maxConcurrent && this.queue.length > 0) {
        const next = this.queue.shift();
        this.active++;
        next.task
          .run()
          .catch(() => {})
          .finally(() => {
            this.active--;
            this.drain();
          });
      }
    }
  }

  const loaderQueue = new FrameLoaderQueue(IS_MOBILE_QUERY.matches ? 4 : 6);
  IS_MOBILE_QUERY.addEventListener?.("change", (e) => {
    loaderQueue.setLimit(e.matches ? 4 : 6);
  });

  /* ========================================================================
     4. Reusable SceneSequenceController
        Drives any pinned 16:9 WebP sequence canvas with zero flicker,
        smart portrait blurred-backdrop framing, and memory eviction.
     ======================================================================== */

  class SceneSequenceController {
    constructor(sectionEl, meta, index) {
      this.id = meta.id;
      this.meta = meta;
      this.index = index;
      this.sectionEl = sectionEl;
      this.stageEl = sectionEl.querySelector(".cinema-stage");
      this.canvas = sectionEl.querySelector(".cinema-canvas");
      this.ctx = this.canvas ? this.canvas.getContext("2d", { alpha: false }) : null;

      this.frameCount = meta.frameCount;
      this.variantKey = this.pickVariantKey();
      this.basePath = this.getVariantBasePath();

      // Cache of loaded HTMLImageElement keyed by 0-based frame index
      this.frames = new Array(this.frameCount).fill(null);
      this.inFlight = new Set();
      this.failed = new Set();

      this.progress = 0;
      this.targetFrame = 0;
      this.renderedFrame = -1;
      this.drawPending = false;
      this.isLoaded = false;
      this.isFullyLoaded = false;
      this.active = index === 0;
      this.evicted = false;

      this.resizeCanvas();
    }

    pickVariantKey() {
      const mobile = window.innerWidth < 768 && this.meta.mobile;
      return mobile ? "mobile" : "desktop";
    }

    getVariantBasePath() {
      const v = this.meta[this.variantKey] || this.meta.desktop;
      return v.basePath;
    }

    resizeCanvas() {
      if (!this.canvas || !this.ctx) return;
      const rect = this.stageEl.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, IS_MOBILE_QUERY.matches ? 1.5 : 2);
      const w = Math.max(1, Math.round(rect.width * dpr));
      const h = Math.max(1, Math.round(rect.height * dpr));
      if (this.canvas.width !== w || this.canvas.height !== h) {
        this.canvas.width = w;
        this.canvas.height = h;
      }
      this.cssWidth = rect.width;
      this.cssHeight = rect.height;
      this.dpr = dpr;
      this.renderedFrame = -1;
      this.scheduleRender();
    }

    handleVariantChange() {
      const newKey = this.pickVariantKey();
      if (newKey !== this.variantKey) {
        this.variantKey = newKey;
        this.basePath = this.getVariantBasePath();
        // Keep current displayed frame until new resolution arrives
        this.evictAll(true);
        if (this.active) this.preloadProgressive();
      }
    }

    loadFrame(frameIdx, priority = 1) {
      if (
        frameIdx < 0 ||
        frameIdx >= this.frameCount ||
        this.frames[frameIdx] ||
        this.inFlight.has(frameIdx) ||
        this.failed.has(frameIdx)
      ) {
        return Promise.resolve(this.frames[frameIdx] || null);
      }

      this.inFlight.add(frameIdx);
      const url = `${this.basePath}${padFrame(frameIdx + 1)}`;

      return new Promise((resolve) => {
        loaderQueue.enqueue(
          {
            ownerId: this.id,
            run: () =>
              new Promise((done) => {
                const img = new Image();
                img.decoding = "async";
                img.onload = () => {
                  this.inFlight.delete(frameIdx);
                  this.frames[frameIdx] = img;
                  if (!this.isLoaded) {
                    this.isLoaded = true;
                    this.stageEl.classList.add("has-frames");
                    this.stageEl.classList.remove("is-buffering");
                  }
                  if (
                    frameIdx === this.targetFrame ||
                    this.renderedFrame === -1 ||
                    Math.abs(frameIdx - this.targetFrame) < Math.abs(this.renderedFrame - this.targetFrame)
                  ) {
                    this.scheduleRender();
                  }
                  this.checkCompletion();
                  resolve(img);
                  done();
                };
                img.onerror = () => {
                  this.inFlight.delete(frameIdx);
                  this.failed.add(frameIdx);
                  this.stageEl.classList.remove("is-buffering");
                  resolve(null);
                  done();
                };
                img.src = url;
              }),
          },
          priority
        );
      });
    }

    checkCompletion() {
      let loaded = 0;
      for (let i = 0; i < this.frameCount; i++) {
        if (this.frames[i] || this.failed.has(i)) loaded++;
      }
      if (loaded >= this.frameCount) {
        this.isFullyLoaded = true;
        this.stageEl.classList.remove("is-buffering");
      }
    }

    // Loads anchor frames immediately (0, ~25%, ~50%, ~75%, last) so scrubbing feels instant
    async preloadAnchors(onProgress) {
      this.evicted = false;
      if (!this.isLoaded) this.stageEl.classList.add("is-buffering");

      const anchors = [
        0,
        Math.floor(this.frameCount * 0.25),
        Math.floor(this.frameCount * 0.5),
        Math.floor(this.frameCount * 0.75),
        this.frameCount - 1,
      ];
      const unique = [...new Set(anchors)];
      let done = 0;
      await Promise.all(
        unique.map((idx, i) =>
          this.loadFrame(idx, 120 - i).then(() => {
            done++;
            if (onProgress) onProgress(done / unique.length);
          })
        )
      );
    }

    // Streams remaining frames outward from targetFrame (coarse stride first, then fill-in)
    preloadProgressive() {
      if (this.isFullyLoaded) return;
      this.evicted = false;

      // Pass 1: every 4th frame (instant coarse scrub smoothness)
      for (let i = 0; i < this.frameCount; i += 4) {
        const dist = Math.abs(i - this.targetFrame);
        this.loadFrame(i, 60 - Math.min(40, dist * 0.25));
      }
      // Pass 2: every remaining frame
      for (let i = 0; i < this.frameCount; i++) {
        if (i % 4 === 0) continue;
        const dist = Math.abs(i - this.targetFrame);
        this.loadFrame(i, 30 - Math.min(25, dist * 0.2));
      }
    }

    // Release heavy intermediate frames on distant scenes to protect mobile RAM
    evictDistantFrames(keepAnchors = true) {
      if (this.evicted) return;
      const keep = new Set(
        keepAnchors
          ? [0, Math.floor(this.frameCount * 0.5), this.frameCount - 1]
          : []
      );
      loaderQueue.clearByOwner(this.id);
      for (let i = 0; i < this.frameCount; i++) {
        if (!keep.has(i)) this.frames[i] = null;
      }
      this.isFullyLoaded = false;
      this.evicted = true;
    }

    evictAll(keepFirstRendered = false) {
      loaderQueue.clearByOwner(this.id);
      const saved = keepFirstRendered && this.renderedFrame >= 0 ? this.frames[this.renderedFrame] : null;
      this.frames = new Array(this.frameCount).fill(null);
      if (saved && this.renderedFrame >= 0) this.frames[this.renderedFrame] = saved;
      this.inFlight.clear();
      this.failed.clear();
      this.isFullyLoaded = false;
    }

    setActive(isActive) {
      this.active = isActive;
      if (isActive) {
        this.preloadProgressive();
      }
    }

    setProgress(p) {
      const clamped = clamp01(p);
      this.progress = clamped;
      const idx = Math.round(clamped * (this.frameCount - 1));
      if (idx !== this.targetFrame) {
        this.targetFrame = idx;
        if (!this.frames[idx]) {
          // Boost priority for the exact requested frame & immediate neighbors
          this.loadFrame(idx, 100);
          this.loadFrame(idx + 1, 90);
          this.loadFrame(idx - 1, 90);
        }
        this.scheduleRender();
      }
    }

    findNearestLoaded(target) {
      if (this.frames[target]) return { img: this.frames[target], idx: target };
      for (let offset = 1; offset < this.frameCount; offset++) {
        if (target - offset >= 0 && this.frames[target - offset]) {
          return { img: this.frames[target - offset], idx: target - offset };
        }
        if (target + offset < this.frameCount && this.frames[target + offset]) {
          return { img: this.frames[target + offset], idx: target + offset };
        }
      }
      return null;
    }

    scheduleRender() {
      if (this.drawPending) return;
      this.drawPending = true;
      requestAnimationFrame(() => {
        this.drawPending = false;
        this.render();
      });
    }

    render() {
      if (!this.ctx || !this.canvas) return;
      const found = this.findNearestLoaded(this.targetFrame);
      if (!found) return;
      if (found.idx === this.renderedFrame) return;

      const { img, idx } = found;
      const ctx = this.ctx;
      const cw = this.canvas.width;
      const ch = this.canvas.height;
      const iw = img.naturalWidth || 720;
      const ih = img.naturalHeight || 1280;
      const canvasAspect = cw / ch;
      const imgAspect = iw / ih;

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";

      // Warm espresso-plum base
      ctx.fillStyle = "#161014";
      ctx.fillRect(0, 0, cw, ch);

      if (canvasAspect <= 0.78) {
        // Portrait / Mobile (320px–430px phones, portrait tablets):
        // True full-bleed 9:16 edge-to-edge cover framing!
        let dw, dh, dx, dy;
        if (canvasAspect > imgAspect) {
          dw = cw;
          dh = cw / imgAspect;
          dx = 0;
          dy = (ch - dh) * 0.5;
        } else {
          dh = ch;
          dw = ch * imgAspect;
          dx = (cw - dw) * 0.5;
          dy = 0;
        }
        ctx.drawImage(img, dx, dy, dw, dh);
      } else {
        // Landscape / Desktop (1024px–1440px+):
        // Ambient blurred full-bleed backdrop + centered crisp 9:16 portrait cinema frame
        // Keeps every cake, gift box, card line & firework headline 100% unclipped!
        ctx.save();
        const bgScale = Math.max(cw / iw, ch / ih) * 1.12;
        const bw = iw * bgScale;
        const bh = ih * bgScale;
        ctx.filter = "blur(32px) brightness(0.42) saturate(1.18)";
        ctx.drawImage(img, (cw - bw) * 0.5, (ch - bh) * 0.5, bw, bh);
        ctx.restore();

        // Subtle warm espresso edge tint for clean figure-ground separation
        const sideTint = ctx.createRadialGradient(cw * 0.5, ch * 0.5, ch * 0.16, cw * 0.5, ch * 0.5, cw * 0.62);
        sideTint.addColorStop(0, "rgba(22, 16, 20, 0.0)");
        sideTint.addColorStop(1, "rgba(18, 12, 14, 0.54)");
        ctx.fillStyle = sideTint;
        ctx.fillRect(0, 0, cw, ch);

        // Crisp 9:16 vertical cinema frame filling viewport height cleanly
        const fh = ch;
        const fw = ch * imgAspect;
        const fx = (cw - fw) * 0.5;

        // Soft ambient drop shadow behind the vertical film frame
        ctx.save();
        ctx.shadowColor = "rgba(12, 8, 9, 0.66)";
        ctx.shadowBlur = Math.round(ch * 0.045);
        ctx.fillStyle = "#161014";
        ctx.fillRect(fx, 0, fw, fh);
        ctx.restore();

        ctx.drawImage(img, fx, 0, fw, fh);

        // Delicate champagne-gold hairline frame accents on left/right edges
        ctx.strokeStyle = "rgba(236, 200, 150, 0.26)";
        ctx.lineWidth = Math.max(1, this.dpr);
        ctx.beginPath();
        ctx.moveTo(fx, 0);
        ctx.lineTo(fx, fh);
        ctx.moveTo(fx + fw, 0);
        ctx.lineTo(fx + fw, fh);
        ctx.stroke();
      }

      this.renderedFrame = idx;
    }
  }

  /* ========================================================================
     5. Synchronized HUD Animations & Interactive Controls
     ======================================================================== */

  let controllers = [];
  let triggers = [];
  let activeSceneIdx = 0;
  let wishCompleted = false;
  let autoScrollTween = null;

  function setChapterActive(sceneId) {
    chapterDots.forEach((dot) => {
      dot.classList.toggle("is-active", dot.dataset.chapter === sceneId);
    });
  }

  function manageSceneMemory(activeIdx) {
    activeSceneIdx = activeIdx;
    controllers.forEach((ctrl, i) => {
      const dist = Math.abs(i - activeIdx);
      ctrl.setActive(dist === 0);

      // Proactively preload immediate neighbors
      if (dist === 1) {
        if (!ctrl.isLoaded) ctrl.preloadAnchors();
        ctrl.preloadProgressive();
      }
      // On mobile/tight viewports, release far scenes (> 2 away) to keep memory snappy
      if (IS_MOBILE_QUERY.matches && dist > 2) {
        ctrl.evictDistantFrames(true);
      }
    });
  }

  function updateHudForScene(sceneId, p) {
    const section = document.querySelector(`[data-scene="${sceneId}"]`);
    if (!section) return;

    if (sceneId === "scene1") {
      const cta = section.querySelector('[data-sync="cta"]');
      if (cta) {
        const opacity = 1 - clamp01((p - 0.65) / 0.25);
        cta.style.opacity = opacity.toFixed(3);
        cta.style.transform = `translateY(${(1 - opacity) * 16}px)`;
        cta.style.pointerEvents = opacity > 0.2 ? "auto" : "none";
      }
    }

    if (sceneId === "scene2") {
      // Wait until baked-in "Especially for someone special..." fades out (~p=0.52)
      // so HTML copy never overlaps the video caption!
      const reveal = section.querySelector('[data-sync="reveal"]');
      if (reveal) {
        const enter = clamp01((p - 0.56) / 0.16);
        const exit = 1 - clamp01((p - 0.9) / 0.1);
        const op = Math.min(enter, exit);
        reveal.style.opacity = op.toFixed(3);
        reveal.style.transform = `translateY(${(1 - enter) * 16}px)`;
        reveal.style.pointerEvents = op > 0.2 ? "auto" : "none";
      }
    }

    if (sceneId === "scene3") {
      const top = section.querySelector('[data-sync="top"]');
      const dateBar = section.querySelector('[data-sync="date"]');
      const enter = clamp01(p / 0.14 + 0.45);
      if (top) {
        top.style.opacity = enter.toFixed(3);
        top.style.transform = `translateY(${(1 - enter) * -8}px)`;
      }
      if (dateBar) {
        dateBar.style.opacity = enter.toFixed(3);
        dateBar.style.transform = `translateY(${(1 - enter) * 12}px)`;
      }
    }

    if (sceneId === "scene5") {
      const showAfter = wishCompleted || p >= 0.54;
      if (wishPrompt && wishDone) {
        wishPrompt.classList.toggle("is-hidden-sync", showAfter);
        wishDone.classList.toggle("is-hidden-sync", !showAfter);
      }
    }

    if (sceneId === "scene6") {
      // Keep the glowing golden heart & fireworks fully clear until the closing beat!
      const line = section.querySelector('[data-sync="finale-line"]');
      if (line) {
        const enter = clamp01((p - 0.7) / 0.16);
        line.style.opacity = enter.toFixed(3);
        line.style.transform = `translateY(${(1 - enter) * 18}px)`;
        line.style.pointerEvents = enter > 0.25 ? "auto" : "none";
      }
    }
  }

  function smoothScrollToY(targetY, durationSec = 2.0, onComplete) {
    if (autoScrollTween) {
      autoScrollTween.kill();
      autoScrollTween = null;
    }
    if (REDUCED_MOTION) {
      window.scrollTo(0, targetY);
      if (onComplete) onComplete();
      return;
    }

    const state = { y: window.scrollY };
    const cancelOnUserInput = () => {
      if (autoScrollTween) {
        autoScrollTween.kill();
        autoScrollTween = null;
      }
      cleanup();
    };
    const cleanup = () => {
      window.removeEventListener("wheel", cancelOnUserInput, { passive: true });
      window.removeEventListener("touchstart", cancelOnUserInput, { passive: true });
    };
    window.addEventListener("wheel", cancelOnUserInput, { passive: true, once: true });
    window.addEventListener("touchstart", cancelOnUserInput, { passive: true, once: true });

    if (window.gsap) {
      autoScrollTween = window.gsap.to(state, {
        y: targetY,
        duration: durationSec,
        ease: "power2.inOut",
        onUpdate: () => window.scrollTo(0, state.y),
        onComplete: () => {
          cleanup();
          autoScrollTween = null;
          if (onComplete) onComplete();
        },
      });
    } else {
      window.scrollTo({ top: targetY, behavior: "smooth" });
      cleanup();
      if (onComplete) window.setTimeout(onComplete, durationSec * 900);
    }
  }

  // Scene 1: Open Your Surprise -> unlocks music + glides into Scene 2
  openSurpriseBtn?.addEventListener("click", () => {
    audio.playGiftChime();
    if (!audio.isMuted && !audio.isPlaying) {
      audio.play();
    }
    const r = openSurpriseBtn.getBoundingClientRect();
    launchBurst(r.left + r.width * 0.5, r.top, { count: 64, spread: 1.35, power: 11.2 });

    const scene2El = document.getElementById("scene-2");
    if (scene2El) {
      const target = scene2El.offsetTop + Math.min(scene2El.offsetHeight * 0.08, 120);
      smoothScrollToY(target, 2.2);
      announce("Opening your birthday surprise");
    }
  });

  // Scene 4: Personal Birthday Letter Drawer
  function setLetterOpen(open) {
    if (!letterDrawer || !toggleLetterBtn) return;
    letterDrawer.hidden = !open;
    toggleLetterBtn.setAttribute("aria-expanded", String(open));
    toggleLetterBtn.querySelector("span").textContent = open
      ? "Hide Letter Overlay"
      : "Read Full Letter 💌";
    if (open) closeLetterBtn?.focus();
    else toggleLetterBtn.focus();
  }

  toggleLetterBtn?.addEventListener("click", () => {
    setLetterOpen(letterDrawer.hidden);
  });
  closeLetterBtn?.addEventListener("click", () => setLetterOpen(false));
  letterDrawer?.addEventListener("click", (e) => {
    if (e.target === letterDrawer) setLetterOpen(false);
  });
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && letterDrawer && !letterDrawer.hidden) {
      setLetterOpen(false);
    }
  });

  // Scene 5: Make a Wish -> breeze SFX + sparkles + smoothly scrub through candle blow-out
  makeWishBtn?.addEventListener("click", () => {
    wishCompleted = true;
    audio.playWishSparkle();
    const r = makeWishBtn.getBoundingClientRect();
    launchBurst(r.left + r.width * 0.5, r.top - 40, { count: 58, spread: 1.4, power: 10.5 });

    const scene5El = document.getElementById("scene-5");
    if (scene5El) {
      const scrollable = Math.max(1, scene5El.offsetHeight - window.innerHeight);
      const targetY = scene5El.offsetTop + scrollable * 0.78;
      smoothScrollToY(targetY, 2.8);
    }
    updateHudForScene("scene5", 0.78);
    announce("Candles blown out. May all your dreams come true, Monika.");
  });

  relightBtn?.addEventListener("click", () => {
    wishCompleted = false;
    const scene5El = document.getElementById("scene-5");
    if (scene5El) {
      smoothScrollToY(scene5El.offsetTop + 20, 1.5);
    }
    updateHudForScene("scene5", 0.05);
    announce("Replaying the candle wish");
  });

  // Closing: Replay from the beginning
  replayBtn?.addEventListener("click", () => {
    wishCompleted = false;
    setLetterOpen(false);
    smoothScrollToY(0, 1.8);
    announce("Returning to the opening surprise");
  });

  // Chapter rail anchor smooth jump
  document.querySelectorAll('a[href^="#scene-"]').forEach((link) => {
    link.addEventListener("click", (e) => {
      const target = document.querySelector(link.getAttribute("href"));
      if (!target) return;
      e.preventDefault();
      smoothScrollToY(target.offsetTop + 10, 1.25);
    });
  });

  /* ========================================================================
     6. ScrollTrigger Setup (with native scroll fallback if GSAP unavailable)
     ======================================================================== */

  function setupScrollControllers() {
    // Cleanup prior triggers if re-initializing
    triggers.forEach((t) => t?.kill?.());
    triggers = [];

    if (window.gsap && window.ScrollTrigger) {
      window.gsap.registerPlugin(window.ScrollTrigger);

      // Global top progress bar
      const globalTrigger = window.ScrollTrigger.create({
        start: 0,
        end: "max",
        onUpdate: (self) => {
          if (progressBar) {
            progressBar.style.width = `${(self.progress * 100).toFixed(2)}%`;
          }
        },
      });
      triggers.push(globalTrigger);

      // Per-scene ScrollTrigger synchronized frame scrubbing
      controllers.forEach((ctrl, idx) => {
        const trigger = window.ScrollTrigger.create({
          trigger: ctrl.sectionEl,
          start: "top top",
          end: "bottom bottom",
          scrub: IS_MOBILE_QUERY.matches ? 0.25 : 0.45,
          onEnter: () => {
            setChapterActive(ctrl.id);
            manageSceneMemory(idx);
          },
          onEnterBack: () => {
            setChapterActive(ctrl.id);
            manageSceneMemory(idx);
          },
          onUpdate: (self) => {
            ctrl.setProgress(self.progress);
            updateHudForScene(ctrl.id, self.progress);
          },
        });
        triggers.push(trigger);
      });

      window.ScrollTrigger.refresh();
    } else {
      // Lightweight fallback scroll handler if GSAP is unavailable
      const onScroll = () => {
        const docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        if (progressBar) progressBar.style.width = `${(window.scrollY / docH) * 100}%`;

        controllers.forEach((ctrl, idx) => {
          const rect = ctrl.sectionEl.getBoundingClientRect();
          const span = Math.max(1, ctrl.sectionEl.offsetHeight - window.innerHeight);
          const p = clamp01(-rect.top / span);
          ctrl.setProgress(p);
          updateHudForScene(ctrl.id, p);
          if (rect.top <= window.innerHeight * 0.4 && rect.bottom >= window.innerHeight * 0.4) {
            setChapterActive(ctrl.id);
            manageSceneMemory(idx);
          }
        });
      };
      window.addEventListener("scroll", onScroll, { passive: true });
      onScroll();
    }
  }

  /* ========================================================================
     7. Manifest Loading & Boot Sequence
     ======================================================================== */

  async function loadManifest() {
    if (!/^https?:/.test(window.location.protocol)) {
      return FALLBACK_MANIFEST;
    }
    try {
      const res = await fetch("assets/frames/manifest.json", { cache: "no-cache" });
      if (!res.ok) return FALLBACK_MANIFEST;
      return await res.json();
    } catch {
      return FALLBACK_MANIFEST;
    }
  }

  async function boot() {
    initStarfield();
    resizeBurstCanvas();
    audio.updateUI();

    const manifest = await loadManifest();

    // Instantiate reusable controller for every scene present in DOM
    controllers = SCENE_ORDER.map((sceneId, idx) => {
      const el = document.querySelector(`[data-scene="${sceneId}"]`);
      const meta = manifest.scenes?.[sceneId] || FALLBACK_MANIFEST.scenes[sceneId];
      if (!el || !meta) return null;
      return new SceneSequenceController(el, meta, idx);
    }).filter(Boolean);

    // Initialize HUD starting state
    SCENE_ORDER.forEach((id) => updateHudForScene(id, 0));

    // Preload Scene 1 anchor frames first (tiny ~150KB!) to clear preloader immediately
    const s1 = controllers[0];
    if (s1) {
      await s1.preloadAnchors((ratio) => {
        if (preloaderFill) preloaderFill.style.width = `${Math.round(12 + ratio * 76)}%`;
        if (preloaderMeta) {
          preloaderMeta.textContent =
            ratio < 1 ? `Loading opening scene… ${Math.round(ratio * 100)}%` : "Ready for Monika ✨";
        }
      });
      s1.setProgress(0);
      s1.preloadProgressive();
    }

    if (preloaderFill) preloaderFill.style.width = "100%";
    window.setTimeout(() => {
      preloader?.classList.add("is-done");
    }, 240);

    // Preload Scene 2 anchors gently in background once Scene 1 starts rendering
    if (controllers[1]) {
      window.setTimeout(() => {
        controllers[1].preloadAnchors();
        controllers[1].preloadProgressive();
      }, 650);
    }

    setupScrollControllers();
    manageSceneMemory(0);

    // Responsive resize & orientation handling
    let resizeTimer;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        resizeBurstCanvas();
        controllers.forEach((c) => {
          c.handleVariantChange();
          c.resizeCanvas();
        });
        window.ScrollTrigger?.refresh?.();
      }, 180);
    });

    // Clean teardown
    window.addEventListener("beforeunload", () => {
      triggers.forEach((t) => t?.kill?.());
      if (burstRaf) cancelAnimationFrame(burstRaf);
      if (autoScrollTween) autoScrollTween.kill();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
