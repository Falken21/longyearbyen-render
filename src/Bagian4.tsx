import React from "react";
import * as THREE from "three";
import { useCurrentFrame } from "remotion";
import { Canvas45, CineGrade } from "./shell";
import { RigCam, ctex, clamp01, lerp, lerpV, easeInOutSoft, type V3 } from "./rig";
import { PhotoLoader } from "./phototex";
import { World, StickChar, B, Cyl, Sph } from "./Longyear";

export const B4_FRAMES = 671; // 0–22.37 dtk @30fps (S25–S33)
const FPS = 30;

/* TANPA subtitle narasi (keputusan Falken): teks hanya dalam-dunia
   (papan beruang, kalender, jam, label benih, balon pikir tokoh). */

type Shot = {
  a: number; b: number;
  camA: V3; camB: V3; lookA: V3; lookB: V3; fovA: number; fovB: number;
};
const SHOTS: Shot[] = [
  // S25a drone menyapu mengikuti tokoh keluar kota ke batas kota
  { a: 0, b: 1.30, camA: [-6.0, 4.6, -6.5], camB: [-3.9, 3.3, -10.8], lookA: [0.8, 1.2, -16.5], lookB: [1.2, 1.3, -17.8], fovA: 55, fovB: 52 },
  // S25b zoom-sambar papan beruang di batas kota
  { a: 1.30, b: 2.44, camA: [0.1, 2.5, -13.6], camB: [1.15, 2.15, -15.85], lookA: [2.2, 1.6, -19.2], lookB: [2.85, 1.72, -19.6], fovA: 50, fovB: 45 },
  // S26 orbit depan: tokoh senapan punggung + pistol suar, papan terbaca
  { a: 2.44, b: 4.86, camA: [5.1, 2.7, -14.9], camB: [0.2, 2.35, -14.7], lookA: [2.1, 1.5, -18.7], lookB: [2.05, 1.5, -18.8], fovA: 50, fovB: 48 },
  // S27 bidikan lebar dari belakang tokoh: beruang muncul di kejauhan
  { a: 4.86, b: 7.92, camA: [-1.6, 3.0, -13.2], camB: [-2.7, 3.7, -14.3], lookA: [3.2, 1.3, -23.5], lookB: [3.6, 1.25, -24.5], fovA: 52, fovB: 50 },
  // S28 malam kutub: tokoh lentera + kalender bulan berputar
  { a: 7.92, b: 10.26, camA: [-3.6, 2.9, -5.2], camB: [-2.1, 2.5, -6.9], lookA: [0.9, 1.6, -11.6], lookB: [1.05, 1.55, -11.9], fovA: 52, fovB: 50 },
  // S29 orbit lebar langit: matahari melingkar + jam 24 jam, tetap terang
  { a: 10.26, b: 12.36, camA: [-4.8, 2.2, 1.8], camB: [4.0, 2.9, 0.6], lookA: [0, 4.6, -16], lookB: [0.2, 4.4, -16], fovA: 55, fovB: 53 },
  // S30a drone sinematik menyapu menuju gunung brankas benih
  { a: 12.36, b: 14.0, camA: [-6.5, 7.5, -13.5], camB: [2.8, 5.6, -21.5], lookA: [6.5, 3.2, -30], lookB: [9.2, 4.0, -34.2], fovA: 56, fovB: 52 },
  // S30b dorong mendekat muka kaca hijau brankas, tokoh kecil di setapak
  { a: 14.0, b: 15.52, camA: [2.8, 5.6, -21.5], camB: [6.0, 4.7, -26.3], lookA: [9.2, 4.0, -34.2], lookB: [9.5, 4.1, -34.4], fovA: 52, fovB: 48 },
  // S31 orbit rak benih membentang, latar gunung + aurora
  { a: 15.52, b: 18.04, camA: [-5.8, 3.9, -36.2], camB: [4.8, 3.3, -37.2], lookA: [0, 1.9, -46], lookB: [0, 1.8, -46], fovA: 52, fovB: 50 },
  // S32 orbit plakat Gen di papan kota, tokoh melambai, aurora
  { a: 18.04, b: 20.36, camA: [-3.0, 2.5, 4.0], camB: [2.0, 2.0, 1.7], lookA: [0.55, 1.25, -3.2], lookB: [0.65, 1.1, -3.35], fovA: 50, fovB: 47 },
  // S33 bookend: bidikan pembuka lebih lebar, drone mundur perlahan
  { a: 20.36, b: 22.37, camA: [-0.55, 2.25, 10.6], camB: [4.6, 6.8, 17.5], lookA: [0.35, 1.55, -1.6], lookB: [0.2, 1.4, -4.5], fovA: 52, fovB: 55 },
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
  // bulan sabit: tetap malam sepanjang bulan
  g.fillStyle = "#FFD24A"; g.beginPath(); g.arc(428, 72, 34, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#16324F"; g.beginPath(); g.arc(446, 60, 30, 0, Math.PI * 2); g.fill();
  // kotak tanggal gelap semua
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
  // cincin matahari: terang di semua jam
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

const seedLabelTex = () => ctex("b4-seed-label", 1280, 320, (g) => {
  g.fillStyle = "#123B2E"; g.fillRect(0, 0, 1280, 320);
  g.strokeStyle = "#7FE8B0"; g.lineWidth = 8; g.strokeRect(18, 18, 1244, 284);
  g.fillStyle = "#EFFFF4"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = "900 138px Arial"; g.fillText("1.000.000+", 640, 118);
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
  // embun beku
  g.fillStyle = "rgba(220,240,255,.8)";
  for (let i = 0; i < 26; i++) {
    g.beginPath();
    g.arc((i * 61) % 256, i % 2 ? (i * 17) % 26 : 166 + (i * 13) % 26, 3 + (i % 4) * 2.4, 0, Math.PI * 2);
    g.fill();
  }
});

/* ---------- properti ---------- */
// pistol suar oranye di pinggang (S26–S27)
const FlarePistol: React.FC = () => (
  <group position={[0.36, 0.92, 0.14]} rotation={[0.15, -0.25, 0.35]}>
    <B p={[0, 0, 0]} s={[0.055, 0.20, 0.075]} c="#3A2A18" rough={0.9} />
    <B p={[0, 0.13, 0.045]} s={[0.06, 0.07, 0.24]} c="#F06A12" rough={0.55} />
    <Cyl p={[0, 0.13, 0.20]} rt={0.038} rb={0.044} h={0.09} r={[Math.PI / 2, 0, 0]}
      c="#FF8A2A" rough={0.5} emissive="#7A3400" ei={0.5} />
    <B p={[0, 0.045, 0.02]} s={[0.045, 0.05, 0.09]} c="#232833" metal={0.5} rough={0.5} />
  </group>
);

// beruang kutub 3D dari primitif, berjalan pelan (S27)
const PolarBear: React.FC<{ p: V3; rotY: number; phase: number }> = ({ p, rotY, phase }) => {
  const fur = "#F3EDE0", furD = "#E4D9C4";
  const legSwing = (i: number) => Math.sin(phase + (i % 2 ? Math.PI : 0) + (i > 1 ? 0.5 : 0)) * 0.34;
  return (
    <group position={p} rotation={[0, rotY, Math.sin(phase) * 0.022]} scale={1.28}>
      {/* kaki (pivot di pinggul/bahu, berayun bergantian) */}
      {([[-0.30, 0.52], [0.30, 0.52], [-0.32, -0.58], [0.32, -0.58]] as const).map(([x, z], i) => (
        <group key={i} position={[x, 0.78, z]} rotation={[legSwing(i), 0, 0]}>
          <Cyl p={[0, -0.34, 0]} rt={0.155} rb={0.125} h={0.72} c={i % 2 ? furD : fur} rough={1} />
          <Sph p={[0, -0.70, 0.07]} r={0.145} sc={[1, 0.55, 1.45]} c={fur} rough={1} />
        </group>
      ))}
      {/* badan ellipsoid + punuk bahu + perut krem */}
      <Sph p={[0, 1.02, -0.05]} r={0.62} sc={[0.88, 0.82, 1.42]} c={fur} rough={1} />
      <Sph p={[0, 1.28, 0.38]} r={0.44} sc={[0.92, 0.78, 1.05]} c={fur} rough={1} />
      <Sph p={[0, 0.82, -0.02]} r={0.52} sc={[0.84, 0.72, 1.30]} c={furD} rough={1} />
      {/* ekor pendek */}
      <Sph p={[0, 1.14, -0.94]} r={0.13} sc={[1, 0.9, 1.15]} c={fur} rough={1} />
      {/* kepala: tengkorak, moncong panjang, hidung, mata, telinga */}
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

// panel kalender bulan berputar (S28): halaman berganti OKT..FEB
const CalendarPanel: React.FC<{ k: number }> = ({ k }) => {
  const idx = Math.min(4, Math.floor(k * 5));
  const frac = k * 5 - idx;
  const flip = idx < 4 ? clamp01((frac - 0.68) / 0.32) : 0;
  return (
    <group position={[2.45, 0, -12.8]} rotation={[0, -0.16, 0]}>
      {([-0.62, 0.62] as const).map((x) => (
        <Cyl key={x} p={[x, 0.55, -0.07]} rt={0.055} rb={0.07} h={1.1} c="#4E3A28" rough={1} />
      ))}
      <B p={[0, 1.95, -0.045]} s={[1.66, 2.06, 0.08]} c="#4E3A28" rough={0.95} />
      <B p={[0, 3.03, 0]} s={[1.76, 0.10, 0.22]} c="#F2F7FC" rough={1} />
      {/* halaman di bawah (bulan berikutnya) */}
      <mesh position={[0, 1.95, 0.005]}>
        <planeGeometry args={[1.48, 1.86]} />
        <meshStandardMaterial map={calTex(MONTHS[Math.min(4, idx + 1)])} roughness={0.85} />
      </mesh>
      {/* halaman atas yang terbalik dari tepi kiri */}
      <group position={[-0.74, 1.95, 0.02]} rotation={[0, -flip * 2.75, 0]}>
        <mesh position={[0.74, 0, 0]}>
          <planeGeometry args={[1.48, 1.86]} />
          <meshStandardMaterial map={calTex(MONTHS[idx])} roughness={0.85}
            side={THREE.DoubleSide} />
        </mesh>
      </group>
      {/* penjepit atas */}
      {([-0.5, 0, 0.5] as const).map((x) => (
        <Cyl key={x} p={[x, 2.92, 0.03]} rt={0.035} rb={0.035} h={0.16} r={[0, 0, Math.PI / 2]}
          c="#8A93A0" metal={0.6} rough={0.4} />
      ))}
    </group>
  );
};

// jam 24 jam di tiang (S29), jarum berputar penuh tetap terang
const Clock24: React.FC<{ k: number }> = ({ k }) => (
  <group position={[2.35, 0, -9.6]} rotation={[0, -0.18, 0]}>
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
    {/* jarum jam: satu putaran penuh = 24 jam */}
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

// rak kotak benih membentang (S31): 3 unit x 24 kotak = 72 mesh kotak
const SeedRacks: React.FC<{ f: number }> = ({ f }) => {
  const tints = ["#FFFFFF", "#DCEFE2", "#F2E8CE", "#D8E6F2", "#F0DCD2"];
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
              {Array.from({ length: 6 }).map((_, c) => (
                <mesh key={c} position={[-1.62 + c * 0.65, y, 0.06]} castShadow receiveShadow>
                  <boxGeometry args={[0.58, 0.42, 0.66]} />
                  <meshStandardMaterial map={seedBoxTex()}
                    color={tints[(u * 24 + row * 6 + c) % tints.length]} roughness={0.85} />
                </mesh>
              ))}
            </group>
          ))}
          <B p={[0, 3.78, 0]} s={[4.15, 0.12, 1.0]} c="#EAF2FA" rough={1} />
        </group>
      ))}
      {/* label besar di atas rak tengah */}
      <group position={[0, 4.55, -46.2]}>
        <mesh castShadow>
          <boxGeometry args={[5.6, 1.4, 0.10]} />
          <meshStandardMaterial map={seedLabelTex()} roughness={0.6}
            emissive="#1E7A4E" emissiveIntensity={0.35} emissiveMap={seedLabelTex()} />
        </mesh>
        <B p={[0, 0.76, 0]} s={[5.75, 0.11, 0.3]} c="#F2F7FC" rough={1} />
      </group>
      {/* uap dingin melayang di depan rak */}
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

/* ---------- komposisi ---------- */
export const Bagian4: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const shotIdx = Math.max(0, SHOTS.findIndex((s) => t < s.b));
  const shot = SHOTS[shotIdx] ?? SHOTS[SHOTS.length - 1];
  const raw = clamp01((t - shot.a) / (shot.b - shot.a));
  const e = easeInOutSoft(raw);
  const look = lerpV(shot.lookA, shot.lookB, e);
  // kamera orbit sinematik (hukum Bagian1): busur ayun mengelilingi subjek
  const baseCam = lerpV(shot.camA, shot.camB, e);
  const arcAmp = shot.a >= 12.36 && shot.b <= 15.52 ? 0.07 : 0.11;
  const arcDir = shotIdx % 2 === 0 ? 1 : -1;
  const arc = arcDir * arcAmp * Math.sin(raw * Math.PI);
  const off: V3 = [baseCam[0] - look[0], baseCam[1] - look[1], baseCam[2] - look[2]];
  const cosA = Math.cos(arc), sinA = Math.sin(arc);
  const cam: V3 = [
    look[0] + off[0] * cosA + off[2] * sinA,
    baseCam[1] + Math.sin(raw * Math.PI) * 0.35,
    look[2] - off[0] * sinA + off[2] * cosA,
  ];
  const fov = lerp(shot.fovA, shot.fovB, e);
  const seg = (a: number, b: number) => clamp01((t - a) / (b - a));
  const eSeg = (a: number, b: number) => easeInOutSoft(seg(a, b));

  // malam: S28 + S31–S32; S29 bertransisi malam -> terang di awal kalimat
  const night = (t >= 7.92 && t < 10.62) || (t >= 15.52 && t < 20.36);
  const dawnK = seg(10.26, 11.05);

  /* tokoh utama per kalimat, jalur bersih tidak menabrak properti */
  let charPos: V3 = [0.55, 0, -12.8];
  let charRot = 3.0, walk = 0;
  let pose: "idle" | "lantern" | "wave" | "rifle" = "idle";
  let bubble: string[] | null = null;
  if (t < 4.86) {
    // S25 berjalan ke papan beruang, lalu berputar menghadap kamera;
    // S26 pose senapan punggung di sisi papan
    const r = pathAt([[0.55, -12.8], [0.95, -15.4], [1.35, -17.75]], eSeg(0, 2.2));
    charPos = r.pos; walk = t < 2.2 ? 1 : 0;
    charRot = angLerp(r.heading, 0.35, seg(2.05, 2.85));
    pose = t >= 2.44 ? "rifle" : "idle";
  } else if (t < 7.92) {
    // S27 berhenti menahan napas, berputar ke arah beruang
    charPos = [1.35, 0, -17.75]; pose = "rifle"; walk = 0;
    charRot = angLerp(0.35, 2.58, seg(4.95, 5.6));
    bubble = t > 5.5 ? ["Beruang!"] : null;
  } else if (t < 10.26) {
    // S28 berjalan pelan berlentera melewati panel kalender
    const r = pathAt([[-0.55, -8.6], [-0.35, -10.4], [-0.15, -11.9]], eSeg(7.92, 10.26));
    charPos = r.pos; charRot = r.heading; walk = 1; pose = "lantern";
  } else if (t < 12.36) {
    // S29 berdiri menengadah mengikuti matahari yang melingkar
    charPos = [-0.35, 0, -6.2]; charRot = 0.30 + Math.sin(seg(10.26, 12.36) * Math.PI * 2) * 0.35;
  } else if (t < 15.52) {
    // S30 tokoh kecil menyusuri setapak salju menuju brankas benih
    const k = eSeg(12.36, 15.52);
    charPos = [lerp(2.4, 5.3, k), lerp(0, 0.85, k), lerp(-23.8, -29.6, k)];
    charRot = Math.atan2(5.3 - 2.4, -29.6 + 23.8); walk = 1; pose = "rifle";
  } else if (t < 18.04) {
    // S31 berdiri di depan rak benih, membelakangi kamera menatap rak
    charPos = [0, 0, -42.6]; charRot = Math.PI; pose = "lantern";
  } else if (t < 20.36) {
    // S32 melambai di samping plakat Gen pada papan kota
    charPos = [-0.95, 0, -1.95]; charRot = 0.18; pose = "wave";
  } else {
    // S33 bookend: posisi pembuka Bagian1, menatap kamera
    charPos = [-0.8, 0, 1.9]; charRot = 0.22;
    bubble = t > 20.75 ? ["Berani tinggal", "di sini?"] : null;
  }

  // beruang muncul dari balik gundukan salju, berjalan pelan (S27)
  const bearK = eSeg(4.95, 7.92);
  const bearPos: V3 = [lerp(9.3, 6.7, bearK), 0, lerp(-31.6, -26.9, bearK)];
  const bearRot = Math.atan2(6.7 - 9.3, -26.9 + 31.6);

  // matahari melingkar tanpa turun (S29)
  const sunK = seg(10.26, 12.36);
  const sunA = Math.PI * 0.85 - sunK * Math.PI * 2;
  const sunPos: V3 = [Math.cos(sunA) * 16, 11.5 + Math.sin(sunA) * 5.4, -38];

  return (
    <PhotoLoader>
      <Canvas45 camPos={cam} fov={fov} bg={night ? "#0A1834" : "#33507E"}
        exposure={1.18} camFar={260}>
        <World f={f} night={night} cemetery1918={false} />

        {/* tokoh utama + pistol suar + balon pikir sendiri */}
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

        {/* S27 gundukan salju + beruang kutub di kejauhan */}
        {t >= 4.86 && t < 7.92 && (
          <group>
            <Sph p={[8.7, -0.55, -30.6]} r={1} sc={[2.6, 1.15, 1.7]} c="#EDF3FA" rough={1} />
            <Sph p={[6.9, -0.70, -29.2]} r={1} sc={[1.9, 0.95, 1.4]} c="#E4EDF8" rough={1} />
            <Sph p={[10.6, -0.75, -28.6]} r={1} sc={[2.1, 0.9, 1.5]} c="#EDF3FA" rough={1} />
            <PolarBear p={bearPos} rotY={bearRot} phase={f * 0.16} />
          </group>
        )}

        {/* S28 panel kalender bulan malam kutub */}
        {t >= 7.92 && t < 10.26 && <CalendarPanel k={seg(8.05, 10.15)} />}

        {/* S29 matahari bercahaya + lintasan cincin + jam 24 jam */}
        {t >= 10.26 && t < 12.36 && (
          <group>
            <mesh position={[0, 11.5, -38]} scale={[1, 5.4 / 16, 1]}>
              <torusGeometry args={[16, 0.07, 8, 96]} />
              <meshBasicMaterial color="#FFD24A" transparent opacity={0.55}
                depthWrite={false} fog={false} />
            </mesh>
            <Sph p={sunPos} r={1.35} c="#FFF3C4" emissive="#FFB93C" ei={2.6} rough={0.4} />
            <sprite position={sunPos} scale={[8.5, 8.5, 1]}>
              <spriteMaterial
                map={glowTex("b4-glow-sun", "rgba(255,246,205,1)", "rgba(255,180,70,0.45)")}
                transparent opacity={0.9} depthWrite={false} />
            </sprite>
            <pointLight position={[sunPos[0] * 0.5, 9, -18]} intensity={55}
              distance={60} color="#FFD9A0" />
            <Clock24 k={sunK} />
          </group>
        )}

        {/* S30 setapak salju padat + pijar hijau muka brankas */}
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
            <sprite position={[9.0, 4.6, -33.2]} scale={[7.5, 7.5, 1]}>
              <spriteMaterial
                map={glowTex("b4-glow-vault", "rgba(220,255,230,1)", "rgba(70,255,160,0.42)")}
                transparent opacity={0.55 + Math.sin(f * 0.14) * 0.12}
                depthWrite={false} />
            </sprite>
            <pointLight position={[8.6, 4.6, -32.4]} intensity={46} distance={24}
              color="#3FE8A0" />
          </group>
        )}

        {/* S31 rak benih simbolis di area terbuka, latar gunung */}
        {t >= 15.52 && t < 18.04 && <SeedRacks f={f} />}

        <RigCam pos={cam} look={look} fov={fov} />
      </Canvas45>
      {/* transisi malam -> terang di awal S29 (matahari tengah malam) */}
      {t >= 10.26 && t < 11.05 && (
        <div style={{
          position: "absolute", inset: 0, pointerEvents: "none",
          background: "linear-gradient(180deg, rgba(255,214,150,0.95), rgba(255,170,110,0.85))",
          opacity: Math.sin(dawnK * Math.PI) * 0.55,
        }} />
      )}
      <CineGrade />
    </PhotoLoader>
  );
};
