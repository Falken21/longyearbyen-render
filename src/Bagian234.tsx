import React from "react";
import { useCurrentFrame } from "remotion";
import { Canvas45, CineGrade } from "./shell";
import { RigCam, clamp01, lerp, type V3 } from "./rig";
import { PhotoLoader } from "./phototex";
import { World, StickChar, type Pose } from "./Longyear";

// ============================================================
// KERANGKA Bagian 2–4 Longyearbyen (jalur render GitHub).
// Disiapkan 11 Des 2026 dini hari atas perintah Falken
// "Persiapkan juga jalur render utk github".
//
// Durasi persis mengikuti garis waktu narasi Aoede
// (narasi-full-sentences.json), batas digeser sesudah S08
// penuh: B1 berakhir 26,38 dtk (frame global 791).
//   B2 S09–S15 : 26,38–49,52 dtk = 695 frame (global 791–1485)
//   B3 S16–S24 : 49,52–73,14 dtk = 708 frame (global 1486–2193)
//   B4 S25–S33 : 73,14–95,49 dtk = 671 frame (global 2194–2864)
//
// PENTING: ini KERANGKA dunia yang sama (fotoreal v2 +
// stickman kanon) dengan kamera orbit sinematik pelan —
// adegan per kalimat Bagian 2–4 dibangun SETELAH Falken
// menyetujui revisi Bagian 1. Jangan render final dari
// kerangka ini.
// ============================================================

export const B2_FRAMES = 695;
export const B3_FRAMES = 708;
export const B4_FRAMES = 671;

// awal kalimat (detik global) tiap bagian, dari narasi-full-sentences.json
export const SENTENCE_STARTS: Record<string, number[]> = {
  B2: [26.38, 30.58, 33.54, 36.34, 39.34, 43.2, 46.64], // S09–S15
  B3: [49.52, 52.62, 55.58, 57.98, 61.2, 63.6, 66.52, 69.1, 71.14], // S16–S24
  B4: [73.14, 75.58, 78.0, 81.06, 83.4, 85.5, 88.66, 91.18, 93.5], // S25–S33
};

const Scaffold: React.FC<{
  frames: number;
  night?: boolean;
  pose: Pose;
  seed: number;
}> = ({ frames, night = false, pose, seed }) => {
  const f = useCurrentFrame();
  const t = clamp01(f / Math.max(1, frames - 1));
  const e = t * t * (3 - 2 * t);
  // tokoh berjalan menyusuri jalan kota, jalur bersih di tengah jalan
  const charPos: V3 = [lerp(-0.9, 0.3, e), 0, lerp(-18.5, -13.5, e)];
  // kamera orbit sinematik pelan mengelilingi tokoh
  const ang = lerp(-0.55, 0.55, e) + seed;
  const rad = lerp(7.5, 6.2, e);
  const camPos: V3 = [
    charPos[0] + Math.sin(ang) * rad,
    lerp(2.6, 2.0, e),
    charPos[2] + Math.cos(ang) * rad,
  ];
  const camLook: V3 = [charPos[0], 1.25, charPos[2] - 0.8];
  return (
    <PhotoLoader>
      <Canvas45 camPos={camPos} fov={46} bg={night ? "#0A1834" : "#33507E"} exposure={1.15}>
        <World f={f} night={night} />
        <StickChar pos={charPos} rotY={0.35} phase={f * 0.32} pose={pose} walk={1} />
        <RigCam pos={camPos} look={camLook} fov={46} />
      </Canvas45>
      <CineGrade />
    </PhotoLoader>
  );
};

export const Bagian2: React.FC = () => (
  <Scaffold frames={B2_FRAMES} pose="lantern" seed={0} />
);
export const Bagian3: React.FC = () => (
  <Scaffold frames={B3_FRAMES} pose="idle" seed={0.4} />
);
export const Bagian4: React.FC = () => (
  <Scaffold frames={B4_FRAMES} pose="rifle" seed={-0.3} night />
);
