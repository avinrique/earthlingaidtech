/**
 * comets — the lights that run along the edges of a piece.
 *
 * A comet is a white-hot head with a tapering blue tail. It leaves the notch corner of its
 * piece along one of the three spokes, turns one corner, and dies into the far corner: a path
 * three edges long. Each piece owns SIGNALS of them, drawn as a handful of screen-facing strips
 * whose endpoints are rewritten every frame (no allocation after construction).
 *
 * Three behaviours, chosen by what the piece is doing:
 *   linked      The pieces are one logo. Every piece reads the shared clock, so a light that
 *               leaves the core carries on across the middle piece and the shell in one line.
 *               Long, bright streaks: this is the logo's signature.
 *   apart       In flight, or waiting at a presenter's shoulder: the piece keeps its own time at
 *               a pace that suits its size. A thumbnail carries two lights, not four.
 *   presenting  The piece is large and showing photos. The lights become fine, short and blue,
 *               at most two at once, and keep to the outline of the block: never the seam
 *               between the two photo faces. The photos are the bright thing here, not the lights.
 *
 * Everything worth tuning is in the constants below and in the `mix(...)` pairs in `step`,
 * which always read (free value, presenting value).
 */
import * as THREE from 'three';
import { SPECS } from './geometry';

/** Lights alive on each piece at once. */
export const SIGNALS = 4;
/** Speed of a light while the pieces are one logo, in model units a second (the shell's edge is 2). */
export const FLOW = 1.5;

/** Apart from the logo the lights keep uneven spacing, so two never sit mirrored on a piece. */
const STAGGER = [0, 0.04, -0.03, 0.07];
/** A light's path is three edges long: out along a spoke, round one corner, into the far corner. */
const LEGS = 3;
const QUADS = SIGNALS * (LEGS + 1);
/** Length of the loop a linked light runs through, tail and pause included. */
const LOOP = 3 * SPECS[0].side + 2.4;
/** Tail length while linked, in model units. */
const TAIL = 1.5;
/** HDR gain of a tail / a head (they add where they meet). Above 1 is what blooms. */
const TAIL_GAIN = 2.8;
const HEAD_GAIN = 2.2;
/** The same while a piece presents: a highlight, not a lamp. */
const TAIL_GAIN_PRESENT = 1.6;
const HEAD_GAIN_PRESENT = 1.8;

const COMET_VERT = /* glsl */ `
  attribute vec3 aA;
  attribute vec3 aB;
  attribute vec4 aT;
  attribute vec3 aC;
  uniform vec2 uRes;
  uniform float uBias;
  varying vec2 vQ;
  varying float vLen;
  varying vec4 vT;
  varying float vHead;

  void main() {
    vec4 va = modelViewMatrix * vec4(aA, 1.0);
    vec4 vb = modelViewMatrix * vec4(aB, 1.0);
    vec4 ca = projectionMatrix * va;
    vec4 cb = projectionMatrix * vb;
    vec2 sa = ca.xy / ca.w * uRes * 0.5;
    vec2 sb = cb.xy / cb.w * uRes * 0.5;
    vec2 d = sb - sa;
    float len = length(d);
    vec2 dir = len > 1e-3 ? d / len : vec2(1.0, 0.0);
    vec2 nrm = vec2(-dir.y, dir.x);
    float ext = aT.z;
    float end = aC.x * 2.0 - 1.0;

    // Stand a little toward the camera so the faces the edge belongs to never cut the light in half.
    vec4 vm = mix(va, vb, aC.x);
    vm.z += uBias * ext;
    vec4 cm = projectionMatrix * vm;

    vec2 s = mix(sa, sb, aC.x) + nrm * aC.y * ext + dir * end * ext * aC.z;
    vQ = vec2(aC.x * len + end * ext * aC.z, aC.y * ext);
    vLen = len;
    vT = aT;
    vHead = aC.z;
    // w = 1 on every corner keeps the interpolation straight in screen space.
    gl_Position = vec4(s / (uRes * 0.5), cm.z / cm.w, 1.0);
  }
`;

const COMET_FRAG = /* glsl */ `
  uniform vec3 uHeadCol;
  uniform vec3 uTailCol;
  uniform vec3 uShape;   // x..y: where along the tail white turns to blue; z: how fast the tail fades
  varying vec2 vQ;
  varying float vLen;
  varying vec4 vT;
  varying float vHead;

  void main() {
    vec3 col;
    if (vHead > 0.5) {
      float d = length(vQ);
      float s = vT.z / 4.6;
      float core = exp(-0.5 * d * d / (s * s));
      float halo = 0.07 * exp(-0.5 * d * d / (s * s * 5.0)) * (1.0 - smoothstep(0.55 * vT.z, vT.z, d));
      col = uHeadCol * core + uTailCol * halo;
    } else {
      float h = clamp(vQ.x / max(vLen, 1e-3), 0.0, 1.0);
      float t = clamp(mix(vT.x, vT.y, h), 0.0, 1.0);
      float s = vT.z / 3.2 * mix(1.0, 0.38, t);
      float across = exp(-0.5 * vQ.y * vQ.y / (s * s));
      float fade = pow(1.0 - t, uShape.z);
      // White-hot for the first stretch, so the tail reads against the blue edge it runs on.
      col = mix(uHeadCol, uTailCol, smoothstep(uShape.x, uShape.y, t)) * across * fade;
    }
    // Colour only: light adds to whatever is behind it, on the canvas and on the page.
    gl_FragColor = vec4(col * vT.w, 0.0);
  }
`;

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/** What a piece tells its comets each frame. One object is reused for all pieces. */
export interface CometInput {
  dt: number;
  /** Shared clock: distance travelled by the logo's lights, in model units. */
  clock: number;
  /** The pieces are locked together as the logo. */
  joined: boolean;
  /** 0..1: the pieces are closing in on each other, so the lights run home. */
  gather: number;
  pulse: number;
  /** On-screen edge length of the piece, CSS px. */
  sizePx: number;
  dpr: number;
  /** World units per CSS pixel at the logo's depth. */
  worldPerPx: number;
  /** 0..1: the piece is showing its photos. */
  present: number;
  /** Overall brightness, 0..1 (lights dim for a moment when the logo lands, so the core leads). */
  level: number;
  /** How much each face (+x -x +y -y +z -z) is turned toward the camera, 0..1. */
  facing: Float32Array;
}

export class Comets {
  readonly mesh: THREE.Mesh;
  /** Head of each light in the piece's own space (xyz) and its brightness (w): lights the faces. */
  readonly heads: THREE.Vector4[];

  private readonly material: THREE.ShaderMaterial;
  private readonly a: Float32Array;
  private readonly b: Float32Array;
  private readonly t: Float32Array;
  private readonly attrs: THREE.BufferAttribute[];
  private readonly headCol = new THREE.Color().setRGB(0.82, 0.93, 1.0);
  private readonly headColPresent = new THREE.Color().setRGB(0.5, 0.76, 1.0);
  private readonly tailCol = new THREE.Color().setRGB(0.2, 0.52, 1.0);
  private readonly tailColPresent = new THREE.Color().setRGB(0.3, 0.64, 1.0);
  /** Per light: the lap it is on and the route it drew for that lap (spoke axis, turn). */
  private readonly lap = new Int32Array(SIGNALS).fill(-(2 ** 30));
  private readonly spoke = new Uint8Array(SIGNALS);
  private readonly turn = new Uint8Array(SIGNALS);
  /** Which of the three behaviours the routes were last drawn for. */
  private mode = 0;
  private readonly pa = new Float32Array(3);
  private readonly pb = new Float32Array(3);
  /** Own clock, used while the piece is away from the logo. */
  private clock: number;
  /** Signed, smoothed: which way the lights are running (+ outward). */
  private vel = 1;
  /** 0..1: lights follow the logo's shared clock. */
  private link = 1;

  constructor(
    private readonly index: number,
    private readonly side: number,
    private readonly notch: number,
    res: THREE.Vector2,
  ) {
    this.clock = index * 1.7;
    this.heads = Array.from({ length: SIGNALS }, () => new THREE.Vector4());

    // Corner layout shared by every quad: which end, which side, and whether it is a head.
    const corners = new Float32Array(QUADS * 4 * 3);
    const indices: number[] = [];
    for (let q = 0; q < QUADS; q++) {
      const head = q % (LEGS + 1) === LEGS ? 1 : 0;
      [[0, -1], [1, -1], [1, 1], [0, 1]].forEach(([x, y], k) => corners.set([x, y, head], (q * 4 + k) * 3));
      indices.push(q * 4, q * 4 + 1, q * 4 + 2, q * 4, q * 4 + 2, q * 4 + 3);
    }

    this.a = new Float32Array(QUADS * 4 * 3);
    this.b = new Float32Array(QUADS * 4 * 3);
    this.t = new Float32Array(QUADS * 4 * 4);
    this.attrs = [new THREE.BufferAttribute(this.a, 3), new THREE.BufferAttribute(this.b, 3), new THREE.BufferAttribute(this.t, 4)];
    this.attrs.forEach((x) => x.setUsage(THREE.DynamicDrawUsage));
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(QUADS * 4 * 3), 3));
    geo.setAttribute('aA', this.attrs[0]);
    geo.setAttribute('aB', this.attrs[1]);
    geo.setAttribute('aT', this.attrs[2]);
    geo.setAttribute('aC', new THREE.BufferAttribute(corners, 3));
    geo.setIndex(indices);

    this.material = new THREE.ShaderMaterial({
      uniforms: {
        uRes: { value: res },
        uBias: { value: 0.01 },
        uHeadCol: { value: new THREE.Color().copy(this.headCol) },
        uTailCol: { value: new THREE.Color().copy(this.tailCol) },
        uShape: { value: new THREE.Vector3(0.06, 0.7, 1.15) },
      },
      vertexShader: COMET_VERT,
      fragmentShader: COMET_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneFactor,
      blendSrcAlpha: THREE.ZeroFactor,
      blendDstAlpha: THREE.OneFactor,
    });
    this.mesh = new THREE.Mesh(geo, this.material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 4;
  }

  /** Point at distance `d` along a path that runs down axis `x`, then `y`, then `z` from the notch corner. */
  private along(d: number, x: number, y: number, z: number, out: Float32Array) {
    const h = this.side / 2;
    out[x] = h - clamp(d, 0, this.side);
    out[y] = h - clamp(d - this.side, 0, this.side);
    out[z] = h - clamp(d - 2 * this.side, 0, this.side);
  }

  /** Write one strip: its two ends (pa, pb), how far behind the head each end is, half width, gain. */
  private quad(q: number, t0: number, t1: number, ext: number, gain: number) {
    const { a, b, t, pa, pb } = this;
    for (let k = 0; k < 4; k++) {
      const o3 = (q * 4 + k) * 3;
      const o4 = (q * 4 + k) * 4;
      a[o3] = pa[0]; a[o3 + 1] = pa[1]; a[o3 + 2] = pa[2];
      b[o3] = pb[0]; b[o3 + 1] = pb[1]; b[o3 + 2] = pb[2];
      t[o4] = t0; t[o4 + 1] = t1; t[o4 + 2] = ext; t[o4 + 3] = gain;
    }
  }

  step(s: CometInput) {
    const { side, notch, index, pa, pb } = this;
    const dt = s.dt;
    const present = s.present;
    const sizePx = s.sizePx;

    // Together the pieces share one clock; apart each keeps its own. Lights dip out for the
    // moment the clocks change over.
    this.link += ((s.joined ? 1 : 0) - this.link) * (1 - Math.exp(-dt * 7));
    const linked = this.link > 0.5;
    const seen = smoothstep(0, 1, Math.abs(2 * this.link - 1));
    this.vel += ((s.gather > 0.5 ? -1.6 : 1) - this.vel) * (1 - Math.exp(-dt * 5));
    // A presenting piece is large: the same pace in edge-lengths would be a rush in pixels.
    this.clock += dt * this.vel * mix(0.8, 0.62, present) * side * (1 + 0.5 * Math.min(1, s.pulse));

    const loop = linked ? LOOP : 3 * side - notch + 1.3 * side;
    const start = linked ? 0 : notch;
    const reach = mix(0.8, 0.56, present); // tail length, in edges
    const tail = linked ? TAIL : reach * side * clamp(this.vel, -1, 1);
    const tl = Math.max(Math.abs(tail), 1e-3);
    // Width follows the size of the piece, except on a presenter: there it stays a fine line.
    const sigma = s.dpr * mix(clamp(0.5 + sizePx / 420, 0.55, 1.15), 1.0, present);
    const gain = s.level * seen * smoothstep(14, 40, sizePx) * (0.6 + 0.4 * smoothstep(60, 150, sizePx));
    const tailGain = mix(TAIL_GAIN, TAIL_GAIN_PRESENT, present);
    const headGain0 = mix(HEAD_GAIN, HEAD_GAIN_PRESENT, present);
    const end = 3 * side;
    const mode = linked ? 0 : present > 0.02 ? 2 : 1;

    const u = this.material.uniforms;
    u.uBias.value = (s.worldPerPx / s.dpr) * 4;
    (u.uHeadCol.value as THREE.Color).copy(this.headCol).lerp(this.headColPresent, present);
    // Presenting: the tail turns blue sooner (and it is shorter to begin with).
    (u.uTailCol.value as THREE.Color).copy(this.tailCol).lerp(this.tailColPresent, present);
    (u.uShape.value as THREE.Vector3).set(mix(0.06, 0.03, present), mix(0.7, 0.5, present), mix(1.15, 1.05, present));

    for (let j = 0; j < SIGNALS; j++) {
      const x = (linked ? s.clock : this.clock) / loop + j / SIGNALS + (linked ? 0 : STAGGER[j]);
      const n = Math.floor(x);
      const d = start + (x - n) * loop;

      // Which way this light goes: the spoke it leaves by, then which way it turns. Drawn once
      // a lap (and again when the piece changes behaviour), so a light does not hop between
      // edges while it is being watched.
      if (n !== this.lap[j] || mode !== this.mode) {
        this.lap[j] = n;
        const e = n * SIGNALS + (SIGNALS - 1 - j);
        if (mode === 0) {
          this.spoke[j] = ((e % 3) + 3) % 3;
          this.turn[j] = (((Math.floor(e / 3) % 2) + 2) % 2) ^ (index === 1 ? 1 : 0);
        } else if (mode === 2) {
          // Round the outside of the block: down a far edge and home along the bottom of a
          // photo face. Neither route touches the seam between the two photos.
          this.spoke[j] = j % 4 === 0 ? 2 : 0;
          this.turn[j] = this.spoke[j] === 0 ? 0 : 1;
        } else {
          // On its own a piece shows its photo faces; keep to the two spokes that lead onto them.
          this.spoke[j] = ((e % 2) + 2) % 2 === 0 ? 0 : 2;
          this.turn[j] = ((Math.floor(e / 2) % 2) + 2) % 2;
        }
      }
      const ax = this.spoke[j];
      const ay = (ax + 1 + this.turn[j]) % 3;
      const az = 3 - ax - ay;
      // Legs: 0 leaves the notch along `ax` between faces +ay and +az, 1 runs along `ay`
      // between -ax and +az, 2 runs along `az` between -ax and -ay.
      const lo = Math.max(notch, Math.min(d, d - tail));
      const hi = Math.min(end, Math.max(d, d - tail));
      const q0 = j * (LEGS + 1);
      // A thumbnail carries two lights, not four; so does a piece that is presenting.
      const lit = gain * (j % 2 === 1 ? smoothstep(70, 115, sizePx) * (1 - present) : 1);
      let headSeen = 0;
      for (let leg = 0; leg < LEGS; leg++) {
        const l0 = Math.max(lo, leg === 0 ? notch : leg * side);
        const l1 = Math.min(hi, (leg + 1) * side);
        const f = s.facing;
        let vis = leg === 0 ? Math.max(f[ay * 2], f[az * 2])
          : leg === 1 ? Math.max(f[ax * 2 + 1], f[az * 2])
          : Math.max(f[ax * 2 + 1], f[ay * 2 + 1]);
        // The photos sit on -z and -x. The edge between them (and their shared top edges) is
        // picture frame, not track: a light caught there when the photos arrive fades out.
        if ((leg === 2 && az === 1) || (leg === 1 && ay !== 1)) vis *= 1 - present;
        if (d >= leg * side && d <= (leg + 1) * side) headSeen = vis;
        if (l1 - l0 > 1e-4 && lit * vis > 0.004) {
          this.along(l0, ax, ay, az, pa);
          this.along(l1, ax, ay, az, pb);
          this.quad(q0 + leg, Math.abs(d - l0) / tl, Math.abs(d - l1) / tl, 3.6 * sigma, tailGain * lit * vis);
        } else {
          pa.fill(0);
          pb.fill(0);
          this.quad(q0 + leg, 0, 0, 0, 0);
        }
      }
      // Head: fades up as it leaves the notch (unless the piece before hands it over) and
      // down as it reaches the far corner.
      const born = linked && index < 2 ? 1 : smoothstep(0, 0.14 * side, d - notch);
      const headLevel = d >= notch && d <= end ? lit * headSeen * born * (1 - smoothstep(end - 0.2 * side, end, d)) : 0;
      if (headLevel > 0.004) {
        this.along(d, ax, ay, az, pa);
        pb.set(pa);
        this.quad(q0 + LEGS, 0, 0, 1.15 * sigma * 4.6, headGain0 * headLevel);
        this.heads[j].set(pa[0], pa[1], pa[2], headLevel * mix(1, 0.45, present));
      } else {
        pa.fill(0);
        pb.fill(0);
        this.quad(q0 + LEGS, 0, 0, 0, 0);
        this.heads[j].set(0, 0, 0, 0);
      }
    }
    this.mode = mode;
    this.attrs[0].needsUpdate = true;
    this.attrs[1].needsUpdate = true;
    this.attrs[2].needsUpdate = true;
  }
}
