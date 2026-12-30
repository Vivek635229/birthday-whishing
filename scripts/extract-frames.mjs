/**
 * Reusable FFmpeg/FFprobe Frame Extraction Script (9:16 Vertical Edition)
 * Monika's Cinematic Birthday Website
 *
 * Extracts optimized, zero-padded 9:16 WebP sequences from
 * assets/video/video(9 by16)/{1..6}.mp4 into:
 *   - assets/frames/scene{N}/         (desktop 720x1280, true 9:16 HD)
 *   - assets/frames-mobile/scene{N}/  (mobile  480x854,  true 9:16 lightweight)
 * and writes assets/frames/manifest.json with exact dimensions, counts & FPS.
 *
 * Usage:
 *   node scripts/extract-frames.mjs
 *
 * Optional env overrides:
 *   FFMPEG_PATH, FFPROBE_PATH
 *   SKIP_MOBILE=1  (extract desktop sequence only)
 */

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const VIDEO_DIR = path.join(ROOT, "assets", "video", "video(9 by16)");
const FRAMES_ROOT = path.join(ROOT, "assets", "frames");
const MOBILE_FRAMES_ROOT = path.join(ROOT, "assets", "frames-mobile");
const MANIFEST_PATH = path.join(FRAMES_ROOT, "manifest.json");
const require = createRequire(import.meta.url);

function resolveBinary(envKey, cmdName, pkgName, subpathFn) {
  if (process.env[envKey] && fs.existsSync(process.env[envKey])) {
    return process.env[envKey];
  }
  try {
    execFileSync(cmdName, ["-version"], { stdio: "ignore" });
    return cmdName;
  } catch {
    const candidates = [
      pkgName,
      path.join(
        process.env.USERPROFILE || "",
        ".gemini/antigravity/brain/b3edacc6-7184-4cac-82f6-2d3621bf2be3/scratch/media-tools/node_modules",
        pkgName
      ),
    ];
    for (const c of candidates) {
      try {
        const mod = require(c);
        const bin = subpathFn ? subpathFn(mod) : mod;
        if (bin && fs.existsSync(bin)) return bin;
      } catch {
        // continue
      }
    }
  }
  throw new Error(
    `Could not locate ${cmdName}. Install FFmpeg or set ${envKey}=/path/to/${cmdName}.`
  );
}

const FFMPEG = resolveBinary("FFMPEG_PATH", "ffmpeg", "ffmpeg-static");
const FFPROBE = resolveBinary("FFPROBE_PATH", "ffprobe", "ffprobe-static", (m) => m.path);
const SKIP_MOBILE = process.env.SKIP_MOBILE === "1";

// 9:16 vertical video mapping (assets/video/video(9 by16)/1.mp4 .. 6.mp4)
const SCENE_CONFIG = [
  { id: "scene1", file: "1.mp4", fps: 15, qDesktop: 74, qMobile: 68, fallback: "assets/images/gift-closed.jpg" },
  { id: "scene2", file: "2.mp4", fps: 12, qDesktop: 74, qMobile: 68, fallback: "assets/images/gift-open.jpg" },
  { id: "scene3", file: "3.mp4", fps: 15, qDesktop: 75, qMobile: 68, fallback: "assets/images/hero-cake.jpg" },
  { id: "scene4", file: "4.mp4", fps: 8,  qDesktop: 75, qMobile: 68, fallback: "assets/images/gift-open.jpg" },
  { id: "scene5", file: "5.mp4", fps: 12, qDesktop: 74, qMobile: 68, fallback: "assets/images/wish-cake.jpg" },
  { id: "scene6", file: "6.mp4", fps: 10, qDesktop: 74, qMobile: 68, fallback: "assets/images/closing-heart.jpg" },
];

// Portrait 9:16 target widths -> heights become 1280 and 854
const DESKTOP_WIDTH = 720;
const MOBILE_WIDTH = 480;

function probeVideo(filePath) {
  const raw = execFileSync(
    FFPROBE,
    ["-v", "quiet", "-print_format", "json", "-show_format", "-show_streams", filePath],
    { encoding: "utf8" }
  );
  const data = JSON.parse(raw);
  const vStream = data.streams.find((s) => s.codec_type === "video");
  const aStream = data.streams.find((s) => s.codec_type === "audio");
  const duration = Number(data.format.duration);
  const [num, den] = String(vStream.r_frame_rate || "24/1").split("/").map(Number);
  return {
    duration: Number(duration.toFixed(3)),
    width: vStream.width,
    height: vStream.height,
    aspectRatio: Number((vStream.width / vStream.height).toFixed(4)),
    sourceFps: den ? Number((num / den).toFixed(3)) : num,
    hasAudio: Boolean(aStream),
  };
}

function cleanDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
  for (const entry of fs.readdirSync(dir)) {
    if (/^frame_\d+\.webp$/i.test(entry)) {
      fs.unlinkSync(path.join(dir, entry));
    }
  }
}

function extractSequence(srcPath, outDir, targetWidth, fps, quality) {
  cleanDir(outDir);
  const vf = `fps=${fps},scale=${targetWidth}:-2:flags=lanczos`;
  const outputPattern = path.join(outDir, "frame_%04d.webp");

  execFileSync(
    FFMPEG,
    [
      "-y",
      "-v", "error",
      "-i", srcPath,
      "-vf", vf,
      "-c:v", "libwebp",
      "-q:v", String(quality),
      "-compression_level", "4",
      "-preset", "picture",
      "-an",
      outputPattern,
    ],
    { stdio: "inherit" }
  );

  const files = fs
    .readdirSync(outDir)
    .filter((f) => /^frame_\d+\.webp$/i.test(f))
    .sort();

  const totalBytes = files.reduce(
    (sum, f) => sum + fs.statSync(path.join(outDir, f)).size,
    0
  );

  let frameWidth = targetWidth;
  let frameHeight = Math.round(targetWidth * (16 / 9));
  if (files.length > 0) {
    try {
      const pRaw = execFileSync(
        FFPROBE,
        ["-v", "quiet", "-print_format", "json", "-show_streams", path.join(outDir, files[0])],
        { encoding: "utf8" }
      );
      const s = JSON.parse(pRaw).streams[0];
      frameWidth = s.width;
      frameHeight = s.height;
    } catch {
      // keep computed 9:16 dimensions
    }
  }

  return {
    frameCount: files.length,
    width: frameWidth,
    height: frameHeight,
    totalMB: Number((totalBytes / (1024 * 1024)).toFixed(2)),
    avgKB: files.length ? Number((totalBytes / files.length / 1024).toFixed(1)) : 0,
  };
}

function main() {
  console.log(`Using FFmpeg:  ${FFMPEG}`);
  console.log(`Using FFprobe: ${FFPROBE}`);
  console.log(`Source Folder: ${VIDEO_DIR}`);
  fs.mkdirSync(FRAMES_ROOT, { recursive: true });
  if (!SKIP_MOBILE) fs.mkdirSync(MOBILE_FRAMES_ROOT, { recursive: true });

  const manifest = {
    generatedAt: new Date().toISOString(),
    orientation: "portrait-9x16",
    pattern: "frame_{index:4}.webp",
    startIndex: 1,
    desktopBreakpoint: 768,
    scenes: {},
  };

  let grandDesktopMB = 0;
  let grandMobileMB = 0;
  let totalFrames = 0;

  for (const cfg of SCENE_CONFIG) {
    const srcPath = path.join(VIDEO_DIR, cfg.file);
    if (!fs.existsSync(srcPath)) {
      console.warn(`SKIP missing video: ${srcPath}`);
      continue;
    }

    const meta = probeVideo(srcPath);
    console.log(`\n[${cfg.id}] ${cfg.file} (${meta.duration}s, ${meta.width}x${meta.height} @ ${meta.sourceFps}fps) -> ${cfg.fps}fps`);

    const desktopDir = path.join(FRAMES_ROOT, cfg.id);
    const desktopStats = extractSequence(srcPath, desktopDir, DESKTOP_WIDTH, cfg.fps, cfg.qDesktop);
    console.log(`  desktop (9:16): ${desktopStats.frameCount} frames (${desktopStats.width}x${desktopStats.height}) · ${desktopStats.totalMB} MB (avg ${desktopStats.avgKB} KB)`);

    let mobileStats = null;
    if (!SKIP_MOBILE) {
      const mobileDir = path.join(MOBILE_FRAMES_ROOT, cfg.id);
      mobileStats = extractSequence(srcPath, mobileDir, MOBILE_WIDTH, cfg.fps, cfg.qMobile);
      console.log(`  mobile  (9:16): ${mobileStats.frameCount} frames (${mobileStats.width}x${mobileStats.height}) · ${mobileStats.totalMB} MB (avg ${mobileStats.avgKB} KB)`);
    }

    grandDesktopMB += desktopStats.totalMB;
    grandMobileMB += mobileStats ? mobileStats.totalMB : 0;
    totalFrames += desktopStats.frameCount;

    manifest.scenes[cfg.id] = {
      id: cfg.id,
      video: `assets/video/video(9 by16)/${cfg.file}`,
      duration: meta.duration,
      sourceResolution: { width: meta.width, height: meta.height },
      aspectRatio: meta.aspectRatio,
      sourceFps: meta.sourceFps,
      hasAudio: meta.hasAudio,
      extractFps: cfg.fps,
      frameCount: desktopStats.frameCount,
      fallback: cfg.fallback,
      desktop: {
        basePath: `assets/frames/${cfg.id}/`,
        width: desktopStats.width,
        height: desktopStats.height,
        totalMB: desktopStats.totalMB,
        avgKB: desktopStats.avgKB,
      },
      mobile: mobileStats
        ? {
            basePath: `assets/frames-mobile/${cfg.id}/`,
            width: mobileStats.width,
            height: mobileStats.height,
            totalMB: mobileStats.totalMB,
            avgKB: mobileStats.avgKB,
          }
        : null,
    };
  }

  manifest.totals = {
    desktopFrames: totalFrames,
    desktopMB: Number(grandDesktopMB.toFixed(2)),
    mobileMB: Number(grandMobileMB.toFixed(2)),
  };

  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2), "utf8");
  console.log(`\nManifest saved: ${MANIFEST_PATH}`);
  console.log(`Totals: ${totalFrames} frames/variant · desktop ${grandDesktopMB.toFixed(2)} MB · mobile ${grandMobileMB.toFixed(2)} MB`);
}

main();
