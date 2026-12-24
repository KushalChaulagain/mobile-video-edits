// Choreography. One beat = 24 frames at 60 fps (150 BPM), same grid as tools/music.py.
// Positions are "reference pixels": the stabilised space made by tools/register.py
import shake from './shake.json';
type V2 = [number, number]; type V3 = [number, number, number];
export type Shot = {
  c: V2; w: number; rot: number; lake: number; moon: V2; mr: number; spin: number; trail: number; ct: number; cover: number; stars: number; rise: number;
  ecl: number; bolt: number; lit: number; plate: number;
  blur: number; split: number; ring: number; ringA: number; invert: number; kal: number; flash: number; dark: number; pulse: number; shx: number; shy: number; shr: number;
  ta: V3; tb: V3; tk: number;
};
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const ease = (x: number, k = 5) => (1 - Math.exp(-k * clamp(x))) / (1 - Math.exp(-k)); // fast hit, slow settle
const bottom = (w: number, y: number) => y - (w * 16) / 9 / 2;
const BLOOD: [V3, V3] = [[.34, 0, .01], [1, .15, .05]], VIOLET: [V3, V3] = [[.17, .02, .50], [.86, .46, 1]], ICE: [V3, V3] = [[0, .13, .42], [.60, .90, 1]], NONE: [V3, V3] = [[0, 0, 0], [1, 1, 1]];
export const choreo = (frame: number): Shot => {
  const b = frame / 24, i = Math.floor(b), f = b - i;
  const warp = i + ease(f, 4.5);                       // time that lunges on every beat (velocity edit)
  const live = (b >= 8 && b < 24) || b >= 28;
  const hit = live ? Math.exp(-f * 6) : 0;
  const s: Shot = {c: [225, 520], w: 478, rot: 0, lake: 0, moon: [250, 640], mr: 40, spin: 0, trail: 0, ct: 40 + warp * 1.0, cover: .3, stars: 1, rise: .8, ecl: 0, bolt: 0, lit: 1, plate: 300,
    blur: .02 + .22 * hit, split: .25 + 1.5 * hit, ring: 0, ringA: 0, invert: 0, kal: 0, flash: 0, dark: 0, pulse: hit, shx: 0, shy: 0, shr: 0, ta: NONE[0], tb: NONE[1], tk: 0};
  const amp = live ? .017 * Math.exp(-f * 5) : 0;
  s.shx = amp * Math.sin(frame * 2.1 + i * 7); s.shy = amp * Math.cos(frame * 2.7 + i * 3); s.shr = amp * 1.5 * Math.sin(frame * 1.7 + i);
  const look = (g: [V3, V3], k: number) => { s.ta = g[0]; s.tb = g[1]; s.tk = k; };
  const cut = (from: number, n: number) => { const l = b - from, wl = warp - from; return {l, v: wl / n, in: Math.exp(-l * 5)}; }; // l beats since cut
  const punch = (x: number) => { s.blur += .5 * x; s.split += 2.2 * x; };

  // ---- shot types -------------------------------------------------------
  const close = (from: number, n: number, dir = 1, big = 178) => { const k = cut(from, n); s.mr = 78; s.moon = [200, 330]; s.w = mix(big + 34, big, k.v) * (1 - .5 * k.in) * (1 - .06 * s.pulse); s.c = [200, 330]; s.rot = dir * mix(-.16, .10, k.v); s.spin = dir * k.v * 1.15 - .5 * dir; s.ring = k.l * .62; s.ringA = Math.exp(-k.l * 1.6); s.stars = .6; punch(k.in); };
  const tele = (from: number, n: number, mr = 74) => { const k = cut(from, n), w = mix(246, 206, k.v) * (1 - .05 * s.pulse); s.w = w; s.c = [262, bottom(w, 797)]; s.mr = mr; s.moon = [262, mix(740, 590, k.v)]; s.plate = 240 + Math.floor((warp - from) * 24) % 178; s.rise = .35; s.spin = .2 * k.v; punch(k.in); };
  const wide = (from: number, n: number, dir = 1) => { const k = cut(from, n), w = mix(440, 330, k.v) * (1 - .05 * s.pulse); s.w = w; s.c = [235, mix(540, 500, k.v)]; s.mr = 34 + 8 * k.v; s.moon = [250, mix(560, 470, k.v)]; s.trail = .35 + 1.1 * k.v; s.plate = 100 + Math.floor((warp - from) * 34) % 138; s.rot = dir * mix(.10, -.06, k.v); s.cover = -.15; s.stars = 1.6; punch(k.in); };
  const lake = (from: number, n: number) => { const k = cut(from, n), w = mix(436, 372, k.v) * (1 - .04 * s.pulse), wl = .615; s.lake = 1; s.w = w; s.c = [240, 790 - (wl - .5) * w * 16 / 9]; s.mr = 62; s.moon = [240, mix(640, 540, k.v)]; s.trail = .5 + .5 * k.v; s.plate = 540 + Math.floor((warp - from) * 24) % 298; s.stars = 1.3; s.split *= .5; };
  const eclipse = (from: number, n: number, a = 0, z = 1) => { const k = cut(from, n); close(from, n, -1, 236); s.spin = 0; s.ecl = mix(a, z, k.v); s.cover = -.4; s.stars = 1.3; s.ringA *= .5; s.rot = .12 * k.v; };

  if (b < 8) { // the real clip: creeping zoom, then a dive straight into the real moon
    const d = clamp((b - 6.6) / 1.0), z = Math.pow(d, 2.2);
    s.lit = 0; s.stars = 0; s.plate = Math.min(49, Math.floor(frame / 2));
    s.w = mix(478, 330, Math.pow(clamp(b / 6.6), 1.6)) * Math.pow(.055, z); const h = clamp(b / 6.6), q = h * h * (3 - 2 * h);
    s.c = [mix(225, 235.7, q), mix(535, 653.3, q)]; s.moon = [235.7, 653.3]; s.mr = 5;
    const th = [4, 5, 6, 6.5].reduce((m, x) => Math.max(m, b >= x ? Math.exp(-(b - x) * 7) : 0), 0);
    s.w *= 1 - .05 * th; s.pulse = th * .6; s.split = .15 + 1.2 * th + 4 * z; s.blur = .10 * th + .75 * z; s.shx = .006 * th * Math.sin(frame * 2); s.rot = .35 * z;
    s.dark = b > 7.58 ? 1 : 0;
  } else if (b < 10) { close(8, 2); look(ICE, .35); s.flash = Math.exp(-(b - 8) * 7) * .9; s.ringA *= 1.8; }
  else if (b < 12) { tele(10, 2); look(BLOOD, .72); }
  else if (b < 14) { eclipse(12, 2); }
  else if (b < 16) { wide(14, 2); look(VIOLET, .62); }
  else if (b < 18) { lake(16, 2); look(ICE, .40); }
  else if (b < 19) { close(18, 1, 1, 190); s.kal = .001 + Math.exp(-f * 7); s.ringA = 0; look(BLOOD, .8); }
  else if (b < 20) { close(19, 1, -1, 190); s.kal = .001 + Math.exp(-f * 7); s.ringA = 0; look(VIOLET, .7); }
  else if (b < 22) { tele(20, 2, 98); s.bolt = 1; s.cover = .55; look(VIOLET, .72); }
  else if (b < 24) { close(22, 2, -1, 150); look(BLOOD, .85); s.bolt = .8; s.cover = .5; }
  else if (b < 28) { // breath: slow motion
    const v = (b - 24) / 4; s.lake = 1; s.w = mix(404, 340, v); s.c = [236, 790 - .115 * s.w * 16 / 9]; s.mr = 40; s.moon = [236, mix(585, 555, v)]; s.trail = .25 + 1.3 * v; s.ct = 300 + b * .35; s.cover = .1; s.stars = 1.4; s.rise = 1;
    s.plate = 640 + Math.floor((b - 24) * 12); s.blur = 0; s.split = .15; s.dark = b > 27.58 ? 1 : 0;
  } else if (b < 30) { close(28, 2, 1, 170); look(BLOOD, .85); s.flash = Math.exp(-(b - 28) * 7) * .9; s.ringA *= 1.8; s.bolt = .7; }
  else if (b < 31) { tele(30, 1, 98); look(ICE, .55); }
  else if (b < 32) { eclipse(31, 1, .5, 1); look(BLOOD, .75); }
  else if (b < 33) { wide(32, 1, -1); look(ICE, .5); }
  else if (b < 34) { lake(33, 1); look(BLOOD, .75); }
  else if (b < 35) { close(34, 1, 1, 180); s.kal = .001 + Math.exp(-f * 7); s.ringA = 0; look(ICE, .6); }
  else if (b < 36) { close(35, 1, -1, 170); s.invert = 1; }
  else if (b < 37) { tele(36, 1, 112); look(BLOOD, .85); s.bolt = 1; s.cover = .6; }
  else if (b < 38) { wide(37, 1); look(VIOLET, .7); }
  else { eclipse(38, 2, .72, 1.0); const d = clamp((b - 39.2) / .8); s.w *= Math.pow(.10, d * d); s.blur += .6 * d; s.split += 4 * d; s.dark = b > 39.9 ? 1 : 0; }
  return s;
};
export const shakeAt = (f: number) => (shake as number[][])[Math.min(f, shake.length - 1)];
