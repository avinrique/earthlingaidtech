/**
 * look — everything about how the mark is drawn: surfaces, edges, the photos on its faces and
 * the glow. It knows nothing about scrolling; index.ts places the three pieces every frame and
 * hands this module a small state object.
 *
 * The recipe is the original logo's, sharpened:
 *   - Faces are unlit and carry the mark's own three tones (top / right / left), lifted for the
 *     dark page. On top of the flat tone: a soft falloff away from the core's corner, a soft
 *     reflection that slides across the face as the piece turns, a luminous hairline on every
 *     hard edge, and (only when a piece is large) a faint etched grid that catches the light.
 *   - The core holds a light. It is the brightest thing in the logo when the pieces lock.
 *   - Lights run along the edges as comets (comets.ts).
 *   - A piece that comes forward to show photos calms down: deep tones, hairline without the
 *     halo, fine blue comets, and the photos as screens set into the body behind a dark bezel.
 *   - Only light above white blooms: the comets, the core's heart and the lock flash. Photos
 *     pass through untouched (sRGB in, sRGB out, never above the bloom threshold, and the bloom
 *     of whatever is near them is kept off them).
 *
 * Where to tune: SHADES (tones per piece), the block of constants under it, and the per-frame
 * uniforms in update(). GLSL lives in shaders.ts, the edge lights in comets.ts, the glow in
 * bloom.ts.
 */
import * as THREE from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { BloomLight } from './bloom';
import { Comets, FLOW, type CometInput } from './comets';
import { SPECS, LOGO_HEIGHT, notchedBox } from './geometry';
import { AURA_FRAG, AURA_VERT, FACE_FRAG, FACE_VERT, FINISH_FRAG, FINISH_VERT, PHOTO_FRAG, PHOTO_VERT } from './shaders';

export interface Shot {
  src: string;
  /** The square crop: 1 = the largest square that fits the picture, 2 = a square half that size. */
  zoom?: number;
  /** Where that square sits in the picture, 0..1 from the left / top. */
  focus?: [number, number];
}

export interface FrameState {
  time: number;
  dt: number;
  /** 0..1: how assembled the mark is (1 = the logo). */
  logo: number;
  /** 0..1.5: a short surge, fired when the pieces lock together. */
  pulse: number;
  /** 0..1: pointer is over the mark. */
  hover: number;
  /** Per piece, 0..1: how visible its photos are. */
  photo: number[];
  /** Per piece: current world scale. */
  scale: number[];
}

export interface Look {
  /** One group per piece, in SPECS order. index.ts sets position / quaternion / scale. */
  pieces: THREE.Group[];
  camera: THREE.PerspectiveCamera;
  /** `maxRatio` caps the device pixel ratio (index.ts lowers it on a machine that cannot keep
   *  up). Returns the ratio it settled on. */
  resize(width: number, height: number, maxRatio?: number): number;
  update(state: FrameState): void;
  render(): void;
  /** For good: stops loading pictures and hands everything on the GPU back. */
  dispose(): void;
}

export const CAMERA_FOV = 24;
export const CAMERA_DISTANCE = 12;

const BLUE = 0x4a9eff;

/**
 * Per piece. Face tones are [top, right, left]: `logo` is the original mark, lifted for a dark
 * page; `big` is what a piece settles into once it has left the logo and grown (the same
 * family, deeper, so the frame round a photo is a dark bezel and not a slab of pale paint).
 * `air` is the same piece crossing the page with no photo on it: a little more body than
 * `big`, because there the faces are all it has (as a bezel round a photo `big` is right).
 * `deep` is the on-screen edge length (CSS px, from..to) over which one becomes the other;
 * it starts just above the size a piece waits at, so a piece is never caught large and pale.
 * `calm` is how much of the etched grid is held back while the piece is in flight.
 * `wait` lifts (or, for the core, deepens) the tones of a piece waiting small at a presenter's
 * shoulder and `orb` is how much light it holds inside while it waits: together they make a
 * 60 px piece read as glass and not as an outline. `gloss` is how strongly a face reflects the
 * soft box, `cells` the etched grid across a face and `etch` how strongly it shows (the shell
 * and the middle piece cross the page large and face-on: there it must stay a texture, not a
 * drawing of graph paper).
 */
const SHADES: Record<string, {
  logo: number[]; big: number[]; air?: number[]; line: number; lineGain: number; deep: number[];
  wait: number; orb: number; gloss: number; cells: number; etch: number; calm: number;
}> = {
  outer: { logo: [0x2a2e35, 0x1c2029, 0x111318], big: [0x252c38, 0x1a2029, 0x11151c], air: [0x2f394a, 0x212a37, 0x161c26], line: BLUE, lineGain: 1, deep: [150, 250], wait: 1.3, orb: 0.22, gloss: 0.42, cells: 10, etch: 0.3, calm: 0.5 },
  middle: { logo: [0x4a6283, 0x2d3b53, 0x1c2638], big: [0x2b3649, 0x1c2535, 0x121825], line: 0x6fb4ff, lineGain: 0.9, deep: [56, 95], wait: 0.0, orb: 0.14, gloss: 0.4, cells: 8, etch: 0.5, calm: 0.3 },
  // Presenting, the core is midnight sapphire (0x294685 over 0x0a1c3d, dimmed to ~0.6): the
  // tones below are that, allowing for the falloff and key light that are added on top.
  // In flight it keeps the brand blue (`air`) and only darkens as its photos come up.
  core: { logo: [0x2a66ff, 0x1250f0, 0x0a37b4], big: [0x132244, 0x0e1a38, 0x0a142c], air: [0x2a4f9a, 0x1f3f80, 0x173062], line: 0xcfe6ff, lineGain: 0.42, deep: [46, 74], wait: -0.42, orb: 0.8, gloss: 0.42, cells: 6, etch: 1.7, calm: 0 },
};

/** Bloom strength at rest. Only light above white reaches it. */
const BLOOM = 0.38;
/** Whole-frame budget in device pixels: past this a fanless laptop drops frames (MSAA x4, half float). */
const PIXEL_BUDGET = 5.4e6;
/** Photo plane as a fraction of its face, and how far behind the face the screen sits (plane widths). */
const PHOTO_SIZE = 0.9;
const PHOTO_DEPTH = 0.016;
/** Seconds a picture takes to come up on its screen once it has loaded. */
const PHOTO_FADE = 0.55;

type Piece = {
  side: number;
  notch: number;
  face: THREE.ShaderMaterial;
  comets: Comets;
  photos: THREE.ShaderMaterial[];
  /** Per photo: 0..1, how far its picture has faded up since it loaded. */
  shown: Float32Array;
  tones: { logo: THREE.Color[]; big: THREE.Color[]; air: THREE.Color[] };
  /** 0..1: how far this piece is from its seat in the logo (for the shell: how far the logo is from whole). */
  away: number;
  shade: (typeof SHADES)[string];
  /** How much each face (+x -x +y -y +z -z) is turned toward the camera, 0..1. */
  facing: Float32Array;
};

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/** Light adds to whatever is behind it and leaves coverage alone. */
const ADDITIVE = {
  transparent: true,
  depthWrite: false,
  blending: THREE.CustomBlending,
  blendEquation: THREE.AddEquation,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneFactor,
  blendSrcAlpha: THREE.ZeroFactor,
  blendDstAlpha: THREE.OneFactor,
} as const;

export function createLook(canvas: HTMLCanvasElement, shots: Shot[][]): Look {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(CAMERA_FOV, 1, 0.1, 60);
  camera.position.set(0, 0, CAMERA_DISTANCE);

  const loader = new THREE.TextureLoader();
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const res = new THREE.Vector2(1, 1);
  const glowCol = new THREE.Color(BLUE);
  const coreCol = new THREE.Color(0x3d8dff);
  const orbCol = new THREE.Color().setRGB(0.3, 0.6, 1.0);
  /** The same light at the moment the logo locks: hotter, so nearer white. */
  const orbHot = new THREE.Color().setRGB(0.78, 0.9, 1.0);
  const coreWorld = new THREE.Vector4(0, 0, 0, 1);
  const wave = new THREE.Vector3(-10, 0, 0.5);
  const sheen = new THREE.Vector3(-20, 0.4, 0);
  // What a screen shows before its picture arrives: nothing.
  const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  blank.needsUpdate = true;

  const groups: THREE.Group[] = [];
  const pieces: Piece[] = [];

  // Pictures. Each file is fetched once however many faces use it (crops differ, the file need
  // not), one after another once the page is idle, in the order the chapters need them. Each
  // is handed to the GPU as it arrives: left to three.js that upload happens on the frame the
  // picture first shows, which is mid-flight, and is a visible stall. A request that hangs
  // gives up its turn after eight seconds (and is still used if it answers later).
  let dead = false;
  const wanted: { src: string; use: ((t: THREE.Texture) => void)[]; passed?: boolean }[] = [];
  const want = (src: string, use: (t: THREE.Texture) => void) => {
    let w = wanted.find((x) => x.src === src);
    if (!w) wanted.push((w = { src, use: [] }));
    w.use.push(use);
  };
  const idle = (run: () => void) => {
    if ('requestIdleCallback' in window) window.requestIdleCallback(run, { timeout: 1500 });
    else setTimeout(run, 200);
  };
  const fetchPicture = (n: number, again = false) => {
    const w = wanted[n];
    if (!w || dead) return;
    const next = () => {
      if (w.passed) return;
      w.passed = true;
      fetchPicture(n + 1);
    };
    const timer = setTimeout(next, 8000);
    loader.load(
      w.src,
      (t) => {
        clearTimeout(timer);
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = maxAniso;
        idle(() => {
          if (dead) return;
          renderer.initTexture(t);
          for (const use of w.use) use(t);
          next();
        });
      },
      undefined,
      // One more try; after that its screen simply stays dark and the next picture gets its turn.
      () => {
        clearTimeout(timer);
        if (again) next();
        else setTimeout(() => fetchPicture(n, true), 2500);
      },
    );
  };

  SPECS.forEach((spec, i) => {
    const group = new THREE.Group();
    const shade = SHADES[spec.key];
    const h = spec.side / 2;
    const comets = new Comets(i, spec.side, spec.notch, res);

    const face = new THREE.ShaderMaterial({
      uniforms: {
        uTop: { value: new THREE.Color() },
        uRight: { value: new THREE.Color() },
        uLeft: { value: new THREE.Color() },
        uEdgeCol: { value: new THREE.Color(shade.line) },
        uGlowCol: { value: glowCol },
        uCoreCol: { value: new THREE.Color(0, 0, 0) },
        uH: { value: h },
        uM: { value: h - spec.notch },
        uNotched: { value: spec.notch > 0 ? 1 : 0 },
        uPx: { value: 100 },
        uDpr: { value: 1 },
        uLine: { value: 1 },
        uGlow: { value: 0.3 },
        uReach: { value: 1 },
        uBig: { value: 0 },
        uCells: { value: shade.cells },
        uEtch: { value: shade.etch },
        uGloss: { value: 0 },
        uScreen: { value: 0 },
        uFlat: { value: 1 },
        uOrb: { value: new THREE.Vector4(0, 0, 0, 1) },
        uOrbCol: { value: new THREE.Color(0, 0, 0) },
        uShade: { value: 0 },
        uWave: { value: wave },
        uSheen: { value: sheen },
        uHeads: { value: comets.heads },
        uCoreW: { value: coreWorld },
        uCentre: { value: new THREE.Vector4(0, 0, 0, 1) },
      },
      vertexShader: FACE_VERT,
      fragmentShader: FACE_FRAG,
    });
    group.add(new THREE.Mesh(notchedBox(spec.side, spec.notch), face));

    // Photos live on the two whole faces furthest from the notch: -z first, then -x.
    const photos: THREE.ShaderMaterial[] = [];
    (shots[i] ?? []).slice(0, 2).forEach((shot, s) => {
      const m = new THREE.ShaderMaterial({
        uniforms: {
          map: { value: blank },
          uCrop: { value: new THREE.Vector4(0, 0, 1, 1) },
          uOpacity: { value: 0 },
          uOn: { value: 0 },
          uDpr: { value: 1 },
          uDepth: { value: PHOTO_DEPTH },
        },
        vertexShader: PHOTO_VERT,
        fragmentShader: PHOTO_FRAG,
        // Premultiplied colour over the face; alpha is added, which marks the screen for FINISH.
        transparent: true,
        depthWrite: false,
        blending: THREE.CustomBlending,
        blendEquation: THREE.AddEquation,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        blendSrcAlpha: THREE.OneFactor,
        blendDstAlpha: THREE.OneFactor,
      });
      m.visible = false;
      m.userData.loaded = false;
      want(shot.src, (t) => {
        // A square out of the picture: its side as a fraction of the width and of the height,
        // then slid to the focus (texture v runs bottom-up, focus runs top-down).
        const img = t.image as HTMLImageElement;
        const aspect = img.width / img.height;
        const zoom = Math.max(1, shot.zoom ?? 1);
        const [fx, fy] = shot.focus ?? [0.5, 0.5];
        const sw = Math.min(1, 1 / aspect) / zoom;
        const sh = Math.min(1, aspect) / zoom;
        m.uniforms.uCrop.value.set((1 - sw) * fx, (1 - sh) * (1 - fy), sw, sh);
        m.uniforms.map.value = t;
        m.userData.loaded = true;
      });
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(spec.side * PHOTO_SIZE, spec.side * PHOTO_SIZE), m);
      plane.renderOrder = 2;
      if (s === 0) {
        plane.rotation.y = Math.PI;
        plane.position.z = -h - 0.004;
      } else {
        plane.rotation.y = -Math.PI / 2;
        plane.position.x = -h - 0.004;
      }
      group.add(plane);
      photos.push(m);
    });

    group.add(comets.mesh);
    scene.add(group);
    groups.push(group);
    pieces.push({
      side: spec.side,
      notch: spec.notch,
      face,
      comets,
      photos,
      shown: new Float32Array(2),
      tones: {
        logo: shade.logo.map((c) => new THREE.Color(c)),
        big: shade.big.map((c) => new THREE.Color(c)),
        air: (shade.air ?? shade.big).map((c) => new THREE.Color(c)),
      },
      away: 0,
      shade,
      facing: new Float32Array(6),
    });
  });

  idle(() => fetchPicture(0));

  // A soft pool of light behind the assembled mark, so it sits in its own glow wherever it lands.
  const aura = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Color(0x2f7dff) }, uGain: { value: 0 } },
      vertexShader: AURA_VERT,
      fragmentShader: AURA_FRAG,
      ...ADDITIVE,
    }),
  );
  aura.renderOrder = -1;
  aura.frustumCulled = false;
  scene.add(aura);

  // ---- frame: scene (MSAA x4, half float) -> bloom at half size -> one quad to the screen ----
  // MSAA because without it every silhouette is stair-stepped; nothing reads the depth afterwards.
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4, resolveDepthBuffer: false });
  // Threshold at white: surfaces and photos never bloom, only light that is brighter than paper.
  const bloom = new BloomLight(BLOOM, 1.0, 0.5);
  const finish = new FullScreenQuad(
    new THREE.ShaderMaterial({
      uniforms: { tScene: { value: target.texture }, tBloom: { value: bloom.texture } },
      vertexShader: FINISH_VERT,
      fragmentShader: FINISH_FRAG,
      depthTest: false,
      depthWrite: false,
    }),
  );

  // ---- running state (no allocation after this point) ----
  let dpr = 1;
  let worldPerPx = 0.006; // world units per CSS pixel at the logo's depth
  let clock = 0; // shared clock for the lights while the pieces are one logo
  let waveAt = 99;
  let waveGain = 0;
  let landAt = 99; // seconds since the pieces last locked into the logo
  let pulseWas = 0;
  let apartWas = 0;
  let gather = 0;
  const v1 = new THREE.Vector3();
  const v2 = new THREE.Vector3();
  const tone = new THREE.Color();
  const cometIn: CometInput = {
    dt: 0, clock: 0, joined: true, gather: 0, pulse: 0, sizePx: 100, dpr: 1, worldPerPx, present: 0, level: 1,
    facing: pieces[0].facing,
  };

  return {
    pieces: groups,
    camera,
    resize(width, height, maxRatio = 1.75) {
      // 1.75 at most, and less on a very large window: the frame is a multisampled float buffer
      // the size of the viewport, and that is what costs.
      dpr = Math.min(window.devicePixelRatio || 1, maxRatio, Math.sqrt(PIXEL_BUDGET / Math.max(1, width * height)));
      renderer.setPixelRatio(dpr);
      renderer.setSize(width, height, false);
      // Floored, as setSize floors the canvas: one pixel of disagreement resamples every hairline.
      const w = Math.max(1, Math.floor(width * dpr));
      const h = Math.max(1, Math.floor(height * dpr));
      target.setSize(w, h);
      bloom.setSize(w, h);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      res.set(w, h);
      worldPerPx = (2 * CAMERA_DISTANCE * Math.tan(THREE.MathUtils.degToRad(CAMERA_FOV / 2))) / height;
      return dpr;
    },
    update(s) {
      const dt = s.dt;
      const pulse = Math.min(1.5, s.pulse);
      const surge = pulse + 0.5 * s.hover;
      const breathe = 0.5 + 0.5 * Math.sin(s.time * 1.6);
      const shell = groups[0];
      const core = groups[2];
      const shellScale = Math.max(1e-4, shell.scale.x);
      // 0 in the logo, 1 once the pieces have properly left it.
      const away = smoothstep(0, 0.24, 1 - s.logo);
      const presenting = Math.max(s.photo[0], s.photo[1], s.photo[2]);

      // How far the core is from its seat in the shell, in world units, and whether it is closing in.
      v1.copy(SPECS[2].home).multiplyScalar(shellScale).applyQuaternion(shell.quaternion).add(shell.position);
      const apart = v1.distanceTo(core.position);
      const closing = (apartWas - apart) / Math.max(dt, 1e-3) / Math.max(apart, 0.15);
      apartWas = apart;
      const joined = s.logo > 0.97 && apart / shellScale < 1.7;
      // Each inner piece counts as away until it is back near its own seat, however whole the
      // logo is otherwise: coming home it is still large, and large in its pale logo tones it
      // is a flat block. (Hover and the idle breath move a piece well under half a shell.)
      pieces[0].away = away;
      v2.copy(SPECS[1].home).multiplyScalar(shellScale).applyQuaternion(shell.quaternion).add(shell.position);
      pieces[1].away = Math.max(away, smoothstep(0.45, 1.5, v2.distanceTo(groups[1].position) / shellScale));
      pieces[2].away = Math.max(away, smoothstep(0.45, 1.5, apart / shellScale));
      gather += ((!joined && closing > 0.45 && s.logo > 0.02 ? 1 : 0) - gather) * (1 - Math.exp(-dt * 6));

      // The lock pulse starts whenever index.ts fires a surge. A full one means the logo has
      // just landed: for a moment the core leads and the edge lights stand back.
      if (s.pulse > pulseWas + 0.15) {
        waveAt = 0;
        waveGain = Math.min(1.3, s.pulse);
        if (s.pulse > 1) landAt = 0;
      }
      pulseWas = s.pulse;
      waveAt += dt * 5.5;
      landAt += dt;
      wave.set(waveAt, waveGain * clamp(1.15 - waveAt / 7.5, 0, 1), 0.42);
      const land = smoothstep(0, 1, (3.0 - landAt) / 1.8) * s.logo;

      // The sheen: one slow, wide pass across the screen every eleven seconds.
      const pass = (s.time % 11) / 5;
      sheen.set(-6 + 12 * pass, 0.62, pass < 1 ? 0.34 : 0);

      clock += dt * FLOW * (1 + 0.45 * s.hover + 0.8 * Math.min(1, pulse));
      // A third less glow, and kept close, while a piece is showing photos.
      bloom.strength = BLOOM * (1 - 0.36 * presenting) + 0.2 * pulse + 0.1 * s.hover;
      bloom.spread = 1 - presenting;

      // The core only burns while it is the heart of the logo. Out on its own it calms down,
      // and carrying a photo it is a deep blue block, not a lamp.
      const coreShade = pieces[2].shade;
      const coreDeep = pieces[2].away * smoothstep(coreShade.deep[0], coreShade.deep[1], (SPECS[2].side * s.scale[2]) / worldPerPx);
      const heart = (0.25 + 0.75 * s.logo) * (1 - coreDeep);
      coreWorld.set(core.position.x, core.position.y, core.position.z, 0.95 * SPECS[2].side * s.scale[2]);
      coreCol.set(0x3d8dff).multiplyScalar((0.5 + 0.07 * breathe + 0.3 * surge) * heart);

      for (let i = 0; i < pieces.length; i++) {
        const p = pieces[i];
        const g = groups[i];
        const u = p.face.uniforms;
        const shade = p.shade;
        const sizePx = (p.side * s.scale[i]) / worldPerPx;
        // Surface detail only once a piece has left the logo and grown: the logo itself stays clean at any size.
        const big = p.away * smoothstep(i === 2 ? 90 : 130, i === 2 ? 200 : 240, sizePx);
        const deep = p.away * smoothstep(shade.deep[0], shade.deep[1], sizePx);
        const photo = s.photo[i];
        // Seated in the assembled logo: solid, matte faces in the mark's own colours, as on the
        // original site. The soft reflection, the glow at the edges and the core's light on its
        // neighbours all stand back, so the mark reads crisp; the running lights carry the shine.
        const crisp = s.logo * (1 - p.away);
        // Small, out of the logo and not presenting: waiting at the presenter's shoulder.
        const wait = away * (1 - photo) * (1 - smoothstep(75, 135, sizePx));

        // Tones: the logo's own, deepening as the piece grows into a display.
        const lift = (i === 2 ? 1 + (0.5 * pulse + 0.25 * s.hover + 0.05 * breathe) * heart : 1 + 0.12 * pulse) * (1 + shade.wait * wait);
        u.uTop.value.copy(p.tones.logo[0]).lerp(tone.copy(p.tones.air[0]).lerp(p.tones.big[0], photo), deep).multiplyScalar(lift);
        u.uRight.value.copy(p.tones.logo[1]).lerp(tone.copy(p.tones.air[1]).lerp(p.tones.big[1], photo), deep).multiplyScalar(lift);
        u.uLeft.value.copy(p.tones.logo[2]).lerp(tone.copy(p.tones.air[2]).lerp(p.tones.big[2], photo), deep).multiplyScalar(lift);
        u.uBig.value = big;
        u.uEtch.value = shade.etch * (1 - shade.calm * (1 - photo));
        u.uDpr.value = dpr;
        u.uPx.value = (s.scale[i] / worldPerPx) * dpr;
        // Presenting keeps the hairline and drops the halo. Waiting, or crossing the page large
        // with nothing on it, the outline steps back so the piece reads as a solid thing and not
        // as a drawing of one.
        u.uLine.value = shade.lineGain * (0.85 + 0.9 * surge) * (1 - 0.22 * photo) * (1 - 0.3 * wait) * (1 - 0.2 * big * (1 - photo));
        u.uGlow.value = (i === 2 ? 0.06 - 0.025 * deep : 0.13 + 0.02 * big) * (1 + 0.8 * surge) * (1 - 0.42 * photo) * (1 - 0.65 * crisp);
        u.uReach.value = 1 - 0.45 * photo;
        u.uScreen.value = photo;
        u.uFlat.value = smoothstep(0.5, 1, crisp);
        u.uGloss.value = shade.gloss * (0.45 + 0.55 * Math.max(deep, wait)) * (1 - 0.8 * crisp);
        u.uCentre.value.set(g.position.x, g.position.y, g.position.z, p.side * s.scale[i]);
        u.uCoreCol.value.copy(coreCol).multiplyScalar(i === 2 ? 0 : 1 - 0.8 * crisp);

        // Light held inside. The core's is its heart; the notched pieces keep a little in the
        // hollow of the notch while they wait, so they read as glass and not as outlines.
        if (i === 2) {
          u.uOrb.value.set(g.position.x, g.position.y, g.position.z, p.side * s.scale[i]);
          const gain = (0.2 + 0.08 * breathe + 0.5 * surge + 1.3 * land) * s.logo + shade.orb * wait;
          u.uOrbCol.value.copy(orbCol).lerp(orbHot, 0.5 * land).multiplyScalar(gain * (1 - coreDeep));
          u.uShade.value = 0.48 * (1 - coreDeep) * (1 - 0.7 * crisp);
        } else {
          v1.setScalar(p.side / 2 - p.notch * 0.6).multiplyScalar(s.scale[i]).applyQuaternion(g.quaternion).add(g.position);
          u.uOrb.value.set(v1.x, v1.y, v1.z, 0.8 * p.notch * s.scale[i]);
          u.uOrbCol.value.copy(orbCol).multiplyScalar(shade.orb * wait);
        }

        // Screens: the bezel and dark glass come up first, then the picture (once it has loaded).
        for (let k = 0; k < p.photos.length; k++) {
          const m = p.photos[k];
          if (m.userData.loaded && photo > 0.3) p.shown[k] = Math.min(1, p.shown[k] + dt / PHOTO_FADE);
          m.uniforms.uOpacity.value = smoothstep(0, 0.5, photo);
          m.uniforms.uOn.value = smoothstep(0.3, 1, photo) * smoothstep(0, 1, p.shown[k]);
          m.uniforms.uDpr.value = dpr;
          m.visible = photo > 0.003;
        }

        // Which faces look at the camera: a light on an edge between two hidden faces is hidden too.
        v2.copy(camera.position).sub(g.position).normalize();
        for (let ax = 0; ax < 3; ax++) {
          v1.set(ax === 0 ? 1 : 0, ax === 1 ? 1 : 0, ax === 2 ? 1 : 0).applyQuaternion(g.quaternion);
          const d = v1.dot(v2);
          p.facing[ax * 2] = smoothstep(0.0, 0.12, d);
          p.facing[ax * 2 + 1] = smoothstep(0.0, 0.12, -d);
        }

        cometIn.dt = dt;
        cometIn.clock = clock;
        cometIn.joined = joined;
        cometIn.gather = gather;
        cometIn.pulse = pulse;
        cometIn.sizePx = sizePx;
        cometIn.dpr = dpr;
        cometIn.worldPerPx = worldPerPx;
        cometIn.present = photo;
        cometIn.level = (1 - 0.8 * land) * (1 - 0.4 * wait);
        cometIn.facing = p.facing;
        p.comets.step(cometIn);
      }

      // The pool of light behind the mark follows the shell and fades as the pieces leave.
      const auraSize = LOGO_HEIGHT * shellScale * 2.3;
      aura.position.copy(shell.position);
      aura.position.z -= 1.6 * shellScale;
      aura.scale.set(auraSize, auraSize, 1);
      (aura.material as THREE.ShaderMaterial).uniforms.uGain.value = smoothstep(0.35, 1, s.logo) * (0.05 + 0.012 * breathe + 0.05 * surge);
    },
    render() {
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      bloom.render(renderer, null, target);
      renderer.setRenderTarget(null);
      finish.render(renderer);
    },
    dispose() {
      if (dead) return;
      dead = true;
      // Losing the context on purpose frees every buffer, target and texture in one go.
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.width = canvas.height = 1;
    },
  };
}
