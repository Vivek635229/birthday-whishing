# VIDEO_ANALYSIS.md — Monika's Cinematic Birthday Website (9:16 Vertical Edition)

> Switched completely from the previous 16:9 clips (`Scene1.mp4`–`Scene6.mp4`) to the **new 9:16 vertical portrait videos** in `assets/video/video(9 by16)/` (`1.mp4`–`6.mp4`). All metadata and visual observations below come directly from **FFprobe**, **FFmpeg 6×2 contact sheets**, and full-resolution ending frames.

---

## 1. Technical Metadata & Section Mapping Summary (9:16)

| Video | Duration | Resolution | FPS / Frames | Size | Audio | Actual Visual Content | Important Moments | Website Section |
|---|---:|---|---|---:|---|---|---|---|
| **1.mp4** | 4.011 s | 1080×1920 (9:16, H.264) | 24 fps / 96 | 3.03 MB | AAC 48 kHz 2ch | Vertical midnight void opens on a single golden spark that spirals outward, revealing a **blush-pink gift box with a champagne-gold satin ribbon** surrounded by rose petals. Baked-in text fades in above: *"Something magical is waiting..."* | • `0.0–1.5 s`: Spark ignites into swirling golden trail<br>• `1.5–2.3 s`: Gift box illuminates amid stardust & petals<br>• `2.3–4.0 s`: *"Something magical is waiting..."* holds | **Section 1 — Opening Surprise** |
| **2.mp4** | 8.000 s | 1080×1920 (9:16, H.264) | 24 fps / 192 | 5.90 MB | AAC 48 kHz 2ch | Matching **blush-pink gift box with champagne-gold ribbon** in warm candle bokeh. Baked-in line *"Especially for someone special..."* fades in below the box, the ribbon loosens, **the lid lifts open**, and glowing golden light bursts upward filled with swirling pink rose petals & sparks. | • `0.0–2.5 s`: Closed box in bokeh; lower caption fades in<br>• `2.5–4.5 s`: Lid lifts with warm golden glow<br>• `4.5–8.0 s`: Towering rose-petal & golden-spark eruption | **Section 2 — Gift Reveal** |
| **3.mp4** | 4.011 s | 1080×1920 (9:16, H.264) | 24 fps / 96 | 2.77 MB | AAC 48 kHz 2ch | Opulent **two-tier deep plum cake with ornate gold filigree**, blush roses, lit candles, and purple/gold balloons with drifting gold confetti. Baked-in text reads *"HAPPY BIRTHDAY / MONIKA"* above and **`7 JANUARY 2006`** on the cake front (⚠️ year mismatch — see Section 2). | • `0.0–1.5 s`: *"HAPPY BIRTHDAY / MONIKA"* writes in above cake<br>• `1.5–4.0 s`: Date appears on cake tier amid falling confetti | **Section 3 — Birthday Hero** |
| **4.mp4** | 13.014 s | 1080×1920 (9:16, H.264) | 24 fps / 312 | 8.59 MB | AAC 48 kHz 2ch | Deep plum **floral hardcover birthday book/card tied with a champagne-gold bow**, surrounded by lit tea candles & falling pink petals. Opens to reveal a cream botanical letter page with golden script & glowing heart emblem (⚠️ contains AI spelling quirks — see Section 2). | • `0.0–1.5 s`: Closed plum floral keepsake book/card<br>• `1.5–3.0 s`: Cover opens, ribbon loosens<br>• `3.0–13.0 s`: Cream floral page fills frame while script writes & petals drift | **Section 4 — Personal Birthday Message** |
| **5.mp4** | 11.008 s | 1080×1920 (9:16, H.264) | 24 fps / 264 | 8.58 MB | AAC 48 kHz 2ch | Romantic **two-tier textured blush-pink cake** with gold leaf vines, tiny purple flowers, and **5 lit champagne-gold tapered candles**. Smooth push-in, flames lean & blow out with wispy smoke, then golden sparks swirl upward forming *"Make a Wish, Monika!"* followed by *"May all your dreams come true."* | • `0.0–3.5 s`: Push-in on 5 lit candles<br>• `3.5–5.2 s`: Breeze leans flames & smoke curls up<br>• `5.2–7.8 s`: Golden sparkle swirl & *"Make a Wish, Monika!"*<br>• `7.8–11.0 s`: *"May all your dreams come true."* glows above candles | **Section 5 — Make a Birthday Wish** |
| **6.mp4** | 11.008 s | 1080×1920 (9:16, H.264) | 24 fps / 264 | 11.87 MB | AAC 48 kHz 2ch | Vertical midnight sky with **golden fireworks, blush roses, falling petals**, and a luminous **sculpted golden heart** rising near the bottom center above warm city bokeh lights. Displays *"HAPPY BIRTHDAY, MONIKA!"*, dedication lines, and glowing red heart emoji (⚠️ minor AI text duplication — see Section 2). | • `0.0–2.5 s`: Fireworks erupt behind blush roses<br>• `2.5–5.0 s`: *"HAPPY BIRTHDAY, MONIKA!"* revealed<br>• `6.5–11.0 s`: Golden glowing heart shines amidst fireworks & petals | **Section 6 — Grand Finale** |

**All 6 vertical videos decoded cleanly.** Standard `yuv420p` 24 fps H.264 (`1080×1920`, aspect `0.5625`).

---

## 2. Baked-In Text & Quality Audit

> [!WARNING]
> **Exact baked-in AI text findings from full-resolution end frames:**
> - **`3.mp4` (Birthday Hero):** Reads **`7 JANUARY 2006`** on the lower purple cake tier instead of **`7 January 2003`**. The website prominently highlights the accurate **`7 January 2003`** in the lower date pill badge.
> - **`4.mp4` (Letter Card):** Contains duplicated/morphing AI script lines (`"May every dream in your heart"` appears twice and the final line reads `"and ner keep smiling special."`). Our toggleable **`Read Full Letter 💌`** frosted glass card provides the clean, exact intended wording!
> - **`6.mp4` (Grand Finale):** Reads `"be filled with endlesses"` and displays `"With lots of love and warm wishes"` twice (one smaller above, one larger with ❤️ below).
> - **Small Gemini diamond watermark:** Present in the bottom-right corner across all six clips; subtle edge vignette and floating music dock keep it unobtrusive.

---

## 3. Adaptive 9:16 Canvas Framing Strategy

Because the footage is now **native 9:16 portrait (`0.5625`)**:
- **Mobile & Portrait screens (`canvasAspect <= 0.75`)**: Renders **full-bleed edge-to-edge (`cover`)** — the videos fill the entire iPhone / Android screen naturally with zero black bars and zero text clipping!
- **Desktop & Landscape screens (`canvasAspect > 0.75`)**: Renders the crisp **9:16 portrait cinema frame centered (`contain`)** with a subtle delicate golden rim and feathered edge blend, layered over a softly blurred full-bleed ambient reflection drawn from the exact same live frame! That delivers a luxurious vertical-film gallery feel on `1440px` laptops without slicing off cakes, ribbons, or baked-in text!

---

## 4. Extracted WebP Sequence Specs

| Scene | Source | FPS | Frames | Desktop (720×1280) | Mobile (480×854) |
|---|---|---:|---:|---|---|
| `scene1` | `1.mp4` (4.011s) | 15 | ~60 | `assets/frames/scene1/` | `assets/frames-mobile/scene1/` |
| `scene2` | `2.mp4` (8.000s) | 12 | ~96 | `assets/frames/scene2/` | `assets/frames-mobile/scene2/` |
| `scene3` | `3.mp4` (4.011s) | 15 | ~60 | `assets/frames/scene3/` | `assets/frames-mobile/scene3/` |
| `scene4` | `4.mp4` (13.014s) | 8 | ~104 | `assets/frames/scene4/` | `assets/frames-mobile/scene4/` |
| `scene5` | `5.mp4` (11.008s) | 12 | ~132 | `assets/frames/scene5/` | `assets/frames-mobile/scene5/` |
| `scene6` | `6.mp4` (11.008s) | 10 | ~110 | `assets/frames/scene6/` | `assets/frames-mobile/scene6/` |

*(Exact generated MB sizes and dimensions are stored automatically in `assets/frames/manifest.json`.)*
