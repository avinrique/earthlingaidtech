/**
 * Regenerates the still of the 3D logo that the hero shows wherever the live scene does not run
 * (phones, tablets, reduced motion, no WebGL, no JavaScript):
 *
 *   src/assets/images/brand/logo-3d.webp  the logo, transparent, lights off (lossless)
 *   src/data/logo-still.json              where its corners are, so lights can be drawn over it
 *
 * Run it again after changing how the logo looks (src/scripts/journey/look.ts, shaders.ts).
 * It needs the dev server, Chrome and puppeteer-core, which is not a dependency of the site:
 *
 *   npm i --no-save puppeteer-core
 *   npm run dev                                  (in another terminal)
 *   node scripts/gen-logo-still.mjs [http://localhost:4321/]
 *
 * How: the scene is paused with its lights off, everything except the canvas is hidden, and the
 * frame is captured over black and over white. Coverage and colour (glow included) follow exactly
 * from the two captures.
 */
import { createRequire } from 'node:module';
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const puppeteer = require(process.env.PUPPETEER_CORE || 'puppeteer-core');
const sharp = require('sharp');

const url = process.argv[2] || 'http://localhost:4321/';
const chrome = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const out = (rel) => fileURLToPath(new URL(`../${rel}`, import.meta.url));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: true,
  args: ['--ignore-gpu-blocklist', '--enable-webgl', '--hide-scrollbars'],
});
let black, white, corners;
try {
  const page = await browser.newPage();
  // 1.75 is the most the scene draws at (look.ts), so this is its real resolution, not an upscale.
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1.75 });
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-journey-ready]', { timeout: 20000 });
  // Past the fly-in (1.9 s) and its flash, and before the logo next opens by itself (6.5 s in).
  await sleep(4200);

  // Lights off: the page draws its own over the still.
  await page.evaluate(() => {
    for (const piece of window.__journeyLook.pieces) {
      piece.children[piece.children.length - 1].visible = false;
      const u = piece.children[0].material.uniforms.uHeads;
      u.value = u.value.map((v) => v.clone().set(0, 0, 0, 0));
    }
  });
  await sleep(200);
  await page.evaluate(() => {
    window.requestAnimationFrame = () => 0;
  });
  await sleep(300);

  // Where each piece's eight corners landed, in the still's own 0..1000 square.
  const found = await page.evaluate(() => {
    const look = window.__journeyLook;
    const r = document.querySelector('[data-journey-slot]').getBoundingClientRect();
    const clip = { x: Math.round(r.left), y: Math.round(r.top), width: Math.round(r.width), height: Math.round(r.height) };
    look.camera.updateMatrixWorld();
    const corners = look.pieces.map((piece) => {
      piece.updateMatrixWorld();
      const geometry = piece.children[0].geometry;
      geometry.computeBoundingBox();
      const h = geometry.boundingBox.max.x;
      const at = {};
      for (const x of [1, -1]) for (const y of [1, -1]) for (const z of [1, -1]) {
        const v = geometry.boundingBox.max.clone().set(x * h, y * h, z * h).applyMatrix4(piece.matrixWorld).project(look.camera);
        const px = ((v.x + 1) / 2) * innerWidth;
        const py = ((1 - v.y) / 2) * innerHeight;
        const name = [x, y, z].map((s) => (s > 0 ? 'p' : 'n')).join('');
        at[name] = [Math.round(((px - clip.x) / clip.width) * 10000) / 10, Math.round(((py - clip.y) / clip.height) * 10000) / 10];
      }
      return at;
    });
    return { clip, corners };
  });
  const clip = found.clip;
  corners = found.corners;

  const capture = async (background) => {
    await page.evaluate((background) => {
      let style = document.getElementById('__still');
      if (!style) document.head.append((style = Object.assign(document.createElement('style'), { id: '__still' })));
      style.textContent = `html,body{background:${background}!important}body *{visibility:hidden!important;transition:none!important}[data-journey-canvas]{visibility:visible!important;opacity:1!important}`;
    }, background);
    await sleep(250);
    return sharp(await page.screenshot({ clip, type: 'png' })).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  };
  black = await capture('#000');
  white = await capture('#fff');
} finally {
  await browser.close();
}

const { width, height } = black.info;
const rgba = Buffer.alloc(width * height * 4);
for (let i = 0, j = 0; i < black.data.length; i += 3, j += 4) {
  let alpha = 0;
  for (let c = 0; c < 3; c++) alpha = Math.max(alpha, 1 - (white.data[i + c] - black.data[i + c]) / 255);
  alpha = Math.min(1, Math.max(0, alpha));
  const cover = alpha;
  // The glow reaches past the box it was captured from. Let it die away before the border (the
  // logo itself stays inside 0.65 of the half-width), or the picture shows as a faint square.
  const px = (i / 3) % width;
  const py = Math.floor(i / 3 / width);
  const r = Math.hypot((px + 0.5) / width - 0.5, (py + 0.5) / height - 0.5) * 2;
  const k = Math.min(1, Math.max(0, (0.98 - r) / 0.24));
  alpha *= k * k * (3 - 2 * k);
  for (let c = 0; c < 3; c++) rgba[j + c] = cover > 0.003 ? Math.min(255, Math.round(black.data[i + c] / cover)) : 0;
  rgba[j + 3] = Math.round(alpha * 255);
}
await sharp(rgba, { raw: { width, height, channels: 4 } }).webp({ lossless: true, effort: 6 }).toFile(out('src/assets/images/brand/logo-3d.webp'));
const [outer, middle, core] = corners;
await writeFile(out('src/data/logo-still.json'), `${JSON.stringify({ size: 1000, outer, middle, core }, null, 2)}\n`);
console.log(`logo-3d.webp ${width}x${height}, logo-still.json written`);
