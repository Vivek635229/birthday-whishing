# birthday-whishing

A cinematic, scroll-driven birthday surprise website created for **Monika** (**7 January 2006**) using HTML, CSS, vanilla JavaScript, GSAP ScrollTrigger, HTML5 Canvas image sequences, and a custom stereo MP3 soundtrack.

## Highlights

- **6 Scroll-Controlled 9:16 Cinematic Scenes** powered by GSAP `ScrollTrigger` and a single reusable `SceneSequenceController` `<canvas>` renderer (`requestAnimationFrame`, forward & reverse scrubbing, zero flicker).
- **Responsive Dual-Resolution WebP Sequences**:
  - Desktop (`720×1280`, 562 frames · `26.02 MB`): crisp centered 9:16 vertical cinema frame over a softly blurred ambient reflection of the live frame.
  - Mobile (`480×854`, 562 frames · `15.19 MB`): full-bleed edge-to-edge 9:16 framing with safe-area support.
- **Frame-Matched Color System**: Warm espresso-plum, dusty rosewood, champagne gold, and antique parchment colors sampled directly from each scene's video frames.
- **Interactive Moments**:
  - *Opening Surprise*: `Open Your Surprise ✨` unlocks music, triggers a champagne sparkle burst, and smoothly scrolls into the gift reveal.
  - *Personal Letter Drawer*: `Read Full Letter 💌` opens a parchment-styled glass letter card with Monika's birthday message.
  - *Make a Birthday Wish*: `Make a Wish ✨` plays a gentle candle-breath & chime effect, bursts sparkles, and scrolls through the candle blow-out sequence.
  - *Grand Finale*: Fireworks, sculpted golden heart, closing wishes, and a `Replay ↺` control integrated directly into Scene 6.
- **Custom Stereo Audio System**:
  - `assets/audio/birthday-music.mp3` — 39s seamless F-major music-box celesta, concert harp & string pad arrangement of *Happy Birthday* (192 kbps, 48 kHz stereo).
  - `assets/audio/surprise-pop.mp3` — rising harp glissando & bell shimmer.
  - `assets/audio/wish-sparkle.mp3` — airy candle breeze whoosh & fairy chime cascade.
  - Never autoplays on load; includes floating play/pause and mute controls with smooth volume fades and a Web Audio API fallback.
- **Performance**: Preloads only Scene 1's 5 anchor frames before opening, streams remaining frames progressively via a bounded concurrent queue, preloads nearby scenes, evicts distant frames on mobile, and sets immutable CDN cache headers in `vercel.json`.

## Project Structure

```text
birthday-whishing/
├── index.html                    # Semantic 6-scene scroll structure & HUD overlays
├── styles.css                    # Warm frame-matched palette, responsive layout & animations
├── app.js                        # SceneSequenceController, GSAP ScrollTrigger & audio engine
├── vercel.json                   # Immutable Edge CDN cache headers for WebP/MP3/JS
├── .vercelignore                 # Keeps deploys lean (excludes scripts/docs/raw video)
├── VIDEO_ANALYSIS.md             # Technical FFprobe metadata & visual breakdown of all 6 clips
├── assets/
│   ├── audio/                    # birthday-music.mp3, surprise-pop.mp3, wish-sparkle.mp3
│   ├── frames/                   # Desktop 720×1280 WebP sequences + manifest.json
│   ├── frames-mobile/            # Mobile  480×854  WebP sequences
│   ├── images/                   # Editorial fallback poster illustrations
│   └── vendor/                   # Local gsap.min.js & ScrollTrigger.min.js
└── scripts/
    ├── extract-frames.mjs        # Reproducible FFmpeg 9:16 WebP frame & manifest extractor
    └── generate-audio.mjs        # Reproducible 48 kHz stereo music & SFX synthesizer
```

> Note: Raw source MP4s (`assets/video/`) are kept locally and ignored by `.gitignore` so the repository stays fast and lightweight (~44 MB).

## Run Locally

Serve the folder with any static HTTP server:

```bash
python -m http.server 8123
# or: npx serve .
```

Then open `http://127.0.0.1:8123`.

## Regenerating Assets (Optional)

- **Re-extract 9:16 WebP frames** (requires FFmpeg/FFprobe):
  ```bash
  node scripts/extract-frames.mjs
  ```
- **Re-synthesize MP3 music & SFX** (requires FFmpeg):
  ```bash
  node scripts/generate-audio.mjs
  ```

## Deployment

Connect this GitHub repository directly to **Vercel** (zero build command needed; static root directory `./`). `vercel.json` automatically configures long-term edge caching for all frame sequences and audio assets.
