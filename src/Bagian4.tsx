import React from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Canvas45, CineGrade } from "./shell";
import { RigCam, ctex, clamp01, lerp, lerpV, easeInOutSoft, type V3 } from "./rig";
import { PhotoLoader } from "./phototex";
import { World, StickChar, B, Cyl, Sph } from "./Longyear";

export const B4_FRAMES = 761; // 0–25.37 dtk @30fps (S25–S33 + penutup ajakan 22.37–25.37)
const FPS = 30;

/* TANPA subtitle narasi (keputusan Falken): teks hanya dalam-dunia
   (papan beruang, kalender, jam, label benih, balon pikir tokoh).

   BAHASA KAMERA REVISI (disetujui Falken 11 Des 11:22 atas revisi
   Bagian 2, acuan Mind Sebentar): kamera SANTAI — satu bidikan per
   kalimat, gerakan sangat pelan satu arah (push-in halus / drift
   kecil / drone pelan teratur S30), TANPA orbit berputar, TANPA
   zoom-sambar, TANPA ganti arah mendadak. Bidikan penjelasan
   (S28 kalender, S29 jam matahari, S31 rak sampel) praktis DIAM
   terfokus lebar; yang bergerak animasi di dalam dunianya (halaman
   kalender, jarum jam + matahari melingkar, penghitung sampel).
   Perpindahan antar-segmen ditangani TRANSISI bervariatif ±0,62 dtk
   mengangkangi batas kalimat, dominan dissolve lembut.
   Perbaikan QA lama: beruang S27 jauh lebih besar/terbaca (tetap
   aman jaraknya dari tokoh), tokoh tidak lagi menutupi papan
   beruang (berhenti di lajur kiri papan), pijar hijau prisma
   brankas diredam dari kejauhan kota (vaultGlow 0,1) dan baru
   menguat saat drone mendekat di S30. */
type Shot = {
  a: number; b: number;
  camA: V3; camB: V3; lookA: V3; lookB: V3; fovA: number; fovB: number;
};
const SHOTS: Shot[] = [
  // S25 tokoh berjalan keluar kota ke papan beruang; kamera diam + push-in sangat pelan
  { a: 0, b: 2.44, camA: [-1.6, 2.9, -8.2], camB: [-1.53, 2.86, -8.55], lookA: [1.0, 1.45, -18.6], lookB: [1.03, 1.43, -18.6], fovA: 51, fovB: 51 },
  // S26 senapan punggung + pistol suar di sisi kiri papan (papan utuh terbaca)
  { a: 2.44, b: 4.86, camA: [-1.2, 2.7, -9.6], camB: [-1.15, 2.66, -9.95], lookA: [1.25, 1.45, -18.8], lookB: [1.27, 1.43, -18.8], fovA: 50, fovB: 50 },
  // S27 beruang muncul kiri-tengah bingkai, terbaca jelas; drift pelan satu arah
  { a: 4.86, b: 7.92, camA: [1.4, 2.9, -10.8], camB: [1.33, 2.86, -11.15], lookA: [-0.7, 1.3, -22], lookB: [-0.74, 1.28, -22], fovA: 51, fovB: 51 },
  // S28 PENJELASAN malam kutub: kamera diam lebar, kalender OKT–FEB utuh
  { a: 7.92, b: 10.26, camA: [-1.2, 2.75, -5.2], camB: [-1.16, 2.72, -5.55], lookA: [0.45, 1.65, -12.8], lookB: [0.47, 1.63, -12.8], fovA: 52, fovB: 52 },
  // S29 PENJELASAN matahari tengah malam: diam lebar, matahari + jarum jam bergerak
  { a: 10.26, b: 12.36, camA: [-0.85, 2.55, -0.8], camB: [-0.8, 2.52, -1.1], lookA: [0.25, 3.3, -14], lookB: [0.27, 3.28, -14], fovA: 55, fovB: 55 },
  // S30 drone pelan satu arah teratur menuju brankas benih di gunung
  { a: 12.36, b: 15.52, camA: [-3.2, 5.4, -15.5], camB: [1.6, 4.5, -24.8], lookA: [7.6, 3.9, -31.5], lookB: [8.85, 4.45, -32.4], fovA: 52, fovB: 50 },
  // S31 PENJELASAN rak benih: kamera diam lebar, label + penghitung utuh terbaca
  { a: 15.52, b: 18.04, camA: [0, 3.0, -35.8], camB: [0, 2.95, -36.2], lookA: [0, 2.05, -46.4], lookB: [0, 2.03, -46.4], fovA: 52, fovB: 52 },
  // S32 plakat Gen + papan kota + lambaian; push-in sangat pelan
  { a: 18.04, b: 20.36, camA: [0.0, 2.2, 5.7], camB: [0.02, 2.16, 5.35], lookA: [0.55, 1.4, -3.4], lookB: [0.56, 1.38, -3.4], fovA: 50, fovB: 50 },
  // S33 bookend papan LONGYEARBYEN: mundur pelan satu arah, lebih lebar
  { a: 20.36, b: 22.37, camA: [-0.3, 2.3, 7.6], camB: [-0.1, 2.9, 10.4], lookA: [0.4, 1.5, -2.6], lookB: [0.38, 1.45, -2.8], fovA: 52, fovB: 52 },
  // PENUTUP ajakan (perintah Falken 11 Des 12:20): kamera berlanjut
  // mulus dari bookend, push-in sangat pelan; papan ajakan pop berurutan
  { a: 22.37, b: 25.37, camA: [-0.1, 2.9, 10.4], camB: [-0.05, 2.75, 9.6], lookA: [0.38, 1.45, -2.8], lookB: [0.35, 1.5, -2.6], fovA: 52, fovB: 52 },
];

/* ---------- jalur berjalan bersih (hukum Bagian1) ---------- */
type WP = [number, number][];
const pathAt = (wps: WP, k: number): { pos: V3; heading: number } => {
  const lens: number[] = [];
  let total = 0;
  for (let i = 0; i < wps.length - 1; i++) {
    const d = Math.hypot(wps[i + 1][0] - wps[i][0], wps[i + 1][1] - wps[i][1]);
    lens.push(d); total += d;
  }
  const at = (kk: number): [number, number] => {
    let dist = clamp01(kk) * total;
    for (let i = 0; i < lens.length; i++) {
      if (dist <= lens[i] || i === lens.length - 1) {
        const u = lens[i] === 0 ? 0 : clamp01(dist / lens[i]);
        return [lerp(wps[i][0], wps[i + 1][0], u), lerp(wps[i][1], wps[i + 1][1], u)];
      }
      dist -= lens[i];
    }
    return wps[wps.length - 1];
  };
  const p = at(k);
  const ahead = at(Math.min(1, k + 0.045));
  const behind = at(Math.max(0, k - 0.045));
  const heading = Math.atan2(ahead[0] - behind[0], ahead[1] - behind[1]);
  return { pos: [p[0], 0, p[1]], heading };
};
const angLerp = (a: number, b: number, k: number) => {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * clamp01(k);
};

/* ---------- tekstur dalam-dunia ---------- */
const bubbleTextTex = (key: string, lines: string[]) => ctex(key, 640, 380, (g) => {
  g.clearRect(0, 0, 640, 380);
  g.fillStyle = "#FFFFFF"; g.strokeStyle = "#26304A"; g.lineWidth = 7;
  const cloud: [number, number, number][] = [
    [320, 150, 118], [205, 165, 84], [435, 165, 84], [255, 105, 76], [390, 105, 76],
  ];
  for (const [x, y, r] of cloud) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
  g.beginPath(); g.ellipse(320, 155, 215, 108, 0, 0, Math.PI * 2); g.fill(); g.stroke();
  for (const [x, y, r] of [[215, 292, 26], [168, 332, 16]] as const) {
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); g.stroke();
  }
  g.fillStyle = "#1D2A4A"; g.textAlign = "center"; g.textBaseline = "middle";
  const size = lines.length > 1 ? 62 : 84;
  g.font = `900 ${size}px Arial, sans-serif`;
  lines.forEach((ln, i) => {
    g.fillText(ln, 320, 155 + (i - (lines.length - 1) / 2) * (size + 14));
  });
});

const glowTex = (key: string, inner: string, mid: string) => ctex(key, 256, 256, (g) => {
  const gr = g.createRadialGradient(128, 128, 2, 128, 128, 128);
  gr.addColorStop(0, inner); gr.addColorStop(0.25, mid);
  gr.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
});
const puffTex = () => ctex("b4-puff", 256, 256, (g) => {
  for (let i = 0; i < 22; i++) {
    const x = 128 + Math.sin(i * 12.9898) * 58;
    const y = 140 + Math.cos(i * 7.233) * 32;
    const r = 34 + ((i * 37) % 52);
    const gr = g.createRadialGradient(x, y, 1, x, y, r);
    gr.addColorStop(0, "rgba(255,255,255,0.20)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
});

const MONTHS = ["OKT", "NOV", "DES", "JAN", "FEB"];
const calTex = (m: string) => ctex(`b4-cal-${m}`, 512, 640, (g) => {
  g.fillStyle = "#F7F3E6"; g.fillRect(0, 0, 512, 640);
  g.fillStyle = "#16324F"; g.fillRect(0, 0, 512, 150);
  g.fillStyle = "#FFF3D8"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = "900 92px Arial"; g.fillText(m, 256, 78);
  g.fillStyle = "#FFD24A"; g.beginPath(); g.arc(428, 72, 34, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#16324F"; g.beginPath(); g.arc(446, 60, 30, 0, Math.PI * 2); g.fill();
  for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) {
    const x = 36 + c * 64, y = 186 + r * 72;
    g.fillStyle = "#22365A"; g.fillRect(x, y, 54, 60);
    g.fillStyle = "#BFD9F2"; g.font = "700 26px Arial";
    g.fillText(String(r * 7 + c + 1), x + 27, y + 24);
    g.fillStyle = "#FFD24A"; g.beginPath(); g.arc(x + 27, y + 46, 5, 0, Math.PI * 2); g.fill();
  }
  g.fillStyle = "#16324F"; g.font = "900 44px Arial";
  g.fillText("MALAM KUTUB", 256, 590);
});

const clockTex = () => ctex("b4-clock24", 640, 640, (g) => {
  g.clearRect(0, 0, 640, 640);
  g.fillStyle = "#FFF6DE"; g.beginPath(); g.arc(320, 320, 302, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "#26304A"; g.lineWidth = 18;
  g.beginPath(); g.arc(320, 320, 292, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = "#F2B33D"; g.lineWidth = 34;
  g.beginPath(); g.arc(320, 320, 252, 0, Math.PI * 2); g.stroke();
  g.fillStyle = "#26304A"; g.textAlign = "center"; g.textBaseline = "middle";
  for (let h = 0; h < 24; h++) {
    const a = (h / 24) * Math.PI * 2 - Math.PI / 2;
    const big = h % 6 === 0;
    g.save();
    g.translate(320 + Math.cos(a) * 252, 320 + Math.sin(a) * 252);
    g.rotate(a + Math.PI / 2);
    g.fillRect(-(big ? 7 : 3), -20, big ? 14 : 6, 40);
    g.restore();
    if (big) {
      g.font = "900 64px Arial";
      g.fillText(String(h), 320 + Math.cos(a) * 178, 320 + Math.sin(a) * 178);
    }
  }
  g.font = "900 52px Arial"; g.fillStyle = "#C25E10";
  g.fillText("24 JAM", 320, 432);
  g.font = "700 36px Arial"; g.fillStyle = "#5A6B8A";
  g.fillText("TERANG TERUS", 320, 482);
});

/* label rak benih dengan PENGHITUNG bergerak (alat ukur progresif
   ala Mind Sebentar): 0 -> 1.000.000+ dalam 21 langkah tekstur */
const seedLabelTex = (step: number) => ctex(`b4-seed-label-${step}`, 1280, 320, (g) => {
  const count = step * 50000;
  const num = count.toLocaleString("de-DE") + (step >= 20 ? "+" : "");
  g.fillStyle = "#123B2E"; g.fillRect(0, 0, 1280, 320);
  g.strokeStyle = "#7FE8B0"; g.lineWidth = 8; g.strokeRect(18, 18, 1244, 284);
  g.fillStyle = "#EFFFF4"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = "900 138px Arial"; g.fillText(num, 640, 118);
  g.font = "900 76px Arial"; g.fillStyle = "#7FE8B0";
  g.fillText("SAMPEL BENIH DIBEKUKAN", 640, 242);
});
const seedBoxTex = () => ctex("b4-seed-box", 256, 192, (g) => {
  g.fillStyle = "#E8E2D2"; g.fillRect(0, 0, 256, 192);
  g.fillStyle = "#2E7D52"; g.fillRect(0, 0, 256, 52);
  g.fillStyle = "#FFFFFF"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = "900 34px Arial"; g.fillText("BENIH", 128, 28);
  g.fillStyle = "rgba(38,48,74,.75)";
  for (let i = 0; i < 4; i++) g.fillRect(34, 76 + i * 28, 188 - (i % 2) * 52, 12);
  g.fillStyle = "rgba(220,240,255,.8)";
  for (let i = 0; i < 26; i++) {
    g.beginPath();
    g.arc((i * 61) % 256, i % 2 ? (i * 17) % 26 : 166 + (i * 13) % 26, 3 + (i % 4) * 2.4, 0, Math.PI * 2);
    g.fill();
  }
});

/* ajakan penutup TEMPELAN overlay (klarifikasi Falken 11 Des 12:22):
   teks bergerak masuk dari kiri ke tengah, bukan properti dunia */
const easeOutBack = (k: number) => {
  const c = 1.70158, u = clamp01(k) - 1;
  return 1 + (c + 1) * u * u * u + c * u * u;
};
const CtaOverlay: React.FC<{ t: number }> = ({ t }) => {
  const line = (text: string, at: number, top: string, size: number) => {
    const k = clamp01((t - at) / 0.6);
    if (k <= 0) return null;
    const x = -1150 + 1150 * easeOutBack(k);
    return (
      <div style={{
        position: "absolute", top, left: 0, right: 0,
        display: "flex", justifyContent: "center", pointerEvents: "none",
      }}>
        <div style={{
          transform: `translateX(${x}px)`,
          background: "rgba(13,22,38,0.62)", borderRadius: 999,
          padding: "26px 56px 34px", textAlign: "center",
          boxShadow: "0 18px 44px rgba(0,0,0,0.45)",
          border: "3px solid rgba(255,210,74,0.85)",
        }}>
          <div style={{
            fontFamily: "Arial, sans-serif", fontWeight: 900, fontSize: size,
            color: "#FFF6DE", letterSpacing: 0.5, whiteSpace: "nowrap",
            textShadow: "0 4px 0 rgba(13,22,38,0.9), 0 8px 22px rgba(0,0,0,0.55)",
          }}>{text}</div>
          <div style={{
            height: 10, borderRadius: 5, background: "#FFD24A",
            margin: "14px auto 0", width: `${Math.round(clamp01((t - at - 0.25) / 0.5) * 72)}%`,
          }} />
        </div>
      </div>
    );
  };
  return (
    <>
      {line("Tulis di komentar", 22.75, "57%", 92)}
      {line("Follow buat cerita selanjutnya", 23.65, "69%", 64)}
    </>
  );
};

/* ---------- properti ---------- */
const FlarePistol: React.FC = () => (
  <group position={[0.36, 0.92, 0.14]} rotation={[0.15, -0.25, 0.35]}>
    <B p={[0, 0, 0]} s={[0.055, 0.20, 0.075]} c="#3A2A18" rough={0.9} />
    <B p={[0, 0.13, 0.045]} s={[0.06, 0.07, 0.24]} c="#F06A12" rough={0.55} />
    <Cyl p={[0, 0.13, 0.20]} rt={0.038} rb={0.044} h={0.09} r={[Math.PI / 2, 0, 0]}
      c="#FF8A2A" rough={0.5} emissive="#7A3400" ei={0.5} />
    <B p={[0, 0.045, 0.02]} s={[0.045, 0.05, 0.09]} c="#232833" metal={0.5} rough={0.5} />
  </group>
);

const PolarBear: React.FC<{ p: V3; rotY: number; phase: number }> = ({ p, rotY, phase }) => {
  const fur = "#F3EDE0", furD = "#E4D9C4";
  const legSwing = (i: number) => Math.sin(phase + (i % 2 ? Math.PI : 0) + (i > 1 ? 0.5 : 0)) * 0.34;
  return (
    <group position={p} rotation={[0, rotY, Math.sin(phase) * 0.022]} scale={1.28}>
      {([[-0.30, 0.52], [0.30, 0.52], [-0.32, -0.58], [0.32, -0.58]] as const).map(([x, z], i) => (
        <group key={i} position={[x, 0.78, z]} rotation={[legSwing(i), 0, 0]}>
          <Cyl p={[0, -0.34, 0]} rt={0.155} rb={0.125} h={0.72} c={i % 2 ? furD : fur} rough={1} />
          <Sph p={[0, -0.70, 0.07]} r={0.145} sc={[1, 0.55, 1.45]} c={fur} rough={1} />
        </group>
      ))}
      <Sph p={[0, 1.02, -0.05]} r={0.62} sc={[0.88, 0.82, 1.42]} c={fur} rough={1} />
      <Sph p={[0, 1.28, 0.38]} r={0.44} sc={[0.92, 0.78, 1.05]} c={fur} rough={1} />
      <Sph p={[0, 0.82, -0.02]} r={0.52} sc={[0.84, 0.72, 1.30]} c={furD} rough={1} />
      <Sph p={[0, 1.14, -0.94]} r={0.13} sc={[1, 0.9, 1.15]} c={fur} rough={1} />
      <group position={[0, 1.34 + Math.sin(phase * 2) * 0.018, 0.86]}
        rotation={[0.10, Math.sin(phase * 0.5) * 0.10, 0]}>
        <Sph p={[0, 0, 0]} r={0.335} sc={[0.88, 0.90, 1.05]} c={fur} rough={1} />
        <Sph p={[0, -0.10, 0.34]} r={0.20} sc={[0.78, 0.72, 1.55]} c={furD} rough={1} />
        <Sph p={[0, -0.045, 0.63]} r={0.075} sc={[1.15, 0.8, 0.8]} c="#1A1611" rough={0.45} />
        <B p={[0, -0.17, 0.52]} s={[0.16, 0.022, 0.20]} c="#4A4034" rough={0.8} />
        {([-1, 1] as const).map((sd) => (
          <group key={sd}>
            <Sph p={[sd * 0.155, 0.075, 0.285]} r={0.038} c="#14100C" rough={0.3} />
            <Sph p={[sd * 0.21, 0.30, -0.06]} r={0.105} sc={[1, 1, 0.55]} c={fur} rough={1} />
            <Sph p={[sd * 0.21, 0.30, 0.005]} r={0.055} sc={[1, 1, 0.4]} c={furD} rough={1} />
          </group>
        ))}
      </group>
    </group>
  );
};

const CalendarPanel: React.FC<{ k: number }> = ({ k }) => {
  const idx = Math.min(4, Math.floor(k * 5));
  const frac = k * 5 - idx;
  const flip = idx < 4 ? clamp01((frac - 0.68) / 0.32) : 0;
  return (
    <group position={[1.6, 0, -13.4]} rotation={[0, -0.16, 0]}>
      {([-0.62, 0.62] as const).map((x) => (
        <Cyl key={x} p={[x, 0.55, -0.07]} rt={0.055} rb={0.07} h={1.1} c="#4E3A28" rough={1} />
      ))}
      <B p={[0, 1.95, -0.045]} s={[1.66, 2.06, 0.08]} c="#4E3A28" rough={0.95} />
      <B p={[0, 3.03, 0]} s={[1.76, 0.10, 0.22]} c="#F2F7FC" rough={1} />
      <mesh position={[0, 1.95, 0.005]}>
        <planeGeometry args={[1.48, 1.86]} />
        <meshStandardMaterial map={calTex(MONTHS[Math.min(4, idx + 1)])} roughness={0.85} />
      </mesh>
      <group position={[-0.74, 1.95, 0.02]} rotation={[0, -flip * 2.75, 0]}>
        <mesh position={[0.74, 0, 0]}>
          <planeGeometry args={[1.48, 1.86]} />
          <meshStandardMaterial map={calTex(MONTHS[idx])} roughness={0.85}
            side={THREE.DoubleSide} />
        </mesh>
      </group>
      {([-0.5, 0, 0.5] as const).map((x) => (
        <Cyl key={x} p={[x, 2.92, 0.03]} rt={0.035} rb={0.035} h={0.16} r={[0, 0, Math.PI / 2]}
          c="#8A93A0" metal={0.6} rough={0.4} />
      ))}
    </group>
  );
};

const Clock24: React.FC<{ k: number }> = ({ k }) => (
  <group position={[1.75, 0, -10.2]} rotation={[0, -0.18, 0]}>
    <Cyl p={[0, 1.0, -0.08]} rt={0.06} rb={0.08} h={2.0} c="#4E3A28" rough={1} />
    <mesh position={[0, 2.55, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
      <cylinderGeometry args={[0.92, 0.92, 0.10, 40]} />
      <meshStandardMaterial color="#4E3A28" roughness={0.9} />
    </mesh>
    <mesh position={[0, 2.55, 0.06]}>
      <circleGeometry args={[0.88, 40]} />
      <meshStandardMaterial map={clockTex()} transparent roughness={0.6}
        emissive="#FFD9A0" emissiveIntensity={0.28} emissiveMap={clockTex()} />
    </mesh>
    <group position={[0, 2.55, 0.10]} rotation={[0, 0, -k * Math.PI * 2]}>
      <B p={[0, 0.30, 0]} s={[0.075, 0.66, 0.025]} c="#26304A" rough={0.5} />
    </group>
    <group position={[0, 2.55, 0.12]} rotation={[0, 0, -k * Math.PI * 2 * 6]}>
      <B p={[0, 0.40, 0]} s={[0.045, 0.84, 0.02]} c="#C62F2F" rough={0.5} />
    </group>
    <Sph p={[0, 2.55, 0.14]} r={0.07} c="#26304A" rough={0.4} />
    <B p={[0, 3.52, 0]} s={[1.5, 0.10, 0.34]} c="#F2F7FC" rough={1} />
  </group>
);

// rak kotak benih membentang (S31): 3 unit x 24 kotak = 72 kotak,
// menyala progresif mengikuti penghitung sampel
const SeedRacks: React.FC<{ f: number; countK: number }> = ({ f, countK }) => {
  const tints = ["#FFFFFF", "#DCEFE2", "#F2E8CE", "#D8E6F2", "#F0DCD2"];
  const step = Math.min(20, Math.floor(countK * 20.999));
  return (
    <group>
      {([-4.6, 0, 4.6] as const).map((ux, u) => (
        <group key={u} position={[ux, 0, -46.5]} rotation={[0, (u - 1) * -0.16, 0]}>
          {([-1.95, 1.95] as const).map((x) => (
            <B key={x} p={[x, 1.85, 0]} s={[0.14, 3.7, 0.85]} c="#2E4A5E" metal={0.45} rough={0.5} />
          ))}
          {[0.28, 1.18, 2.08, 2.98].map((y, row) => (
            <group key={row}>
              <B p={[0, y - 0.24, 0]} s={[4.05, 0.09, 0.92]} c="#3A5A72" metal={0.45} rough={0.5} />
              {Array.from({ length: 6 }).map((_, c) => {
                const idx = u * 24 + row * 6 + c;
                const lit = idx / 72 < countK;
                return (
                  <mesh key={c} position={[-1.62 + c * 0.65, y, 0.06]} castShadow receiveShadow>
                    <boxGeometry args={[0.58, 0.42, 0.66]} />
                    <meshStandardMaterial map={seedBoxTex()}
                      color={tints[idx % tints.length]} roughness={0.85}
                      emissive="#1E7A4E" emissiveIntensity={lit ? 0.5 : 0.04} />
                  </mesh>
                );
              })}
            </group>
          ))}
          <B p={[0, 3.78, 0]} s={[4.15, 0.12, 1.0]} c="#EAF2FA" rough={1} />
        </group>
      ))}
      <group position={[0, 4.55, -46.2]}>
        <mesh castShadow>
          <boxGeometry args={[5.0, 1.25, 0.10]} />
          <meshStandardMaterial map={seedLabelTex(step)} roughness={0.6}
            emissive="#1E7A4E" emissiveIntensity={0.35} emissiveMap={seedLabelTex(step)} />
        </mesh>
        <B p={[0, 0.68, 0]} s={[5.15, 0.11, 0.3]} c="#F2F7FC" rough={1} />
      </group>
      {Array.from({ length: 10 }).map((_, i) => {
        const drift = ((f * 0.006 + i / 10) % 1 + 1) % 1;
        return (
          <sprite key={i}
            position={[-6.5 + i * 1.45 + Math.sin(f * 0.02 + i * 2.1) * 0.5,
                       0.55 + drift * 2.6, -44.6 - (i % 3) * 0.5]}
            scale={[2.4 + drift * 1.6, 1.1 + drift * 0.8, 1]}>
            <spriteMaterial map={puffTex()} color="#CFE8FF" transparent
              opacity={0.34 * (1 - drift)} depthWrite={false} />
          </sprite>
        );
      })}
      <pointLight position={[0, 4.2, -43.5]} intensity={70} distance={28} color="#7FC4F0" />
      <pointLight position={[0, 5.2, -45.2]} intensity={26} distance={16} color="#3FE8A0" />
    </group>
  );
};

/* ---------- komposisi ----------
   SceneAt(t): satu adegan utuh pada waktu t (deterministik).
   Bagian4: memilih adegan + TRANSISI antar-segmen. Selama jendela
   transisi (±0,62 dtk mengangkangi batas kalimat) adegan keluar dan
   masuk dirender bertumpuk dengan efek bervariatif, dominan
   dissolve lembut ala Mind Sebentar:
   - dissolve : dissolve hangat lembut (S25->S26, lokasi sama)
   - beariris : lingkaran membuka ke arah beruang (S26->S27)
   - dipblue  : celup biru malam kutub (S27->S28)
   - dawn     : celup emas fajar (S28->S29, malam -> terang terus)
   - snow     : dissolve kabut salju (S29->S30)
   - iris     : iris hijau brankas membuka (S30->S31)
   - aurora   : dissolve aurora hijau-biru (S31->S32)
   - bookend  : dissolve melebar lembut (S32->S33) */
const SceneAt: React.FC<{ t: number }> = ({ t }) => {
  const f = Math.round(t * FPS);
  const shotIdx = Math.max(0, SHOTS.findIndex((s) => t < s.b));
  const shot = SHOTS[shotIdx] ?? SHOTS[SHOTS.length - 1];
  const raw = clamp01((t - shot.a) / (shot.b - shot.a));
  const e = easeInOutSoft(raw);
  const look = lerpV(shot.lookA, shot.lookB, e);
  const cam = lerpV(shot.camA, shot.camB, e); // santai: tanpa orbit/bob
  const fov = lerp(shot.fovA, shot.fovB, e);
  const seg = (a: number, b: number) => clamp01((t - a) / (b - a));
  const eSeg = (a: number, b: number) => easeInOutSoft(seg(a, b));

  const night = (t >= 7.92 && t < 10.26) || (t >= 15.52 && t < 20.36);
  const vaultGlow = t >= 12.36 && t < 15.52
    ? lerp(0.1, 1.0, eSeg(12.36, 15.52))
    : t >= 15.52 && t < 20.36 ? 0.3 : 0.1;

  let charPos: V3 = [0.1, 0, -12.6];
  let charRot = Math.PI, walk = 0;
  let pose: "idle" | "lantern" | "wave" | "rifle" = "idle";
  let bubble: string[] | null = null;
  if (t < 2.44) {
    const r = pathAt([[-0.35, -12.4], [0.0, -15.0], [0.35, -17.0]], eSeg(0, 2.25));
    charPos = r.pos; charRot = r.heading; walk = t < 2.25 ? 1 : 0;
  } else if (t < 4.86) {
    charPos = [0.35, 0, -17.0]; pose = "rifle";
    charRot = angLerp(Math.PI, 2.55, seg(2.44, 3.1));
  } else if (t < 7.92) {
    charPos = [0.35, 0, -17.0]; pose = "rifle"; walk = 0;
    charRot = angLerp(2.55, -2.95, seg(4.95, 5.6));
    bubble = t > 5.5 ? ["Beruang!"] : null;
  } else if (t < 10.26) {
    const r = pathAt([[-0.85, -8.8], [-0.78, -10.2], [-0.7, -11.6]], eSeg(7.92, 10.26));
    charPos = r.pos; charRot = r.heading; walk = 1; pose = "lantern";
  } else if (t < 12.36) {
    charPos = [-0.55, 0, -6.6];
    charRot = 0.30 + Math.sin(seg(10.26, 12.36) * Math.PI * 2) * 0.35;
  } else if (t < 15.52) {
    const k = eSeg(12.36, 15.52);
    charPos = [lerp(2.4, 5.3, k), lerp(0, 0.85, k), lerp(-23.8, -29.6, k)];
    charRot = Math.atan2(5.3 - 2.4, -29.6 + 23.8); walk = 1; pose = "rifle";
  } else if (t < 18.04) {
    charPos = [-1.15, 0, -42.6]; charRot = Math.PI; pose = "lantern";
  } else if (t < 20.36) {
    charPos = [-0.95, 0, -1.95]; charRot = 0.18; pose = "wave";
  } else if (t < 22.37) {
    charPos = [-0.8, 0, 1.9]; charRot = 0.22;
    bubble = t > 20.75 ? ["Berani tinggal", "di sini?"] : null;
  } else {
    // PENUTUP: tokoh melambai di samping papan ajakan
    charPos = [-0.8, 0, 1.9]; charRot = 0.22; pose = "wave";
    bubble = t < 22.9 ? ["Berani tinggal", "di sini?"] : null;
  }

  const bearK = eSeg(4.95, 7.92);
  const bearPos: V3 = [lerp(-3.4, -0.7, bearK), 0, lerp(-28.0, -23.8, bearK)];
  const bearRot = Math.atan2(-0.7 + 3.4, -23.8 + 28.0);

  const sunK = seg(10.26, 12.36);
  const sunA = Math.PI * 0.85 - sunK * Math.PI * 2;
  const sunPos: V3 = [Math.cos(sunA) * 10, 10.5 + Math.sin(sunA) * 3.8, -38];

  return (
    <Canvas45 camPos={cam} fov={fov} bg={night ? "#0A1834" : "#33507E"}
      exposure={night ? 1.08 : 1.18} camFar={260}>
      <World f={f} night={night} cemetery1918={false} vaultGlow={vaultGlow} />
      {night && t < 15.52 && <fog attach="fog" args={["#16294D", 15, 58]} />}

      <group position={charPos} rotation={[0, charRot, 0]}>
        <StickChar pos={[0, 0, 0]} rotY={0} phase={f * 0.30}
          pose={pose} walk={walk} />
        {pose === "rifle" && t < 7.92 && <FlarePistol />}
        {bubble && (
          <sprite position={[0.95, 2.78, 0.25]}
            scale={bubble.length > 1 ? [1.85, 1.10, 1] : [1.55, 0.92, 1]}>
            <spriteMaterial
              map={bubbleTextTex(`b4-bubble-${bubble[0]}`, bubble)}
              transparent depthWrite={false} />
          </sprite>
        )}
      </group>

      {t >= 4.86 && t < 7.92 && (
        <group>
          <Sph p={[-4.1, -0.55, -28.6]} r={1} sc={[2.6, 1.15, 1.7]} c="#EDF3FA" rough={1} />
          <Sph p={[-2.2, -0.70, -27.4]} r={1} sc={[1.9, 0.95, 1.4]} c="#E4EDF8" rough={1} />
          <Sph p={[-5.9, -0.75, -26.8]} r={1} sc={[2.1, 0.9, 1.5]} c="#EDF3FA" rough={1} />
          <PolarBear p={bearPos} rotY={bearRot} phase={f * 0.16} />
        </group>
      )}

      {t >= 7.92 && t < 10.26 && <CalendarPanel k={seg(8.05, 10.15)} />}

      {t >= 10.26 && t < 12.36 && (
        <group>
          <mesh position={[0, 10.5, -38]} scale={[1, 3.8 / 10, 1]}>
            <torusGeometry args={[10, 0.045, 8, 96]} />
            <meshBasicMaterial color="#FFD24A" transparent opacity={0.28}
              depthWrite={false} fog={false} />
          </mesh>
          {sunK > 0.01 && (
            <mesh position={[0, 10.5, -38]} scale={[1, 3.8 / 10, 1]}
              rotation={[0, 0, sunA]}>
              <torusGeometry args={[10, 0.09, 8, 96, sunK * Math.PI * 2]} />
              <meshBasicMaterial color="#FFB93C" transparent opacity={0.85}
                depthWrite={false} fog={false} />
            </mesh>
          )}
          <Sph p={sunPos} r={1.3} c="#FFF3C4" emissive="#FFB93C" ei={2.6} rough={0.4} />
          <sprite position={sunPos} scale={[8.0, 8.0, 1]}>
            <spriteMaterial
              map={glowTex("b4-glow-sun", "rgba(255,246,205,1)", "rgba(255,180,70,0.45)")}
              transparent opacity={0.9} depthWrite={false} />
          </sprite>
          <pointLight position={[sunPos[0] * 0.5, 9, -18]} intensity={55}
            distance={60} color="#FFD9A0" />
          <Clock24 k={sunK} />
        </group>
      )}

      {t >= 12.36 && t < 15.52 && (
        <group>
          {Array.from({ length: 6 }).map((_, i) => {
            const k = i / 5;
            return (
              <mesh key={i}
                position={[lerp(2.2, 6.4, k), 0.03 + k * 1.05, lerp(-23.2, -30.8, k)]}
                rotation={[-Math.PI / 2, 0, 0.46]} scale={[0.85, 1.7, 1]}>
                <circleGeometry args={[0.62, 20]} />
                <meshBasicMaterial color="#DCE8F6" transparent opacity={0.75}
                  depthWrite={false} />
              </mesh>
            );
          })}
          <sprite position={[8.75, 4.6, -32.0]} scale={[6.0, 6.0, 1]}>
            <spriteMaterial
              map={glowTex("b4-glow-vault", "rgba(220,255,230,1)", "rgba(70,255,160,0.42)")}
              transparent opacity={0.16 + vaultGlow * 0.24}
              depthWrite={false} />
          </sprite>
          <pointLight position={[8.6, 4.6, -31.4]} intensity={30} distance={22}
            color="#3FE8A0" />
        </group>
      )}

      {t >= 15.52 && t < 18.04 && (
        <SeedRacks f={f} countK={eSeg(15.72, 17.92)} />
      )}



      <RigCam pos={cam} look={look} fov={fov} />
    </Canvas45>
  );
};

type TransType = "dissolve" | "beariris" | "dipblue" | "dawn" | "snow" | "iris" | "aurora" | "bookend";
const TRANSITIONS: { at: number; type: TransType }[] = [
  { at: 2.44, type: "dissolve" },
  { at: 4.86, type: "beariris" },
  { at: 7.92, type: "dipblue" },
  { at: 10.26, type: "dawn" },
  { at: 12.36, type: "snow" },
  { at: 15.52, type: "iris" },
  { at: 18.04, type: "aurora" },
  { at: 20.36, type: "bookend" },
];
const TRANS_DUR = 0.62;

const smooth = (a: number, b: number, x: number) => easeInOutSoft(clamp01((x - a) / (b - a)));

export const Bagian4: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const tr = TRANSITIONS.find((x) => t >= x.at - 0.27 && t < x.at - 0.27 + TRANS_DUR);
  const k = tr ? clamp01((t - (tr.at - 0.27)) / TRANS_DUR) : 0;
  const bell = Math.sin(k * Math.PI);

  let overlay: React.CSSProperties | null = null;
  let inStyle: React.CSSProperties = {};
  let outStyle: React.CSSProperties = {};
  if (tr) {
    switch (tr.type) {
      case "dissolve":
        inStyle = { opacity: smooth(0, 1, k), filter: `blur(${(1 - k) * 10}px)` };
        outStyle = { filter: `blur(${k * 7}px)` };
        overlay = { background: "radial-gradient(ellipse 90% 70% at 50% 45%, rgba(255,236,205,0.8), rgba(255,220,180,0) 70%)", opacity: bell * 0.30 };
        break;
      case "beariris":
        inStyle = { clipPath: `circle(${k * 135}% at 38% 46%)`, filter: `blur(${(1 - k) * 7}px)` };
        overlay = { background: "radial-gradient(circle at 38% 46%, rgba(220,240,255,0.75), rgba(180,215,245,0) 55%)", opacity: bell * 0.36 };
        break;
      case "dipblue":
        inStyle = { opacity: smooth(0.32, 1, k) };
        overlay = { background: "linear-gradient(180deg, #0A1834, #12264A)", opacity: bell * 0.94 };
        break;
      case "dawn":
        inStyle = { opacity: smooth(0.30, 1, k) };
        overlay = { background: "linear-gradient(180deg, rgba(255,214,150,0.97), rgba(255,170,110,0.92))", opacity: bell * 0.92 };
        break;
      case "snow":
        inStyle = { opacity: smooth(0, 1, k), filter: `blur(${(1 - k) * 12}px)`, transform: `scale(${1.03 - k * 0.03})` };
        outStyle = { filter: `blur(${k * 8}px)` };
        overlay = { background: "radial-gradient(ellipse 95% 75% at 50% 50%, rgba(248,251,255,0.9), rgba(220,235,250,0.3) 65%, rgba(210,230,250,0) 100%)", opacity: bell * 0.55 };
        break;
      case "iris":
        inStyle = { clipPath: `circle(${k * 135}% at 50% 46%)`, filter: `blur(${(1 - k) * 8}px)` };
        overlay = { background: "radial-gradient(circle at 50% 46%, rgba(120,255,190,0.7), rgba(60,220,150,0) 55%)", opacity: bell * 0.38 };
        break;
      case "aurora":
        inStyle = { opacity: smooth(0, 1, k), filter: `blur(${(1 - k) * 11}px)` };
        outStyle = { filter: `blur(${k * 8}px)` };
        overlay = { background: "linear-gradient(180deg, rgba(70,255,175,0.55), rgba(60,140,255,0.35) 55%, rgba(40,90,200,0) 100%)", opacity: bell * 0.42 };
        break;
      case "bookend":
        inStyle = { opacity: smooth(0, 1, k), filter: `blur(${(1 - k) * 9}px)`, transform: `scale(${1.04 - k * 0.04})` };
        outStyle = { filter: `blur(${k * 7}px)`, transform: `scale(${1 - k * 0.015})` };
        overlay = { background: "radial-gradient(ellipse 90% 70% at 50% 45%, rgba(235,245,255,0.85), rgba(200,225,250,0) 72%)", opacity: bell * 0.36 };
        break;
    }
  }
  const edgeFade = t < 0.5 ? (1 - t / 0.5) * 0.5 : t > 24.92 ? ((t - 24.92) / 0.45) * 0.45 : 0;

  return (
    <PhotoLoader>
      {tr ? (
        <>
          <AbsoluteFill style={outStyle}><SceneAt t={tr.at - 0.02} /></AbsoluteFill>
          <AbsoluteFill style={inStyle}><SceneAt t={Math.max(t, tr.at + 0.01)} /></AbsoluteFill>
        </>
      ) : (
        <SceneAt t={t} />
      )}
      {overlay && <AbsoluteFill style={{ pointerEvents: "none", ...overlay }} />}
      {t >= 22.37 && <CtaOverlay t={t} />}
      {edgeFade > 0 && (
        <AbsoluteFill style={{ pointerEvents: "none", background: "#0E1E3E", opacity: edgeFade }} />
      )}
      <CineGrade />
    </PhotoLoader>
  );
};
