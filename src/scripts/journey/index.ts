/**
 * journey — the homepage's 3D logo and the path it takes down the page.
 *
 * The page marks a few boxes with `data-journey-slot`: one in the hero (the logo), one per
 * featured product (`data-piece="0|1|2"`: which piece of the logo presents it) and one at the
 * end (the logo again). A single full-viewport canvas is pinned behind the copy, and every
 * frame the three pieces are placed by blending between the two slots nearest the middle of
 * the screen. Nothing is keyed to pixel offsets: move or resize a slot in the markup and the
 * logo follows.
 *
 *   hero     the assembled logo. It leans after the pointer and opens up on hover.
 *   product  one piece comes forward with that product's photo on its face and turns to a
 *            second photo as the chapter scrolls; the other two wait, small, at its shoulder.
 *   outro    the pieces lock back together.
 *
 * LogoJourney.astro decides whether this module is loaded at all (wide screen, mouse, a real
 * GPU, no reduced motion). Without it the same markup is a hero with a still of the mark and
 * three ordinary product cards. If this module finds it cannot do the job after all (WebGL
 * lost, or the device cannot hold a frame rate) it says so through `onFail` and the page goes
 * back to cards.
 */
import * as THREE from 'three';
import { SPECS, LOGO_HEIGHT } from './geometry';
import { createLook, CAMERA_DISTANCE, CAMERA_FOV, type FrameState, type Shot } from './look';

type Stop = {
  el: HTMLElement;
  chapter: HTMLElement | null;
  /** Which piece presents here; -1 = the assembled logo. */
  piece: number;
  cx: number;
  cy: number;
  size: number;
  /** 0..1 progress through this stop's pinned stretch. */
  u: number;
  /** What the caption was last told: which photo is showing, and whether the cube is here. */
  shot: number;
  here: number;
};
type Pose = { p: THREE.Vector3; q: THREE.Quaternion; s: number };

export interface JourneyOptions {
  /** Called once if the scene has to give up; the page should return to cards. */
  onFail?: (why: 'context' | 'slow') => void;
}

const UP = new THREE.Vector3(0, 1, 0);
const AXIS_X = new THREE.Vector3(1, 0, 0);
const AXIS_Y = new THREE.Vector3(0, 1, 0);
const DIAGONAL = new THREE.Vector3(1, 1, 1).normalize();

/** Turns the model so its notch corner faces +Z with +Y still up: the logo's own viewpoint. */
const ISO = (() => {
  const x = new THREE.Vector3().crossVectors(UP, DIAGONAL).normalize();
  const y = new THREE.Vector3().crossVectors(DIAGONAL, x);
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, DIAGONAL)).invert();
})();
const HALF_TURN = new THREE.Quaternion().setFromAxisAngle(AXIS_Y, Math.PI);

/**
 * How far toward the viewer each piece swings out mid-flight, in world units, so that pieces
 * crossing paths pass in front of or behind one another instead of through one another.
 * Leaving or joining the logo the inner pieces go furthest forward: that is the open side of
 * the notch they sit in. Between two products the piece coming to present passes in front and
 * the one standing down goes behind.
 */
const ARC_LOGO = [0.15, 0.9, 1.5];
const ARC_IN = 1.1;
const ARC_OUT = -0.9;
const ARC_IDLE = 0.1;

/** Seconds into a leg at which each piece sets off on the way back to the logo (shell, middle,
 *  core): the core leads and the other two close round it. */
const LEAD_HOME = [0.24, 0.2, 0.04];

/** Full resolution, then plain 1x, then give up: see watch() below. */
const PIXEL_RATIOS = [1.75, 1];
/** A median frame slower than this (about 24 a second) counts as not keeping up. Kept above
 *  33 ms on purpose: battery-saver modes cap the page at 30 frames a second, and that is fine. */
const SLOW_MS = 42;

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * t * (t * (t * 6 - 15) + 10);
};

export function initJourney(root: HTMLElement, options: JourneyOptions = {}) {
  const canvas = root.querySelector<HTMLCanvasElement>('[data-journey-canvas]');
  const stage = canvas?.parentElement;
  if (!canvas || !stage) throw new Error('journey: no canvas');

  const shots = JSON.parse(root.dataset.shots || '[]') as Shot[][];
  const look = createLook(canvas, shots); // throws when WebGL is unavailable
  // Dev server only (dropped from the built site): scripts/gen-logo-still.mjs reads the scene from here.
  if (import.meta.env.DEV) (window as unknown as { __journeyLook?: unknown }).__journeyLook = look;
  const camera = look.camera;

  const stops: Stop[] = [...root.querySelectorAll<HTMLElement>('[data-journey-slot]')].map((el) => ({
    el,
    chapter: el.closest<HTMLElement>('[data-journey-chapter]'),
    piece: el.dataset.piece ? Number(el.dataset.piece) : -1,
    cx: 0, cy: 0, size: 0, u: 0, shot: -1, here: -1,
  }));
  if (stops.length < 2) throw new Error('journey: no slots');

  // ---- running state ----
  let vw = 0;
  let vh = 0;
  let wpp = 1;          // world units per CSS pixel on the z = 0 plane
  let headerBottom = 0; // nothing of ours should sit under the fixed header
  let quality = 0;      // index into PIXEL_RATIOS
  let seenDpr = 0;
  let t = 0;            // smoothed position along the stops: 1.4 = 40% of the way from stop 1 to 2
  let started = false;
  let time = 0;
  // The hero shows a still of the logo until this scene draws. If the reader can already see it
  // (a slow connection, or a window that grew into 3D), the live logo starts assembled in its
  // place. Otherwise the pieces fly in.
  const still = stops[0].el.querySelector('img');
  const stillWrap = stops[0].el.closest<HTMLElement>('.reveal') ?? stops[0].el;
  const stillSeen = !!still?.complete && still.naturalWidth > 0 && Number(getComputedStyle(stillWrap).opacity) > 0.5;
  let intro = stillSeen ? 1 : 0; // 0 → 1 once, on load: the pieces fly in and lock
  let pulse = 0;
  let hover = 0;
  let wasLogo = stillSeen ? 1 : 0;
  let heroAway = -1;
  let breathWas = 0;
  let blank = false;    // the canvas is known to be empty (every piece is off screen)
  let failed = false;
  const lean = { x: 0, y: 0 };
  const header = document.querySelector<HTMLElement>('header');

  // Gives up for the rest of the visit: the page goes back to cards (onFail) and the GPU gets
  // its memory back.
  const fail = (why: 'context' | 'slow') => {
    if (failed) return;
    failed = true;
    options.onFail?.(why);
    look.dispose();
  };

  // ---- frame-time watchdog state ----
  const times = new Float32Array(64);
  let timesN = 0;
  let span = 0;      // ms covered by the frames collected so far
  let settle = 1500; // ms to ignore after a start or a resize (shader compiles, texture uploads)
  let strikes = 0;
  let ratio = 0;     // the pixel ratio the scene is drawn at

  const resize = (force = false) => {
    if (failed) return false;
    const w = stage.clientWidth || window.innerWidth;
    const h = stage.clientHeight || window.innerHeight;
    const dpr = window.devicePixelRatio || 1;
    if (!force && w === vw && h === vh && dpr === seenDpr) return false;
    vw = w;
    vh = h;
    seenDpr = dpr;
    wpp = (2 * CAMERA_DISTANCE * Math.tan(THREE.MathUtils.degToRad(CAMERA_FOV / 2))) / vh;
    headerBottom = header ? Math.max(0, header.getBoundingClientRect().bottom) : 0;
    ratio = look.resize(vw, vh, PIXEL_RATIOS[quality]);
    settle = Math.max(settle, 800);
    timesN = 0;
    span = 0;
    blank = false;
    return true;
  };
  resize();

  // ---- pointer ----
  const pointer = { x: -1, y: -1, seen: false };
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.seen = true;
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { pointer.seen = false; });

  const state: FrameState = { time: 0, dt: 0, logo: 1, pulse: 0, hover: 0, photo: [0, 0, 0], scale: [1, 1, 1] };
  const A: Pose = { p: new THREE.Vector3(), q: new THREE.Quaternion(), s: 1 };
  const B: Pose = { p: new THREE.Vector3(), q: new THREE.Quaternion(), s: 1 };
  const frameQ = new THREE.Quaternion();
  const v1 = new THREE.Vector3();
  const v2 = new THREE.Vector3();
  const v3 = new THREE.Vector3();
  const m4 = new THREE.Matrix4();
  const q1 = new THREE.Quaternion();
  const q2 = new THREE.Quaternion();
  const anchor = new THREE.Vector3();

  /** Orientation that faces the camera from a given point, so off-centre objects are not seen askew. */
  const faceCamera = (at: THREE.Vector3, out: THREE.Quaternion) => {
    v3.copy(camera.position).sub(at).normalize();
    v1.crossVectors(UP, v3).normalize();
    v2.crossVectors(v3, v1);
    return out.setFromRotationMatrix(m4.makeBasis(v1, v2, v3));
  };

  /** Where piece `i` sits at stop `stop`. */
  const poseAt = (stop: Stop, i: number, out: Pose, sep: number, spinIn: number) => {
    anchor.set((stop.cx - vw / 2) * wpp, -(stop.cy - vh / 2) * wpp, 0);
    faceCamera(anchor, frameQ);
    const spec = SPECS[i];

    if (stop.piece < 0) {
      // The logo: all three in their nested places, seen down the diagonal.
      const g = (0.6 * stop.size * wpp) / LOGO_HEIGHT;
      q1.setFromAxisAngle(AXIS_X, Math.sin(time * 0.5) * 0.035 + lean.y);
      q2.setFromAxisAngle(AXIS_Y, Math.sin(time * 0.37) * 0.05 + lean.x + spinIn);
      out.q.copy(frameQ).multiply(q1).multiply(q2).multiply(ISO);
      // Opening up: the inner pieces slide out along the diagonal, the shell eases back.
      const slide = i === 0 ? -0.22 * sep : i === 1 ? 0.95 * sep : 2.0 * sep;
      v1.copy(spec.home).addScaledVector(DIAGONAL, slide).multiplyScalar(g).applyQuaternion(out.q);
      out.p.copy(anchor).add(v1);
      out.s = g;
      return;
    }

    if (stop.piece === i) {
      // Presenting: photo face to the reader, turning to the second photo through the chapter.
      const turn = smooth(0.34, 0.66, stop.u);
      const yaw = THREE.MathUtils.lerp(-0.4, -1.17, turn) + Math.sin(time * 0.6) * 0.02;
      q1.setFromAxisAngle(AXIS_X, 0.2 + Math.sin(time * 0.5) * 0.015);
      q2.setFromAxisAngle(AXIS_Y, yaw);
      out.q.copy(frameQ).multiply(q1).multiply(q2).multiply(HALF_TURN);
      out.p.copy(anchor);
      out.p.y += Math.sin(time * 0.9) * 0.02;
      out.s = (0.56 * stop.size * wpp) / spec.side;
      return;
    }

    // Waiting: small, at the presenter's outer shoulder, turning slowly. Kept clear of the
    // header and of the edge of the window, which on a short or narrow window are close by.
    const others = [0, 1, 2].filter((k) => k !== stop.piece);
    const rank = others.indexOf(i);
    const outward = stop.cx < vw / 2 ? -1 : 1;
    const reach = 0.1 * stop.size;
    let sx = stop.cx + outward * (rank === 0 ? 0.46 : 0.3) * stop.size;
    let sy = stop.cy - (rank === 0 ? 0.36 : 0.47) * stop.size + Math.sin(time * 0.8 + rank * 2) * 4;
    sx = clamp(sx, reach + 12, vw - reach - 12);
    sy = Math.max(sy, headerBottom + reach + 10);
    out.p.set((sx - vw / 2) * wpp, -(sy - vh / 2) * wpp, 0);
    faceCamera(out.p, frameQ);
    q2.setFromAxisAngle(AXIS_Y, time * 0.35 + rank * 1.3);
    q1.setFromAxisAngle(AXIS_X, 0.12);
    out.q.copy(frameQ).multiply(q1).multiply(q2).multiply(ISO);
    out.s = (0.115 * stop.size * wpp * [1, 0.86, 0.7][i]) / spec.side;
  };

  const measure = () => {
    for (const s of stops) {
      const r = s.el.getBoundingClientRect();
      s.cx = r.left + r.width / 2;
      s.cy = r.top + r.height / 2;
      s.size = Math.min(r.width, r.height);
      if (s.chapter) {
        const c = s.chapter.getBoundingClientRect();
        s.u = clamp(-c.top / Math.max(1, c.height - vh), 0, 1);
      }
    }
  };

  /** Which two stops the middle of the screen sits between, and how far along. */
  const locate = () => {
    const band = vh * 0.03;
    let k = 0;
    for (let i = 0; i < stops.length; i++) if (stops[i].cy - vh / 2 <= band) k = i;
    if (k >= stops.length - 1) return stops.length - 1;
    const gone = Math.max(0, vh / 2 - stops[k].cy - band);
    const toCome = Math.max(0, stops[k + 1].cy - vh / 2 - band);
    return k + (gone + toCome > 0 ? gone / (gone + toCome) : 0);
  };

  const frame = (dt: number) => {
    // Dragging the window to another screen changes the pixel ratio without resizing anything.
    if ((window.devicePixelRatio || 1) !== seenDpr) resize();

    time += dt;
    measure();

    const target = locate();
    if (!started) { t = target; started = true; }
    // Follow the scroll with a little give; catch up fast after a jump (anchor links, End key).
    const gap = target - t;
    t += gap * (1 - Math.exp(-dt * (Math.abs(gap) > 1.2 ? 30 : 9)));
    const k = Math.min(stops.length - 1, Math.floor(t));
    const f = t - k;
    const a = stops[k];
    const b = stops[Math.min(stops.length - 1, k + 1)];

    intro = Math.min(1, intro + dt / 1.9);
    const introEase = 1 - (1 - intro) ** 4;

    // How much the mark is "the logo" right now.
    const e = smooth(0.04, 0.96, f);
    const logo = (a.piece < 0 ? 1 - e : 0) + (b.piece < 0 ? e : 0);

    // Pointer: lean toward it; open up when it is over the mark.
    const home = a.piece < 0 ? a : b;
    let over = 0;
    let lx = 0;
    let ly = 0;
    if (pointer.seen && logo > 0.6) {
      lx = clamp((pointer.x - home.cx) / vw, -0.5, 0.5) * 0.36;
      ly = clamp((pointer.y - home.cy) / vh, -0.5, 0.5) * 0.28;
      over = Math.hypot(pointer.x - home.cx, pointer.y - home.cy) < home.size * 0.3 ? 1 : 0;
    }
    const ease = 1 - Math.exp(-dt * 5);
    lean.x += (lx - lean.x) * ease;
    lean.y += (ly - lean.y) * ease;
    hover += (over - hover) * ease;

    // Every so often the logo opens a little by itself and snaps shut.
    const cycle = (time % 9) / 9;
    const breath = cycle > 0.72 ? Math.sin(((cycle - 0.72) / 0.28) * Math.PI) ** 2 : 0;
    const sep = (1 - introEase) * 2.4 + hover * 0.42 + breath * 0.2;
    const spinIn = (1 - introEase) * 1.3;
    if (breathWas > 0.02 && breath <= 0.02 && logo > 0.9) pulse = Math.max(pulse, 0.7);
    breathWas = breath;

    // Lock-together flash: when the pieces arrive back as the logo, and at the end of the intro.
    const locked = logo * (intro >= 1 ? 1 : introEase > 0.985 ? 1 : 0);
    if (wasLogo < 0.985 && locked >= 0.985) pulse = Math.max(pulse, 1.3);
    wasLogo = locked;
    pulse = Math.max(0, pulse - dt * 1.6);

    let onScreen = false;
    for (let i = 0; i < 3; i++) {
      poseAt(a, i, A, sep, spinIn);
      let ei = 0;
      if (b !== a) {
        poseAt(b, i, B, sep, spinIn);
        // Who sets off first. Out of the logo: the piece that is about to present, and the
        // others trail it. Between two products: the cube that is standing down, while the
        // small pieces hold back until its photo is off, so nothing crosses a face that still
        // shows a picture. Back to the logo: the core, and the other two close round it.
        // Everything has landed by 0.96 of the leg.
        const swap = a.piece >= 0 && b.piece >= 0;
        const back = a.piece >= 0 && b.piece < 0;
        const lead = swap ? (a.piece === i ? 0.04 : 0.26) : back ? LEAD_HOME[i] : b.piece === i ? 0 : a.piece === i ? 0.1 : 0.05;
        const fl = clamp((f - lead) / (back ? 0.96 - lead : Math.min(0.86, 0.96 - lead)), 0, 1);
        // Turning, growing and the photos ease out and in. Place does not: it lets go of the
        // old slot at once and settles softly into the new one, so a piece heads for where it
        // is going instead of riding its old slot up under the header.
        ei = fl * fl * fl * (fl * (fl * 6 - 15) + 10);
        A.p.lerp(B.p, 1 - (1 - fl) ** 1.7);
        const mid = Math.sin(ei * Math.PI);
        A.p.z += mid * (a.piece < 0 || b.piece < 0 ? ARC_LOGO[i] : b.piece === i ? ARC_IN : a.piece === i ? ARC_OUT : ARC_IDLE);
        // Tumble once on the way.
        A.q.slerp(B.q, ei);
        v1.set(0.35, 1, i * 0.25 - 0.2).normalize();
        A.q.multiply(q1.setFromAxisAngle(v1, mid * (b.piece === i || a.piece === i ? 1.5 : 0.7)));
        A.s = Math.exp(THREE.MathUtils.lerp(Math.log(A.s), Math.log(B.s), ei));
      }
      const g = look.pieces[i];
      g.position.copy(A.p);
      g.quaternion.copy(A.q);
      g.scale.setScalar(A.s);
      state.scale[i] = A.s;

      const pa = a.piece === i ? 1 : 0;
      const pb = b.piece === i ? 1 : 0;
      state.photo[i] = pa + (pb - pa) * (pb > pa ? smooth(0.5, 0.92, ei) : smooth(0.03, 0.36, ei));

      // Is any of this piece inside the window? (Its far corner is under 0.9 sides from its centre.)
      const reach = (0.9 * SPECS[i].side * A.s) / wpp;
      const sy = vh / 2 - A.p.y / wpp;
      if (sy + reach > 0 && sy - reach < vh) onScreen = true;
    }

    // The hero's rings and glow are the logo's backdrop: they fade as it leaves for the products.
    const away = k === 0 ? smooth(0.02, 0.3, f) : 1;
    if (Math.abs(away - heroAway) > 0.01 || (away !== heroAway && (away === 0 || away === 1))) {
      heroAway = away;
      stops[0].el.style.setProperty('--away', away.toFixed(3));
    }

    // Captions under the cube: which photo faces the reader, and whether the cube is in its slot.
    // A caption is gone before its cube has moved off over it.
    for (const s of stops) {
      if (!s.chapter) continue;
      const shot = smooth(0.42, 0.58, s.u);
      const here = smooth(0.82, 1, state.photo[s.piece]) * (s === a && b !== a ? 1 - smooth(0, 0.09, f) : 1);
      if (Math.abs(shot - s.shot) > 0.01 || Math.abs(here - s.here) > 0.01 || (here !== s.here && (here === 0 || here === 1))) {
        s.shot = shot;
        s.here = here;
        s.chapter.style.setProperty('--shot', shot.toFixed(3));
        s.chapter.style.setProperty('--here', here.toFixed(3));
      }
    }

    // Past the last slot the pieces scroll off with the page: nothing to draw, so draw nothing.
    if (!onScreen && blank) return;
    blank = !onScreen;

    state.time = time;
    state.dt = dt;
    state.logo = logo;
    state.pulse = pulse;
    state.hover = hover;
    look.update(state);
    look.render();
    canvas.style.opacity = String(Math.min(1, intro * 4));
  };

  /**
   * Can this machine keep up? Take the median frame time of each second (judged by the clock,
   * not by a count of frames, so a slow machine is found out as quickly as a fast one). Two
   * slow seconds in a row and the scene drops to 1x pixels; two more and the page goes back to
   * cards. If 1x is what it was already drawing at, it goes straight to cards. It only ever
   * steps down.
   */
  const watch = (ms: number) => {
    const d = Math.min(ms, 250);
    if (settle > 0) { settle -= d; return; }
    times[timesN++] = d;
    span += d;
    if (timesN < times.length && (span < 1000 || timesN < 8)) return;
    const median = times.subarray(0, timesN).sort()[timesN >> 1];
    timesN = 0;
    span = 0;
    if (median < SLOW_MS) { strikes = 0; return; }
    if (++strikes < 2) return;
    strikes = 0;
    if (quality < PIXEL_RATIOS.length - 1) {
      const was = ratio;
      quality++;
      resize(true);
      if (ratio < was - 0.01) return;
    }
    fail('slow');
  };

  // ---- loop: only while the journey is on screen and the tab is visible ----
  let raf = 0;
  let running = false;
  let last = 0;
  let inView = true;
  let enabled = true;
  const tick = (now: number) => {
    const ms = last ? now - last : 16;
    last = now;
    frame(Math.min(0.05, ms / 1000));
    if (running) watch(ms);
    if (running) raf = requestAnimationFrame(tick);
  };
  const sync = () => {
    const should = enabled && !failed && inView && !document.hidden;
    if (should && !running) {
      running = true;
      last = 0;
      settle = Math.max(settle, 250);
      raf = requestAnimationFrame(tick);
    } else if (!should && running) {
      running = false;
      cancelAnimationFrame(raf);
    }
  };
  new IntersectionObserver((entries) => {
    inView = entries[entries.length - 1].isIntersecting;
    sync();
  }, { rootMargin: '200px 0px' }).observe(root);
  // Hidden tabs, and pages parked in the back/forward cache, stop here and pick up again on return.
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pageshow', sync);

  // A resize clears the canvas. Redraw in the same turn, or the logo blinks while a window is dragged.
  new ResizeObserver(() => {
    if (resize() && started && enabled && !failed) frame(0);
  }).observe(stage);

  // Smooth scrolling (motion.ts) moves the page from its own animation frame. Whenever it starts
  // after us, step behind it, so every frame we measure slots that have already been moved.
  document.addEventListener('motion:ready', () => {
    if (!running) return;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(tick);
  });

  // The browser may take the GPU away (sleep, driver reset, too many tabs). three.js rebuilds
  // itself when it comes back; if it does not come back soon, stop pretending.
  // While it is away the still of the logo and the product photos stand in (they show whenever
  // data-journey-ready is absent).
  let lost = 0;
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    if (failed) return;
    root.removeAttribute('data-journey-ready');
    window.clearTimeout(lost);
    lost = window.setTimeout(() => fail('context'), 4000);
  });
  canvas.addEventListener('webglcontextrestored', () => {
    window.clearTimeout(lost);
    if (failed) return;
    resize(true);
    root.setAttribute('data-journey-ready', stillSeen ? 'still' : 'fly');
  });

  frame(0.016);
  // A GPU that cannot draw this (no float render targets, a shader its driver rejects) leaves an
  // error behind and an empty canvas, without losing the context. Do not hide the still for that.
  const gl = canvas.getContext('webgl2');
  if (gl && gl.getError() !== gl.NO_ERROR) fail('context');
  // 'still': the still was on show and the live logo took its place. 'fly': the pieces fly in.
  else root.setAttribute('data-journey-ready', stillSeen ? 'still' : 'fly');
  sync();

  return {
    /** Pause while the layout is in card mode (window below the minimum size); resume after. */
    setEnabled(on: boolean) {
      enabled = on;
      if (on) resize(true);
      sync();
    },
  };
}
