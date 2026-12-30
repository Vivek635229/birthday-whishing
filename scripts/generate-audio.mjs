/**
 * Studio-Warm Procedural Birthday Music & SFX Generator
 * Generates three lush, seamless stereo MP3 assets directly in assets/audio/:
 *   - birthday-music.mp3   (~34s rich looping celesta + harp + string pad + bell arrangement)
 *   - surprise-pop.mp3     (~2.2s rising harp glissando + luminous gift-reveal sparkle)
 *   - wish-sparkle.mp3     (~2.6s gentle candle breeze whoosh + fairy glockenspiel chime)
 *
 * Uses pure Node.js 48kHz stereo float DSP + FFmpeg (libmp3lame 192kbps).
 * Usage: node scripts/generate-audio.mjs
 */

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const AUDIO_DIR = path.join(ROOT, "assets", "audio");
const require = createRequire(import.meta.url);

const SR = 48000;

function resolveFfmpeg() {
  if (process.env.FFMPEG_PATH && fs.existsSync(process.env.FFMPEG_PATH)) {
    return process.env.FFMPEG_PATH;
  }
  try {
    execFileSync("ffmpeg", ["-version"], { stdio: "ignore" });
    return "ffmpeg";
  } catch {
    const candidates = [
      "ffmpeg-static",
      path.join(
        process.env.USERPROFILE || "",
        ".gemini/antigravity/brain/b3edacc6-7184-4cac-82f6-2d3621bf2be3/scratch/media-tools/node_modules/ffmpeg-static"
      ),
    ];
    for (const c of candidates) {
      try {
        const bin = require(c);
        if (bin && fs.existsSync(bin)) return bin;
      } catch {
        // continue
      }
    }
  }
  throw new Error("FFmpeg not found. Set FFMPEG_PATH to encode MP3 files.");
}

const FFMPEG = resolveFfmpeg();

// Note frequency helper (A4 = 440Hz)
const NOTE_MAP = {
  C: 0, "C#": 1, Db: 1, D: 2, "D#": 3, Eb: 3, E: 4, F: 5,
  "F#": 6, Gb: 6, G: 7, "G#": 8, Ab: 8, A: 9, "A#": 10, Bb: 10, B: 11,
};

function hz(name) {
  const m = /^([A-G][#b]?)(-?\d)$/.exec(name);
  if (!m) throw new Error(`Invalid note: ${name}`);
  const midi = (Number(m[2]) + 1) * 12 + NOTE_MAP[m[1]];
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// Create stereo float buffers
function createStereo(durationSec) {
  const len = Math.ceil(durationSec * SR);
  return { L: new Float32Array(len), R: new Float32Array(len), len };
}

function addSample(buf, i, val, pan = 0) {
  if (i < 0 || i >= buf.len) return;
  const angle = ((pan + 1) * Math.PI) / 4; // equal-power pan
  buf.L[i] += val * Math.cos(angle);
  buf.R[i] += val * Math.sin(angle);
}

// Instrument 1: Delicate Music-Box / Celesta with bell overtone shimmer
function addCelesta(buf, freq, startSec, durSec, gain = 0.22, pan = 0) {
  const start = Math.floor(startSec * SR);
  const count = Math.floor(durSec * SR);
  const attack = Math.floor(0.008 * SR);
  for (let n = 0; n < count; n++) {
    const t = n / SR;
    const env =
      (n < attack ? n / attack : 1) *
      (Math.exp(-t * 2.15) * 0.78 + Math.exp(-t * 0.85) * 0.22);
    const s =
      Math.sin(2 * Math.PI * freq * t) * 0.72 +
      Math.sin(2 * Math.PI * freq * 2.001 * t) * Math.exp(-t * 4.5) * 0.22 +
      Math.sin(2 * Math.PI * freq * 3.0 * t) * Math.exp(-t * 8.0) * 0.1 +
      Math.sin(2 * Math.PI * freq * 4.0 * t) * Math.exp(-t * 12.0) * 0.04;
    addSample(buf, start + n, s * env * gain, pan);
  }
}

// Instrument 2: Warm Plucked Concert Harp
function addHarp(buf, freq, startSec, durSec, gain = 0.12, pan = -0.2) {
  const start = Math.floor(startSec * SR);
  const count = Math.floor(durSec * SR);
  const attack = Math.floor(0.012 * SR);
  for (let n = 0; n < count; n++) {
    const t = n / SR;
    const env = (n < attack ? n / attack : 1) * Math.exp(-t * 1.45);
    const s =
      Math.sin(2 * Math.PI * freq * t) * 0.68 +
      Math.sin(2 * Math.PI * freq * 2 * t) * Math.exp(-t * 3.1) * 0.24 +
      Math.sin(2 * Math.PI * freq * 3 * t) * Math.exp(-t * 5.8) * 0.08;
    addSample(buf, start + n, s * env * gain, pan);
  }
}

// Instrument 3: Velvet Breathing String Pad (warm detuned chorus)
function addPadChord(buf, notes, startSec, durSec, gain = 0.065) {
  const start = Math.floor(startSec * SR);
  const count = Math.floor(durSec * SR);
  const fadeIn = Math.floor(Math.min(0.65, durSec * 0.35) * SR);
  const fadeOut = Math.floor(Math.min(0.95, durSec * 0.4) * SR);
  const freqs = notes.map(hz);

  for (let n = 0; n < count; n++) {
    const t = n / SR;
    let env = 1;
    if (n < fadeIn) env = 0.5 - 0.5 * Math.cos((Math.PI * n) / fadeIn);
    else if (n > count - fadeOut) env = 0.5 - 0.5 * Math.cos((Math.PI * (count - n)) / fadeOut);

    const vibrato = 1 + 0.0018 * Math.sin(2 * Math.PI * 4.4 * t);
    let L = 0;
    let R = 0;
    for (let k = 0; k < freqs.length; k++) {
      const f = freqs[k] * vibrato;
      const spread = (k / Math.max(1, freqs.length - 1)) * 0.7 - 0.35;
      const wave =
        Math.sin(2 * Math.PI * f * 0.9985 * t) * 0.38 +
        Math.sin(2 * Math.PI * f * 1.0015 * t) * 0.38 +
        Math.sin(2 * Math.PI * f * 2 * t) * 0.14;
      const angle = ((spread + 1) * Math.PI) / 4;
      L += wave * Math.cos(angle);
      R += wave * Math.sin(angle);
    }
    const norm = gain / freqs.length;
    const idx = start + n;
    if (idx >= 0 && idx < buf.len) {
      buf.L[idx] += L * env * norm;
      buf.R[idx] += R * env * norm;
    }
  }
}

// Instrument 4: Tiny Shimmer Sparkle Bell
function addSparkle(buf, freq, startSec, gain = 0.07, pan = 0) {
  const start = Math.floor(startSec * SR);
  const count = Math.floor(1.4 * SR);
  for (let n = 0; n < count; n++) {
    const t = n / SR;
    const env = Math.min(1, t / 0.005) * Math.exp(-t * 4.2);
    const s =
      Math.sin(2 * Math.PI * freq * t) * 0.65 +
      Math.sin(2 * Math.PI * freq * 2.756 * t) * Math.exp(-t * 7.5) * 0.25 +
      Math.sin(2 * Math.PI * freq * 4.07 * t) * Math.exp(-t * 11) * 0.1;
    addSample(buf, start + n, s * env * gain, pan);
  }
}

// Lush Stereo Schroeder-style Comb + All-pass Diffusion Reverb Tail
function applyReverb(buf, wet = 0.32) {
  const delayTimesL = [0.0297, 0.0371, 0.0411, 0.0437, 0.19];
  const delayTimesR = [0.0313, 0.0389, 0.0427, 0.0461, 0.23];
  const gains = [0.76, 0.74, 0.72, 0.7, 0.32];

  const dryL = new Float32Array(buf.L);
  const dryR = new Float32Array(buf.R);

  const runComb = (input, dt, g) => {
    const d = Math.floor(dt * SR);
    const out = new Float32Array(input.length);
    for (let i = d; i < input.length; i++) {
      // Gentle damping inside feedback loop for warm wooden/concert-hall decay
      out[i] = input[i - d] + out[i - d] * g;
    }
    return out;
  };

  let wetL = new Float32Array(buf.len);
  let wetR = new Float32Array(buf.len);
  for (let k = 0; k < delayTimesL.length; k++) {
    const cL = runComb(dryL, delayTimesL[k], gains[k]);
    const cR = runComb(dryR, delayTimesR[k], gains[k]);
    for (let i = 0; i < buf.len; i++) {
      wetL[i] += cL[i] * 0.2;
      wetR[i] += cR[i] * 0.2;
    }
  }

  // Subtle one-pole lowpass on reverb wet return for silkiness
  let lpL = 0, lpR = 0;
  for (let i = 0; i < buf.len; i++) {
    lpL += 0.26 * (wetL[i] - lpL);
    lpR += 0.26 * (wetR[i] - lpR);
    // Gentle cross-feed stereo glue
    buf.L[i] = dryL[i] * (1 - wet * 0.35) + (lpL * 0.78 + lpR * 0.22) * wet;
    buf.R[i] = dryR[i] * (1 - wet * 0.35) + (lpR * 0.78 + lpL * 0.22) * wet;
  }
}

// Soft analog-style limiter & peak normalization (-1.2 dBFS)
function master(buf, targetPeak = 0.87) {
  let max = 0.0001;
  for (let i = 0; i < buf.len; i++) {
    const a = Math.max(Math.abs(buf.L[i]), Math.abs(buf.R[i]));
    if (a > max) max = a;
  }
  const scale = targetPeak / max;
  for (let i = 0; i < buf.len; i++) {
    buf.L[i] = Math.tanh(buf.L[i] * scale * 1.05) * 0.96;
    buf.R[i] = Math.tanh(buf.R[i] * scale * 1.05) * 0.96;
  }
}

function writeWavAndEncodeMp3(buf, mp3Path, bitrate = "192k") {
  const wavPath = mp3Path.replace(/\.mp3$/i, ".tmp.wav");
  const numSamples = buf.len;
  const dataBytes = numSamples * 2 * 2; // stereo 16-bit
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + dataBytes, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16); // PCM
  header.writeUInt16LE(1, 20);  // linear
  header.writeUInt16LE(2, 22);  // stereo
  header.writeUInt32LE(SR, 24);
  header.writeUInt32LE(SR * 4, 28);
  header.writeUInt16LE(4, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(dataBytes, 40);

  const pcm = Buffer.allocUnsafe(dataBytes);
  for (let i = 0; i < numSamples; i++) {
    const l = Math.max(-1, Math.min(1, buf.L[i]));
    const r = Math.max(-1, Math.min(1, buf.R[i]));
    pcm.writeInt16LE(Math.round(l * 32767), i * 4);
    pcm.writeInt16LE(Math.round(r * 32767), i * 4 + 2);
  }

  fs.writeFileSync(wavPath, Buffer.concat([header, pcm]));
  execFileSync(
    FFMPEG,
    [
      "-y", "-v", "error",
      "-i", wavPath,
      "-c:a", "libmp3lame",
      "-b:a", bitrate,
      "-ac", "2",
      "-ar", String(SR),
      mp3Path,
    ],
    { stdio: "inherit" }
  );
  fs.unlinkSync(wavPath);
  const mb = (fs.statSync(mp3Path).size / 1024).toFixed(0);
  console.log(`Generated ${path.basename(mp3Path)} (${(numSamples / SR).toFixed(2)}s · ${mb} KB @ ${bitrate})`);
}

/* ==========================================================================
   1. Main Soundtrack: "Happy Birthday, Monika" (Music-Box Celesta, Harp & Strings)
      Warm F major · 84 BPM waltz feel · Gentle intro -> Verse 1 -> Shimmer Verse 2 -> Outro
   ========================================================================== */
function generateMainMusic() {
  const beat = 60 / 84; // ~0.714s per beat
  const totalSec = 39.0;
  const buf = createStereo(totalSec);

  // Delicate opening harp shimmer (Fmaj9)
  ["F3", "C4", "E4", "G4", "A4", "C5", "E5", "G5"].forEach((n, i) => {
    addHarp(buf, hz(n), 0.2 + i * 0.14, 3.6, 0.11, -0.45 + i * 0.13);
  });
  addPadChord(buf, ["F3", "A3", "C4", "E4"], 0.1, 3.6, 0.055);
  addSparkle(buf, hz("C6"), 1.35, 0.055, 0.35);

  // Full arrangement helper for one chorus of Happy Birthday in F major
  const playChorus = (startTime, { octaveLift = false, melodyGain = 0.21, sparkle = false } = {}) => {
    const up = (n) => (octaveLift ? n.replace(/(\d)/, (d) => String(Number(d) + 1)) : n);

    // Chords aligned to waltz measures (beats from startTime)
    const chords = [
      { b: 1,   dur: 3, notes: ["F3", "A3", "C4"], arp: ["F3", "C4", "F4", "A4"] }, // F
      { b: 4,   dur: 3, notes: ["C3", "G3", "Bb3", "E4"], arp: ["C3", "G3", "C4", "E4"] }, // C7
      { b: 7,   dur: 3, notes: ["C3", "G3", "Bb3", "E4"], arp: ["C3", "G3", "Bb3", "E4"] }, // C7
      { b: 10,  dur: 3, notes: ["F3", "A3", "C4", "E4"], arp: ["F3", "C4", "F4", "A4"] }, // Fmaj7
      { b: 13,  dur: 3, notes: ["F3", "A3", "C4", "Eb4"], arp: ["F3", "C4", "F4", "A4"] }, // F7
      { b: 16,  dur: 3, notes: ["Bb2", "F3", "Bb3", "D4"], arp: ["Bb2", "F3", "Bb3", "D4"] }, // Bb
      { b: 19,  dur: 2, notes: ["F3", "A3", "C4"], arp: ["F3", "C4", "A4"] }, // F
      { b: 21,  dur: 1, notes: ["C3", "G3", "C4", "E4"], arp: ["C3", "G3", "E4"] }, // C
      { b: 22,  dur: 3.5, notes: ["F3", "A3", "C4", "G4"], arp: ["F3", "C4", "F4", "A4", "C5"] }, // Fadd9
    ];

    for (const c of chords) {
      addPadChord(buf, c.notes, startTime + c.b * beat, c.dur * beat + 0.55, sparkle ? 0.08 : 0.068);
      c.arp.forEach((n, idx) => {
        addHarp(
          buf,
          hz(n),
          startTime + (c.b + idx * 0.55) * beat,
          2.6,
          0.085,
          -0.38 + idx * 0.18
        );
      });
    }

    // Melody: [note, startBeat, lengthBeats]
    const melody = [
      ["C4", 0.0, 0.72], ["C4", 0.75, 0.25], ["D4", 1.0, 1.0], ["C4", 2.0, 1.0], ["F4", 3.0, 1.0], ["E4", 4.0, 2.0],
      ["C4", 6.0, 0.72], ["C4", 6.75, 0.25], ["D4", 7.0, 1.0], ["C4", 8.0, 1.0], ["G4", 9.0, 1.0], ["F4", 10.0, 2.0],
      ["C4", 12.0, 0.72], ["C4", 12.75, 0.25], ["C5", 13.0, 1.0], ["A4", 14.0, 1.0], ["F4", 15.0, 1.0], ["E4", 16.0, 1.0], ["D4", 17.0, 1.4],
      ["Bb4", 18.0, 0.72], ["Bb4", 18.75, 0.25], ["A4", 19.0, 1.0], ["F4", 20.0, 1.0], ["G4", 21.0, 1.0], ["F4", 22.0, 3.0],
    ];

    for (const [n, sb, lb] of melody) {
      const f = hz(n);
      const t0 = startTime + sb * beat;
      addCelesta(buf, f, t0, lb * beat + 1.25, melodyGain, Math.sin(sb * 0.4) * 0.16);
      if (octaveLift) {
        addCelesta(buf, hz(up(n)), t0, lb * beat + 0.9, melodyGain * 0.34, Math.cos(sb * 0.5) * 0.3);
      }
      if (sparkle && lb >= 1.5) {
        addSparkle(buf, f * 2, t0 + 0.08, 0.048, -0.25);
        addSparkle(buf, f * 3, t0 + 0.26, 0.032, 0.35);
      }
    }
  };

  // Verse 1: tender music-box intimacy
  playChorus(2.2, { octaveLift: false, melodyGain: 0.22, sparkle: false });

  // Interlude bell cascade between verses
  ["C5", "E5", "G5", "A5", "C6"].forEach((n, i) => {
    addSparkle(buf, hz(n), 20.05 + i * 0.18, 0.05, -0.4 + i * 0.2);
  });

  // Verse 2: radiant octave sparkle chorus
  playChorus(21.4, { octaveLift: true, melodyGain: 0.19, sparkle: true });

  // Gentle seamless outro chime leading cleanly back to intro
  addPadChord(buf, ["F3", "C4", "E4", "A4"], 36.2, 2.7, 0.048);

  applyReverb(buf, 0.34);

  // Soft 0.6s fade-in and 1.2s loop tail fade-out for click-free looping
  const fi = Math.floor(0.35 * SR);
  const fo = Math.floor(1.4 * SR);
  for (let i = 0; i < fi; i++) {
    const k = i / fi;
    buf.L[i] *= k;
    buf.R[i] *= k;
  }
  for (let i = 0; i < fo; i++) {
    const idx = buf.len - 1 - i;
    const k = i / fo;
    buf.L[idx] *= k;
    buf.R[idx] *= k;
  }

  master(buf, 0.86);
  writeWavAndEncodeMp3(buf, path.join(AUDIO_DIR, "birthday-music.mp3"), "192k");
}

/* ==========================================================================
   2. Gift Reveal SFX: Rising Harp Glissando + Luminous Sparkle
   ========================================================================== */
function generateSurprisePop() {
  const buf = createStereo(2.6);
  const notes = ["F4", "A4", "C5", "E5", "F5", "A5", "C6", "E6"];
  notes.forEach((n, i) => {
    addHarp(buf, hz(n), 0.04 + i * 0.068, 1.9, 0.18, -0.5 + i * 0.14);
    addSparkle(buf, hz(n) * 2, 0.12 + i * 0.072, 0.065, 0.5 - i * 0.13);
  });
  addPadChord(buf, ["F4", "A4", "C5"], 0.18, 2.1, 0.08);
  applyReverb(buf, 0.36);
  master(buf, 0.84);
  writeWavAndEncodeMp3(buf, path.join(AUDIO_DIR, "surprise-pop.mp3"), "160k");
}

/* ==========================================================================
   3. Wish Candle SFX: Soft Airy Breath Whoosh + Fairy Glockenspiel Sparkle
   ========================================================================== */
function generateWishSparkle() {
  const buf = createStereo(2.8);

  // Soft filtered breath whoosh (pink-ish smoothed noise sweeping downward)
  const whooshLen = Math.floor(0.68 * SR);
  let lp = 0;
  let last = 0;
  for (let i = 0; i < whooshLen; i++) {
    const t = i / whooshLen;
    const env = Math.sin(Math.PI * Math.pow(t, 0.65)) * 0.32;
    const raw = (Math.random() * 2 - 1);
    const alpha = 0.22 * (1 - t * 0.72) + 0.04;
    lp += alpha * (raw - lp);
    const bp = lp - last * 0.82;
    last = lp;
    addSample(buf, i, bp * env, Math.sin(t * Math.PI) * 0.18 - 0.09);
  }

  // Sparkling fairy chime cascade
  const sparkles = ["D5", "F5", "A5", "C6", "D6", "F6", "A6"];
  sparkles.forEach((n, i) => {
    const t = 0.22 + i * 0.085;
    addCelesta(buf, hz(n), t, 1.8, 0.14, -0.45 + i * 0.15);
    addSparkle(buf, hz(n), t + 0.06, 0.075, 0.4 - i * 0.13);
  });

  applyReverb(buf, 0.4);
  master(buf, 0.84);
  writeWavAndEncodeMp3(buf, path.join(AUDIO_DIR, "wish-sparkle.mp3"), "160k");
}

function main() {
  fs.mkdirSync(AUDIO_DIR, { recursive: true });
  console.log(`Encoding audio via FFmpeg: ${FFMPEG}`);
  generateMainMusic();
  generateSurprisePop();
  generateWishSparkle();
  console.log("All birthday audio assets created in assets/audio/");
}

main();
