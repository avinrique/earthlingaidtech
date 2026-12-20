/**
 * shaders — the GLSL behind look.ts, one block per thing drawn:
 *
 *   FACE     the body of a piece: three tones, a soft reflection, an etched grid once it is
 *            large, the luminous hairline on every hard edge, and light held inside.
 *   PHOTO    a screen set into a face: dark bezel, picture a little behind the surface.
 *   AURA     the pool of light behind the assembled logo.
 *   FINISH   the last full-screen step: add the bloom, roll highlights off, encode for the screen.
 *
 * (The lights that run along the edges have their own module, comets.ts.)
 */
import { SIGNALS } from './comets';

/* ------------------------------------------------------------------------------------------ */
/* FACE — one material per piece, drawn on its notched box.                                    */
/* ------------------------------------------------------------------------------------------ */

export const FACE_VERT = /* glsl */ `
  attribute float tone;
  uniform float uH;
  uniform float uM;
  uniform float uNotched;
  varying float vTone;
  varying vec2 vF;
  varying vec4 vBox;
  varying vec2 vKind;
  varying vec3 vLocal;
  varying vec3 vWorld;
  varying vec3 vNormalW;
  varying float vScreen;

  void main() {
    // Coordinates within the face, and how far out along its normal the face sits.
    vec3 an = abs(normal);
    float c;
    float sgn;
    if (an.x > 0.5) { vF = position.yz; c = position.x; sgn = normal.x; }
    else if (an.y > 0.5) { vF = position.zx; c = position.y; sgn = normal.y; }
    else { vF = position.xy; c = position.z; sgn = normal.z; }

    // The three faces round the notch are L-shaped; the notch has three small floors of its own.
    float cut = uNotched * step(0.0, sgn);
    float pit = cut * (1.0 - step(1e-3, abs(c - uM)));
    vBox = mix(vec4(-uH, -uH, uH, uH), vec4(uM, uM, uH, uH), pit);
    vKind = vec2(mix(1e3, uM, cut * (1.0 - pit)), pit);

    vTone = tone;
    vLocal = position;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    vNormalW = mat3(modelMatrix) * normal;
    // The two faces that carry photos (-z and -x).
    vScreen = step(normal.x + normal.z, -0.5);
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

export const FACE_FRAG = /* glsl */ `
  uniform vec3 uTop;
  uniform vec3 uRight;
  uniform vec3 uLeft;
  uniform vec3 uEdgeCol;
  uniform vec3 uGlowCol;
  uniform vec3 uCoreCol;
  uniform float uH;
  uniform float uPx;
  uniform float uDpr;
  uniform float uLine;     // brightness of the hairline
  uniform float uGlow;     // brightness of the light the hairline throws into the face
  uniform float uReach;    // how far that light reaches (1 = the logo; less = hairline only)
  uniform float uBig;      // 0..1: the piece is large enough to carry surface detail
  uniform float uNotched;  // 1 for the two pieces with a corner cut out, 0 for the core
  uniform float uCells;    // etched grid: cells across a face
  uniform float uEtch;     // and how strongly it shows
  uniform float uGloss;    // strength of the soft reflection
  uniform float uScreen;   // 0..1: this piece is showing its photos
  uniform float uFlat;     // 0..1: seated in the logo: flat, matte faces like the original mark
  uniform vec4 uOrb;       // light held inside: world centre (xyz) and radius (w)
  uniform vec3 uOrbCol;    // its colour and gain (black = none)
  uniform float uShade;    // how much the body darkens away from that light
  uniform vec3 uWave;
  uniform vec3 uSheen;
  uniform vec4 uHeads[${SIGNALS}];
  uniform vec4 uCoreW;
  uniform vec4 uCentre;
  varying float vTone;
  varying vec2 vF;
  varying vec4 vBox;
  varying vec2 vKind;
  varying vec3 vLocal;
  varying vec3 vWorld;
  varying vec3 vNormalW;
  varying float vScreen;

  void main() {
    float side = 2.0 * uH;

    // The mark's three tones, by which way the face points.
    vec3 base = vTone > 0.62 ? mix(uRight, uTop, (vTone - 0.62) / 0.38)
      : vTone > 0.4 ? mix(uLeft, uRight, (vTone - 0.4) / 0.22)
      : uLeft * mix(0.74, 1.0, (vTone - 0.3) / 0.1);

    // Distance from the corner the core sits in, measured the way a light travels: along edges.
    float D = clamp(3.0 * uH - (vLocal.x + vLocal.y + vLocal.z), 0.0, 3.0 * side);
    // (In the logo that corner is lit by the core. Once a notched piece is out on its own and
    // large there is no core in it, and the lift would only make a pale slab of its biggest face.)
    float fall = mix(1.3 - 0.3 * uBig * uNotched, 0.66, smoothstep(0.12, 1.2, D / (2.0 * side)));
    // A whisper of key light from the upper left, across the whole piece.
    vec2 rel = clamp((vWorld.xy - uCentre.xy) / uCentre.w, -1.0, 1.0);
    float key = 1.0 + 0.3 * dot(rel, vec2(-0.45, 0.89));
    // Now and then a soft band of light crosses the whole scene, as it would cross glass.
    float across = (dot(vWorld.xy, vec2(0.8, 0.6)) - uSheen.x) / uSheen.y;
    float sheen = uSheen.z * exp(-across * across);
    vec3 col = base * fall * key * (1.0 + sheen);

    // Light held inside the piece, found from the view ray: it sits inside the block from
    // every angle instead of being painted on a face. The body is deeper away from it, which
    // is what makes it read as lit from within and not as a paler patch.
    vec3 V = normalize(cameraPosition - vWorld);
    vec3 oc = uOrb.xyz - cameraPosition;
    float al = dot(oc, -V);
    float b2 = max(dot(oc, oc) - al * al, 0.0) / (uOrb.w * uOrb.w);
    col *= 1.0 - uShade * (1.0 - exp(-b2 / 0.45));

    // A soft box up and to the left, reflected. The reflection is looked up a little off-axis
    // by where the point sits on the piece, so it grades across a flat face and slides as the
    // piece turns: the difference between a pane of glass and a flat fill.
    vec3 N = normalize(vNormalW);
    vec3 spot = (vWorld - uCentre.xyz) / uCentre.w;
    vec3 R = normalize(reflect(-V, N) * 1.15 + spot);
    float box = smoothstep(0.3, 0.96, dot(R, vec3(-0.41, 0.74, 0.53)));
    float rim = 1.0 - clamp(dot(N, V), 0.0, 1.0);
    float gloss = uGloss * (box * box + 0.4 * rim * rim * rim);
    col += (base * 1.5 + vec3(0.012, 0.02, 0.036)) * gloss;

    // Distance to the nearest hard edge of this face, in model units and in pixels.
    // (A sliver of a face seen edge-on is shaded from a point far outside itself; clamp, or the
    // exponentials below overflow and bloom smears the overflow across the screen.)
    vec2 f = clamp(vF, vBox.xy, vBox.zw);
    float gu = max(length(vec2(dFdx(vF.x), dFdy(vF.x))), 1e-6);
    float gv = max(length(vec2(dFdx(vF.y), dFdy(vF.y))), 1e-6);
    vec2 lo = f - vBox.xy;
    vec2 hi = vBox.zw - f;
    vec2 e = min(lo, hi);
    vec2 nq = max(vec2(vKind.x) - f, 0.0);
    float dm = min(min(e.x, e.y), length(nq));
    float dpx = min(min(e.x / gu, e.y / gv), length(nq / vec2(gu, gv)));

    // The floor of the notch sits in its own shadow.
    float pit = vKind.y * (1.0 - smoothstep(0.0, 1.1, length(lo) / max(1e-4, vBox.z - vBox.x)));
    col *= 1.0 - 0.5 * pit;

    // The lock pulse: a front that runs outward from the core, with a short afterglow.
    float behind = uWave.x - D;
    float wave = uWave.y * (exp(-behind * behind / (uWave.z * uWave.z)) + 0.3 * step(0.0, behind) * exp(-max(behind, 0.0) / 1.4));

    // Light from the comets that are passing.
    float spill = 0.0;
    for (int i = 0; i < ${SIGNALS}; i++) {
      vec3 d = clamp(vLocal, -uH, uH) - uHeads[i].xyz;
      spill += uHeads[i].w * exp(-dot(d, d) / (0.035 * side * side));
    }

    // An etched grid, only once a face is large enough to need something on it. It is barely
    // there until light finds it: the reflection, a passing comet, the lock pulse.
    vec2 gq = (vF + uH) / side * uCells;
    vec2 gw = max(fwidth(gq), vec2(1e-5));
    vec2 gpx = abs(fract(gq - 0.5) - 0.5) / gw;
    // Each direction fades on its own as its lines crowd together, so on a lid seen edge-on
    // the lines running away from the reader survive and give it perspective.
    vec2 gl = (1.0 - smoothstep(0.4 * uDpr, 1.1 * uDpr, gpx)) * (1.0 - smoothstep(0.1, 0.3, gw * uDpr));
    // (Not on the frame round a photo: a row of ticks there fights the picture.)
    float grid = uEtch * max(gl.x, gl.y) * uBig * smoothstep(2.0, 5.0, dpx / uDpr) * (1.0 - uScreen * vScreen);
    col += (base * 0.55 + vec3(0.004, 0.009, 0.018)) * grid * (0.4 + 2.4 * box + 1.6 * sheen + 3.0 * wave + 1.5 * spill);

    col += uOrbCol * (0.6 * exp(-b2 / 0.3) + 0.4 * exp(-b2 / 0.05));

    // Edge: a hairline and the light it throws a little way into the face.
    // (A touch heavier as the frame round a photo; never just because the piece is large.)
    float lineW = uDpr * (0.8 + 0.25 * uBig * uScreen);
    float line = 1.0 - smoothstep(lineW - 0.7 * uDpr, lineW + 0.7 * uDpr, dpx);
    float reach = (side * (0.026 - 0.004 * uBig) + 2.0 * uDpr / uPx) * uReach;
    float glow = 0.5 * exp(-dm / reach) + 0.5 * exp(-dm / (0.3 * reach));

    // The core's light on its neighbours when it is close.
    vec3 dc = vWorld - uCoreW.xyz;
    float q = dot(dc, dc) / (uCoreW.w * uCoreW.w);
    float halo = 1.0 / ((1.0 + q) * (1.0 + q));

    col += uGlowCol * (uGlow * glow * (1.0 + 2.5 * wave) + 0.22 * spill);
    col += uCoreCol * halo;
    col += uEdgeCol * uLine * line * (1.0 + 5.0 * wave + 1.2 * spill);
    col += uGlowCol * 0.05 * wave;

    // Seated in the logo it is the mark itself, drawn the way the original site drew it: each
    // face one flat colour, a dark seam where faces meet with only a trace of blue in it, and
    // the light coming from what runs along the edges, not from the faces.
    vec3 flat_ = base * (1.0 - 0.45 * pit);
    flat_ = mix(flat_, vec3(0.004, 0.005, 0.008), 0.55 * line);
    flat_ += uEdgeCol * line * (0.1 + 5.0 * wave + 1.2 * spill);
    flat_ += uGlowCol * (0.22 * spill + uGlow * glow * 2.5 * wave);
    col = mix(col, flat_, uFlat);

    gl_FragColor = vec4(min(col, vec3(24.0)), 1.0);
  }
`;

/* ------------------------------------------------------------------------------------------ */
/* PHOTO — a plane just proud of a face. It draws an opening with a dark bezel and, a little   */
/* way behind it, the screen: so the picture shifts against its frame as the piece turns.      */
/* Alpha is written as coverage + 1 where the screen is: FINISH reads the extra as "no glow    */
/* here", which is what keeps bloom from ever veiling a photo.                                 */
/* ------------------------------------------------------------------------------------------ */

export const PHOTO_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vView;
  void main() {
    vUv = uv;
    vec4 world = modelMatrix * vec4(position, 1.0);
    // The view ray in the plane's own frame (x right, y up, z out of the face).
    vView = transpose(mat3(modelMatrix)) * (world.xyz - cameraPosition);
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

export const PHOTO_FRAG = /* glsl */ `
  uniform sampler2D map;
  uniform vec4 uCrop;
  uniform float uOpacity;  // the screen itself: bezel and dark glass
  uniform float uOn;       // the picture on it (0 = screen off)
  uniform float uDpr;
  uniform float uDepth;    // how far behind the surface the screen sits, in plane widths
  varying vec2 vUv;
  varying vec3 vView;

  // Signed distance to a rounded square centred on 0.5, in uv.
  float rounded(vec2 uv, float half_, float r) {
    vec2 q = abs(uv - 0.5) - (half_ - r);
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }
  float px(float sd) {
    return sd / max(length(vec2(dFdx(sd), dFdy(sd))), 1e-6) / uDpr;
  }

  void main() {
    // The opening in the face.
    float open = px(rounded(vUv, 0.5, 0.026));
    float cover = clamp(0.5 - open, 0.0, 1.0);

    // Where the view ray lands on the screen behind the opening.
    vec2 shift = vView.xy / max(-vView.z, 0.3 * length(vView)) * uDepth;
    vec2 suv = vUv + shift;
    const float BEZEL = 0.014;
    float sd = rounded(suv, 0.5 - BEZEL, 0.016);
    float edge = px(sd);
    float lit = clamp(0.5 - edge, 0.0, 1.0);

    vec2 tuv = clamp((suv - 0.5) / (1.0 - 2.0 * BEZEL) + 0.5, 0.0, 1.0);
    vec3 tex = texture2D(map, tuv * uCrop.zw + uCrop.xy).rgb;

    // Screen off: dark glass, a shade lighter toward the top.
    vec3 off = vec3(0.007, 0.009, 0.014) * (0.8 + 0.5 * vUv.y);
    // Never brighter than paper: the picture stays under the bloom threshold whatever it shows.
    vec3 pic = mix(off, min(tex, vec3(0.96)), uOn);
    // The wall of the recess shades the first few pixels of the screen.
    pic *= mix(0.72, 1.0, smoothstep(0.0, 3.5, -edge));

    vec3 wall = vec3(0.0022, 0.0028, 0.0042);
    vec3 col = mix(wall, pic, lit);
    float a = cover * uOpacity;
    gl_FragColor = vec4(col * a, a);
  }
`;

/* ------------------------------------------------------------------------------------------ */
/* AURA — a soft pool of light behind the assembled mark. Colour only, no coverage.            */
/* ------------------------------------------------------------------------------------------ */

export const AURA_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const AURA_FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform float uGain;
  varying vec2 vUv;
  void main() {
    float r = length(vUv - 0.5) * 2.0;
    float g = exp(-r * r * 4.5) * (1.0 - smoothstep(0.75, 1.0, r));
    gl_FragColor = vec4(uColor * uGain * g, 0.0);
  }
`;

/* ------------------------------------------------------------------------------------------ */
/* FINISH — scene + bloom to the screen. Identity up to the knee, so photos come out exactly   */
/* as shot; above it highlights roll off and bleach toward white instead of clipping. Alpha    */
/* stays what the geometry covered; glow carries colour but no alpha, so it lands on the page  */
/* as added light.                                                                             */
/* ------------------------------------------------------------------------------------------ */

export const FINISH_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

export const FINISH_FRAG = /* glsl */ `
  uniform sampler2D tScene;
  uniform sampler2D tBloom;
  varying vec2 vUv;

  vec3 encode(vec3 c) {
    return mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
  }

  // A soft shoulder: the brightest channel is eased toward 1 and the others follow it, so a hot
  // blue stays blue for a long way before it bleaches.
  vec3 rolloff(vec3 c) {
    const float KNEE = 0.9;
    float peak = max(c.r, max(c.g, c.b));
    if (peak <= KNEE) return c;
    float d = 1.0 - KNEE;
    float to = 1.0 - d * d / (peak + d - KNEE);
    c *= to / peak;
    float bleach = 1.0 - 1.0 / (0.16 * (peak - to) + 1.0);
    return mix(c, vec3(to), bleach);
  }

  void main() {
    vec4 t = texture2D(tScene, vUv);
    float a = clamp(t.a, 0.0, 1.0);
    // Alpha above 1 marks a screen (see PHOTO): bloom stays off it.
    float screen = clamp(t.a - 1.0, 0.0, 1.0);
    // Bloom is light, not surface: it adds colour and leaves coverage alone. Off the mark it is
    // cut to a third, so a light on the outline glows into the piece and not out over the page.
    vec3 c = max(t.rgb, 0.0) + max(texture2D(tBloom, vUv).rgb, 0.0) * (1.0 - 0.94 * screen) * mix(0.3, 1.0, a);
    float m = max(c.r, max(c.g, c.b));
    c = rolloff(c);

    // Where a silhouette half-covers a pixel, encode the surface colour and then weight it;
    // whatever is brighter than that is glow, and is encoded as light of its own.
    // (Scaled down as a whole when light pushes it past 1, not clipped channel by channel:
    // clipping bends its hue, and a comet's tail on an outline then comes out beaded.)
    vec3 surface = c / max(a, 1e-4);
    surface /= max(1.0, max(surface.r, max(surface.g, surface.b)));
    vec3 light = max(c - surface * a, 0.0);
    vec3 o = encode(surface) * a + encode(light);
    // Encoding the two parts separately can only overshoot. Where a bright light sits on an
    // outline that overshoot is what used to clip a comet to a flat white bar: never let the
    // sum be brighter than the pixel as a whole.
    o = min(o, encode(c));

    // One bit of noise, so slow dark gradients do not band.
    float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
    o += n / 255.0 * step(1e-4, m);

    gl_FragColor = vec4(clamp(o, 0.0, 1.0), a);
  }
`;
