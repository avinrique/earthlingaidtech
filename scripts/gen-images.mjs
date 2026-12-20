/**
 * One-off asset generator: rasterizes brand SVGs into the PNGs referenced by
 * the site (OG image + apple touch icon). Run with: node scripts/gen-images.mjs
 * Requires `sharp` (bundled via Astro's image pipeline).
 */
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const pub = `${root}public/`;

/** Nested isometric cube group (brand mark), centered at (cx,cy), scaled. */
function cube(cx, cy, s) {
  const p = (pts) => pts.map(([x, y]) => `${cx + x * s},${cy + y * s}`).join(' ');
  return `
  <g stroke="#0D0D0D" stroke-width="${7 * s}" stroke-linejoin="round">
    <polygon points="${p([[0,-148],[128,-74],[0,0],[-128,-74]])}" fill="#2E2E2E"/>
    <polygon points="${p([[128,-74],[128,74],[0,148],[0,0]])}" fill="#1C1C1C"/>
    <polygon points="${p([[-128,-74],[0,0],[0,148],[-128,74]])}" fill="#111111"/>
    <polygon points="${p([[0,-92],[80,-46],[0,0],[-80,-46]])}" fill="#5E6B7A"/>
    <polygon points="${p([[80,-46],[80,46],[0,92],[0,0]])}" fill="#3C4654"/>
    <polygon points="${p([[-80,-46],[0,0],[0,92],[-80,46]])}" fill="#2A3340"/>
    <polygon points="${p([[0,-40],[35,-20],[0,0],[-35,-20]])}" fill="#7FBEFF"/>
    <polygon points="${p([[35,-20],[35,20],[0,40],[0,0]])}" fill="#4A9EFF"/>
    <polygon points="${p([[-35,-20],[0,0],[0,40],[-35,20]])}" fill="#2E7BD6"/>
  </g>`;
}

/* Share card: the kiosk photo on the right, the homepage headline on marigold on the left. */
const ogSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="640" height="630" fill="#FFC21A"/>
  ${cube(104, 108, 0.32)}
  <g font-family="'Helvetica Neue',Arial,sans-serif" fill="#17181A">
    <text x="168" y="121" font-size="36" font-weight="700">Earthling Aidtech</text>
    <text x="60" y="310" font-size="70" font-weight="700" letter-spacing="-1.5">Custom software</text>
    <text x="60" y="386" font-size="70" font-weight="700" letter-spacing="-1.5">and campus</text>
    <text x="60" y="462" font-size="70" font-weight="700" letter-spacing="-1.5">technology</text>
    <text x="60" y="566" font-size="28">earthlingaidtech.com</text>
  </g>
</svg>`;

async function main() {
  const photo = await sharp(`${root}src/assets/images/products/printnflow/kiosk-scan.jpg`)
    .resize(560, 630, { fit: 'cover' })
    .toBuffer();
  await sharp({ create: { width: 1200, height: 630, channels: 3, background: '#FFC21A' } })
    .composite([{ input: Buffer.from(ogSvg) }, { input: photo, left: 640, top: 0 }])
    .png({ palette: true, quality: 90 })
    .toFile(`${pub}og.png`);
  console.log('✓ og.png (1200×630)');

  const favicon = await import('node:fs').then((fs) => fs.promises.readFile(`${pub}favicon.svg`));
  await sharp(favicon).resize(180, 180).png().toFile(`${pub}icon-apple.png`);
  console.log('✓ icon-apple.png (180×180)');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
