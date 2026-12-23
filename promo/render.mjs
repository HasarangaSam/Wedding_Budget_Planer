/**
 * Renders promo/promo.html to an MP4 (H.264, 1080x1920, 30 fps) by drawing each frame with render(t)
 * and piping screenshots into ffmpeg.
 *
 *   node promo/render.mjs                         → promo/out/mangalamate-promo-9x16.mp4 (voice, music, effects)
 *   node promo/render.mjs --reuse-audio           → same, keeping the last voice/music (for picture-only changes)
 *   node promo/render.mjs --silent                → same, at the page's own pace, with a silent track
 *   node promo/render.mjs --stills 2,10.5,30      → PNG stills in promo/out/stills/ (page time, to check a moment)
 *
 * It saves the page's scenes and sound cues to promo/out/scenes.json, runs promo/audio.py (voice-over from
 * promo/voiceover.json, music, effects → promo/out/audio/mix.wav and promo/out/timing.json), then stretches
 * each scene to fit its voice line while it renders.
 *
 * Needs a full ffmpeg (with libx264). Set FFMPEG=path, or: python -m pip install --user imageio-ffmpeg
 */
import { execFileSync, spawn } from "node:child_process";
import { createReadStream, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "promo", "out");
const FPS = 30;
const args = process.argv.slice(2);
const stillsArg = args.includes("--stills") ? args[args.indexOf("--stills") + 1] : null;

// Serve only the promo page and the public images, on localhost.
const TYPES = { ".html": "text/html; charset=utf-8", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".mjs": "text/javascript" };
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(new URL(req.url, "http://x").pathname);
  const file = path.normalize(path.join(ROOT, url));
  const allowed = [path.join(ROOT, "promo") + path.sep, path.join(ROOT, "public", "images") + path.sep].some((d) => file.startsWith(d));
  if (!allowed || !existsSync(file)) return res.writeHead(404).end();
  res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] ?? "application/octet-stream" });
  createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${server.address().port}`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
await page.goto(`${base}/promo/promo.html`, { waitUntil: "networkidle" });
await page.evaluate(() => window.ready);
mkdirSync(OUT, { recursive: true });
writeFileSync(path.join(OUT, "scenes.json"), JSON.stringify(await page.evaluate(() => ({ scenes: window.SCENES, cues: window.CUES })), null, 1));
const silent = args.includes("--silent");
if (!stillsArg && !silent && !(args.includes("--reuse-audio") && existsSync(path.join(OUT, "timing.json")))) execFileSync("python", [path.join(ROOT, "promo", "audio.py")], { stdio: "inherit" });
const timingFile = path.join(OUT, "timing.json");
const mixFile = path.join(OUT, "audio", "mix.wav");
const timing = !stillsArg && !silent && existsSync(timingFile) ? JSON.parse(readFileSync(timingFile, "utf8")) : null;
const duration = timing ? timing.duration : await page.evaluate(() => window.DURATION);
// Video time → the page's own time, scene by scene.
const pageTime = (t) => {
  if (!timing) return t;
  const s = timing.segments.find((x) => t < x.end) ?? timing.segments.at(-1);
  return s.from + (Math.min(t, s.end) - s.start) / (s.end - s.start) * (s.to - s.from);
};

if (stillsArg) {
  const dir = path.join(OUT, "stills");
  mkdirSync(dir, { recursive: true });
  for (const t of stillsArg.split(",").map(Number)) {
    await page.evaluate((x) => window.render(x), t);
    await page.screenshot({ path: path.join(dir, `t-${t.toFixed(1)}.png`) });
  }
  console.log(`stills → ${dir}`);
} else {
  const ffmpeg = process.env.FFMPEG ?? execFileSync("python", ["-c", "import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())"]).toString().trim();
  const file = path.join(OUT, "mangalamate-promo-9x16.mp4");
  // The mix, levelled to -14 LUFS (what Instagram/TikTok play at); else a silent track, as some apps handle video-only files badly.
  const audioIn = timing && existsSync(mixFile) ? ["-i", mixFile] : ["-f", "lavfi", "-i", "anullsrc=r=44100:cl=stereo"];
  const enc = spawn(ffmpeg, [
    "-y", "-loglevel", "error",
    "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "mjpeg", "-i", "-",
    ...audioIn,
    "-map", "0:v", "-map", "1:a", "-shortest",
    "-af", "loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000",
    // Screenshots arrive as full-range JPEG: convert to standard (TV) range BT.709, which phones and Instagram expect.
    "-vf", "scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p",
    "-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
    "-c:v", "libx264", "-preset", "slow", "-crf", "17", "-profile:v", "high", "-r", String(FPS),
    "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", file,
  ], { stdio: ["pipe", "inherit", "inherit"] });
  const frames = Math.round(duration * FPS);
  const started = Date.now();
  for (let i = 0; i < frames; i++) {
    await page.evaluate((x) => window.render(x), pageTime(i / FPS));
    const jpg = await page.screenshot({ type: "jpeg", quality: 95 });
    if (!enc.stdin.write(jpg)) await new Promise((r) => enc.stdin.once("drain", r));
    if (i % 150 === 0) console.log(`frame ${i}/${frames} (${Math.round((Date.now() - started) / 1000)} s)`);
  }
  enc.stdin.end();
  await new Promise((r, j) => enc.on("close", (c) => (c === 0 ? r() : j(new Error(`ffmpeg exited ${c}`)))));
  console.log(`video → ${file}`);
}

await browser.close();
server.close();
