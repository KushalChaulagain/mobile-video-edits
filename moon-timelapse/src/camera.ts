// Camera, moon and sky timing. Units are "reference pixels": the stabilised space made by tools/register.py
import {Easing, interpolate} from 'remotion';
import shake from './shake.json';
const cl = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
export type Cam = {c: [number, number]; w: number; rot: number; lake: number; moon: [number, number]; mr: number; trail: number; ct: number; cover: number; stars: number; rise: number; glitter: number};
const L = (t: number, a: number, b: number, x: number, y: number, e: (n: number) => number = Easing.linear) => interpolate(t, [a, b], [x, y], {...cl, easing: e});
const io = Easing.inOut(Easing.quad), out = Easing.out(Easing.quad);
const bottom = (w: number, y: number) => y - (w * 16) / 9 / 2; // centre y so the frame ends at y
export const camera = (t: number): Cam => {
  if (t < 8) { // the real clip, then time takes off
    const p = L(t, 2, 8, 0, 1, Easing.bezier(.35, 0, .4, 1));
    return {c: [225, L(t, 2, 8, 535, 548, io)], w: L(t, 2, 8, 478, 440, out), rot: 0, lake: 0,
      moon: [246 + 78 * p, 642 - 330 * p + 60 * p * p], mr: L(t, 1.9, 6, 5, 27, out), trail: L(t, 3, 8, 0, .32), ct: L(t, 1.9, 8, 0, 6.6) + 40, cover: .4, stars: L(t, 2, 3.5, 0, 1), rise: p, glitter: 0};
  }
  if (t < 14) { // telephoto moonrise behind the house
    const w = L(t, 8, 14, 214, 246, io), p = L(t, 8, 14, 0, 1, Easing.out(Easing.sin));
    return {c: [L(t, 8, 14, 272, 262), bottom(w, 797)], w, rot: 0, lake: 0, moon: [262 + 12 * p, 742 - 205 * p], mr: 60, trail: 0, ct: 60 + (t - 8) * .62, cover: .25, stars: .8, rise: .02 + .5 * p, glitter: 0};
  }
  if (t < 18) { // close on the lunar surface
    const w = L(t, 14, 18, 212, 178, io);
    return {c: [200, 330], w, rot: L(t, 14, 18, -.03, .03), lake: 0, moon: [200 + L(t, 14, 18, -6, 5), 330], mr: 78, trail: 0, ct: 84 + (t - 14) * .52, cover: .35, stars: .5, rise: .85, glitter: 0};
  }
  // lake finale: pull back, stars wheel into trails, moon climbs
  const p = L(t, 18, 21.5, 0, 1, Easing.inOut(Easing.cubic)), q = L(t, 18, 28, 0, 1, Easing.out(Easing.sin));
  const w = 300 + 140 * p - L(t, 21, 28, 0, 26, io), wl = 0.80 + (0.615 - 0.80) * p;
  return {c: [246 + (226 - 246) * p, 790 - (wl - 0.5) * w * 16 / 9], w, rot: 0, lake: 1, moon: [246 - 16 * q, 614 - 62 * q], mr: 33, trail: L(t, 18, 27, .0, 1.0, io), ct: 120 + (t - 18) * .85, cover: L(t, 20, 24, .3, -.05, io), stars: 1.15, rise: .55 + .45 * q, glitter: 1};
};
export const shakeAt = (f: number) => (shake as number[][])[Math.min(f, shake.length - 1)];
