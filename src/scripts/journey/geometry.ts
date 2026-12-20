/**
 * The brand mark as real geometry.
 *
 * The flat logo is three nested cubes seen straight down one corner. In 3D that is one solid
 * cube: the outer piece has a cubic notch cut out of its (+,+,+) corner, the middle piece sits
 * in that notch and has a smaller notch of its own, and the core fills that. Assembled, every
 * face is flush, so it reads as the logo from the corner and as a single block from anywhere
 * else. Pulled apart along the diagonal it becomes three pieces.
 *
 * Each piece is centred on its own origin so it can turn on the spot when it presents a photo.
 */
import * as THREE from 'three';

export type PieceKey = 'outer' | 'middle' | 'core';
export interface PieceSpec {
  key: PieceKey;
  /** Edge length. */
  side: number;
  /** Edge length of the notch cut from the (+,+,+) corner; 0 for the solid core. */
  notch: number;
  /** Centre of this piece, relative to the outer piece's centre, when assembled. */
  home: THREE.Vector3;
}

// Proportions come from the logo artwork (hexagon radii 148 : 92 : 40).
const OUTER = 2;
const MIDDLE = OUTER * (92 / 148);
const CORE = OUTER * (40 / 148);
const corner = (side: number) => new THREE.Vector3().setScalar((OUTER - side) / 2);

export const SPECS: PieceSpec[] = [
  { key: 'outer', side: OUTER, notch: MIDDLE, home: corner(OUTER) },
  { key: 'middle', side: MIDDLE, notch: CORE, home: corner(MIDDLE) },
  { key: 'core', side: CORE, notch: 0, home: corner(CORE) },
];

/** Height of the assembled mark on screen (corner to corner) per unit of scale, seen down the diagonal. */
export const LOGO_HEIGHT = OUTER * Math.sqrt(2 / 3) * 2;

/**
 * A cube centred on the origin with an optional cubic notch at its (+,+,+) corner.
 * Attributes: position, normal, uv (0..1 across the whole face) and `tone`, a per-face shade
 * hint that follows the logo (top lightest, right mid, left darkest).
 */
export function notchedBox(side: number, notch: number): THREE.BufferGeometry {
  const h = side / 2;
  const m = h - notch;
  const pos: number[] = [];
  const nrm: number[] = [];
  const uv: number[] = [];
  const tone: number[] = [];

  // Shade hint per face normal: +y top, +x right, +z left (as the logo is drawn), then the hidden three.
  const TONE: Record<string, number> = { '1+': 1, '0+': 0.62, '2+': 0.4, '1-': 0.3, '0-': 0.4, '2-': 0.62 };

  const quad = (a: number, sign: 1 | -1, c: number, u0: number, u1: number, v0: number, v1: number) => {
    const u = (a + 1) % 3;
    const v = (a + 2) % 3;
    const corners = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
    if (sign < 0) corners.reverse();
    const order = [0, 1, 2, 0, 2, 3];
    for (const i of order) {
      const p = [0, 0, 0];
      p[a] = c;
      p[u] = corners[i][0];
      p[v] = corners[i][1];
      pos.push(p[0], p[1], p[2]);
      const n = [0, 0, 0];
      n[a] = sign;
      nrm.push(n[0], n[1], n[2]);
      uv.push((corners[i][0] + h) / side, (corners[i][1] + h) / side);
      tone.push(TONE[`${a}${sign > 0 ? '+' : '-'}`]);
    }
  };

  for (let a = 0; a < 3; a++) {
    quad(a, -1, -h, -h, h, -h, h);
    if (notch > 0) {
      quad(a, 1, h, -h, m, -h, h); // the L-shaped face, as two rectangles
      quad(a, 1, h, m, h, -h, m);
      quad(a, 1, m, m, h, m, h); // floor of the notch
    } else {
      quad(a, 1, h, -h, h, -h, h);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setAttribute('tone', new THREE.Float32BufferAttribute(tone, 1));

  return geometry;
}
