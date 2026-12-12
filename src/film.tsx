import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";
import { Canvas45, CineGrade } from "./shell";
import {
  RigCam, camAt, driftPos, driftLook, addV, clamp01, lerp,
  type V3, type ShotDef,
} from "./rig";
import { PhotoLoader } from "./phototex";
import { Fig, type FansFace } from "./figures";
import {
  B, Cyl, Sph, Seg, PhotoMat, GenPlaque, Glow, FogSheet, Sky,
  FarTreeline, Mountains, Clouds,
} from "./scenes";
import {
  signTex, Sign, seatLabelTex, manifestTex, BusSide, LampPost, Luggage,
  Ghost13, Seat, DriverSeat, MirrorSeat, MirrorPassenger,
} from "./kursi";
import { SENT_STARTS, sentEnd, PARTS, FILM_FRAMES } from "./timing";

// ============================================================
// KURSI NOMOR 13 — Video 1 "Penumpang yang Tidak Tercatat".
// 30 kalimat mengikuti visual naskah-v1.md persis. Dunia contoh
// frame final (kursi.tsx) dipakai ulang + dianimasikan: bus
// melaju (marka/pohon/tiang lewat), kabut hanyut, penumpang
// bernapas tegak, sandaran kursi 13 berayun, lampu kabin
// berkedip + sosok tersenyum (S29), tangan gemetar (S25),
// Pak Udin menutup pintu (S9), Dedi tertawa/menoleh.
// Kamera horor bergerak tiap kalimat. Tanpa subtitle bakar.
// Waktu kalimat terukur: src/timing.ts.
// ============================================================

const sw = (t: number, ph = 0, amp = 0.13, fr = 0.9) => Math.sin(t * fr + ph) * amp;
const ease = (u: number) => u * u * (3 - 2 * u);
const loop = (v: number, m: number) => ((v % m) + m) % m;

/* ============================================================
   DUNIA KABIN — barisan kursi, 12 penumpang, kursi 13
   mode: rear (S1 dari belakang) · ghost (S2 sosok samar) ·
   sleep (S14) · empty (S7/S20) · sway (S21) · steam (S22) ·
   dark (S30 label terakhir)
   ============================================================ */
const ROWS = [1.6, 0.2, -1.2, -2.6];
const COLS = [-1.02, -0.4, 0.4, 1.02];
// TOTAL HANYA 13 KURSI (pilihan Falken 12 Des 11:56 opsi 1):
// penomoran berurutan depan->belakang 2-2: baris1=1-4, baris2=5-8,
// baris3=9-12 terisi 12 penumpang; baris belakang HANYA kursi 13
// (kiri) satu-satunya kosong/tidak dijual, sisi kanan belakang
// tumpukan bagasi. Tidak ada kursi 14-20.
const PASSENGERS: { r: number; c: number; shirt: string; gear?: { kind: "cap"; color: string } | { kind: "peci" } | { kind: "kerudung"; color: string } }[] = [
  { r: 0, c: 0, shirt: "#7A4A3A" }, { r: 0, c: 1, shirt: "#5A7E9E", gear: { kind: "kerudung", color: "#4A6E8E" } },
  { r: 0, c: 2, shirt: "#8E5A2A", gear: { kind: "peci" } }, { r: 0, c: 3, shirt: "#3E6E4E", gear: { kind: "cap", color: "#24344E" } },
  { r: 1, c: 0, shirt: "#7E3A4A" }, { r: 1, c: 1, shirt: "#2A5A6E" },
  { r: 1, c: 2, shirt: "#8E5A7A", gear: { kind: "kerudung", color: "#7E4A68" } }, { r: 1, c: 3, shirt: "#5E6E2E" },
  { r: 2, c: 0, shirt: "#6E5136", gear: { kind: "peci" } }, { r: 2, c: 1, shirt: "#44557E" },
  { r: 2, c: 2, shirt: "#7A3A2A" }, { r: 2, c: 3, shirt: "#3E5648", gear: { kind: "cap", color: "#3A2E22" } },
];

/* kursi 13 khusus: sandaran bisa berayun, label terpasang di
   tiang kecil di atas sandaran kepala (tidak melayang bebas) */
const Seat13: React.FC<{ sway?: number; labelGlow?: number }> = ({ sway = 0, labelGlow = 0.6 }) => (
  <group position={[-1.02, 0, -2.6]}>
    <B p={[0, 0.48, 0]} s={[0.58, 0.16, 0.55]} c="#1D3A66" rough={0.95} />
    <B p={[-0.26, 0.22, 0.1]} s={[0.07, 0.45, 0.07]} c="#3A3F48" metal={0.5} />
    <B p={[0.26, 0.22, 0.1]} s={[0.07, 0.45, 0.07]} c="#3A3F48" metal={0.5} />
    {/* sandaran tangan kursi 13 (vonis Falken 12 Des 13:02) */}
    {[-0.335, 0.335].map((ax, i) => (
      <group key={`arm13-${i}`}>
        <B p={[ax, 0.74, 0.02]} s={[0.09, 0.07, 0.52]} c="#2E5A96" rough={0.95} />
        <B p={[ax, 0.60, 0.20]} s={[0.06, 0.24, 0.06]} c="#3A3F48" metal={0.5} />
        <Seg a={[ax, 0.72, -0.20]} b={[ax, 0.95, -0.27]} r={0.028} c="#3A3F48" />
      </group>
    ))}
    <group position={[0, 0.56, -0.28]} rotation={[sway, 0, 0]}>
      <B p={[0, 0.39, 0]} s={[0.58, 1.05, 0.16]} c="#2E5A96" rough={0.95} />
      <B p={[0, 0.86, 0]} s={[0.4, 0.22, 0.18]} c="#3A6EAE" rough={0.95} />
      <Seg a={[0, 0.94, 0.04]} b={[0, 1.16, 0.08]} r={0.007} c="#3A3F48" />
      <Sign p={[0, 1.27, 0.095]} w={0.22} h={0.22} tex={seatLabelTex("13", true)} emissive={labelGlow} />
      <Sign p={[0, 1.27, 0.085]} w={0.22} h={0.22} tex={seatLabelTex("13", true)} emissive={labelGlow} r={[0, Math.PI, 0]} />
    </group>
  </group>
);

type CabinMode = "rear" | "ghost" | "sleep" | "empty" | "sway" | "steam" | "dark";
const CabinWorld: React.FC<{ t: number; u: number; mode: CabinMode }> = ({ t, u, mode }) => {
  const dark = mode === "dark";
  const dim = dark ? lerp(1, 0.14, ease(u)) : 1;
  const sway = mode === "sway" ? Math.sin(t * 3.4) * 0.055 * (1 - u * 0.55) : 0;
  const ghostOp = mode === "ghost" ? lerp(0.25, 0.88, ease(u)) : 0;
  const vib = Math.sin(t * 27) * 0.008;
  const inner = (
    <group position={[0, vib, 0]}>
      <ambientLight intensity={0.5 * dim + 0.04} color="#FFE0B0" />
      <pointLight position={[0, 2.5, 0.5]} intensity={20 * dim} distance={11} color="#FFC98A" />
      <pointLight position={[0, 2.5, -2.9]} intensity={14 * dim} distance={9} color="#FFBE78" />
      {dark && <pointLight position={[-0.65, 1.9, -2.1]} intensity={lerp(2, 7, u)} distance={3.2} color="#FF9A7A" />}
      <mesh position={[0, -0.01, -0.2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[3.4, 7.2]} /><PhotoMat name="concrete" rx={3} ry={8} tint="#3E4654" />
      </mesh>
      <B p={[0, 2.78, -0.2]} s={[3.4, 0.14, 7.2]} c="#D8DCE4" rough={0.8} />
      {[-1.68, 1.68].map((x, i) => (
        <group key={i}>
          <B p={[x, 0.75, -0.2]} s={[0.1, 1.5, 7.2]} c="#24497E" rough={0.8} />
          {/* kaca jendela tembus: lampu/pohon malam lewat di luar */}
          <B p={[x, 2.0, -0.2]} s={[0.08, 1.0, 7.2]} c="#0E2038" emissive="#2A4A72" ei={0.45 * dim} rough={0.25} opacity={0.62} />
          {[2.2, 0.8, -0.6, -2.0, -3.4].map((z, j) => (
            <group key={j}>
              <B p={[x * 0.985, 2.0, z]} s={[0.05, 1.04, 0.09]} c="#141A24" />
              <B p={[x * 0.985, 2.42, z - 0.62]} s={[0.04, 0.2, 1.15]} c="#7E2A2A" opacity={0.92} />
            </group>
          ))}
          <B p={[x, 2.56, -0.2]} s={[0.1, 0.16, 7.2]} c="#D8DCE4" />
          {/* cahaya tiang jalan menyapu lewat di luar jendela */}
          {[0, 1, 2].map((j) => {
            const z = 3.4 - loop(t * 5.2 + j * 4.1 + i * 2.0, 12.3);
            return <Glow key={j} p={[x * 1.45, 2.15, z]} s={2.3} opacity={0.5 * dim} />;
          })}
          {[0, 1, 2, 3].map((j) => {
            const z = 3.6 - loop(t * 5.2 + j * 3.05 + i * 1.4, 12.2);
            return (
              <group key={`tr${j}`} position={[x * 1.9, 0, z]}>
                <Cyl p={[0, 1.6, 0]} rt={0.09} rb={0.15} h={3.2} c="#0E1A12" />
                <Sph p={[0, 3.7, 0]} r={1.35} c="#10241A" sc={[1, 1.25, 1]} />
              </group>
            );
          })}
        </group>
      ))}
      {[1.2, -1.4, -3.0].map((z, i) => (
        <group key={i}>
          <B p={[0, 2.68, z]} s={[0.5, 0.06, 0.9]} c="#FFE9A8" emissive="#FFD76A" ei={1.15 * dim} />
          <Glow p={[0, 2.6, z]} s={1.05} opacity={0.22 * dim} />
        </group>
      ))}
      {[-1.25, 1.25].map((x, i) => <B key={i} p={[x, 2.42, -0.4]} s={[0.7, 0.07, 6.2]} c="#8B93A4" rough={0.7} />)}
      {ROWS.map((z, ri) => (
        <group key={ri}>
          {ri < 3 && COLS.map((x, ci) => (
            <Seat key={ci} p={[x, 0, z]} n={String(ri * 4 + ci + 1)} />
          ))}
        </group>
      ))}
      <Seat13 sway={sway} labelGlow={dark ? lerp(0.6, 1.5, u) : 0.6} />
      {/* sisi kanan baris belakang: tumpukan bagasi (bukan kursi) */}
      <Luggage p={[0.42, 0, -2.62]} c="#8A3324" rotY={0.12} />
      <Luggage p={[1.05, 0, -2.58]} c="#24507E" rotY={-0.18} />
      <B p={[0.72, 0.62, -2.66]} s={[0.85, 0.42, 0.6]} c="#7A6248" rough={0.95} r={[0, 0.14, 0]} />
      <B p={[0.72, 0.86, -2.66]} s={[0.87, 0.05, 0.62]} c="#5E4A34" rough={0.95} r={[0, 0.14, 0]} />
      {PASSENGERS.map((ps, i) => {
        const sleepK = mode === "sleep" ? ease(clamp01(u * 1.5 - i * 0.045)) : mode === "rear" || mode === "ghost" ? 0 : mode === "empty" ? 0.15 : 0.75;
        const breathe = Math.sin(t * 1.5 + i * 1.7) * 0.012;
        return (
          <Fig key={i} p={[COLS[ps.c], 0.42 + breathe, ROWS[ps.r] + 0.05]}
            face={sleepK > 0.45 ? "sleepy" : "calm"} gear={ps.gear} shirt={ps.shirt}
            lowerColor="#333A44" body="C" seated s={0.92}
            headRx={lerp(0.04, 0.44, sleepK) + Math.sin(t * 0.9 + i * 2.3) * 0.02}
            headRy={Math.sin(t * 0.5 + i * 1.3) * 0.07 + sleepK * (i % 2 ? 0.3 : -0.24)} />
        );
      })}
      {mode === "ghost" && (
        <>
          <Ghost13 p={[-1.02, 0.34, -2.66]} s={0.94} opacity={ghostOp} />
          <Glow p={[-1.02, 1.55, -2.25]} s={1.6} opacity={0.1 + 0.12 * u} color="#BFD4EE" />
        </>
      )}
      {mode === "steam" && (
        <>
          {/* bekas duduk: lekuk gelap di dudukan + uap tipis naik */}
          <Sph p={[-1.02, 0.57, -2.58]} r={0.24} c="#12233F" sc={[1, 0.22, 1]} opacity={0.85} />
          {[0, 1, 2].map((j) => {
            const k = loop(t * 0.32 + j * 0.37, 1);
            return <FogSheet key={j} p={[-1.02 + Math.sin(t + j * 2) * 0.08, 0.75 + k * 0.85, -2.5]}
              w={0.65 + k * 0.6} h={0.5 + k * 0.5} opacity={0.3 * (1 - k)} color="#DCE8F4" />;
          })}
        </>
      )}
      {mode === "rear" ? (
        <group position={[0, 0, 3.35]}>
          <B p={[0, 1.4, 0]} s={[3.4, 2.8, 0.12]} c="#24497E" rough={0.8} />
          <B p={[-0.85, 2.05, -0.08]} s={[1.45, 1.05, 0.05]} c="#0E2038" emissive="#35507E" ei={0.55} rough={0.25} />
          <B p={[0.85, 2.05, -0.08]} s={[1.45, 1.05, 0.05]} c="#0E2038" emissive="#35507E" ei={0.55} rough={0.25} />
          <Glow p={[0, 1.5, -0.35]} s={3.4} sy={1.6} opacity={0.3} />
          <Sph p={[0.85, 1.62, -0.3]} r={0.3} c="#14161C" />
          <B p={[0.85, 1.05, -0.28]} s={[0.72, 0.85, 0.18]} c="#1D3A66" rough={0.95} />
          <B p={[0, 2.62, -0.12]} s={[1.15, 0.34, 0.06]} c="#0E1118" rough={0.5} />
          <B p={[0, 2.62, -0.16]} s={[1.02, 0.24, 0.02]} c="#1B2E4A" emissive="#33527E" ei={0.5} />
        </group>
      ) : (
        <group position={[0, 0, -3.78]}>
          <B p={[0, 1.4, 0]} s={[3.4, 2.8, 0.12]} c="#1D3A66" rough={0.85} />
          <B p={[0, 2.05, 0.08]} s={[2.3, 0.95, 0.05]} c="#0E2038" emissive="#2A4A72" ei={0.5 * dim} rough={0.25} />
          <B p={[0, 2.05, 0.11]} s={[0.07, 0.95, 0.03]} c="#141A24" />
        </group>
      )}
      <GenPlaque p={[-1.6, 2.15, -3.35]} s={0.4} r={[0, Math.PI / 2, 0]} />
      <FogSheet p={[Math.sin(t * 0.4) * 0.5, 0.45, -2.9]} w={3.2} h={1.3} opacity={0.09} color="#C7D4E8" />
    </group>
  );
  // S1: kamera dari belakang — seluruh kabin diputar, punggung
  // penumpang + sandaran kursi menghadap kamera.
  return mode === "rear" ? <group rotation={[0, Math.PI, 0]}>{inner}</group> : inner;
};

/* ============================================================
   DUNIA TERMINAL — gedung, bus, Dedi, Pak Udin, warung
   mode: intro (S3) · route (S4) · door (S9) · udin (S10) ·
   exit (S12 bus keluar)
   ============================================================ */
type TermMode = "intro" | "route" | "door" | "udin" | "exit" | "drone";
const TerminalWorld: React.FC<{ t: number; u: number; mode: TermMode }> = ({ t, u, mode }) => {
  const busX = mode === "exit" ? lerp(-0.65, 8.5, ease(u)) : -0.65;
  const dediWalk = mode === "intro" ? ease(u) : 0;
  const dediP: V3 = mode === "route" || mode === "drone" ? [-1.55, 0, 3.1]
    : mode === "intro" ? [lerp(2.4, 3.75, dediWalk), 0, lerp(3.1, 2.0, dediWalk)]
    : [2.85, 0, 2.75]; // door/udin: terpisah dari Pak Udin, tidak bertumpuk
  const doorK = mode === "door" ? ease(clamp01(u * 1.25)) : 1;
  const udinHead = mode === "udin" ? lerp(0.15, 1.05, ease(u)) : mode === "door" ? -0.35 : -0.7;
  return (
    <>
      <Sky k="k13f-sky1" top="#060B18" mid="#10203C" bot="#2A3A55" z={-34} />
      <Sph p={[8.5, 9.2, -27]} r={1.0} c="#E8EEF6" emissive="#C9D8EE" ei={0.9} />
      <Mountains dark /><Clouds dark seed={7} /><FarTreeline z={-16} dark seed={4} />
      <ambientLight intensity={0.55} color="#8FA8CC" />
      <directionalLight position={[-6, 10, 7]} intensity={0.7} color="#B9CCEA" castShadow
        shadow-mapSize={[1024, 1024]} shadow-camera-left={-12} shadow-camera-right={12} shadow-camera-top={12} shadow-camera-bottom={-6} />
      <mesh position={[0, -0.01, 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[52, 32]} /><PhotoMat name="concrete" rx={11} ry={7} tint="#5A6270" />
      </mesh>
      {/* garis parkir terminal */}
      {[-6, -2, 2, 6].map((x, i) => <B key={i} p={[x, 0.012, 1.9]} s={[0.14, 0.015, 3.4]} c="#C9B458" emissive="#8A7A34" ei={0.3} />)}
      <group position={[0, 0, -5.2]}>
        <mesh position={[0, 2.6, 0]} receiveShadow castShadow>
          <boxGeometry args={[17, 5.2, 1.2]} /><PhotoMat name="plaster" rx={6} ry={2} tint="#8B93A4" />
        </mesh>
        <mesh position={[0, 5.55, 0.5]} rotation={[0.16, 0, 0]} castShadow>
          <boxGeometry args={[18, 0.22, 3.4]} /><PhotoMat name="roof" rx={8} ry={2} tint="#5A4A42" />
        </mesh>
        <Sign p={[0, 4.35, 0.65]} w={8.6} h={1.35} tex={signTex("k13-terminal", "TERMINAL", "GORONTALO")} emissive={0.85} />
        {[-6.4, -3.2, 3.2, 6.4].map((x, i) => (
          <B key={i} p={[x, 1.7, 0.62]} s={[2.2, 2.6, 0.06]} c="#141C2A" emissive="#FFC98A" ei={0.55} />
        ))}
        {/* jam dinding 23.00 */}
        <Cyl p={[5.1, 3.35, 0.66]} rt={0.42} rb={0.42} h={0.07} seg={28} r={[Math.PI / 2, 0, 0]} c="#F3EAD2" emissive="#E8D9A8" ei={0.35} />
        <Seg a={[5.1, 3.35, 0.71]} b={[5.1, 3.66, 0.71]} r={0.03} c="#14161C" />
        <Seg a={[5.1, 3.35, 0.71]} b={[4.88, 3.22, 0.71]} r={0.035} c="#14161C" />
        <GenPlaque p={[-7.9, 2.2, 0.68]} s={0.62} />
      </group>
      <group position={[busX, mode === "exit" ? Math.abs(Math.sin(t * 9)) * 0.02 : 0, -0.6]}>
        <BusSide p={[0, 0, 0]} wheelSpin={mode === "exit" ? -(busX + 0.65) / 0.55 : 0} />
        {mode === "door" && (
          /* daun pintu menutup di atas pintu bawaan bus */
          <group position={[3.62, 0, 1.40]}>
            <B p={[-0.24 - (1 - doorK) * 0.5, 1.62, 0]} s={[0.46, 2.42, 0.05]} c="#D8DEE8" rough={0.45} />
            <B p={[0.24 + (1 - doorK) * 0.5, 1.62, 0]} s={[0.46, 2.42, 0.05]} c="#D8DEE8" rough={0.45} />
            <B p={[-0.24 - (1 - doorK) * 0.5, 2.22, 0.035]} s={[0.34, 0.95, 0.02]} c="#2A1E0E" emissive="#FFB84D" ei={0.6} />
            <B p={[0.24 + (1 - doorK) * 0.5, 2.22, 0.035]} s={[0.34, 0.95, 0.02]} c="#2A1E0E" emissive="#FFB84D" ei={0.6} />
          </group>
        )}
      </group>
      <LampPost p={[-5.6, 0, 2.6]} /><LampPost p={[6.2, 0, 2.2]} />
      {(mode === "route" || mode === "drone") && (
        /* papan rute besar di peron — tulisan muat di papannya */
        <group position={mode === "drone" ? [-7.3, 0, 3.1] : [-3.05, 0, 2.45]} rotation={[0, 0.16, 0]}>
          <Cyl p={[-1.25, 1.15, 0]} rt={0.06} rb={0.06} h={2.3} c="#3A434F" metal={0.6} />
          <Cyl p={[1.25, 1.15, 0]} rt={0.06} rb={0.06} h={2.3} c="#3A434F" metal={0.6} />
          <B p={[0, 2.55, -0.05]} s={[3.55, 1.18, 0.09]} c="#0B1526" rough={0.55} />
          <Sign p={[0, 2.55, 0.01]} w={3.42} h={1.06}
            tex={signTex("k13-rute-besar", "GORONTALO — MANADO", "BUS MALAM · BERANGKAT 23.00", "#0B1526")} emissive={0.8} />
          <Glow p={[0, 2.55, 0.35]} s={3.4} sy={1.5} opacity={0.28} />
        </group>
      )}
      {/* Dedi: topi, kaos biru — konsisten antar-adegan.
          mode exit: Dedi menyetir di dalam bus, TIDAK berdiri di terminal */}
      {mode !== "exit" && (
      <Fig p={dediP} face={mode === "intro" ? "smile" : "calm"} gear={{ kind: "cap", color: "#14161C" }}
        shirt="#1D3A66" lowerColor="#2A2E36" body="C"
        rotY={mode === "route" || mode === "drone" ? -0.85 : mode === "intro" ? -0.45 : -0.5}
        headRy={sw(t, 0, 0.12, 0.6)}
        armR={mode === "route" || mode === "drone" ? -1.85 + sw(t, 0, 0.08, 1.6) : mode === "intro" ? Math.sin(t * 5.4) * 0.4 : 0}
        armL={mode === "intro" ? Math.sin(t * 5.4 + Math.PI) * 0.4 : 0}
        legRfwd={mode === "intro" ? Math.sin(t * 5.4) * 0.5 : 0}
        legLfwd={mode === "intro" ? Math.sin(t * 5.4 + Math.PI) * 0.5 : 0}
        bobY={mode === "intro" ? Math.abs(Math.sin(t * 5.4)) * 0.05 : Math.sin(t * 1.6) * 0.012} />
      )}
      {/* Pak Udin: peci, baju cokelat */}
      <Fig p={mode === "door" ? [4.15, 0, 1.75] : mode === "udin" ? [3.55, 0, 2.3] : [5.1, 0, 1.4]}
        face="puzzled" gear={{ kind: "peci" }} shirt="#6E5136" lowerColor="#3A3226" body="C"
        rotY={mode === "udin" ? -0.25 : -0.9} headRy={udinHead} headRx={mode === "udin" ? 0.14 * u : 0}
        armR={mode === "door" ? -1.25 + doorK * 0.35 : mode === "exit" ? -2.5 + Math.sin(t * 6) * 0.35 : 0}
        bobY={Math.sin(t * 1.4 + 2) * 0.012} />
      <Fig p={[-3.4, 0, 2.4]} face="sleepy" gear={{ kind: "kerudung", color: "#7E4A68" }} shirt="#8E5A7A" lowerColor="#4A3A44" body="C" rotY={0.4} seated headRx={0.3 + sw(t, 1, 0.05, 0.8)} />
      <Fig p={[-4.6, 0, 2.2]} face="calm" shirt="#3E6E4E" lowerColor="#2E3430" body="C" rotY={0.2} headRy={sw(t, 2, 0.2, 0.45)} />
      <Luggage p={[3.2, 0, 2.6]} c="#8A3324" rotY={0.3} />
      <Luggage p={[-2.7, 0, 2.7]} c="#24507E" rotY={-0.2} />
      <Luggage p={[5.8, 0, 2.1]} c="#5E6E2E" rotY={0.7} />
      <B p={[-3.9, 0.45, 1.9]} s={[2.6, 0.1, 0.55]} c="#5E4630" />
      <B p={[-3.9, 0.85, 1.65]} s={[2.6, 0.5, 0.08]} c="#5E4630" />
      <group position={[7.6, 0, -1.6]}>
        <B p={[0, 1.1, 0]} s={[2.2, 2.2, 1.6]} c="#4A3A2A" />
        <B p={[0, 2.45, 0.2]} s={[2.6, 0.12, 2.0]} c="#7A3A2A" r={[0.18, 0, 0]} />
        <B p={[0, 1.35, 0.82]} s={[1.8, 0.9, 0.04]} c="#2A1E0E" emissive="#FFB84D" ei={1.0} />
        <pointLight position={[0, 1.6, 1.4]} intensity={14} distance={8} color="#FFC98A" />
      </group>
      {mode === "drone" && (
        <>
          {/* dunia lebar untuk bidikan udara: jalan depan terminal,
              marka, deretan lampu + pohon + rumah jauh, kabut hanyut */}
          <mesh position={[0, 0.005, 9.5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[56, 7]} /><PhotoMat name="concrete" rx={14} ry={2} tint="#333B48" />
          </mesh>
          {Array.from({ length: 11 }, (_, i) => (
            <B key={`mk${i}`} p={[-20 + i * 4, 0.02, 9.5]} s={[1.9, 0.015, 0.16]} c="#D8DEE8" emissive="#B9CCEA" ei={0.35} />
          ))}
          {[-16, -10.5, 10.5, 16].map((x, i) => (
            <group key={`lp${i}`} position={[x, 0, 6.4]}>
              <Cyl p={[0, 2.4, 0]} rt={0.06} rb={0.08} h={4.8} c="#2A2E36" metal={0.5} />
              <Sph p={[0.5, 4.9, 0]} r={0.16} c="#FFE9A8" emissive="#FFC95E" ei={2.0} />
              <Glow p={[0.5, 4.9, 0]} s={2.6} opacity={0.55} />
            </group>
          ))}
          {[-19, -14, 13.5, 18.5, -8, 8.8].map((x, i) => (
            <group key={`tr${i}`} position={[x, 0, i % 2 ? 5.2 : -3.8]}>
              <Cyl p={[0, 1.9, 0]} rt={0.1} rb={0.17} h={3.8} c="#241C14" />
              <Sph p={[0, 4.6, 0]} r={1.7} c="#162E21" sc={[1, 1.3, 1]} />
            </group>
          ))}
          {[-15.5, 14.5].map((x, i) => (
            <group key={`hs${i}`} position={[x, 0, -4.6]}>
              <B p={[0, 1.5, 0]} s={[4.6, 3.0, 3.2]} c="#4A4238" />
              <B p={[0, 3.35, 0]} s={[5.2, 0.16, 3.8]} c="#5E3428" r={[0.14, 0, 0]} />
              <B p={[-1.1, 1.7, 1.62]} s={[0.85, 1.05, 0.04]} c="#2A1E0E" emissive="#FFB84D" ei={1.0} />
              <B p={[1.1, 1.7, 1.62]} s={[0.85, 1.05, 0.04]} c="#2A1E0E" emissive="#FFB84D" ei={0.75} />
            </group>
          ))}
          {/* sorot lampu bus menyapu aspal depan terminal */}
          <Glow p={[5.6, 0.7, 0.4]} s={5.2} sy={1.7} opacity={0.5} />
          <Glow p={[7.6, 0.35, 1.6]} s={6.5} sy={1.5} opacity={0.32} />
          <pointLight position={[4.6, 1.4, 1.2]} intensity={26} distance={13} color="#FFD9A0" />
          <FogSheet p={[Math.sin(t * 0.35) * 3, 0.8, 6.8]} w={30} h={2.4} opacity={0.17} color="#B9CBE2" />
          <FogSheet p={[Math.sin(t * 0.22 + 2) * 4, 1.6, -2.5]} w={34} h={3.4} opacity={0.15} color="#AFC4DE" />
        </>
      )}
      <FogSheet p={[Math.sin(t * 0.25) * 1.8, 1.1, -3.4]} w={20} h={3.2} opacity={0.13} color="#AFC4DE" />
      <FogSheet p={[Math.sin(t * 0.18 + 3) * 2.2, 0.55, 3.6]} w={16} h={2.0} opacity={0.1} color="#B9CBE2" />
    </>
  );
};

/* ============================================================
   DUNIA MANIFES — papan klip, jari menyusuri nama (S6),
   baris 13 kosong dilingkari (S24)
   ============================================================ */
type ManMode = "check" | "trace" | "again" | "row13";
const ManifestWorld: React.FC<{ t: number; u: number; mode: ManMode }> = ({ t, u, mode }) => {
  const tremor = mode === "again" ? Math.sin(t * 31) * 0.012 : Math.sin(t * 1.8) * 0.008;
  // baris nama pada bidang kertas (lokal papan): baris1 y≈0.50 … baris12 y≈-0.61, baris13 y≈-0.72
  const rowY = (i: number) => 0.5 - i * 0.101;
  const traceK = mode === "trace" ? ease(u) : mode === "again" ? loop(u * 2.2, 1) : 0;
  const fingerY = mode === "row13" ? rowY(12) + Math.sin(t * 5) * 0.012 : lerp(rowY(0), rowY(11), traceK);
  const showFinger = mode !== "check";
  return (
    <>
      <ambientLight intensity={0.55} color="#FFE0B0" />
      <pointLight position={[0.8, 3.0, 2.2]} intensity={22} distance={10} color="#FFC98A" />
      <B p={[0, 0.55, -1.3]} s={[4.4, 1.1, 0.9]} c="#1C222E" rough={0.8} />
      <B p={[0, 2.6, -1.9]} s={[4.6, 2.6, 0.1]} c="#0E1C30" emissive="#2A4468" ei={0.5} />
      <FogSheet p={[Math.sin(t * 0.3) * 0.7, 2.4, -1.7]} w={5.5} h={2.4} opacity={0.32} color="#B9CBE2" />
      <group position={[-1.45, 1.15, -0.55]} rotation={[-0.5, 0.3, Math.sin(t * 0.8) * 0.05]}>
        <mesh><torusGeometry args={[0.55, 0.055, 12, 36]} />
          <meshStandardMaterial color="#14161C" roughness={0.6} /></mesh>
      </group>
      <B p={[1.35, 1.05, -0.95]} s={[0.8, 0.4, 0.06]} c="#0A0E16" emissive="#3E7EB9" ei={0.7} r={[-0.35, -0.2, 0]} />
      <group position={[0.12 + tremor, 1.72, 0]} rotation={[-0.1, -0.06, 0.03 + tremor * 0.6]}>
        <mesh castShadow><boxGeometry args={[1.72, 2.3, 0.06]} /><PhotoMat name="wood" rx={2} ry={3} tint="#9A7A55" /></mesh>
        <mesh position={[0, -0.04, 0.045]}>
          <planeGeometry args={[1.52, 2.02]} />
          <meshStandardMaterial map={manifestTex()} roughness={0.9} />
        </mesh>
        <B p={[0, 1.12, 0.07]} s={[0.55, 0.16, 0.08]} c="#8B93A4" metal={0.7} rough={0.3} />
        <Cyl p={[0, 1.12, 0.12]} rt={0.07} rb={0.07} h={0.05} r={[Math.PI / 2, 0, 0]} c="#5A6270" metal={0.7} />
        {showFinger && (
          <>
            {/* sorot baris yang sedang dihitung */}
            <B p={[0, fingerY - 0.04, 0.055]} s={[1.34, 0.095, 0.012]} c="#FFE9A8" opacity={0.4} emissive="#FFD76A" ei={0.5} />
            {/* jari telunjuk menyusuri daftar */}
            <Seg a={[0.98, fingerY - 0.34, 0.3]} b={[0.52, fingerY - 0.03, 0.16]} r={0.052} c="#F2C29B" />
            <Sph p={[0.5, fingerY - 0.02, 0.15]} r={0.058} c="#F2C29B" sc={[1, 0.9, 0.8]} />
            <Sph p={[1.02, fingerY - 0.4, 0.32]} r={0.13} c="#F2C29B" sc={[1, 1.1, 0.8]} />
          </>
        )}
        {mode === "row13" && (
          <mesh position={[0.02, rowY(12) - 0.04, 0.07]} scale={[1 + Math.sin(t * 4.5) * 0.03, 1, 1]}>
            <torusGeometry args={[0.52, 0.022, 8, 40]} />
            <meshStandardMaterial color="#C62828" emissive="#8A1616" emissiveIntensity={0.7} roughness={0.6} />
          </mesh>
        )}
      </group>
      <Seg a={[-1.7, 0.55, 0.35]} b={[-0.72, 1.28, 0.16]} r={0.13} c="#1D3A66" />
      <Sph p={[-0.7, 1.32, 0.18]} r={0.145} c="#F2C29B" sc={[1, 1.15, 0.8]} />
      {!showFinger && (
        <>
          <Seg a={[1.75, 0.45, 0.3]} b={[0.92, 1.05, 0.14]} r={0.13} c="#1D3A66" />
          <Sph p={[0.9, 1.08, 0.16]} r={0.145} c="#F2C29B" sc={[1, 1.15, 0.8]} />
        </>
      )}
      <Seg a={[0.62, 0.78, 0.22]} b={[0.86, 1.18, 0.24]} r={0.028} c="#C62828" />
      <Sign p={[-1.15, 0.98, -0.82]} w={0.42} h={0.42} tex={seatLabelTex("13", true)} r={[-0.3, 0.15, 0]} emissive={0.5} />
      <GenPlaque p={[1.62, 2.35, -1.2]} s={0.42} r={[0, -0.25, 0]} />
      <Glow p={[0.4, 2.6, 0.8]} s={2.4} opacity={0.35} />
    </>
  );
};

/* ============================================================
   DUNIA SOPIR + SPION — setir KANAN, kaca depan jalan malam
   bergerak, pantulan spion (penumpang tegak + sosok kursi 13)
   mode: laugh S11 · count S15-16 · ghost S17 · push S18 ·
   turn S19 · tremor S25 · glance S26 · still S27 ·
   stare S28 · smile S29 (lampu berkedip + senyum)
   ============================================================ */
const MirrorGhostX: React.FC<{ smile?: number; headUp?: number; opacity?: number }> =
  ({ smile = 0, headUp = 0, opacity = 1 }) => (
    <group position={[-0.56, headUp * 0.045, 0.055]}>
      <Cyl p={[0, -0.1, 0]} rt={0.075} rb={0.13} h={0.24} seg={16} c="#D8D2C4" rough={1} opacity={opacity} />
      <Sph p={[0, 0.115 + headUp * 0.02, 0.01]} r={0.105} c="#E9E2D4" opacity={opacity} />
      <B p={[0, 0.1, -0.045]} s={[0.2, 0.34, 0.07]} c="#0C0C10" rough={1} opacity={opacity} />
      <B p={[-0.085 - headUp * 0.035, -headUp * 0.03, 0.055]} s={[0.055, 0.3, 0.04]} c="#0C0C10" opacity={opacity} />
      <B p={[0.085 + headUp * 0.035, -headUp * 0.03, 0.055]} s={[0.055, 0.3, 0.04]} c="#0C0C10" opacity={opacity} />
      <Sph p={[-0.037, 0.13 + headUp * 0.02, 0.105]} r={0.014 + headUp * 0.006} c="#0A0A0A" />
      <Sph p={[0.037, 0.13 + headUp * 0.02, 0.105]} r={0.014 + headUp * 0.006} c="#0A0A0A" />
      {smile > 0.03 && (
        <group scale={[smile, smile, 1]} position={[0, 0.072, 0.11]}>
          {[-0.052, -0.027, 0, 0.027, 0.052].map((x, i) => (
            <Sph key={i} p={[x, -Math.cos(x * 12) * 0.026 + 0.02, 0]} r={0.0115} c="#3A1414" />
          ))}
        </group>
      )}
      <Seg a={[-0.08, -0.02, 0.03]} b={[-0.12, -0.16, 0.07]} r={0.022} c="#D8D2C4" opacity={opacity} />
      <Seg a={[0.08, -0.02, 0.03]} b={[0.12, -0.16, 0.07]} r={0.022} c="#D8D2C4" opacity={opacity} />
    </group>
  );

type DriverMode = "laugh" | "count" | "ghost" | "push" | "turn" | "tremor" | "glance" | "still" | "stare" | "smile";
const DriverWorld: React.FC<{ t: number; u: number; mode: DriverMode }> = ({ t, u, mode }) => {
  const moving = mode !== "laugh";
  const speed = moving ? 6.2 : 0;
  const flick = mode === "smile"
    ? (Math.sin(t * 47) > 0.25 || Math.sin(t * 13.7) > 0.82 ? 0.25 : 1)
    : 1;
  const tremor = mode === "tremor" ? Math.sin(t * 39) * 0.016 : 0;
  const ghostIn = mode === "ghost" || mode === "push" || mode === "still" || mode === "stare" || mode === "smile";
  const ghostOp = mode === "glance" ? lerp(0.3, 0.85, u) : ghostIn ? 1 : 0;
  const headUp = mode === "stare" ? ease(u) : mode === "smile" ? 1 : 0;
  const smileK = mode === "smile" ? ease(clamp01(u * 1.6)) : 0;
  const dediFace: FansFace = mode === "laugh" ? "laugh"
    : mode === "count" ? "calm" : mode === "glance" ? "puzzled" : "shock";
  const dediHeadRy = mode === "turn" ? lerp(0.25, 1.85, ease(clamp01(u * 1.7)))
    : mode === "glance" ? lerp(0.1, 0.95, ease(u))
    : mode === "laugh" ? sw(t, 0, 0.16, 2.2)
    : 0.95;
  const dediRotY = Math.PI + (mode === "turn" ? lerp(0.3, 0.95, ease(clamp01(u * 1.7))) : 0.3);
  const countN = mode === "count" ? Math.floor(u * 12.99) : -1;
  return (
    <>
      <Sky k="k13f-sky3" top="#050A16" mid="#0E1E38" bot="#24344E" z={-34} />
      <Sph p={[6.5, 8.6, -27]} r={1.0} c="#E8EEF6" emissive="#C9D8EE" ei={0.9} />
      <ambientLight intensity={0.55} color="#AFC4DE" />
      <pointLight position={[-0.7, 2.7, 1.8]} intensity={15 * flick} distance={9} color="#FFC98A" />
      {/* jalan di depan: marka + pohon + tiang MELAJU lewat */}
      <mesh position={[0, -0.02, -13]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[7.4, 27]} /><PhotoMat name="concrete" rx={3} ry={14} tint="#46505E" />
      </mesh>
      <mesh position={[0, -0.05, -13]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[46, 30]} /><PhotoMat name="ground" rx={10} ry={8} tint="#1E2C20" />
      </mesh>
      {Array.from({ length: 12 }, (_, i) => {
        const z = -1.2 - loop(i * 2.3 - t * speed, 27.6);
        return <B key={i} p={[0, 0.015, z]} s={[0.17, 0.02, 1.25]} c="#F2E3AC" emissive="#E8D9A8" ei={0.55} />;
      })}
      {[-3.45, 3.45].map((x, i) => (
        <B key={i} p={[x, 0.015, -13]} s={[0.14, 0.02, 26]} c="#D8DEE8" emissive="#B9CCEA" ei={0.3} />
      ))}
      <Glow p={[-1.5, 0.35, -6.5]} s={5.2} sy={2.0} opacity={0.5} color="#FFD98A" />
      <Glow p={[1.5, 0.35, -6.5]} s={5.2} sy={2.0} opacity={0.5} color="#FFD98A" />
      <Glow p={[0, 0.8, -13]} s={9} sy={3.2} opacity={0.32} color="#FFE9B8" />
      <pointLight position={[0, 1.1, -4.5]} intensity={46} distance={17} color="#FFD98A" />
      {[-4.6, 4.6].map((x, side) => (
        <group key={side}>
          {Array.from({ length: 6 }, (_, j) => {
            const z = -2.5 - loop(j * 4.6 - t * speed + side * 2.1, 27.6);
            return (
              <group key={j} position={[x, 0, z]}>
                <Cyl p={[0, 1.9, 0]} rt={0.1} rb={0.17} h={3.8} c="#241C14" />
                <Sph p={[0, 4.7, 0]} r={1.65} c="#162E21" sc={[1, 1.3, 1]} />
                <Sph p={[side === 0 ? 0.8 : -0.8, 3.9, 0.3]} r={1.05} c="#1B3826" />
              </group>
            );
          })}
          {Array.from({ length: 5 }, (_, j) => {
            const z = -4 - loop(j * 5.4 - t * speed + side * 2.6, 27);
            return (
              <group key={`p${j}`} position={[x * 0.88, 0, z]}>
                <Cyl p={[0, 2.6, 0]} rt={0.07} rb={0.09} h={5.2} c="#2E2A24" />
                <B p={[0, 5.0, 0]} s={[1.15, 0.09, 0.09]} c="#2E2A24" />
                <Sph p={[0, 4.72, 0]} r={0.13} c="#FFE9A8" emissive="#FFC95E" ei={1.8} />
                <Glow p={[0, 4.72, 0]} s={1.9} opacity={0.5} />
              </group>
            );
          })}
        </group>
      ))}
      <group position={[2.35, 0, -2.5 - loop(6 - t * speed, 26)]} rotation={[0, 0.22, 0]}>
        <Cyl p={[0, 1.3, 0]} rt={0.055} rb={0.055} h={2.6} c="#4A5058" metal={0.6} />
        <B p={[0, 2.85, 0]} s={[1.95, 0.8, 0.06]} c="#3A434F" metal={0.4} rough={0.5} />
        <Sign p={[0, 2.85, 0.045]} w={1.84} h={0.7}
          tex={signTex("k13-rambu3", "MANADO →", "142 KM", "#0E4D2E")} emissive={0.55} />
      </group>
      <FogSheet p={[Math.sin(t * 0.3) * 1.4, 1.7, -11]} w={17} h={4.6} opacity={0.26} color="#B9CBE2" />
      <FogSheet p={[Math.sin(t * 0.22 + 2) * 1.8, 2.4, -18]} w={26} h={6.5} opacity={0.34} color="#A9BED8" />
      {/* bingkai kaca depan */}
      <B p={[-1.72, 2.02, -0.85]} s={[0.16, 2.3, 0.16]} c="#24497E" r={[0, 0, 0.07]} />
      <B p={[1.72, 2.02, -0.85]} s={[0.16, 2.3, 0.16]} c="#24497E" r={[0, 0, -0.07]} />
      <B p={[0, 2.02, -0.88]} s={[0.07, 2.15, 0.07]} c="#1C2E4A" />
      <B p={[0, 3.12, -0.55]} s={[3.6, 0.3, 0.9]} c="#24497E" rough={0.7} />
      <B p={[0, 2.94, -0.86]} s={[3.5, 0.09, 0.09]} c="#141A24" />
      <B p={[-0.87, 2.02, -0.87]} s={[1.62, 1.85, 0.015]} c="#BFD4EE" opacity={0.07} rough={0.1} />
      <B p={[0.87, 2.02, -0.87]} s={[1.62, 1.85, 0.015]} c="#BFD4EE" opacity={0.07} rough={0.1} />
      <Seg a={[-1.35, 1.18, -0.9]} b={[-0.75, 1.78, -0.9]} r={0.025} c="#0D1016" />
      <Seg a={[1.35, 1.18, -0.9]} b={[0.75, 1.78, -0.9]} r={0.025} c="#0D1016" />
      {/* dasbor */}
      <B p={[0, 0.86, -0.55]} s={[3.45, 0.42, 0.95]} c="#1C222E" rough={0.7} />
      <B p={[0, 1.09, -0.62]} s={[3.45, 0.06, 0.8]} c="#2A3242" rough={0.6} />
      <B p={[0.85, 1.02, -0.3]} s={[0.8, 0.3, 0.06]} c="#0A0E16" emissive="#3E7EB9" ei={mode === "laugh" ? lerp(0.1, 0.85, ease(u)) : 0.4} r={[-0.35, 0, 0]} />
      <B p={[-0.75, 1.0, -0.35]} s={[0.55, 0.26, 0.05]} c="#0A0E16" emissive="#FFC95E" ei={0.35 * flick} r={[-0.35, 0, 0]} />
      <B p={[0, 0.38, -0.42]} s={[3.45, 0.78, 0.55]} c="#161C28" rough={0.8} />
      {/* setir kanan + tangan gemetar S25 */}
      <group position={[0.85 + tremor, 1.32 + tremor * 0.6, 0.02]} rotation={[-0.5, 0, Math.sin(t * 0.7) * 0.05 + tremor * 2]}>
        <mesh castShadow><torusGeometry args={[0.42, 0.045, 12, 36]} />
          <meshStandardMaterial color="#14161C" roughness={0.6} /></mesh>
        <B p={[0, 0, 0]} s={[0.8, 0.07, 0.05]} c="#2A2E36" />
        <Cyl p={[0, 0, 0]} rt={0.11} rb={0.11} h={0.09} r={[Math.PI / 2, 0, 0]} c="#3A3F48" metal={0.5} />
        {mode === "tremor" && (
          <>
            <Sph p={[-0.4, 0.1, 0.05]} r={0.105} c="#F2C29B" sc={[1, 1.1, 0.8]} />
            <Sph p={[0.4, 0.1, 0.05]} r={0.105} c="#F2C29B" sc={[1, 1.1, 0.8]} />
            <FogSheet p={[0, 0.55, 0.25]} w={0.8} h={0.45} opacity={0.22} color="#DCE8F4" />
          </>
        )}
      </group>
      <Seg a={[0.85, 1.28, 0.02]} b={[0.85, 1.05, -0.35]} r={0.05} c="#2A2E36" />
      <B p={[0, 3.22, 1.9]} s={[3.6, 0.14, 2.6]} c="#7E8898" rough={0.85} />
      <B p={[0.3, 3.13, 1.7]} s={[0.45, 0.05, 0.7]} c="#FFE9A8" emissive="#FFD76A" ei={1.2 * flick} />
      <mesh position={[0, 0.005, 1.9]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[3.7, 4.6]} /><PhotoMat name="concrete" rx={3} ry={4} tint="#333B48" />
      </mesh>
      <DriverSeat p={[0.85, 0, 0.72]} />
      <Fig p={[0.85 + tremor * 0.5, 0.42, 0.72]} face={dediFace} gear={{ kind: "cap", color: "#14161C" }}
        shirt="#1D3A66" lowerColor="#2A2E36" body="C" seated rotY={dediRotY}
        headRy={dediHeadRy} headRx={mode === "laugh" ? -0.14 + Math.sin(t * 7) * 0.07 : -0.1}
        armR={mode === "laugh" ? -0.85 : -1.05} armL={-1.05} armRz={0.38} armLz={-0.38} s={1.02}
        bobY={mode === "laugh" ? Math.abs(Math.sin(t * 7)) * 0.025 : Math.sin(t * 27) * 0.006} />
      <Seg a={[0.28, 0.62, 0.36]} b={[0.24, 1.02, 0.24]} r={0.03} c="#2A2E36" />
      <Sph p={[0.24, 1.05, 0.23]} r={0.06} c="#14161C" />
      {/* jendela samping sopir tembus + pohon lewat */}
      <group position={[1.78, 2.05, 0.3]}>
        <B p={[0, 0.56, 0]} s={[0.09, 0.1, 1.85]} c="#141A24" rough={0.6} />
        <B p={[0, -0.56, 0]} s={[0.09, 0.1, 1.85]} c="#141A24" rough={0.6} />
        <B p={[0, 0, -0.9]} s={[0.09, 1.2, 0.1]} c="#141A24" rough={0.6} />
        <B p={[0, 0, 0.9]} s={[0.09, 1.2, 0.1]} c="#141A24" rough={0.6} />
        <B p={[0, 0, 0.05]} s={[0.05, 1.05, 0.06]} c="#141A24" />
        <B p={[-0.01, 0, 0]} s={[0.02, 1.05, 1.75]} c="#BFD4EE" opacity={0.08} rough={0.1} />
      </group>
      {[0, 1, 2].map((j) => {
        const z = -10.6 + loop(j * 4.4 + t * speed, 13.2);
        return (
          <group key={j} position={[4.1, 0, z]}>
            <Cyl p={[0, 1.9, 0]} rt={0.1} rb={0.17} h={3.8} c="#241C14" />
            <Sph p={[0, 4.6, 0]} r={1.6} c="#162E21" sc={[1, 1.3, 1]} />
          </group>
        );
      })}
      <B p={[-1.8, 1.55, 0.55]} s={[0.1, 3.1, 2.6]} c="#24497E" rough={0.8} />
      <B p={[-1.74, 2.05, 0.35]} s={[0.04, 0.95, 1.55]} c="#16263E" emissive="#35507E" ei={0.4} rough={0.25} />
      {/* ===== spion tengah: pantulan kabin belakang ===== */}
      <group position={[-0.3, 2.54, -0.72]} rotation={[0.05, 0.1, 0]} scale={0.84}>
        <Seg a={[0, 0.34, -0.04]} b={[0, 0.62, -0.14]} r={0.035} c="#14161C" />
        <Sph p={[0, 0.34, -0.04]} r={0.06} c="#2A2E36" />
        <B p={[0, 0, -0.045]} s={[1.62, 0.7, 0.09]} c="#0E1118" rough={0.45} />
        <B p={[0, 0.325, 0.01]} s={[1.62, 0.07, 0.05]} c="#2E3542" metal={0.4} rough={0.4} />
        <B p={[0, -0.325, 0.01]} s={[1.62, 0.07, 0.05]} c="#2E3542" metal={0.4} rough={0.4} />
        <B p={[-0.775, 0, 0.01]} s={[0.07, 0.7, 0.05]} c="#2E3542" metal={0.4} rough={0.4} />
        <B p={[0.775, 0, 0.01]} s={[0.07, 0.7, 0.05]} c="#2E3542" metal={0.4} rough={0.4} />
        <B p={[0, 0, 0.005]} s={[1.48, 0.56, 0.02]} c="#1B2E4A" emissive="#33527E" ei={0.5 * flick} rough={0.15} />
        <B p={[0, 0.17, 0.02]} s={[1.3, 0.2, 0.015]} c="#0E1E38" emissive="#4A6E9E" ei={0.55} />
        <B p={[-0.35, 0.26, 0.025]} s={[0.3, 0.045, 0.015]} c="#FFE9A8" emissive="#FFD76A" ei={1.6 * flick} />
        {/* baris belakang pantulan: HANYA kursi 13 (kiri), kanan bagasi */}
        <group position={[0, -0.06, 0.035]}>
          <MirrorSeat x={-0.56} hot />
          <B p={[0.28, -0.16, 0]} s={[0.62, 0.3, 0.05]} c="#4A3A2A" rough={0.95} />
          <B p={[0.62, -0.05, 0]} s={[0.4, 0.24, 0.05]} c="#5E4A34" rough={0.95} />
        </group>
        {/* penumpang lain tegak/bernapas di pantulan */}
        {/* penumpang kursi 9-12 di baris depan pantulan (lebih rendah) */}
        <group position={[0, -0.10 + Math.sin(t * 1.5 + 1) * 0.006, 0.03]} scale={0.92}>
          <MirrorPassenger x={-0.61} skin="#A87E5E" shirt="#44557E" hair="#14100C" tilt={sw(t, 3, 0.05, 0.62)} />
        </group>
        <group position={[0, -0.10 + Math.sin(t * 1.5) * 0.006, 0.03]} scale={0.92}>
          <MirrorPassenger x={-0.21} skin="#C89B78" shirt="#5E4A3A" hair="#1E1A16" tilt={sw(t, 0, 0.05, 0.7)} />
        </group>
        <group position={[0, -0.10 + Math.sin(t * 1.5 + 2) * 0.006, 0.03]} scale={0.92}>
          <MirrorPassenger x={0.21} skin="#B98A66" shirt="#3E5648" hair="#24344E" cap tilt={sw(t, 1, 0.05, 0.6)} />
        </group>
        <group position={[0, -0.10 + Math.sin(t * 1.5 + 4) * 0.006, 0.03]} scale={0.92}>
          <MirrorPassenger x={0.61} skin="#D2A884" shirt="#6E4456" hair="#2A1E16" bun tilt={sw(t, 2, 0.05, 0.65)} />
        </group>
        {mode === "push" && (
          /* sorotan tepat di belakang sosok kursi 13 (S18 saja) */
          <Glow p={[-0.56, 0.02, 0.045]} s={0.62} sy={0.78} opacity={0.55} color="#FFE9C8" />
        )}
        {ghostOp > 0 && <MirrorGhostX smile={smileK} headUp={headUp} opacity={ghostOp} />}
        <group position={[0, -0.16, 0.095]}>
          <MirrorSeat x={-0.56} headrest={false} /><MirrorSeat x={-0.19} headrest={false} />
          <MirrorSeat x={0.19} headrest={false} /><MirrorSeat x={0.56} headrest={false} />
        </group>
        <Sign p={[-0.56, 0.235, 0.04]} w={0.13} h={0.13} tex={seatLabelTex("13", true)} emissive={0.8} />
        {countN >= 0 && (
          /* titik hitung menyusuri 12 posisi kepala di spion */
          <group>
            {Array.from({ length: 12 }, (_, i) => {
              const col = i % 4, row = Math.floor(i / 4);
              const x = -0.56 + col * 0.373, y = 0.16 - row * 0.17;
              const on = i <= countN;
              return <Sph key={i} p={[x, y, 0.13]} r={i === countN ? 0.032 : 0.02}
                c={on ? "#FFD76A" : "#4A5A72"} emissive={on ? "#FFC95E" : "#000000"} ei={on ? 1.6 : 0} opacity={on ? 1 : 0.55} />;
            })}
          </group>
        )}
        <B p={[-0.42, 0.05, 0.09]} s={[0.16, 0.62, 0.01]} c="#DCEAF8" opacity={0.13} r={[0, 0, 0.5]} />
      </group>
      <GenPlaque p={[-1.68, 1.75, 0.95]} s={0.36} r={[0, Math.PI / 2, 0]} />
    </>
  );
};

/* ============================================================
   DUNIA JALAN MALAM BERKABUT (S13) — bus melaju, marka lewat
   ============================================================ */
const RoadWorld: React.FC<{ t: number; u: number }> = ({ t, u }) => {
  // PARALLAX BENAR (vonis Falken 12 Des 13:02-13:03): bus melaju
  // LURUS ke depan searah jalan (hadap -z, lajur kiri x=-1,9),
  // roda berputar; dunia tepi jalan (marka, pohon, rambu, tiang,
  // plakat) DIAM di tempatnya / bergerak mundur relatif (+z)
  // melewati bus — tidak menempel mengikuti bus.
  const busZ = lerp(1.8, -6.8, ease(u));
  const travel = 1.8 - busZ;
  const worldSpeed = 3.4;
  return (
    <>
      <Sky k="k13f-sky4" top="#040814" mid="#0C1C36" bot="#22344E" z={-38} />
      <Sph p={[-7.5, 9.5, -26]} r={1.15} c="#E8EEF6" emissive="#C9D8EE" ei={0.9} />
      <Glow p={[-7.5, 9.5, -25]} s={6} opacity={0.35} color="#BFD4EE" />
      <Mountains dark /><Clouds dark seed={11} />
      <ambientLight intensity={0.5} color="#8FA8CC" />
      <directionalLight position={[-7, 11, 5]} intensity={0.65} color="#B9CCEA" castShadow
        shadow-mapSize={[1024, 1024]} shadow-camera-left={-13} shadow-camera-right={13} shadow-camera-top={13} shadow-camera-bottom={-6} />
      <mesh position={[0, -0.01, -4]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[7.6, 44]} /><PhotoMat name="concrete" rx={3} ry={16} tint="#39424F" />
      </mesh>
      <mesh position={[0, -0.03, -4]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[44, 44]} /><PhotoMat name="ground" rx={10} ry={10} tint="#22301F" />
      </mesh>
      {/* garis tepi jalan diam */}
      {[-3.55, 3.55].map((x, i) => (
        <B key={`edge${i}`} p={[x, 0.012, -4]} s={[0.14, 0.015, 40]} c="#C9D4E2" emissive="#8FA8CC" ei={0.22} />
      ))}
      {/* marka tengah bergerak mundur relatif terhadap bus */}
      {Array.from({ length: 14 }, (_, i) => {
        const z = -22 + loop(i * 2.4 + t * worldSpeed, 33.6);
        return <B key={i} p={[0, 0.012, z]} s={[0.16, 0.015, 1.2]} c="#E8D9A8" emissive="#E8D9A8" ei={0.25} />;
      })}
      {/* pohon + tiang lampu tepi jalan: tertinggal ke belakang */}
      {[-6.6, 6.9].map((x, side) => (
        <group key={side}>
          {Array.from({ length: 7 }, (_, j) => {
            const z = -30 + loop(j * 5.2 + t * worldSpeed + side * 2.4, 36.4);
            return (
              <group key={j} position={[x, 0, z]}>
                <Cyl p={[0, 1.9, 0]} rt={0.11} rb={0.18} h={3.8} c="#241C14" />
                <Sph p={[0, 4.4, 0]} r={1.35} c="#13261D" sc={[1, 1.3, 1]} />
                <Sph p={[0.8, 3.7, 0.3]} r={0.9} c="#18301F" />
              </group>
            );
          })}
          {Array.from({ length: 5 }, (_, j) => {
            const z = -22 + loop(j * 7.3 + t * worldSpeed + side * 3.1 + 1.8, 36.5);
            return (
              <group key={`lp${j}`} position={[x * 0.82, 0, z]}>
                <Cyl p={[0, 2.4, 0]} rt={0.06} rb={0.08} h={4.8} c="#2A2E36" metal={0.5} />
                <Sph p={[side === 0 ? 0.7 : -0.7, 4.85, 0]} r={0.16} c="#FFE9A8" emissive="#FFC95E" ei={2.0} />
                <Glow p={[side === 0 ? 0.7 : -0.7, 4.85, 0]} s={2.4} opacity={0.5} />
              </group>
            );
          })}
        </group>
      ))}
      {/* rumah jauh diam di kiri jalan */}
      {[[-10.5, -13], [-11.5, -3], [10.8, -9]].map(([x, z], i) => (
        <group key={`hs${i}`} position={[x, 0, z]}>
          <B p={[0, 1.5, 0]} s={[4.6, 3.0, 3.2]} c="#4A4238" />
          <B p={[0, 3.35, 0]} s={[5.2, 0.16, 3.8]} c="#5E3428" r={[0.14, 0, 0]} />
          <B p={[-1.1, 1.7, 1.62]} s={[0.85, 1.05, 0.04]} c="#2A1E0E" emissive="#FFB84D" ei={0.9} />
          <B p={[1.1, 1.7, 1.62]} s={[0.85, 1.05, 0.04]} c="#2A1E0E" emissive="#FFB84D" ei={0.65} />
        </group>
      ))}
      {/* bus lurus searah jalan, roda berputar */}
      <group position={[-1.9, Math.abs(Math.sin(t * 10)) * 0.02, busZ]} rotation={[0, Math.PI / 2, 0]}>
        <BusSide p={[0, 0, 0]} wheelSpin={-travel / 0.55} />
      </group>
      <Glow p={[-1.9, 0.9, busZ - 5.4]} s={4.4} opacity={0.6} />
      <pointLight position={[-1.9, 1.0, busZ - 5.2]} intensity={40} distance={16} color="#FFD98A" />
      <FogSheet p={[Math.sin(t * 0.35) * 1.6, 1.5, -11]} w={20} h={4.6} opacity={0.32} color="#B9CBE2" />
      <FogSheet p={[-2 + Math.sin(t * 0.45 + 2) * 1.4, 1.05, -7]} w={13} h={3.0} opacity={0.26} color="#C7D6EA" />
      <FogSheet p={[1 + Math.sin(t * 0.28 + 4) * 1.8, 2.4, -16]} w={26} h={6.5} opacity={0.38} color="#A9BED8" />
      {/* rambu DIAM di tepi kanan jalan — bus melewatinya */}
      <group position={[4.0, 0, -3.2]} rotation={[0, -0.14, 0]}>
        <Cyl p={[0, 1.35, 0]} rt={0.06} rb={0.06} h={2.7} c="#4A5058" metal={0.6} />
        <B p={[0, 2.92, 0]} s={[1.72, 0.74, 0.06]} c="#3A434F" metal={0.4} rough={0.5} />
        <Sign p={[0, 2.92, 0.045]} w={1.62} h={0.64} tex={signTex("k13-rambu2", "MANADO \u2192", "\u2190 GORONTALO", "#0E4D2E")} emissive={0.45} />
      </group>
      <GenPlaque p={[-4.7, 1.15, 1.8]} s={0.55} r={[0, 0.4, 0]} />
      <Cyl p={[-4.7, 0.45, 1.72]} rt={0.05} rb={0.05} h={0.95} c="#4A3A28" />
    </>
  );
};

/* ============================================================
   30 BIDIKAN — satu per kalimat, kamera selalu bergerak
   ============================================================ */
type Shot = {
  world: (t: number, u: number) => React.ReactNode;
  camA: V3; camB: V3; lookA: V3; lookB: V3; fov: number; mid?: V3;
};
const SHOTS: Shot[] = [
  // ---- B1 (S1–8) ----
  // S1 interior dari belakang, kepala berbaris, dolly maju
  { world: (t, u) => <CabinWorld t={t} u={u} mode="rear" />, camA: [0.35, 2.22, 7.9], camB: [-0.35, 2.05, 6.7], lookA: [0, 1.38, -2], lookB: [-0.1, 1.3, -2], fov: 56 },
  // S2 push-in kursi 13, sosok samar muncul
  { world: (t, u) => <CabinWorld t={t} u={u} mode="ghost" />, camA: [-0.15, 2.58, 5.4], camB: [-0.42, 2.38, 0.3], lookA: [-0.8, 1.3, -2.6], lookB: [-0.92, 1.42, -2.62], fov: 54 },
  // S3 terminal malam, Dedi berjalan di samping bus, orbit
  { world: (t, u) => <TerminalWorld t={t} u={u} mode="intro" />, camA: [6.4, 2.95, 9.4], camB: [2.6, 2.55, 9.8], lookA: [0.9, 1.82, -0.7], lookB: [0.7, 1.8, -0.8], fov: 52 },
  // S4 DRONE sinematik: kamera udara menyapu mengorbit bus malam di
  // terminal berkabut (papan rute terlihat di awal sapuan), turun mendekat
  { world: (t, u) => <TerminalWorld t={t} u={u} mode="drone" />, camA: [-9.5, 6.8, 11.5], camB: [8.6, 3.9, 10.8], lookA: [-0.8, 1.7, 0], lookB: [0.8, 1.6, -0.4], fov: 55, mid: [-0.5, 8.2, 14.5] },
  // S5 close-up manifes di dasbor, push-in
  { world: (t, u) => <ManifestWorld t={t} u={u} mode="check" />, camA: [0.85, 2.1, 5.6], camB: [0.3, 1.88, 3.7], lookA: [0.1, 1.62, -0.2], lookB: [0.1, 1.66, 0], fov: 50 },
  // S6 jari menyusuri daftar nama, kamera mengikuti turun
  { world: (t, u) => <ManifestWorld t={t} u={u} mode="trace" />, camA: [-1.05, 2.42, 3.55], camB: [0.95, 1.42, 3.25], lookA: [0.15, 2.05, 0], lookB: [0.2, 1.08, 0], fov: 50 },
  // S7 kursi 13 kosong, dolly lorong kabin
  { world: (t, u) => <CabinWorld t={t} u={u} mode="empty" />, camA: [-0.1, 2.6, 5.6], camB: [-0.4, 2.4, 0.5], lookA: [-0.78, 1.3, -2.6], lookB: [-0.9, 1.42, -2.62], fov: 54 },
  // S8 zoom label 13 sampai memenuhi bingkai terbaca
  { world: (t, u) => <CabinWorld t={t} u={u} mode="empty" />, camA: [-0.15, 2.55, 0.9], camB: [-0.35, 2.38, -1.15], lookA: [-0.95, 1.78, -2.75], lookB: [-1.0, 1.82, -2.76], fov: 50 },
  // ---- B2 (S9–15) ----
  // S9 Pak Udin menutup pintu bus
  { world: (t, u) => <TerminalWorld t={t} u={u} mode="door" />, camA: [6.4, 2.3, 7.6], camB: [4.6, 2.0, 5.4], lookA: [3.1, 1.6, 0.6], lookB: [3.2, 1.55, 0.7], fov: 52 },
  // S10 wajah Pak Udin menghindar
  { world: (t, u) => <TerminalWorld t={t} u={u} mode="udin" />, camA: [2.1, 2.15, 6.4], camB: [2.75, 2.0, 5.0], lookA: [3.55, 1.85, 2.3], lookB: [3.6, 1.8, 2.3], fov: 50 },
  // S11 Dedi tertawa, menyalakan mesin — kamera depan-kiri sopir
  // supaya wajah tertawa terlihat (bukan punggung kepala)
  { world: (t, u) => <DriverWorld t={t} u={u} mode="laugh" />, camA: [-2.35, 2.15, -2.5], camB: [-1.75, 2.0, -1.85], lookA: [0.75, 1.72, 0.55], lookB: [0.82, 1.68, 0.6], fov: 52 },
  // S12 bus keluar terminal, tracking mengikuti
  { world: (t, u) => <TerminalWorld t={t} u={u} mode="exit" />, camA: [-3.4, 3.1, 13.5], camB: [3.8, 2.9, 12.8], lookA: [-0.4, 1.9, -1], lookB: [4.6, 1.9, -1], fov: 52 },
  // S13 jalan malam berkabut, crane turun
  { world: (t, u) => <RoadWorld t={t} u={u} />, camA: [4.7, 5.0, 12.2], camB: [3.9, 3.1, 11.2], lookA: [0.1, 1.8, -2.5], lookB: [-0.2, 1.85, -4.2], fov: 57 },
  // S14 penumpang tidur satu per satu
  { world: (t, u) => <CabinWorld t={t} u={u} mode="sleep" />, camA: [-0.4, 2.5, 5.9], camB: [0.45, 2.25, 4.2], lookA: [0, 1.2, -2.4], lookB: [0.1, 1.15, -2.6], fov: 56 },
  // S15 menghitung lewat spion
  { world: (t, u) => <DriverWorld t={t} u={u} mode="count" />, camA: [-2.25, 2.28, 5.3], camB: [-1.55, 2.35, 4.1], lookA: [0.35, 1.95, -0.8], lookB: [0.1, 2.2, -0.75], fov: 52 },
  // ---- B3 (S16–23) ----
  // S16 hitungan menyusuri kepala di spion
  { world: (t, u) => <DriverWorld t={t} u={u} mode="count" />, camA: [-1.35, 2.42, 3.4], camB: [-0.95, 2.5, 2.35], lookA: [-0.25, 2.48, -0.72], lookB: [-0.28, 2.52, -0.72], fov: 50 },
  // S17 sosok di kursi 13 via spion
  { world: (t, u) => <DriverWorld t={t} u={u} mode="ghost" />, camA: [-1.5, 2.4, 3.8], camB: [-1.05, 2.48, 2.7], lookA: [-0.2, 2.45, -0.72], lookB: [-0.22, 2.5, -0.72], fov: 50 },
  // S18 push-in spion: rambut panjang, gaun putih — kamera + sorotan
  // tepat ke sosok di kursi 13 (kiri spion), bukan tengah frame
  // (vonis Falken 12 Des 13:43; hanya segmen ini yang diubah)
  { world: (t, u) => <DriverWorld t={t} u={u} mode="push" />, camA: [-1.3, 2.58, 2.55], camB: [-1.05, 2.62, 1.6], lookA: [-0.74, 2.6, -0.72], lookB: [-0.76, 2.62, -0.72], fov: 48 },
  // S19 Dedi menoleh cepat, kamera ikut menyapu
  { world: (t, u) => <DriverWorld t={t} u={u} mode="turn" />, camA: [-2.4, 2.25, 5.2], camB: [-0.6, 2.15, 4.6], lookA: [0.8, 1.75, 0.2], lookB: [0.55, 1.6, -0.6], fov: 54, mid: [-1.9, 2.35, 5.6] },
  // S20 kursi 13 kosong
  { world: (t, u) => <CabinWorld t={t} u={u} mode="empty" />, camA: [-0.12, 2.56, 5.2], camB: [-0.36, 2.4, 1.8], lookA: [-0.8, 1.32, -2.6], lookB: [-0.9, 1.42, -2.62], fov: 54 },
  // S21 sandaran masih bergerak pelan
  { world: (t, u) => <CabinWorld t={t} u={u} mode="sway" />, camA: [-0.25, 2.45, 1.4], camB: [-0.4, 2.2, -0.7], lookA: [-0.9, 1.35, -2.72], lookB: [-0.95, 1.38, -2.74], fov: 50 },
  // S22 bekas duduk, uap tipis
  { world: (t, u) => <CabinWorld t={t} u={u} mode="steam" />, camA: [-0.25, 2.4, 1.0], camB: [-0.42, 2.15, -0.9], lookA: [-0.98, 1.02, -2.6], lookB: [-1.0, 0.96, -2.6], fov: 50 },
  // S23 manifes di tangan Dedi, hitung lagi
  { world: (t, u) => <ManifestWorld t={t} u={u} mode="again" />, camA: [1.15, 2.2, 4.6], camB: [0.55, 1.95, 3.5], lookA: [0.1, 1.65, 0], lookB: [0.12, 1.6, 0], fov: 50 },
  // ---- B4 (S24–30) ----
  // S24 baris 13 kosong dilingkari
  { world: (t, u) => <ManifestWorld t={t} u={u} mode="row13" />, camA: [0.35, 1.7, 3.6], camB: [0.18, 1.25, 2.45], lookA: [0.12, 1.35, 0], lookB: [0.14, 0.98, 0], fov: 48 },
  // S25 tangan di setir gemetar
  { world: (t, u) => <DriverWorld t={t} u={u} mode="tremor" />, camA: [-0.7, 1.95, 3.6], camB: [-0.15, 1.8, 2.7], lookA: [0.85, 1.4, 0], lookB: [0.85, 1.38, 0.02], fov: 50 },
  // S26 mata Dedi melirik spion lagi
  { world: (t, u) => <DriverWorld t={t} u={u} mode="glance" />, camA: [-1.9, 2.2, 4.5], camB: [-1.35, 2.3, 3.5], lookA: [0.75, 1.95, 0.3], lookB: [0.3, 2.25, -0.4], fov: 50 },
  // S27 dia masih di sana di spion
  { world: (t, u) => <DriverWorld t={t} u={u} mode="still" />, camA: [-1.25, 2.45, 3.1], camB: [-0.9, 2.52, 2.15], lookA: [-0.2, 2.5, -0.72], lookB: [-0.18, 2.53, -0.72], fov: 50 },
  // S28 wajah sosok terangkat menatap
  { world: (t, u) => <DriverWorld t={t} u={u} mode="stare" />, camA: [-0.85, 2.52, 1.9], camB: [-0.6, 2.56, 1.25], lookA: [-0.13, 2.56, -0.72], lookB: [-0.11, 2.58, -0.72], fov: 48 },
  // S29 dia tersenyum, lampu kabin berkedip
  { world: (t, u) => <DriverWorld t={t} u={u} mode="smile" />, camA: [-0.72, 2.54, 1.55], camB: [-0.55, 2.57, 1.05], lookA: [-0.12, 2.57, -0.72], lookB: [-0.1, 2.58, -0.72], fov: 48 },
  // S30 gelap, label 13 terakhir terlihat (+ BERSAMBUNG/CTA)
  { world: (t, u) => <CabinWorld t={t} u={u} mode="dark" />, camA: [-0.15, 2.55, 0.8], camB: [-0.35, 2.38, -1.1], lookA: [-0.95, 1.78, -2.75], lookB: [-1.0, 1.82, -2.76], fov: 50 },
];

/* ---------- transisi bervariasi antar-kalimat ---------- */
const TRANS = ["fog", "black", "swipe", "vignette", "blur", "black", "fog", "swipe"] as const;
const TransitionOverlay: React.FC<{ t: number; cuts: number[] }> = ({ t, cuts }) => {
  let el: React.ReactNode = null;
  cuts.forEach((cut, i) => {
    const dt = t - cut;
    if (Math.abs(dt) > 0.24) return;
    const env = 1 - Math.abs(dt) / 0.24;
    const kind = TRANS[i % TRANS.length];
    if (kind === "fog") el = <AbsoluteFill style={{ background: "radial-gradient(ellipse 90% 70% at 50% 50%, rgba(185,203,226,0.95), rgba(120,140,170,0.88))", opacity: env * 0.92 }} />;
    else if (kind === "black") el = <AbsoluteFill style={{ backgroundColor: "#04060C", opacity: env * 0.96 }} />;
    else if (kind === "swipe") el = <AbsoluteFill style={{ background: `linear-gradient(100deg, transparent ${-30 + (dt + 0.24) / 0.48 * 130}%, rgba(6,10,20,0.94) ${-5 + (dt + 0.24) / 0.48 * 130}%, transparent ${25 + (dt + 0.24) / 0.48 * 130}%)` }} />;
    else if (kind === "vignette") el = <AbsoluteFill style={{ background: `radial-gradient(ellipse 60% 45% at 50% 46%, transparent 30%, rgba(2,4,10,${0.94 * env}) 100%)` }} />;
    else el = <AbsoluteFill style={{ background: "radial-gradient(ellipse 80% 60% at 50% 48%, rgba(200,215,235,0.5), rgba(10,16,30,0.78))", opacity: env, backdropFilter: `blur(${env * 7}px)` }} />;
  });
  return <>{el}</>;
};

/* ---------- penutup S30: BERSAMBUNG... + CTA pill pakem ---------- */
const EndOverlay: React.FC<{ t: number; s30: number }> = ({ t, s30 }) => {
  const local = t - s30;
  const darkK = clamp01((local - 0.7) / 1.6);
  const textK = clamp01((local - 1.7) / 0.8);
  const ctaU = clamp01((local - 2.55) / 0.85);
  const ctaX = lerp(-760, 0, 1 - Math.pow(1 - ctaU, 3));
  const pulse = 1 + 0.2 * Math.max(0, Math.sin((local - 2.55) * 5.2));
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <AbsoluteFill style={{ backgroundColor: "#02040A", opacity: darkK * 0.62 }} />
      {textK > 0 && (
        <div style={{
          position: "absolute", left: 0, right: 0, top: 690, textAlign: "center",
          fontFamily: "sans-serif", fontWeight: 900, fontSize: 94, letterSpacing: 2,
          color: "#F5E9C8", textShadow: "0 6px 34px rgba(0,0,0,0.95), 0 0 60px rgba(200,40,40,0.45)",
          opacity: textK, transform: `scale(${lerp(0.92, 1, ease(textK))})`,
        }}>
          BERSAMBUNG...
        </div>
      )}
      {ctaU > 0 && (
        <div style={{
          position: "absolute", left: "50%", bottom: 185,
          transform: `translateX(calc(-50% + ${ctaX}px))`, width: 660, height: 76,
        }}>
          <Img src={staticFile("cta-bar.png")} style={{ width: 660, height: 76 }} />
          <Img src={staticFile("cta-thumb.png")} style={{
            position: "absolute", left: 222, top: -14, width: 74, height: 82,
            transform: `scale(${pulse}) rotate(-8deg)`, transformOrigin: "50% 85%",
          }} />
        </div>
      )}
    </AbsoluteFill>
  );
};

/* ---------- komposisi rentang kalimat (film utuh / per bagian) ---------- */
const KursiRange: React.FC<{ from: number; to: number }> = ({ from, to }) => {
  const frame = useCurrentFrame();
  const offset = SENT_STARTS[from];
  const t = frame / 30;
  const tg = t + offset;
  let idx = to - 1;
  for (let i = from; i < to; i++) {
    if (tg < sentEnd(i)) { idx = i; break; }
  }
  const sStart = SENT_STARTS[idx];
  // adegan 30 memanjang sampai akhir film (ekor BERSAMBUNG/CTA)
  const sEnd = idx === 29 ? FILM_FRAMES / 30 : sentEnd(idx);
  const u = clamp01((tg - sStart) / (sEnd - sStart));
  const shot = SHOTS[idx];
  const def: ShotDef = {
    start: 0, end: 1, posA: shot.camA, posB: shot.camB,
    lookA: shot.lookA, lookB: shot.lookB, fov: shot.fov,
    mids: shot.mid ? [{ at: 0.5, pos: shot.mid, look: shot.lookA }] : undefined,
  };
  const cam = camAt(def, u);
  const pos = addV(cam.pos, driftPos(frame));
  const look = addV(cam.look, driftLook(frame));
  const cuts: number[] = [];
  for (let i = from + 1; i < to; i++) cuts.push(SENT_STARTS[i] - offset);
  let punch = 1;
  for (const c of cuts) {
    const d = Math.abs(t - c);
    if (d < 0.24) punch = Math.max(punch, 1 + 0.045 * (1 - d / 0.24));
  }
  return (
    <PhotoLoader>
      <AbsoluteFill style={{ transform: `scale(${punch})` }}>
        <Canvas45 camPos={pos} fov={shot.fov} bg="#050A16" exposure={1.12} camFar={95}>
          <RigCam pos={pos} look={look} fov={shot.fov} />
          {shot.world(tg, u)}
        </Canvas45>
      </AbsoluteFill>
      <TransitionOverlay t={t} cuts={cuts} />
      <CineGrade />
      {to === 30 && <EndOverlay t={tg} s30={SENT_STARTS[29]} />}
    </PhotoLoader>
  );
};

export const KursiFilm: React.FC = () => <KursiRange from={0} to={30} />;
export const KursiPart: React.FC<{ part: number }> = ({ part }) => (
  <KursiRange from={PARTS[part].from} to={PARTS[part].to} />
);
