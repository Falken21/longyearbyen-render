import React from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";

// Rig kamera bersama (pola JanganJawabRig): keyframe A → mids → B,
// easing halus + drift mikro handheld; tidak ada shot diam terkunci.
export type V3 = [number, number, number];
export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const lerpV = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const easeInOutSoft = (t: number) => t * t * (3 - 2 * t);
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
export const seg = (f: number, a: number, b: number) => clamp01((f - a) / (b - a));

export const driftPos = (f: number): V3 => [
  Math.sin(f * 0.021) * 0.045 + Math.sin(f * 0.0083 + 1.1) * 0.028,
  Math.sin(f * 0.017 + 1.7) * 0.03,
  Math.sin(f * 0.026 + 0.6) * 0.045,
];
export const driftLook = (f: number): V3 => [
  Math.sin(f * 0.015 + 0.4) * 0.032,
  Math.sin(f * 0.019 + 2.2) * 0.02,
  0,
];
export const addV = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

export type ShotDef = {
  start: number; end: number;
  posA: V3; posB: V3; lookA: V3; lookB: V3; fov: number;
  mids?: { at: number; pos: V3; look: V3 }[];
};

export const shotAtFactory = (SHOTS: ShotDef[]) => (t: number) => {
  for (let i = 0; i < SHOTS.length; i++) if (t < SHOTS[i].end || i === SHOTS.length - 1) return i;
  return SHOTS.length - 1;
};

export const camAt = (sh: ShotDef, raw: number): { pos: V3; look: V3 } => {
  const keys = [
    { at: 0, pos: sh.posA, look: sh.lookA },
    ...(sh.mids ?? []),
    { at: 1, pos: sh.posB, look: sh.lookB },
  ];
  let i = 0;
  while (i < keys.length - 2 && raw > keys[i + 1].at) i++;
  const a = keys[i], b = keys[i + 1];
  const span = Math.max(0.0001, b.at - a.at);
  const lt = easeInOutSoft(clamp01((raw - a.at) / span));
  return { pos: lerpV(a.pos, b.pos, lt), look: lerpV(a.look, b.look, lt) };
};

export const RigCam: React.FC<{ pos: V3; look: V3; fov: number }> = ({ pos, look, fov }) => {
  const camera = useThree((st) => st.camera) as THREE.PerspectiveCamera;
  camera.position.set(pos[0], pos[1], pos[2]);
  camera.lookAt(look[0], look[1], look[2]);
  if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
  return null;
};

/* tekstur kanvas statis (cache) — idiom set ini */
const cache = new Map<string, THREE.CanvasTexture>();
export const ctex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const hit = cache.get(key);
  if (hit) return hit;
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  draw(cv.getContext("2d")!);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  cache.set(key, t);
  return t;
};
export const lcg = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
