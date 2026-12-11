import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Canvas45, CineGrade } from "./shell";
import { RigCam, clamp01, lerp, easeInOutSoft, type V3 } from "./rig";
import { PhotoLoader } from "./phototex";
import { Fig, type FansFace } from "./figures";
import { HomeWorld, LabWorld } from "./world";
import {
  BrainCap, LightPath, WaveRings, GhostTouch, LabelTag, ThoughtBubble,
  Stamp, CrossMark, RobotArm, DelayBoard,
} from "./fx";
import { FPS, SENTENCES, sentenceAt, partStart, partEnd } from "./timing";

// ============================================================
// ADEGAN Menggelitik — satu bidikan santai per kalimat
// (bahasa kamera Longyearbyen revisi B2 / Mind Sebentar):
// gerakan pelan satu arah, bidikan penjelasan praktis diam,
// yang bergerak animasi di dalam dunia. Framing mengikuti
// kata benda klaim (Jadi Begini) pada skala lebar kita.
// Transisi dissolve bervariatif antar kalimat.
// TANPA subtitle narasi bakar; label hanya di dalam dunia.
// ============================================================

const HERO: V3 = [-0.38, 0, 0.05];
const FRIEND: V3 = [0.62, 0, -0.02];
const WAIST: V3 = [HERO[0] + 0.05, 0.92, HERO[2] + 0.34];

type CharProps = {
  p: V3; face: FansFace; rotY?: number; rotZ?: number; bobY?: number;
  armR?: number; armL?: number; armRz?: number; armLz?: number;
  legR?: number; legL?: number; headRx?: number; headRy?: number;
};
const Hero: React.FC<CharProps> = ({ p, face, rotY = 0, rotZ = 0, bobY = 0, ...a }) => (
  <group position={p} rotation={[0, 0, rotZ]}>
    <Fig p={[0, 0, 0]} face={face} body="C" shirt="#E86A2A" lowerColor="#26355E"
      rotY={rotY} s={0.94} bobY={bobY}
      armR={a.armR ?? 0} armL={a.armL ?? 0} armRz={a.armRz ?? 0} armLz={a.armLz ?? 0}
      legRfwd={a.legR ?? 0} legLfwd={a.legL ?? 0} headRx={a.headRx ?? 0} headRy={a.headRy ?? 0} />
  </group>
);
const Friend: React.FC<CharProps & { coat?: boolean }> = ({ p, face, rotY = -0.5, rotZ = 0, bobY = 0, coat, ...a }) => (
  <group position={p} rotation={[0, 0, rotZ]}>
    <Fig p={[0, 0, 0]} face={face} body="C" gear={{ kind: "hair2" }}
      shirt={coat ? "#F4F6F8" : "#2E9E8E"} lowerColor={coat ? "#3A4454" : "#6E3B5E"}
      rotY={rotY} s={0.94} bobY={bobY}
      armR={a.armR ?? 0} armL={a.armL ?? 0} armRz={a.armRz ?? 0} armLz={a.armLz ?? 0}
      legRfwd={a.legR ?? 0} legLfwd={a.legL ?? 0} headRx={a.headRx ?? 0} headRy={a.headRy ?? 0} />
  </group>
);

/* pose baku */
const selfTickle = (f: number, amp = 1) => ({
  armR: -0.58 + Math.sin(f * 0.82) * 0.17 * amp,
  armRz: -0.52 + Math.cos(f * 0.82) * 0.15 * amp,
  armL: -0.58 + Math.cos(f * 0.82) * 0.17 * amp,
  armLz: 0.52 + Math.sin(f * 0.82) * 0.15 * amp,
});
const friendTickle = (f: number) => ({
  armR: -1.22 + Math.sin(f * 0.92) * 0.24,
  armRz: -0.42 + Math.cos(f * 0.92) * 0.12,
  armL: -1.16 + Math.cos(f * 0.92) * 0.24,
  armLz: 0.10 + Math.sin(f * 0.92) * 0.12,
});
const laughPose = (f: number) => ({
  rotZ: Math.sin(f * 0.52) * 0.10,
  bobY: Math.abs(Math.sin(f * 0.52)) * 0.07,
  armR: -0.35 + Math.sin(f * 0.7) * 0.2, armRz: 2.30 + Math.sin(f * 0.62) * 0.38,
  armL: -0.35 + Math.cos(f * 0.7) * 0.2, armLz: -2.30 - Math.cos(f * 0.62) * 0.38,
  legR: Math.sin(f * 0.62) * 0.38, legL: -Math.sin(f * 0.62) * 0.38,
  headRx: -0.16 + Math.sin(f * 0.52) * 0.08,
});
const walkPose = (f: number, amp = 1) => ({
  bobY: Math.abs(Math.cos(f * 0.34)) * 0.05 * amp,
  legR: Math.sin(f * 0.34) * 0.55 * amp, legL: -Math.sin(f * 0.34) * 0.55 * amp,
  armR: Math.sin(f * 0.34) * 0.42 * amp, armL: -Math.sin(f * 0.34) * 0.42 * amp,
});

/* jalur cahaya dari otak tokoh di posisi p */
const pathToArm = (p: V3): V3[] => [
  [p[0] + 0.10, 2.06, p[2] + 0.10],
  [p[0] + 0.34, 1.72, p[2] + 0.22],
  [p[0] + 0.30, 1.30, p[2] + 0.34],
  [p[0] + 0.08, 0.98, p[2] + 0.40],
];
const pathToCere = (p: V3): V3[] => [
  [p[0] - 0.05, 2.10, p[2] + 0.05],
  [p[0] - 0.42, 2.02, p[2] + 0.02],
  [p[0] - 0.40, 1.78, p[2] + 0.02],
  [p[0] - 0.31, 1.70, p[2] + 0.06],
];

/* kamera per kalimat: [x,y,z, lookX,lookY, fov, push] push kecil =
   penjelasan diam; push lebih besar = drift santai satu arah */
const CAM: Record<number, [number, number, number, number, number, number, number]> = {
  1: [0, 2.05, 5.15, -0.2, 1.30, 50, 0.30],
  2: [-0.15, 2.0, 4.85, -0.35, 1.35, 50, 0.22],
  3: [0.25, 2.1, 5.35, -0.1, 1.28, 50, 0.34],
  4: [-0.35, 1.75, 4.15, -0.35, 1.12, 50, 0.16],
  5: [0, 2.05, 5.2, -0.25, 1.30, 50, 0.26],
  6: [0.35, 2.1, 5.45, 0.15, 1.28, 50, 0.30],
  7: [0.15, 2.0, 5.0, 0.05, 1.30, 50, 0.28],
  8: [-0.1, 2.05, 5.15, -0.2, 1.30, 50, 0.24],
  9: [-0.3, 2.15, 4.7, -0.35, 1.45, 50, 0.18],
  10: [-0.3, 2.2, 4.55, -0.35, 1.52, 50, 0.14],
  11: [-0.25, 2.15, 4.65, -0.3, 1.50, 50, 0.12],
  12: [-0.2, 2.15, 4.75, -0.3, 1.48, 50, 0.12],
  13: [-0.05, 2.05, 4.6, -0.15, 1.42, 50, 0.12],
  14: [-0.45, 2.2, 4.6, -0.45, 1.55, 50, 0.12],
  15: [-0.5, 2.25, 4.25, -0.5, 1.62, 50, 0.10],
  16: [-0.3, 2.1, 4.7, -0.35, 1.42, 50, 0.12],
  17: [-0.25, 2.1, 4.85, -0.3, 1.45, 50, 0.12],
  18: [-0.3, 2.05, 4.6, -0.35, 1.40, 50, 0.12],
  19: [-0.25, 2.1, 4.85, -0.3, 1.45, 50, 0.12],
  20: [-0.35, 1.85, 4.3, -0.35, 1.20, 50, 0.12],
  21: [-0.3, 1.95, 4.55, -0.35, 1.30, 50, 0.14],
  22: [0, 2.05, 5.2, -0.2, 1.32, 50, 0.26],
  23: [-0.15, 2.0, 4.9, -0.35, 1.32, 50, 0.20],
  24: [0.3, 2.1, 5.4, 0.15, 1.30, 50, 0.28],
  25: [0.1, 2.15, 5.0, -0.05, 1.45, 50, 0.16],
  26: [0.1, 2.0, 4.85, 0, 1.30, 50, 0.20],
  27: [0.15, 2.0, 5.0, 0.05, 1.30, 50, 0.26],
  28: [0.2, 2.2, 5.85, 0.2, 1.42, 52, 0.32],
  29: [0.1, 2.05, 5.45, 0, 1.30, 50, 0.24],
  30: [0, 2.1, 5.45, -0.15, 1.38, 50, 0.16],
  31: [-0.1, 2.1, 5.25, -0.25, 1.42, 50, 0.14],
  32: [0.3, 2.1, 5.4, 0.2, 1.30, 50, 0.28],
  33: [0.35, 2.15, 5.0, 0.35, 1.45, 50, 0.16],
  34: [-0.1, 2.05, 5.15, -0.25, 1.32, 50, 0.26],
  35: [-0.25, 2.1, 4.7, -0.3, 1.45, 50, 0.14],
  36: [0, 2.05, 5.25, -0.05, 1.30, 50, 0.30],
};

const popIn = (k: number, at = 0.12, dur = 0.18) =>
  clamp01((k - at) / dur);

export const SceneAt: React.FC<{ t: number }> = ({ t }) => {
  const { s, k } = sentenceAt(t);
  const id = s.id;
  const f = Math.round(t * FPS);
  const lab = id >= 28 && id <= 31;
  const c = CAM[id];
  const driftDir = id % 2 === 0 ? 1 : -1;
  const camPos: V3 = [
    c[0] + driftDir * 0.14 * easeInOutSoft(k),
    c[1] - 0.05 * easeInOutSoft(k),
    c[2] - c[6] * easeInOutSoft(k),
  ];
  const look: V3 = [c[3], c[4], -0.3];

  /* posisi bergerak antar kalimat (jalur bersih di karpet) */
  const heroWalkX = id === 3 ? lerp(-1.25, HERO[0], easeInOutSoft(clamp01(k * 1.15))) : HERO[0];
  const heroP: V3 = [heroWalkX, 0, HERO[2]];
  const friendEnterX = id === 6 ? lerp(2.35, FRIEND[0], easeInOutSoft(clamp01(k * 1.6))) : FRIEND[0];
  const friendP: V3 = [friendEnterX, 0, FRIEND[2]];
  const waist: V3 = [heroP[0] + 0.05, 0.92, heroP[2] + 0.34];
  const friendWaist: V3 = [FRIEND[0] - 0.05, 0.92, FRIEND[2] + 0.34];

  const brain = (highlight: "brain" | "cerebellum" | "dim", p: V3 = heroP) => (
    <BrainCap p={p} f={f} highlight={highlight} />
  );
  const bothPaths = (armOp: number, cereOp: number, p: V3 = heroP) => (
    <>
      <LightPath pts={pathToArm(p)} color="#F28C28" f={f} opacity={armOp} />
      <LightPath pts={pathToCere(p)} color="#3E9EBE" f={f} opacity={cereOp} />
    </>
  );

  let actors: React.ReactNode = null;
  switch (id) {
    case 1:
      actors = (<>
        <Hero p={heroP} face="smile" {...selfTickle(f)} headRy={0.05} />
        <WaveRings p={waist} f={f} strength={0.35} />
        <ThoughtBubble lines={["Coba ya…"]} p={[0.08, 2.55, 0.3]} pop={popIn(k, 0.25)} w={1.15} />
      </>); break;
    case 2:
      actors = (<>
        <Hero p={heroP} face="puzzled" {...selfTickle(f, 0.8)} headRx={0.12} />
        <WaveRings p={waist} f={f} strength={0.3} shrink={k * 0.8} />
        <ThoughtBubble lines={["Tidak terasa?!"]} p={[0.08, 2.6, 0.3]} pop={popIn(k, 0.15)} w={1.28} />
      </>); break;
    case 3: {
      const walking = k < 0.82;
      actors = (<>
        <Hero p={heroP} face="calm" rotY={walking ? 0.55 : 0.1}
          {...(walking ? walkPose(f) : selfTickle(f, 0.7))} />
        {brain("dim")}
        <LightPath pts={pathToArm(heroP)} color="#F28C28" f={f} opacity={0.55} />
      </>); break;
    }
    case 4:
      actors = (<>
        <Hero p={heroP} face="calm" {...selfTickle(f, 0.55)} headRx={0.22} />
        <WaveRings p={waist} f={f} strength={0.45} />
        <LabelTag text="sentuhan sama" p={[-0.02, 1.36, 0.35]} w={1.2} pop={popIn(k)} />
      </>); break;
    case 5:
      actors = (<>
        <Hero p={heroP} face="sad" armR={-0.25} armRz={1.05} armL={-0.25} armLz={-1.05} headRx={0.14} />
        <WaveRings p={waist} f={f} strength={0.35} shrink={0.55 + k * 0.45} />
        <ThoughtBubble lines={["Hambar…"]} p={[0.05, 2.55, 0.3]} pop={popIn(k, 0.2)} w={1.1} />
      </>); break;
    case 6: {
      const arrived = k > 0.45;
      actors = (<>
        <Hero p={heroP} face={arrived ? "laugh" : "shock"} rotY={0.3}
          {...(arrived ? laughPose(f) : { armR: -0.4, armRz: 0.7, armL: -0.4, armLz: -0.7 })} />
        <Friend p={friendP} face="sneaky" rotY={arrived ? -0.5 : -0.95}
          {...(arrived ? friendTickle(f) : walkPose(f))} />
        {arrived && <WaveRings p={waist} f={f} strength={1.25} />}
      </>); break;
    }
    case 7:
      actors = (<>
        <Hero p={heroP} face="laugh" rotY={0.2} {...laughPose(f)} />
        <Friend p={friendP} face="sneaky" rotZ={-0.05} {...friendTickle(f)} />
        <WaveRings p={waist} f={f} strength={1.45} />
        <ThoughtBubble lines={["Ampun!"]} p={[-0.60, 2.62, 0.3]} pop={popIn(k, 0.1)} w={1.12} />
      </>); break;
    case 8:
      actors = (<>
        <Hero p={heroP} face="puzzled" {...selfTickle(f, 0.8)} />
        <Friend p={[0.90, 0, -0.25]} face="smile" rotY={-0.35} armR={-0.2} armRz={0.85} armL={0} />
        <WaveRings p={waist} f={f} strength={0.3} shrink={0.75} />
      </>); break;
    case 9:
      actors = (<>
        <Hero p={heroP} face="shock" armR={-2.55} armRz={-0.35} armL={-0.3} armLz={-0.5} headRx={-0.1} />
        {brain("brain")}
        <LabelTag text="bukan kulit kebal" p={[-0.14, 2.7, 0.3]} w={1.42} pop={popIn(k, 0.3)} />
      </>); break;
    case 10:
      actors = (<>
        <Hero p={heroP} face="sneaky" armR={-2.55} armRz={-0.35} armL={-0.3} armLz={-0.5} />
        {brain("brain")}
        <LabelTag text="OTAK CURANG" p={[-0.18, 2.72, 0.3]} w={1.32} bg="#26304A" fg="#FFD24A" pop={popIn(k, 0.25)} />
      </>); break;
    case 11:
      actors = (<>
        <Hero p={heroP} face="calm" {...selfTickle(f, 0.65)} />
        {brain("brain")}
        <LightPath pts={pathToArm(heroP)} color="#F28C28" f={f} opacity={popIn(k, 0.1, 0.3)} radius={0.034} />
        <LabelTag text="perintah gerak" p={[-0.15, 2.68, 0.3]} w={1.32} bg="#FDEBD2" pop={popIn(k, 0.35)} />
      </>); break;
    case 12:
      actors = (<>
        <Hero p={heroP} face="calm" {...selfTickle(f, 0.65)} />
        {brain("brain")}
        {bothPaths(1, popIn(k, 0.15, 0.35))}
        <LabelTag text="RANGKAP DUA" p={[-0.15, 2.7, 0.3]} w={1.28} bg="#26304A" fg="#FFD24A" pop={popIn(k, 0.4)} />
      </>); break;
    case 13:
      actors = (<>
        <Hero p={heroP} face="calm" {...selfTickle(f, 0.8)} />
        {brain("dim")}
        {bothPaths(1, 0.22)}
        <LabelTag text="salinan 1 → tangan" p={[-0.05, 1.38, 0.4]} w={1.35} bg="#FDEBD2" pop={popIn(k)} />
      </>); break;
    case 14:
      actors = (<>
        <Hero p={heroP} face="calm" {...selfTickle(f, 0.5)} />
        {brain("cerebellum")}
        {bothPaths(0.22, 1)}
        <LabelTag text="salinan 2 → prediksi" p={[-0.20, 2.68, 0.3]} w={1.45} bg="#D8F0FA" pop={popIn(k)} />
      </>); break;
    case 15:
      actors = (<>
        <Hero p={heroP} face="smile" armL={-2.5} armLz={-0.55} armR={0} headRy={-0.25} />
        {brain("cerebellum")}
        {bothPaths(0.15, 1)}
        <LabelTag text="SEREBELUM" p={[-0.25, 2.74, 0.3]} w={1.28} bg="#2A7A9E" fg="#FFFFFF" pop={popIn(k, 0.35)} />
        <LabelTag text="otak kecil" p={[-0.22, 2.36, 0.3]} w={0.95} bg="#D8F0FA" pop={popIn(k, 0.5)} />
      </>); break;
    case 16: {
      // ghost datang duluan; tangan asli menyusul pelan
      const handK = clamp01((k - 0.35) / 0.55);
      actors = (<>
        <Hero p={heroP} face="calm"
          armR={lerp(-0.15, -0.58, handK)} armRz={lerp(0.25, -0.52, handK)}
          armL={0} headRx={0.18} />
        {brain("cerebellum")}
        {bothPaths(0.35, 1)}
        <GhostTouch p={waist} f={f} opacity={popIn(k, 0.05, 0.25)} />
        <LabelTag text="ditebak duluan" p={[-0.02, 1.38, 0.4]} w={1.28} bg="#D8F0FA" pop={popIn(k, 0.2)} />
      </>); break;
    }
    case 17:
      actors = (<>
        <Hero p={heroP} face="calm" {...selfTickle(f, 0.6)} />
        {brain("cerebellum")}
        {bothPaths(0.5, 1)}
        <GhostTouch p={waist} f={f} />
        <LabelTag text={"di mana · kapan ·\nseberapa kuat"} p={[-0.15, 2.72, 0.3]} w={1.45} bg="#D8F0FA" pop={popIn(k, 0.1)} />
      </>); break;
    case 18:
      actors = (<>
        <Hero p={heroP} face="smile" {...selfTickle(f, 0.7)} />
        {brain("cerebellum")}
        {bothPaths(0.7, 1)}
        <GhostTouch p={waist} f={f} check={k > 0.45} />
        <WaveRings p={waist} f={f} strength={0.4} shrink={k * 0.7} />
        <LabelTag text="TEBAKAN TEPAT" p={[-0.15, 2.68, 0.3]} w={1.35} bg="#3E9E4E" fg="#FFFFFF" pop={popIn(k, 0.45)} />
      </>); break;
    case 19:
      actors = (<>
        <Hero p={heroP} face="calm" {...selfTickle(f, 0.6)} />
        {brain("brain")}
        {bothPaths(0.8, 0.8)}
        <GhostTouch p={[waist[0] - 0.42, waist[1] + 0.28, waist[2]]} f={f} opacity={0.9} />
        <WaveRings p={[waist[0] + 0.38, waist[1] + 0.28, waist[2]]} f={f} strength={0.75} />
        <LabelTag text={"tebakan =\nrasa asli?"} p={[-0.15, 2.70, 0.3]} w={1.30} pop={popIn(k, 0.2)} />
      </>); break;
    case 20:
      actors = (<>
        <Hero p={heroP} face="calm" {...selfTickle(f, 0.7)} />
        {brain("cerebellum")}
        {bothPaths(0.6, 0.9)}
        <WaveRings p={waist} f={f} strength={lerp(1.15, 0.4, easeInOutSoft(k))} shrink={k} />
        <LabelTag text="sinyal dikecilkan" p={[-0.05, 1.38, 0.4]} w={1.38} bg="#D8F0FA" pop={popIn(k, 0.3)} />
      </>); break;
    case 21:
      actors = (<>
        <Hero p={heroP} face="smile" {...selfTickle(f, 0.6)} />
        {brain("cerebellum")}
        <WaveRings p={waist} f={f} strength={0.35} shrink={0.9} />
        <Stamp text="ULAH SENDIRI ✓" p={[-0.02, 1.14, 0.55]} pop={popIn(k, 0.3, 0.3)} w={1.28} />
      </>); break;
    case 22:
      actors = (<>
        <Hero p={heroP} face="smile" armR={-0.3} armRz={1.5} armL={-0.3} armLz={-1.5} bobY={Math.sin(f * 0.06) * 0.02} />
        {brain("dim")}
        <CrossMark p={waist} s={0.30} />
        <LabelTag text="abaikan · aman" p={[-0.10, 2.62, 0.3]} w={1.28} bg="#DFF2E2" pop={popIn(k, 0.2)} />
      </>); break;
    case 23:
      actors = (<>
        <Hero p={heroP} face="sad" {...selfTickle(f, 0.75)} />
        <WaveRings p={waist} f={f} strength={0.3} shrink={0.9} />
        <ThoughtBubble lines={["Hambar…"]} p={[0.05, 2.55, 0.3]} pop={popIn(k, 0.25)} w={1.1} />
      </>); break;
    case 24:
      actors = (<>
        <Hero p={heroP} face="laugh" rotY={0.2} {...laughPose(f)} />
        <Friend p={friendP} face="sneaky" rotZ={-0.05} {...friendTickle(f)} />
        {brain("dim")}
        <WaveRings p={waist} f={f} strength={1.3} />
        <LabelTag text="tidak bisa ditebak" p={[0.0, 2.78, 0.3]} w={1.48} bg="#FDE8E8" pop={popIn(k, 0.25)} />
      </>); break;
    case 25:
      actors = (<>
        <Hero p={heroP} face="laugh" rotY={0.2} {...laughPose(f)} />
        <Friend p={friendP} face="sneaky" rotZ={-0.05} {...friendTickle(f)} />
        {brain("dim")}
        <LightPath pts={pathToCere(heroP)} color="#3E9EBE" f={f} opacity={0.16} />
        <CrossMark p={[heroP[0] - 0.42, 1.95, heroP[2] + 0.25]} s={0.34} />
        <LabelTag text={"tanpa salinan\nperintah"} p={[-0.05, 2.74, 0.3]} w={1.38} bg="#FDE8E8" pop={popIn(k, 0.15)} />
        <WaveRings p={waist} f={f} strength={1.25} />
      </>); break;
    case 26:
      actors = (<>
        <Hero p={heroP} face="laugh" rotY={0.2} {...laughPose(f)} />
        <Friend p={friendP} face="sneaky" rotZ={-0.05} {...friendTickle(f)} />
        <WaveRings p={waist} f={f} strength={1.15 + k * 0.75} />
        <LabelTag text="VOLUME PENUH" p={[0.0, 2.8, 0.3]} w={1.45} bg="#C62F2F" fg="#FFFFFF" pop={popIn(k, 0.2)} />
      </>); break;
    case 27:
      actors = (<>
        <Hero p={heroP} face="laugh" rotY={0.2} {...laughPose(f)} />
        <Friend p={friendP} face="smile" rotZ={-0.05} {...friendTickle(f)} />
        <WaveRings p={waist} f={f} strength={1.6} />
        <ThoughtBubble lines={["Ampun!"]} p={[-0.60, 2.62, 0.3]} pop={popIn(k, 0.1)} w={1.12} />
      </>); break;
    case 28:
      actors = (<>
        <Hero p={[-0.55, 0, 0.05]} face="shock" rotY={0.35} armR={-0.5} armRz={0.8} armL={-0.2} />
        <Friend p={[1.05, 0, -0.30]} face="smile" coat rotY={-0.7} armR={-0.9} armRz={-0.3} armL={0} />
        <RobotArm base={[1.05, 1.03, -1.75]} target={[-0.42, 0.95, 0.30]}
          reach={0.25 + k * 0.35} f={f} wiggle={0.3} />
        <LabelTag text="robot penggelitik" p={[0.30, 3.16, -0.6]} w={1.42} bg="#DCEEFF" pop={popIn(k, 0.3)} />
      </>); break;
    case 29:
      actors = (<>
        <Hero p={[-0.55, 0, 0.05]} face="laugh" rotY={0.15} {...laughPose(f)} />
        <Friend p={[1.05, 0, -0.30]} face="sneaky" coat rotY={-0.7} armR={-0.9} armRz={-0.3} />
        <RobotArm base={[1.05, 1.03, -1.75]} target={[-0.42, 0.95, 0.32]} reach={1} f={f} />
        <WaveRings p={[-0.42, 0.95, 0.42]} f={f} strength={1.5} />
      </>); break;
    case 30: {
      // robot menahan jeda yang membesar, lalu menyentuh; gelombang naik
      const reach = k < 0.55 ? 0.55 + Math.sin(f * 0.1) * 0.03 : clamp01((k - 0.55) / 0.3);
      actors = (<>
        <Hero p={[-0.55, 0, 0.05]} face={k > 0.7 ? "laugh" : "shock"} rotY={0.15}
          {...(k > 0.7 ? laughPose(f) : { armR: -0.4, armRz: 0.8, armL: -0.4, armLz: -0.8 })} />
        <Friend p={[1.05, 0, -0.30]} face="calm" coat rotY={-0.7} armR={-0.9} armRz={-0.3} />
        <RobotArm base={[1.05, 1.03, -1.75]} target={[-0.42, 0.95, 0.32]} reach={reach} f={f} />
        <DelayBoard p={[0.38, 2.62, -0.7]} k={clamp01(k / 0.6)} />
        {k > 0.7 && <WaveRings p={[-0.42, 0.95, 0.42]} f={f} strength={1.2 + (k - 0.7) * 2.2} />}
      </>); break;
    }
    case 31:
      actors = (<>
        <Hero p={[-0.55, 0, 0.05]} face="laugh" rotY={0.15} {...laughPose(f)} />
        <Friend p={[1.05, 0, -0.30]} face="smile" coat rotY={-0.7} armR={-0.9} armRz={-0.3} />
        <RobotArm base={[1.05, 1.03, -1.75]} target={[-0.42, 0.95, 0.32]} reach={1} f={f} />
        {brain("cerebellum", [-0.55, 0, 0.05])}
        {/* ghost tebakan meleset: bergeser dari titik sentuh robot */}
        <GhostTouch p={[-0.95, 1.38, 0.42]} f={f} opacity={0.75} />
        <CrossMark p={[-0.95, 1.38, 0.55]} s={0.26} />
        <WaveRings p={[-0.42, 0.95, 0.42]} f={f} strength={1.55} />
        <LabelTag text="TEBAKAN MELESET" p={[0.05, 2.82, -0.4]} w={1.52} bg="#C62F2F" fg="#FFFFFF" pop={popIn(k, 0.25)} />
      </>); break;
    case 32:
      actors = (<>
        <Hero p={[-0.66, 0, 0.05]} face="shock" rotY={0.55} armR={-2.4} armRz={0.4} armL={-0.3} />
        <Friend p={[0.55, 0, 0.0]} face="laugh" rotY={-0.1} {...laughPose(f)}
          armR={selfTickle(f).armR} armRz={selfTickle(f).armRz}
          armL={selfTickle(f).armL} armLz={selfTickle(f).armLz} />
        <WaveRings p={[0.5, 0.92, 0.36]} f={f} strength={1.35} />
        <ThoughtBubble lines={["Kok bisa?!"]} p={[-0.30, 2.68, 0.3]} pop={popIn(k, 0.35)} w={1.22} />
      </>); break;
    case 33:
      actors = (<>
        <Hero p={[-0.60, 0, 0.05]} face="puzzled" rotY={0.5} armR={-0.4} armRz={0.6} />
        <Friend p={[0.55, 0, 0.0]} face="laugh" rotY={-0.1} {...laughPose(f)}
          armR={selfTickle(f).armR} armRz={selfTickle(f).armRz}
          armL={selfTickle(f).armL} armLz={selfTickle(f).armLz} />
        <BrainCap p={[0.55, 0, 0]} f={f} highlight="dim" />
        <LightPath pts={pathToCere([0.55, 0, 0])} color="#3E9EBE" f={f} opacity={0.18} />
        <CrossMark p={[0.13, 1.95, 0.25]} s={0.34} />
        <WaveRings p={[0.5, 0.92, 0.36]} f={f} strength={1.4} />
        <LabelTag text="gagal dibatalkan" p={[0.08, 2.85, 0.3]} w={1.42} bg="#FDE8E8" pop={popIn(k, 0.2)} />
      </>); break;
    case 34:
      actors = (<>
        <Hero p={heroP} face="smile" {...selfTickle(f, 0.7)} />
        <Friend p={[0.86, 0, -0.2]} face="smile" rotY={-0.4} armR={-0.25} armRz={1.6} armL={0} />
        <WaveRings p={waist} f={f} strength={0.5} shrink={0.5} />
        <ThoughtBubble lines={["Oh, paham!"]} p={[0.16, 2.6, 0.3]} pop={popIn(k, 0.3)} w={1.14} />
      </>); break;
    case 35:
      actors = (<>
        <Hero p={heroP} face="smile" {...selfTickle(f, 0.7)} />
        {brain("cerebellum")}
        {bothPaths(0.8, 1)}
        <GhostTouch p={waist} f={f} check={k > 0.4} />
        <WaveRings p={waist} f={f} strength={0.45} shrink={0.85} />
        <LabelTag text="dibatalkan duluan" p={[-0.12, 2.68, 0.3]} w={1.42} bg="#D8F0FA" pop={popIn(k, 0.25)} />
      </>); break;
    case 36:
    default:
      actors = (<>
        <Hero p={heroP} face="smile" {...selfTickle(f, 0.65)} headRy={0.04} />
        <Friend p={[0.82, 0, -0.05]} face="smile" rotY={-0.3}
          armR={-0.3} armRz={2.35 + Math.sin(f * 0.3) * 0.3} armL={0} />
        <WaveRings p={waist} f={f} strength={0.4} shrink={0.8} />
      </>); break;
  }

  return (
    <Canvas45 camPos={camPos} fov={c[5]} bg={lab ? "#101A28" : "#1C130C"}
      exposure={lab ? 1.24 : 1.14} camFar={60}>
      {lab ? <LabWorld f={f} /> : <HomeWorld f={f} />}
      {actors}
      <RigCam pos={camPos} look={look} fov={c[5]} />
    </Canvas45>
  );
};

/* ---------- transisi dissolve bervariatif (pola Bagian2 Longyearbyen) ---------- */
type TransType = "haze" | "pulse" | "iris" | "dip" | "blur" | "warm";
const TRANS_CYCLE: TransType[] = ["haze", "pulse", "blur", "warm", "iris", "dip"];
const TRANS_DUR = 0.62; // mengangkangi batas kalimat: mulai at-0.27
const smooth = (a: number, b: number, x: number) =>
  easeInOutSoft(clamp01((x - a) / (b - a)));

/* ---------- tempelan CTA pakem (S36): pill hitam bawah,
   "f Follow" biru + ikon komentar + 👍 emoji asli berdenyut +
   "Tulis di komentar", meluncur dari kiri ke tengah-bawah ---------- */
const CtaPill: React.FC<{ t: number }> = ({ t }) => {
  const start = SENTENCES[35].start + 0.35;
  const k = clamp01((t - start) / 0.85);
  if (k <= 0) return null;
  const ease = 1 - Math.pow(1 - k, 3);
  const pulse = 1 + Math.sin(t * 7.5) * 0.16;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{
        position: "absolute", left: "50%", bottom: 168,
        transform: `translateX(calc(-50% + ${(1 - ease) * -1150}px))`,
        display: "flex", alignItems: "center", gap: 26,
        background: "rgba(8,8,12,0.92)", borderRadius: 999,
        padding: "22px 38px 22px 24px",
        boxShadow: "0 18px 50px rgba(0,0,0,0.45)",
        fontFamily: "Arial, sans-serif", whiteSpace: "nowrap",
      }}>
        <div style={{
          display: "flex", alignItems: "center", gap: 12,
          background: "#1877F2", borderRadius: 999, padding: "14px 30px",
          color: "#FFFFFF", fontWeight: 900, fontSize: 44,
        }}>
          <span style={{ fontSize: 52, lineHeight: 1 }}>f</span> Follow
        </div>
        <svg width="52" height="52" viewBox="0 0 24 24" fill="none">
          <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"
            stroke="#FFFFFF" strokeWidth="2.2" strokeLinejoin="round" />
        </svg>
        <span style={{ color: "#FFFFFF", fontWeight: 800, fontSize: 44 }}>
          Tulis di komentar
        </span>
        <span style={{
          fontSize: 58, lineHeight: 1, display: "inline-block",
          transform: `scale(${pulse}) rotate(${Math.sin(t * 7.5) * 8}deg)`,
        }}>👍</span>
      </div>
    </AbsoluteFill>
  );
};

/* ---------- satu bagian (komposisi Bagian1..Bagian4) ---------- */
export const Part: React.FC<{ part: number }> = ({ part }) => {
  const f = useCurrentFrame();
  const t = partStart(part) + f / FPS;
  const bounds = SENTENCES
    .filter((s) => s.id > (part - 1) * 9 + 1 && s.id <= part * 9)
    .map((s) => ({ at: s.start, type: TRANS_CYCLE[(s.id - 2) % TRANS_CYCLE.length] }));
  const tr = bounds.find((x) => t >= x.at - 0.27 && t < x.at - 0.27 + TRANS_DUR);
  const k = tr ? clamp01((t - (tr.at - 0.27)) / TRANS_DUR) : 0;
  const bell = Math.sin(k * Math.PI);

  let overlay: React.CSSProperties | null = null;
  let inStyle: React.CSSProperties = {};
  let outStyle: React.CSSProperties = {};
  if (tr) {
    switch (tr.type) {
      case "haze": // dissolve kabut hangat (dominan, acuan Mind Sebentar)
        inStyle = { opacity: smooth(0, 1, k), filter: `blur(${(1 - k) * 13}px)`, transform: `scale(${1.035 - k * 0.035})` };
        outStyle = { filter: `blur(${k * 9}px)` };
        overlay = { background: "radial-gradient(ellipse 95% 75% at 50% 50%, rgba(255,238,214,0.9), rgba(255,220,180,0.3) 65%, rgba(255,210,160,0) 100%)", opacity: bell * 0.5 };
        break;
      case "pulse":
        overlay = { background: "radial-gradient(ellipse 80% 60% at 50% 48%, rgba(255,240,205,0.8), rgba(255,220,170,0) 70%)", opacity: bell * 0.28 };
        break;
      case "blur":
        inStyle = { opacity: smooth(0, 1, k), filter: `blur(${(1 - k) * 16}px)`, transform: `scale(${1.045 - k * 0.045})` };
        outStyle = { filter: `blur(${k * 10}px)`, transform: `scale(${1 + k * 0.03})` };
        overlay = { background: "radial-gradient(ellipse 90% 70% at 50% 45%, rgba(255,244,220,0.8), rgba(255,225,190,0) 72%)", opacity: bell * 0.4 };
        break;
      case "warm":
        inStyle = { clipPath: `circle(${k * 135}% at 50% 60%)` };
        overlay = { background: "radial-gradient(circle at 50% 60%, rgba(255,190,100,0.85), rgba(255,160,70,0) 55%)", opacity: bell * 0.42 };
        break;
      case "iris":
        inStyle = { clipPath: `circle(${k * 135}% at 50% 46%)`, filter: `blur(${(1 - k) * 8}px)` };
        overlay = { background: "radial-gradient(circle at 50% 46%, rgba(140,220,250,0.7), rgba(80,180,230,0) 55%)", opacity: bell * 0.36 };
        break;
      case "dip":
        inStyle = { opacity: smooth(0.32, 1, k) };
        overlay = { background: "linear-gradient(180deg, #241407, #3A2410)", opacity: bell * 0.9 };
        break;
    }
  }
  const doubleRender = tr && tr.type !== "pulse";
  const local = t - partStart(part);
  const partDur = partEnd(part) - partStart(part);
  const edgeFade = local < 0.5 ? (1 - local / 0.5) * 0.5
    : local > partDur - 0.45 ? ((local - (partDur - 0.45)) / 0.45) * 0.45 : 0;

  return (
    <PhotoLoader>
      {doubleRender && tr ? (
        <>
          <AbsoluteFill style={outStyle}><SceneAt t={tr.at - 0.02} /></AbsoluteFill>
          <AbsoluteFill style={inStyle}><SceneAt t={Math.max(t, tr.at + 0.01)} /></AbsoluteFill>
        </>
      ) : (
        <SceneAt t={t} />
      )}
      {overlay && <AbsoluteFill style={{ pointerEvents: "none", ...overlay }} />}
      {part === 4 && <CtaPill t={t} />}
      {edgeFade > 0 && (
        <AbsoluteFill style={{ pointerEvents: "none", background: "#180D04", opacity: edgeFade }} />
      )}
      <CineGrade />
    </PhotoLoader>
  );
};
