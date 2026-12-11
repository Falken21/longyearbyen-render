import React from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Canvas45, CineGrade } from "./shell";
import { RigCam, ctex, clamp01, lerp, lerpV, easeInOutSoft, lcg, type V3 } from "./rig";
import { PhotoLoader } from "./phototex";
import { World, StickChar, B, Cyl, Sph } from "./Longyear";

export const B2_FRAMES = 695; // 0–23,17 dtk @30fps (S09–S15)
const FPS = 30;

/* TANPA subtitle narasi (keputusan Falken 11 Des): teks hanya papan/
   label dalam-dunia. Deterministik murni fungsi frame. */

/* BAHASA KAMERA BARU (revisi Falken 11 Des 08:57): kamera SANTAI —
   satu bidikan per kalimat, gerakan sangat pelan satu arah (push-in
   halus / drift kecil), TANPA orbit, TANPA zoom-sambar. Bidikan
   penjelasan (S09/S10/S11/S15) praktis DIAM terfokus; yang bergerak
   animasi di dalam dunianya. Perpindahan antar-segmen ditangani
   TRANSISI bervariatif (lihat TRANSITIONS di bawah), bukan kamera. */
type Shot = {
  a: number; b: number;
  camA: V3; camB: V3; lookA: V3; lookB: V3; fovA: number; fovB: number;
};
const SHOTS: Shot[] = [
  // S09 PENJELASAN permafrost: kamera diam lebar, papan+termometer utuh
  { a: 0, b: 4.20, camA: [0.1, 3.35, -8.6], camB: [0.1, 3.3, -8.95], lookA: [0.1, 2.05, -21.9], lookB: [0.1, 2.02, -21.9], fovA: 50, fovB: 50 },
  // S10 PENJELASAN peti dalam es: diam, push-in sangat pelan
  { a: 4.20, b: 7.16, camA: [0.3, 2.95, -10.2], camB: [0.3, 2.91, -10.55], lookA: [0.3, 1.8, -21.6], lookB: [0.3, 1.78, -21.6], fovA: 50, fovB: 50 },
  // S11 PENJELASAN embun beku: push-in berlanjut mulus dari S10, tetap santai
  { a: 7.16, b: 9.96, camA: [0.3, 2.91, -10.55], camB: [0.3, 2.83, -11.25], lookA: [0.3, 1.78, -21.6], lookB: [0.3, 1.75, -21.6], fovA: 50, fovB: 49 },
  // S12 malam kuburan: drift pelan satu arah mengikuti tokoh berjalan
  { a: 9.96, b: 12.96, camA: [3.0, 3.4, -16.9], camB: [2.65, 3.32, -17.35], lookA: [-2.9, 1.05, -27.2], lookB: [-3.05, 1.02, -27.4], fovA: 52, fovB: 52 },
  // S13 papan 1918 + tujuh salib: kamera diam terfokus, sorotan yang bergerak
  { a: 12.96, b: 16.82, camA: [0.9, 3.1, -17.6], camB: [0.72, 3.06, -17.95], lookA: [-3.9, 1.0, -28.6], lookB: [-3.95, 0.98, -28.6], fovA: 52, fovB: 52 },
  // S14 ilmuwan membuka es: push-in pelan, tutup es yang bergerak
  { a: 16.82, b: 20.26, camA: [0.3, 3.05, -10.0], camB: [0.3, 3.0, -10.4], lookA: [0.3, 1.85, -21.6], lookB: [0.3, 1.82, -21.6], fovA: 50, fovB: 50 },
  // S15 PENJELASAN jejak virus: diam lebar, papan utuh, kaca pembesar bergerak
  { a: 20.26, b: 23.17, camA: [0.3, 2.95, -9.8], camB: [0.3, 2.91, -10.25], lookA: [0.3, 1.95, -21.7], lookB: [0.3, 1.93, -21.7], fovA: 50, fovB: 50 },
];

/* ---------- tekstur kanvas kecil (SwiftShader-ramping) ---------- */
const boardTex = (key: string, lines: string[], big = 150) =>
  ctex(key, 1024, 512, (g) => {
    g.fillStyle = "#4E3A28"; g.fillRect(0, 0, 1024, 512);
    for (let y = 0; y < 512; y += 86) {
      g.fillStyle = y % 172 ? "#553F2C" : "#483322"; g.fillRect(0, y, 1024, 82);
      g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(0, y + 80, 1024, 6);
    }
    g.strokeStyle = "#E8D9B8"; g.lineWidth = 8; g.strokeRect(18, 18, 988, 476);
    g.fillStyle = "rgba(240,246,255,.9)"; g.fillRect(0, 0, 1024, 20);
    g.textAlign = "center"; g.textBaseline = "middle";
    lines.forEach((ln, i) => {
      let fs = i === 0 ? big : big * 0.92;
      g.font = `900 ${fs}px Arial`;
      const w = g.measureText(ln).width;
      if (w > 920) { fs = Math.floor(fs * 920 / w); g.font = `900 ${fs}px Arial`; }
      g.fillStyle = i === 0 ? "#FFF3D8" : "#FFD24A";
      g.fillText(ln, 512, lines.length === 1 ? 262 : 150 + i * 205);
    });
  });

const thermoTex = () => ctex("b2-thermo", 384, 1024, (g) => {
  g.fillStyle = "#F4EFE2"; g.fillRect(0, 0, 384, 1024);
  g.strokeStyle = "#26304A"; g.lineWidth = 10; g.strokeRect(14, 14, 356, 996);
  g.fillStyle = "#C62F2F"; g.fillRect(14, 14, 356, 118);
  g.fillStyle = "#FFFFFF"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = "900 92px Arial"; g.fillText("-12°C", 192, 78);
  // tabung: skala +10 (y=230) .. -30 (y=880); nol di y=392, -12 di y=588
  const yOf = (v: number) => 230 + (10 - v) * 16.25;
  g.fillStyle = "#DCE9F6"; g.fillRect(168, 210, 48, 700);
  g.fillStyle = "#2E7CC6"; g.fillRect(168, yOf(0), 48, yOf(-12) - yOf(0));
  g.beginPath(); g.arc(192, 938, 56, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "#26304A"; g.lineWidth = 5; g.strokeRect(168, 210, 48, 700);
  g.font = "900 54px Arial";
  for (const v of [10, 0, -10, -20, -30]) {
    const y = yOf(v);
    g.strokeStyle = v === 0 ? "#C62F2F" : "#26304A"; g.lineWidth = v === 0 ? 9 : 5;
    g.beginPath(); g.moveTo(118, y); g.lineTo(266, y); g.stroke();
    g.fillStyle = v === 0 ? "#C62F2F" : "#26304A"; g.textAlign = "right";
    g.fillText(`${v}°`, 108, y);
  }
  // garis penanda -12
  g.strokeStyle = "#FFD24A"; g.lineWidth = 10;
  g.beginPath(); g.moveTo(130, yOf(-12)); g.lineTo(300, yOf(-12)); g.stroke();
  g.fillStyle = "#C62F2F"; g.textAlign = "left"; g.font = "900 58px Arial";
  g.fillText("-12°", 262, yOf(-12));
});

const calTex = (year: number) => ctex(`b2-cal-${year}`, 320, 420, (g) => {
  g.fillStyle = "#FFFDF4"; g.fillRect(0, 0, 320, 420);
  g.strokeStyle = "#B9A888"; g.lineWidth = 6; g.strokeRect(8, 8, 304, 404);
  g.fillStyle = "#C62F2F"; g.fillRect(8, 8, 304, 74);
  g.fillStyle = "#FFFFFF"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = "900 52px Arial"; g.fillText("KALENDER", 160, 48);
  g.fillStyle = "#26304A"; g.font = "900 104px Arial";
  g.fillText(`${year}`, 160, 165);
  g.fillStyle = "#8FA3BC";
  for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) {
    g.beginPath(); g.arc(48 + c * 38, 258 + r * 40, 9, 0, Math.PI * 2); g.fill();
  }
  g.fillStyle = "rgba(220,238,255,.8)"; g.fillRect(0, 392, 320, 28);
});

const glowTex = () => ctex("b2-glow", 256, 256, (g) => {
  const gr = g.createRadialGradient(128, 128, 2, 128, 128, 128);
  gr.addColorStop(0, "rgba(255,244,205,1)");
  gr.addColorStop(0.3, "rgba(255,180,90,.5)");
  gr.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
});
const puffTex = () => ctex("b2-puff", 256, 256, (g) => {
  for (let i = 0; i < 20; i++) {
    const x = 128 + Math.sin(i * 12.99) * 56, y = 132 + Math.cos(i * 7.23) * 30;
    const r = 36 + ((i * 37) % 50);
    const gr = g.createRadialGradient(x, y, 1, x, y, r);
    gr.addColorStop(0, "rgba(255,255,255,.22)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
});
const frostTex = () => ctex("b2-frost", 256, 256, (g) => {
  g.clearRect(0, 0, 256, 256);
  const rnd = lcg(1918);
  for (let i = 0; i < 130; i++) {
    const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 104;
    const x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r;
    const rr = 8 + rnd() * 34;
    const gr = g.createRadialGradient(x, y, 1, x, y, rr);
    gr.addColorStop(0, `rgba(248,252,255,${0.35 + rnd() * 0.5})`);
    gr.addColorStop(1, "rgba(248,252,255,0)");
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, rr, 0, Math.PI * 2); g.fill();
  }
  // jarum kristal menyebar dari pusat
  g.strokeStyle = "rgba(255,255,255,.85)"; g.lineCap = "round";
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + rnd() * 0.3;
    g.lineWidth = 2 + rnd() * 2.5;
    g.beginPath(); g.moveTo(128, 128);
    g.lineTo(128 + Math.cos(a) * (70 + rnd() * 52), 128 + Math.sin(a) * (70 + rnd() * 52));
    g.stroke();
  }
});
const crackTex = () => ctex("b2-crack", 1024, 512, (g) => {
  g.clearRect(0, 0, 1024, 512);
  const rnd = lcg(77);
  g.lineCap = "round"; g.shadowColor = "#9FE4FF"; g.shadowBlur = 16;
  for (let i = 0; i < 15; i++) {
    let x = 512 + (rnd() - 0.5) * 260, y = 256 + (rnd() - 0.5) * 130;
    let a = (i / 15) * Math.PI * 2 + rnd() * 0.5;
    g.strokeStyle = `rgba(225,248,255,${0.75 + rnd() * 0.25})`;
    g.lineWidth = 3.5 + rnd() * 3.5;
    g.beginPath(); g.moveTo(x, y);
    const steps = 4 + Math.floor(rnd() * 4);
    for (let s = 0; s < steps; s++) {
      a += (rnd() - 0.5) * 0.85;
      x += Math.cos(a) * (52 + rnd() * 78); y += Math.sin(a) * (34 + rnd() * 52);
      g.lineTo(x, y);
    }
    g.stroke();
  }
});
const minerTex = () => ctex("b2-miner", 320, 560, (g) => {
  g.clearRect(0, 0, 320, 560);
  g.strokeStyle = "#0D1626"; g.fillStyle = "#0D1626"; g.lineCap = "round";
  // kaki melangkah
  g.lineWidth = 30;
  g.beginPath(); g.moveTo(160, 330); g.lineTo(96, 520); g.stroke();
  g.beginPath(); g.moveTo(160, 330); g.lineTo(232, 500); g.stroke();
  // badan + lengan (satu memegang lentera)
  g.lineWidth = 44;
  g.beginPath(); g.moveTo(160, 180); g.lineTo(160, 340); g.stroke();
  g.lineWidth = 26;
  g.beginPath(); g.moveTo(160, 215); g.lineTo(82, 330); g.stroke();
  g.beginPath(); g.moveTo(160, 215); g.lineTo(244, 310); g.stroke();
  // kepala + helm penambang
  g.beginPath(); g.arc(160, 128, 46, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(160, 112, 58, Math.PI, 0); g.fill();
  g.fillRect(92, 106, 136, 16);
  // lampu helm + lentera tangan menyala samar
  const gr = g.createRadialGradient(160, 92, 2, 160, 92, 52);
  gr.addColorStop(0, "rgba(255,226,160,.95)"); gr.addColorStop(1, "rgba(255,226,160,0)");
  g.fillStyle = gr; g.beginPath(); g.arc(160, 92, 52, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#FFE2A0"; g.beginPath(); g.arc(252, 338, 15, 0, Math.PI * 2); g.fill();
});

/* ---------- jalur bersih + bantu ---------- */
type WP = [number, number][];
const pathAt = (wps: WP, k: number): { pos: V3; heading: number } => {
  const lens: number[] = []; let total = 0;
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
  const p = at(k), ahead = at(Math.min(1, k + 0.045)), behind = at(Math.max(0, k - 0.045));
  return { pos: [p[0], 0, p[1]], heading: Math.atan2(ahead[0] - behind[0], ahead[1] - behind[1]) };
};
const angLerp = (a: number, b: number, k: number) => {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * clamp01(k);
};
/* posisi dunia salib kuburan (grup [-5.6,0.45,-29.5] skala 1.25 rotY 0.22) */
const cemWorld = (x: number, z: number): V3 => {
  const c = Math.cos(0.22), s = Math.sin(0.22);
  return [-5.6 + (x * c + z * s) * 1.25, 0.45, -29.5 + (-x * s + z * c) * 1.25];
};
const CROSSES: [number, number][] = [
  [-1.9, -1.2], [-0.7, -1.5], [0.6, -1.3], [1.8, -1.5],
  [-1.4, 0.1], [-0.1, -0.2], [1.2, 0.0],
];

/* ---------- properti ---------- */
const Board: React.FC<{ p: V3; rotY?: number; w: number; h: number; tex: THREE.Texture; postH?: number }> =
  ({ p, rotY = 0, w, h, tex, postH = 1.1 }) => (
    <group position={p} rotation={[0, rotY, 0]}>
      {[-w * 0.34, w * 0.34].map((x, i) => (
        <Cyl key={i} p={[x, postH / 2, -0.07]} rt={0.055} rb={0.07} h={postH} c="#4E3A28" rough={1} />
      ))}
      <mesh position={[0, postH + h / 2, 0]} castShadow>
        <boxGeometry args={[w, h, 0.09]} />
        <meshStandardMaterial map={tex} roughness={0.9} />
      </mesh>
      <B p={[0, postH + h + 0.045, 0]} s={[w + 0.1, 0.09, 0.2]} c="#F2F7FC" rough={1} />
    </group>
  );

const Crystal: React.FC<{ p: V3; s?: number; rot?: V3; glow?: number }> =
  ({ p, s = 1, rot = [0.3, 0, 0.2], glow = 0.7 }) => (
    <mesh position={p} rotation={rot} scale={s} castShadow>
      <coneGeometry args={[0.09, 0.42, 5]} />
      <meshStandardMaterial color="#DFF2FF" roughness={0.15}
        emissive="#7FC4F0" emissiveIntensity={glow} flatShading
        transparent opacity={0.92} />
    </mesh>
  );

/* S09 belahan tanah permafrost lebar: salju -> tanah -> es dalam,
   kabin tiang di atas, kristal berkilau di muka lapisan */
const PermafrostCut: React.FC<{ f: number }> = ({ f }) => {
  const layers: [string, number, string][] = [
    ["#F2F7FC", 0.28, "#000000"], ["#7A6650", 0.40, "#000000"],
    ["#5E5040", 0.50, "#1E4E7E"], ["#7FB6E4", 0.55, "#1E4E7E"],
    ["#2E5E94", 0.62, "#143A66"],
  ];
  let y = 2.35;
  return (
    <group position={[-0.35, 0, -21.6]}>
      {layers.map(([c, h, em], i) => {
        y -= h / 2; const cy = y; y -= h / 2;
        return (
          <mesh key={i} position={[0, cy, 0]} castShadow receiveShadow>
            <boxGeometry args={[5.2 - i * 0.14, h, 1.25]} />
            <meshStandardMaterial color={c} roughness={0.34} metalness={0.05}
              transparent opacity={0.96} emissive={em} emissiveIntensity={0.4} />
          </mesh>
        );
      })}
      {/* kristal di muka lapisan es */}
      {Array.from({ length: 18 }).map((_, i) => (
        <Crystal key={i}
          p={[-2.3 + ((i * 53) % 46) / 10, 0.35 + ((i * 29) % 15) / 10, 0.66]}
          s={0.8 + (i % 3) * 0.35 + Math.sin(f * 0.12 + i * 1.7) * 0.08}
          rot={[0.5, i * 1.13, 0.35]} glow={0.55 + (i % 4) * 0.18} />
      ))}
      {/* gugus kristal besar di kaki belahan */}
      {[[-2.75, -20.55], [2.45, -20.6]].map(([x, z], gi) => (
        <group key={gi} position={[x + 0.35, 0, z + 21.6]}>
          {[0, 1, 2, 3].map((i) => (
            <Crystal key={i} p={[(i - 1.5) * 0.22, 0.30 + (i % 2) * 0.16, (i % 3) * 0.12]}
              s={1.5 - i * 0.22} rot={[0.15, i * 0.9, (i - 1.5) * 0.28]} glow={0.9} />
          ))}
        </group>
      ))}
      {/* landasan + tiang pancang menembus ke lapisan es */}
      <B p={[0, 2.46, 0]} s={[5.1, 0.22, 1.45]} c="#8A4A2B" rough={0.9} />
      {[-2.1, -0.75, 0.75, 2.1].map((x, i) => (
        <Cyl key={i} p={[x, 1.55, 0.35]} rt={0.075} rb={0.075} h={2.1} c="#4E3A28" rough={1} />
      ))}
      {/* kabin kecil di atas tiang (kiri), jendela hangat */}
      <group position={[-1.65, 2.57, 0]}>
        <B p={[0, 0.52, 0]} s={[1.55, 1.04, 1.15]} c="#D9532B" rough={0.9} />
        <mesh position={[0, 1.28, 0]} rotation={[0, Math.PI / 4, 0]} scale={[1.25, 1, 0.95]} castShadow>
          <coneGeometry args={[1.02, 0.55, 4]} />
          <meshStandardMaterial color="#3A3F4A" roughness={0.85} flatShading />
        </mesh>
        <B p={[0, 1.58, 0]} s={[0.5, 0.09, 0.5]} c="#F7FAFF" rough={1} />
        <B p={[0.32, 0.55, 0.60]} s={[0.42, 0.46, 0.05]} c="#FFE2B0"
          emissive="#FFAA44" ei={1.7} rough={0.35} />
        <B p={[-0.38, 0.45, 0.60]} s={[0.40, 0.90, 0.05]} c="#7A4E2A" rough={0.9} />
      </group>
      <pointLight position={[0, 0.9, 1.6]} intensity={10} distance={7} color="#7FC4F0" />
    </group>
  );
};

/* peti kayu sopan (simbolis, tanpa jenazah) */
const coffinShape = (s: number) => {
  const sh = new THREE.Shape();
  const pts: [number, number][] = [
    [-1.28, -0.30], [-0.95, -0.44], [0.75, -0.44], [1.28, -0.26],
    [1.28, 0.26], [0.75, 0.44], [-0.95, 0.44], [-1.28, 0.30],
  ];
  pts.forEach(([x, y], i) => (i === 0 ? sh.moveTo(x * s, y * s) : sh.lineTo(x * s, y * s)));
  sh.closePath();
  return sh;
};
const Coffin: React.FC<{ p: V3 }> = ({ p }) => (
  <group position={p}>
    <mesh rotation={[-Math.PI / 2, 0, 0]} castShadow>
      <extrudeGeometry args={[coffinShape(1), { depth: 0.52, bevelEnabled: false }]} />
      <meshStandardMaterial color="#7A4E2A" roughness={0.85} />
    </mesh>
    <mesh position={[0, 0.52, 0]} rotation={[-Math.PI / 2, 0, 0]} castShadow>
      <extrudeGeometry args={[coffinShape(0.93), { depth: 0.14, bevelEnabled: false }]} />
      <meshStandardMaterial color="#96683A" roughness={0.8} />
    </mesh>
    {/* salib inlay sopan di tutup + pegangan kuningan */}
    <B p={[-0.55, 0.675, 0]} s={[0.09, 0.025, 0.42]} c="#E8D9B8" rough={0.6} />
    <B p={[-0.55, 0.675, 0]} s={[0.34, 0.025, 0.09]} c="#E8D9B8" rough={0.6} />
    {[-0.8, 0, 0.8].map((x, i) => (
      <B key={i} p={[x, 0.30, 0.47]} s={[0.30, 0.07, 0.05]} c="#C9A227" metal={0.7} rough={0.35} />
    ))}
    <B p={[0, 0.70, 0]} s={[2.2, 0.05, 0.7]} c="#F2F7FC" rough={1} opacity={0.55} />
  </group>
);

/* partikel virus bercahaya: bola berduri */
const Virus: React.FC<{ p: V3; r: number; f: number; col?: string }> =
  ({ p, r, f, col = "#3FE8A0" }) => {
    const spikes = Array.from({ length: 24 }).map((_, i) => {
      const yy = 1 - (i / 23) * 2, rad = Math.sqrt(Math.max(0, 1 - yy * yy));
      const th = i * 2.39996;
      const dir = new THREE.Vector3(Math.cos(th) * rad, yy, Math.sin(th) * rad);
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      return { dir, q };
    });
    const pulse = 1 + Math.sin(f * 0.22) * 0.06;
    return (
      <group position={p} scale={pulse} rotation={[f * 0.008, f * 0.013, 0]}>
        <Sph p={[0, 0, 0]} r={r} c={col} emissive={col} ei={0.85} rough={0.35} />
        {spikes.map(({ q }, i) => (
          <group key={i} quaternion={q}>
            <mesh position={[0, r * 1.22, 0]}>
              <cylinderGeometry args={[r * 0.07, r * 0.11, r * 0.5, 8]} />
              <meshStandardMaterial color={col} emissive={col} emissiveIntensity={0.7} roughness={0.4} />
            </mesh>
            <Sph p={[0, r * 1.5, 0]} r={r * 0.17} c="#D8FFE8" emissive={col} ei={1.1} rough={0.3} />
          </group>
        ))}
        <sprite scale={[r * 4.6, r * 4.6, 1]}>
          <spriteMaterial map={glowTex()} color="#7FFFC4" transparent opacity={0.5} depthWrite={false} />
        </sprite>
      </group>
    );
  };

/* balok es bening berisi peti; tutup atas bisa dibuka (S14),
   embun beku + retakan cahaya merambat (S11), virus di dalam (S15) */
const IceBlock: React.FC<{
  f: number; openK?: number; frostK?: number; crackK?: number;
  coffin?: boolean; virus?: boolean;
}> = ({ f, openK = 0, frostK = 0, crackK = 0, coffin = true, virus = false }) => (
  <group position={[0.3, 0, -21.6]}>
    {/* alas salju + balok kayu */}
    <B p={[0, 0.30, 0]} s={[4.0, 0.60, 2.0]} c="#E8F0F8" rough={1} />
    {[-1.6, 1.6].map((x, i) => (
      <B key={i} p={[x, 0.66, 0]} s={[0.35, 0.14, 1.7]} c="#6E5133" rough={1} />
    ))}
    {coffin && <Coffin p={[0, 0.82, 0]} />}
    {virus && (
      <group>
        <Virus p={[0, 1.55, 0.18]} r={0.46} f={f} />
        <Virus p={[-1.25, 1.15, -0.1]} r={0.20} f={f + 40} col="#FF8FA3" />
        <Virus p={[1.30, 1.95, -0.15]} r={0.24} f={f + 80} col="#FFD24A" />
        <Virus p={[1.05, 1.02, 0.25]} r={0.15} f={f + 15} />
        <pointLight position={[0, 1.6, 0.9]} intensity={16} distance={7} color="#3FE8A0" />
      </group>
    )}
    {/* badan es bawah + tutup es berengsel di belakang */}
    <mesh position={[0, 1.32, 0]} castShadow>
      <boxGeometry args={[3.5, 1.24, 1.5]} />
      <meshStandardMaterial color="#BFE6FF" transparent opacity={0.36}
        roughness={0.12} metalness={0.05} emissive="#2E6E9E" emissiveIntensity={0.22} />
    </mesh>
    <group position={[0, 1.94, -0.75]} rotation={[-openK * 1.85, 0, 0]}>
      <mesh position={[0, 0.23, 0.75]} castShadow>
        <boxGeometry args={[3.5, 0.46, 1.5]} />
        <meshStandardMaterial color="#D6F0FF" transparent opacity={0.48}
          roughness={0.10} metalness={0.05} emissive="#3E8EC6" emissiveIntensity={0.28} />
      </mesh>
      <B p={[0, 0.50, 0.75]} s={[3.3, 0.09, 1.3]} c="#F7FAFF" rough={1} opacity={0.9} />
      {/* pegangan besi tutup */}
      <B p={[0, 0.23, 1.53]} s={[0.9, 0.09, 0.09]} c="#2A2D36" metal={0.65} rough={0.4} />
    </group>
    {/* tepi es berkilau */}
    {([-1.75, 1.75] as const).map((x) => (
      <B key={x} p={[x, 1.55, 0.75]} s={[0.07, 1.7, 0.07]} c="#EAF7FF"
        emissive="#9FD4F2" ei={0.8} rough={0.2} opacity={0.85} />
    ))}
    {/* embun beku merambat di muka depan */}
    {frostK > 0 && Array.from({ length: 10 }).map((_, i) => {
      const k = clamp01(frostK * 1.5 - i * 0.055);
      if (k <= 0) return null;
      const px = -1.45 + (i % 5) * 0.72, py = 1.05 + Math.floor(i / 5) * 0.85;
      return (
        <mesh key={i} position={[px, py, 0.765]} scale={[0.35 + k * 0.55, 0.35 + k * 0.55, 1]}>
          <planeGeometry args={[1.05, 1.05]} />
          <meshBasicMaterial map={frostTex()} transparent opacity={0.10 + k * 0.34} depthWrite={false} />
        </mesh>
      );
    })}
    {/* retakan cahaya */}
    {crackK > 0 && (
      <mesh position={[0, 1.55, 0.78]}>
        <planeGeometry args={[3.5, 1.7]} />
        <meshBasicMaterial map={crackTex()} transparent
          opacity={crackK * (0.5 + Math.sin(f * 0.3) * 0.18)} depthWrite={false} />
      </mesh>
    )}
    {openK > 0.05 && (
      <group>
        <pointLight position={[0, 2.1, 0.6]} intensity={8 + openK * 14} distance={8} color="#BFE6FF" />
        {[0, 1, 2].map((i) => {
          const k = ((f * 0.02 + i / 3) % 1 + 1) % 1;
          return (
            <sprite key={i} position={[-0.8 + i * 0.8, 2.0 + k * 0.9, 0.35]}
              scale={[1.1 + k * 1.3, 0.7 + k * 0.8, 1]}>
              <spriteMaterial map={puffTex()} color="#EAF6FF" transparent
                opacity={0.5 * openK * (1 - k)} depthWrite={false} />
            </sprite>
          );
        })}
      </group>
    )}
  </group>
);

/* kaca pembesar 3D: cincin torus + kaca + gagang */
const Magnifier: React.FC<{ p: V3; f: number }> = ({ p, f }) => (
  <group position={p} rotation={[Math.sin(f * 0.05) * 0.08, Math.sin(f * 0.04) * 0.14, -0.12]}>
    <mesh castShadow>
      <torusGeometry args={[0.82, 0.075, 14, 44]} />
      <meshStandardMaterial color="#8A5A2B" metalness={0.75} roughness={0.32} />
    </mesh>
    <mesh position={[0, 0, 0.01]}>
      <circleGeometry args={[0.80, 44]} />
      <meshStandardMaterial color="#DFF4FF" transparent opacity={0.20}
        roughness={0.05} metalness={0.1} emissive="#9FD4F2" emissiveIntensity={0.25}
        side={THREE.DoubleSide} />
    </mesh>
    {/* kilau kaca */}
    <mesh position={[-0.34, 0.36, 0.03]} rotation={[0, 0, -0.7]} scale={[1, 0.32, 1]}>
      <circleGeometry args={[0.34, 24]} />
      <meshBasicMaterial color="#FFFFFF" transparent opacity={0.35} depthWrite={false} />
    </mesh>
    <group position={[0.58, -0.58, 0]} rotation={[0, 0, -0.78]}>
      <Cyl p={[0, -0.52, 0]} rt={0.075} rb={0.09} h={1.05} c="#5E3A1E" rough={0.7} />
      <Sph p={[0, -1.08, 0]} r={0.11} c="#8A5A2B" metal={0.6} rough={0.4} />
      <Cyl p={[0, -0.06, 0]} rt={0.10} rb={0.10} h={0.16} c="#C9A227" metal={0.8} rough={0.3} />
    </group>
  </group>
);

/* ---------- komposisi ----------
   SceneAt(t): satu adegan utuh pada waktu t (deterministik).
   Bagian2: memilih adegan + TRANSISI antar-segmen. Selama jendela
   transisi (±0,6 dtk mengangkangi batas kalimat) adegan keluar dan
   masuk dirender bertumpuk dengan efek bervariatif:
   - frost   : dissolve berkabut es + blur meleleh (S09->S10)
   - pulse   : denyut cahaya lembut, kamera berlanjut (S10->S11)
   - dipblue : celup biru malam (S11->S12)
   - lantern : lingkaran cahaya lentera membuka (S12->S13)
   - snow    : sapuan salju dari kiri (S13->S14)
   - iris    : iris hijau virus membuka (S14->S15) */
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
  const night = t >= 9.96 && t < 16.82;

  /* tokoh utama: di pinggir bingkai, tidak menutupi elemen penjelasan */
  let charPos: V3 = [-1.95, 0, -17.9];
  let charRot = 2.79, walk = 0;
  let pose: "idle" | "lantern" | "wave" | "rifle" = "lantern";
  if (t < 4.20) { /* S09 menyaksikan belahan dari kiri depan */ }
  else if (t < 9.96) { charPos = [-1.85, 0, -18.7]; charRot = 2.62; pose = "idle"; }
  else if (t < 12.96) { /* S12 lajur bersih ke gerbang kuburan */
    const r = pathAt([[-1.15, -20.6], [-1.25, -23.4], [-1.85, -24.9], [-2.32, -25.55]], eSeg(9.96, 12.96));
    charPos = r.pos; walk = 1; pose = "lantern";
    charRot = angLerp(r.heading, -2.15, seg(12.45, 12.96));
  } else if (t < 16.82) { charPos = [-0.7, 0, -24.7]; charRot = -2.32; pose = "lantern"; }
  else if (t < 20.26) { charPos = [-1.9, 0, -19.4]; charRot = 2.72; pose = "idle"; }
  else { charPos = [-1.9, 0, -19.0]; charRot = 2.88; pose = "idle"; }

  const frostK = eSeg(8.05, 9.85);
  const crackK = eSeg(8.55, 9.9);
  const openK = eSeg(17.15, 19.9);
  const crossIdx = Math.min(6, Math.floor(seg(13.15, 16.65) * 7));
  const crossPulse = 0.75 + Math.sin(f * 0.45) * 0.25;
  const years = [1918, 1940, 1970, 2000, 2020, 2026];

  return (
    <Canvas45 camPos={cam} fov={fov} bg={night ? "#0A1834" : "#33507E"}
      exposure={night ? 1.08 : 1.18} camFar={260}>
      <World f={f} night={night} cemetery1918={t >= 12.96 && t < 16.82} />
      {night && <fog attach="fog" args={["#16294D", 15, 58]} />}
      <StickChar pos={charPos} rotY={charRot} phase={f * 0.30}
        pose={pose} walk={walk} />

      {/* ===== S09 permafrost ===== */}
      {t < 4.20 && (
        <group>
          <PermafrostCut f={f} />
          <Board p={[0.45, 0, -22.55]} rotY={0.04} w={3.4} h={1.15}
            tex={boardTex("b2-permafrost", ["PERMAFROST"], 168)} postH={2.95} />
          <group position={[2.55, 0, -22.35]} rotation={[0, -0.22, 0]}>
            <Cyl p={[0, 0.55, -0.08]} rt={0.06} rb={0.08} h={1.1} c="#4E3A28" rough={1} />
            <mesh position={[0, 2.15, 0]} castShadow>
              <boxGeometry args={[0.92, 2.55, 0.09]} />
              <meshStandardMaterial map={thermoTex()} roughness={0.65} />
            </mesh>
            <B p={[0, 3.48, 0]} s={[1.02, 0.09, 0.2]} c="#F2F7FC" rough={1} />
            <pointLight position={[0, 2.1, 0.8]} intensity={7} distance={6} color="#BFE6FF" />
          </group>
        </group>
      )}

      {/* ===== S10–S11 peti dalam es + kalender + embun beku ===== */}
      {t >= 4.20 && t < 9.96 && (
        <group>
          <IceBlock f={f} frostK={t >= 7.16 ? frostK : 0} crackK={t >= 7.16 ? crackK : 0} />
          {t < 7.60 && years.map((yr, i) => {
            const a = t * 0.55 + (i / years.length) * Math.PI * 2;
            const px = 0.3 + Math.cos(a) * 2.35;
            const py = 2.85 + Math.sin(a) * 0.6 + Math.sin(t * 1.6 + i * 1.9) * 0.08;
            const pz = -21.6 + Math.sin(a) * 0.9;
            const fade = t > 7.16 ? 1 - seg(7.16, 7.6) : 1;
            return (
              <mesh key={yr} position={[px, py, pz]}
                rotation={[Math.sin(t * 1.2 + i) * 0.25, Math.cos(a) * 0.45, Math.sin(t * 0.9 + i * 2.1) * 0.3]}>
                <planeGeometry args={[0.72, 0.94]} />
                <meshStandardMaterial map={calTex(yr)} side={THREE.DoubleSide}
                  roughness={0.85} transparent opacity={fade} />
              </mesh>
            );
          })}
        </group>
      )}

      {/* ===== S12–S13 kuburan malam: kabut rendah ===== */}
      {night && Array.from({ length: 8 }).map((_, i) => (
        <sprite key={i}
          position={[-4.6 + (i % 4) * 2.1 + Math.sin(f * 0.012 + i * 2.3) * 0.9,
            0.55 + (i % 3) * 0.30, -24.5 - Math.floor(i / 4) * 4.5]}
          scale={[5.2, 1.7, 1]}>
          <spriteMaterial map={puffTex()} color="#AFC6E8" transparent
            opacity={0.20} depthWrite={false} />
        </sprite>
      ))}

      {/* ===== S13 sorotan lentera bergilir + siluet penambang ===== */}
      {t >= 12.96 && t < 16.82 && (
        <group>
          {CROSSES.map(([cx, cz], i) => {
            const wp = cemWorld(cx, cz);
            const active = i === crossIdx;
            return (
              <group key={i} position={[wp[0], wp[1], wp[2]]} rotation={[0, 0.22, 0]} scale={1.25}>
                <B p={[0, 0.62, 0.055]} s={[0.10, 1.02, 0.03]} c="#FFE2A0"
                  emissive="#FFAA44" ei={active ? 2.2 * crossPulse : 0.12}
                  rough={0.4} opacity={active ? 0.92 : 0.14} />
                <B p={[0, 0.82, 0.055]} s={[0.54, 0.10, 0.03]} c="#FFE2A0"
                  emissive="#FFAA44" ei={active ? 2.2 * crossPulse : 0.12}
                  rough={0.4} opacity={active ? 0.92 : 0.14} />
                {active && (
                  <group>
                    <sprite position={[0, 0.72, 0.25]} scale={[1.9 * crossPulse, 1.9 * crossPulse, 1]}>
                      <spriteMaterial map={glowTex()} transparent opacity={0.85} depthWrite={false} />
                    </sprite>
                    <pointLight position={[0, 0.9, 0.9]} intensity={20} distance={7} color="#FFB060" />
                  </group>
                )}
              </group>
            );
          })}
          {[0, 1].map((i) => {
            const k = seg(13.0 + i * 1.15, 16.8);
            const mx = lerp(-9.2, -1.8, easeInOutSoft(k));
            return (
              <sprite key={i}
                position={[mx, 1.35 + Math.abs(Math.sin(f * 0.16 + i * 2)) * 0.07, -32.9 - i * 0.7]}
                scale={[0.95, 1.66, 1]}>
                <spriteMaterial map={minerTex()} transparent opacity={0.52} depthWrite={false} />
              </sprite>
            );
          })}
        </group>
      )}

      {/* ===== S14 ilmuwan membuka lapisan es ===== */}
      {t >= 16.82 && t < 20.26 && (
        <group>
          <IceBlock f={f} openK={openK} frostK={0.35} />
          <StickChar pos={[1.85, 0, -20.85]} rotY={-2.02} phase={f * 0.30}
            pose="idle" walk={0} shirt="#FF7A1A" face="calm" />
          <group position={[2.75, 0, -22.15]}>
            {[0, 1, 2].map((i) => (
              <Cyl key={i} p={[Math.cos(i * 2.1) * 0.34, 0.75, Math.sin(i * 2.1) * 0.34]}
                rt={0.03} rb={0.03} h={1.55} r={[Math.sin(i * 2.1) * 0.42, 0, -Math.cos(i * 2.1) * 0.42]}
                c="#2A2D36" metal={0.6} rough={0.45} />
            ))}
            <B p={[0, 1.62, 0]} s={[0.42, 0.30, 0.16]} r={[0.25, -0.5, 0]} c="#232833" metal={0.5} rough={0.45} />
            <B p={[-0.08, 1.60, 0.09]} s={[0.32, 0.21, 0.04]} r={[0.25, -0.5, 0]}
              c="#FFE2B0" emissive="#FFAA44" ei={2.6} rough={0.3} />
            <pointLight position={[-0.3, 1.7, 0.5]} intensity={18} distance={9} color="#FFC978" />
          </group>
          <group position={[2.55, 0, -20.35]} rotation={[0, 0.4, 0]}>
            <B p={[0, 0.24, 0]} s={[0.78, 0.48, 0.5]} c="#C62F2F" rough={0.6} />
            <B p={[0, 0.52, 0]} s={[0.82, 0.10, 0.54]} c="#8E1F1F" rough={0.6} />
            <B p={[0, 0.64, 0]} s={[0.42, 0.07, 0.09]} c="#2A2D36" metal={0.6} rough={0.4} />
          </group>
        </group>
      )}

      {/* ===== S15 jejak virus + kaca pembesar ===== */}
      {t >= 20.26 && (
        <group>
          <IceBlock f={f} coffin={false} virus frostK={0.22} />
          <Board p={[0.3, 0, -22.75]} rotY={0.03} w={3.1} h={1.35}
            tex={boardTex("b2-virus", ["JEJAK VIRUS", "1918"], 148)} postH={2.55} />
          <Magnifier
            p={[0.3 + Math.sin((t - 20.26) * 1.1) * 0.8,
              1.62 + Math.sin((t - 20.26) * 1.6) * 0.16, -20.42]}
            f={f} />
        </group>
      )}

      <RigCam pos={cam} look={look} fov={fov} />
    </Canvas45>
  );
};

type TransType = "frost" | "pulse" | "dipblue" | "lantern" | "snow" | "iris";
const TRANSITIONS: { at: number; type: TransType }[] = [
  { at: 4.20, type: "frost" },
  { at: 7.16, type: "pulse" },
  { at: 9.96, type: "dipblue" },
  { at: 12.96, type: "lantern" },
  { at: 16.82, type: "snow" },
  { at: 20.26, type: "iris" },
];
const TRANS_DUR = 0.62; // mengangkangi batas: mulai at-0.27, selesai at+0.35

const smooth = (a: number, b: number, x: number) => easeInOutSoft(clamp01((x - a) / (b - a)));

export const Bagian2: React.FC = () => {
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
      case "frost":
        inStyle = { opacity: smooth(0, 1, k), filter: `blur(${(1 - k) * 16}px)`, transform: `scale(${1.045 - k * 0.045})` };
        outStyle = { filter: `blur(${k * 10}px)`, transform: `scale(${1 + k * 0.03})` };
        overlay = { background: "radial-gradient(ellipse 90% 70% at 50% 45%, rgba(230,246,255,0.85), rgba(160,205,240,0.35) 60%, rgba(120,180,230,0) 100%)", opacity: bell * 0.5 };
        break;
      case "pulse":
        overlay = { background: "radial-gradient(ellipse 80% 60% at 50% 48%, rgba(255,240,205,0.8), rgba(255,220,170,0) 70%)", opacity: bell * 0.28 };
        break;
      case "dipblue":
        inStyle = { opacity: smooth(0.32, 1, k) };
        overlay = { background: "linear-gradient(180deg, #0A1834, #12264A)", opacity: bell * 0.94 };
        break;
      case "lantern":
        inStyle = { clipPath: `circle(${k * 135}% at 50% 60%)` };
        overlay = { background: "radial-gradient(circle at 50% 60%, rgba(255,190,100,0.85), rgba(255,160,70,0) 55%)", opacity: bell * 0.42 };
        break;
      case "snow": // dissolve kabut salju (acuan Mind Sebentar: dissolve dominan)
        inStyle = { opacity: smooth(0, 1, k), filter: `blur(${(1 - k) * 12}px)`, transform: `scale(${1.03 - k * 0.03})` };
        outStyle = { filter: `blur(${k * 8}px)` };
        overlay = { background: "radial-gradient(ellipse 95% 75% at 50% 50%, rgba(248,251,255,0.9), rgba(220,235,250,0.3) 65%, rgba(210,230,250,0) 100%)", opacity: bell * 0.55 };
        break;
      case "iris":
        inStyle = { clipPath: `circle(${k * 135}% at 50% 46%)`, filter: `blur(${(1 - k) * 8}px)` };
        overlay = { background: "radial-gradient(circle at 50% 46%, rgba(120,255,190,0.7), rgba(60,220,150,0) 55%)", opacity: bell * 0.38 };
        break;
    }
  }
  const doubleRender = tr && tr.type !== "pulse";
  // fade masuk lembut dari Bagian 1 + fade keluar menuju Bagian 3
  const edgeFade = t < 0.5 ? (1 - t / 0.5) * 0.5 : t > 22.72 ? ((t - 22.72) / 0.45) * 0.45 : 0;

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
      {edgeFade > 0 && (
        <AbsoluteFill style={{ pointerEvents: "none", background: "#0E1E3E", opacity: edgeFade }} />
      )}
      <CineGrade />
    </PhotoLoader>
  );
};
