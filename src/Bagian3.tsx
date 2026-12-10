import React from "react";
import * as THREE from "three";
import { useCurrentFrame } from "remotion";
import { Canvas45, CineGrade } from "./shell";
import { RigCam, ctex, clamp01, lerp, lerpV, easeInOutSoft, lcg, type V3 } from "./rig";
import { PhotoLoader } from "./phototex";
import { World, StickChar, B, Cyl, Sph } from "./Longyear";

export const B3_FRAMES = 708; // 0–23,60 dtk @30fps (S16–S24)
const FPS = 30;

/* TANPA subtitle narasi (keputusan Falken): teks hanya dalam-dunia
   (papan WASPADA, papan RUMAH SAKIT, label panel 2D, balon pikir).
   Semua gerak deterministik fungsi frame; jalur tokoh selalu di
   lajur jalan / celah kosong, tidak menabrak properti. */

type Shot = {
  a: number; b: number;
  camA: V3; camB: V3; lookA: V3; lookB: V3; fovA: number; fovB: number;
};
const SHOTS: Shot[] = [
  // S16 virus meredup/pecah + papan WASPADA dipasang, bidikan lebar jalan
  { a: 0, b: 3.10, camA: [5.2, 3.8, -0.8], camB: [3.6, 2.9, -3.4], lookA: [0.1, 1.5, -8.8], lookB: [0.35, 1.45, -9.2], fovA: 54, fovB: 50 },
  // S17 gerbang kuburan ditutup + rantai/gembok membeku
  { a: 3.10, b: 6.06, camA: [2.4, 3.6, -16.8], camB: [-0.4, 2.9, -19.6], lookA: [-4.3, 1.1, -27.6], lookB: [-4.7, 1.05, -27.4], fovA: 54, fovB: 50 },
  // S18 tokoh menatap kamera, balon "Terus gimana?", angin salju
  { a: 6.06, b: 8.46, camA: [2.2, 2.7, -8.4], camB: [1.15, 2.25, -9.9], lookA: [-0.3, 1.6, -15.2], lookB: [-0.35, 1.55, -15.2], fovA: 52, fovB: 48 },
  // S19 panel 2D rute jenazah (kamera dunia hanya drift lambat di balik panel)
  { a: 8.46, b: 11.68, camA: [4.5, 5.5, -6], camB: [2.5, 6.5, -12], lookA: [0, 1, -18], lookB: [-1, 1, -24], fovA: 54, fovB: 52 },
  // S20 panel 2D pesawat ambulans ke Tromsø
  { a: 11.68, b: 14.08, camA: [2.5, 6.5, -12], camB: [0.5, 5.0, -8], lookA: [-1, 1, -24], lookB: [1.5, 1.2, -16], fovA: 52, fovB: 52 },
  // S21 rumah sakit mungil dibangun, kamera orbit menyeberangi jalan
  { a: 14.08, b: 17.00, camA: [-3.2, 4.0, -8.6], camB: [-3.6, 3.1, -20.2], lookA: [4.6, 1.5, -15.6], lookB: [4.9, 1.4, -16.4], fovA: 54, fovB: 52 },
  // S22 ibu hamil berkoper menuju pesawat 3D di fjord, melambai
  { a: 17.00, b: 19.58, camA: [4.4, 3.4, -7.8], camB: [1.8, 3.8, -11.2], lookA: [-3.2, 1.2, -16.6], lookB: [-4.6, 1.2, -18.2], fovA: 54, fovB: 52 },
  // S23 ranjang bayi kosong + mobile berputar pelan
  { a: 19.58, b: 21.62, camA: [2.4, 3.2, -6.8], camB: [0.4, 2.7, -17.4], lookA: [-3.5, 1.15, -12.8], lookB: [-3.7, 1.1, -12.8], fovA: 52, fovB: 50 },
  // S24 kuburan sunyi, bunga beku, drone mundur melebar
  { a: 21.62, b: 23.60, camA: [0.2, 2.7, -19.2], camB: [8.2, 11.5, -4.5], lookA: [-4.7, 1.0, -27.6], lookB: [-3.2, 0.8, -25.5], fovA: 50, fovB: 56 },
];

/* ---------- tekstur papan (gaya Bagian1) ---------- */
const boardTex = (key: string, draw: (g: CanvasRenderingContext2D) => void) =>
  ctex(key, 1024, 640, (g) => {
    g.fillStyle = "#4E3A28"; g.fillRect(0, 0, 1024, 640);
    for (let y = 0; y < 640; y += 92) {
      g.fillStyle = y % 184 ? "#553F2C" : "#483322"; g.fillRect(0, y, 1024, 88);
      g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(0, y + 86, 1024, 6);
    }
    g.strokeStyle = "#E8D9B8"; g.lineWidth = 8; g.strokeRect(18, 18, 988, 604);
    draw(g);
  });

const waspadaTex = () => boardTex("b3-waspada", (g) => {
  // segitiga peringatan kuning
  g.fillStyle = "#FFC61A"; g.strokeStyle = "#1D2A4A"; g.lineWidth = 16; g.lineJoin = "round";
  g.beginPath(); g.moveTo(512, 62); g.lineTo(742, 452); g.lineTo(282, 452); g.closePath();
  g.fill(); g.stroke();
  g.fillStyle = "#1D2A4A"; g.textAlign = "center";
  g.font = "900 300px Arial"; g.fillText("!", 512, 428);
  g.fillStyle = "#FFF3D8"; g.font = "900 128px Arial";
  g.fillText("WASPADA", 512, 582);
});

const hospitalTex = () => ctex("b3-hospital", 1024, 400, (g) => {
  g.fillStyle = "#F7FAFD"; g.fillRect(0, 0, 1024, 400);
  g.strokeStyle = "#C62F2F"; g.lineWidth = 14; g.strokeRect(16, 16, 992, 368);
  g.fillStyle = "#C62F2F";
  g.fillRect(108, 92, 74, 216); g.fillRect(37, 163, 216, 74);
  g.fillStyle = "#16324F"; g.textAlign = "center";
  g.font = "900 118px Arial"; g.fillText("RUMAH", 640, 182);
  g.fillText("SAKIT", 640, 318);
});

const bottleSignTex = () => ctex("b3-bottle", 512, 512, (g) => {
  g.fillStyle = "#F4EFE2"; g.beginPath(); g.arc(256, 256, 244, 0, Math.PI * 2); g.fill();
  // botol susu sederhana
  g.fillStyle = "#7FB6E4";
  g.beginPath();
  g.moveTo(206, 150); g.lineTo(306, 150); g.lineTo(326, 240);
  g.lineTo(326, 392); g.quadraticCurveTo(326, 424, 294, 424);
  g.lineTo(218, 424); g.quadraticCurveTo(186, 424, 186, 392);
  g.lineTo(186, 240); g.closePath(); g.fill();
  g.fillStyle = "#E8A33D"; g.beginPath();
  g.moveTo(222, 150); g.quadraticCurveTo(256, 62, 290, 150); g.closePath(); g.fill();
  g.fillStyle = "rgba(255,255,255,.75)"; g.fillRect(202, 262, 108, 26);
  g.fillRect(202, 316, 108, 26);
  // lingkaran + coret merah
  g.strokeStyle = "#C62F2F"; g.lineWidth = 46;
  g.beginPath(); g.arc(256, 256, 212, 0, Math.PI * 2); g.stroke();
  g.lineWidth = 42; g.beginPath(); g.moveTo(106, 406); g.lineTo(406, 106); g.stroke();
});

const bubbleTex = () => ctex("b3-bubble", 768, 512, (g) => {
  g.clearRect(0, 0, 768, 512);
  g.fillStyle = "#FFFFFF"; g.strokeStyle = "#1D2A4A"; g.lineWidth = 10;
  // awan pikir
  const blobs: [number, number, number][] = [
    [384, 196, 168], [228, 228, 104], [540, 228, 104], [300, 128, 96], [468, 128, 96],
  ];
  for (const [x, y, r] of blobs) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
  g.beginPath(); g.ellipse(384, 210, 300, 150, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(384, 210, 300, 150, 0, 0, Math.PI * 2); g.stroke();
  // ekor titik pikir
  for (const [x, y, r] of [[196, 392, 34], [140, 442, 22], [96, 478, 13]] as [number, number, number][]) {
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); g.stroke();
  }
  g.fillStyle = "#16324F"; g.textAlign = "center";
  g.font = "900 104px Arial";
  g.fillText("Terus", 384, 196);
  g.fillText("gimana?", 384, 310);
});

/* ---------- jalur berjalan bersih (adaptasi Bagian1) ---------- */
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

/* ---------- panel 2D rute pesawat (adaptasi Plane2DRoute Bagian1) ----------
   S19: peti kecil sopan tergantung di bawah pesawat + label tujuan
   DARATAN NORWEGIA. S20: pesawat ambulans palang merah -> TROMSØ. */
const RoutePanel: React.FC<{
  t: number; t0: number; dur: number; dest: string[]; variant: "coffin" | "ambulance";
}> = ({ t, t0, dur, dest, variant }) => {
  const k = easeInOutSoft(clamp01((t - t0 - 0.08) / (dur - 0.35)));
  const x0 = 190, y0 = 1420, x1 = 540, y1 = 600, x2 = 890, y2 = 1420;
  const q = (a: number, b: number, c: number) =>
    (1 - k) * (1 - k) * a + 2 * (1 - k) * k * b + k * k * c;
  const px = q(x0, x1, x2), py = q(y0, y1, y2);
  const dx = 2 * (1 - k) * (x1 - x0) + 2 * k * (x2 - x1);
  const dy = 2 * (1 - k) * (y1 - y0) + 2 * k * (y2 - y1);
  const ang = Math.atan2(dy, dx) * 180 / Math.PI;
  const bob = Math.sin(t * 7) * 7;
  const gid = `sky2d-${variant}`;
  const houses = (baseX: number, cols: string[]) => cols.map((c, i) => {
    const x = baseX + i * 80;
    return (
      <g key={i}>
        <rect x={x} y="1360" width="66" height="120" fill={c} />
        <polygon points={`${x - 8},1362 ${x + 33},1306 ${x + 74},1362`} fill="#3A3F4A" />
        <rect x={x + 22} y="1400" width="22" height="26" fill="#FFE2B0" />
      </g>
    );
  });
  return (
    <svg viewBox="0 0 1080 1920" style={{
      position: "absolute", inset: 0, width: "100%", height: "100%",
      fontFamily: "Arial, sans-serif",
    }}>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#274E7E" />
          <stop offset="0.55" stopColor="#7E97BC" />
          <stop offset="0.8" stopColor="#F0A184" />
          <stop offset="1" stopColor="#F9C49A" />
        </linearGradient>
      </defs>
      <rect width="1080" height="1920" fill={`url(#${gid})`} />
      <polygon points="0,1500 240,1180 430,1500" fill="#54698C" />
      <polygon points="650,1500 860,1150 1080,1500" fill="#46597C" />
      <polygon points="240,1180 310,1290 170,1290" fill="#EDF5FD" />
      <polygon points="860,1150 940,1270 780,1270" fill="#EDF5FD" />
      <rect y="1480" width="1080" height="440" fill="#EDF5FD" />
      {[[180, 420, 1], [820, 330, 0.8], [560, 240, 0.65], [300, 760, 0.55]].map(([x, y, s], i) => (
        <g key={i} transform={`translate(${x + Math.sin(t * 0.7 + i * 2) * 14} ${y}) scale(${s})`} fill="#FFFFFF" opacity="0.92">
          <ellipse cx="0" cy="0" rx="105" ry="42" />
          <ellipse cx="-62" cy="14" rx="66" ry="32" />
          <ellipse cx="64" cy="14" rx="72" ry="34" />
        </g>
      ))}
      {houses(70, ["#D9532B", "#E8A33D", "#3E7CB1"])}
      <rect x="30" y="1520" width="344" height="86" rx="14" fill="#4E3A28" />
      <text x="202" y="1576" textAnchor="middle" fontSize="37" fontWeight="900" fill="#FFF3D8">LONGYEARBYEN</text>
      {houses(742, ["#4E9B6A", "#C94F6D", "#E8A33D"])}
      <rect x="706" y="1520" width="344" height={dest.length > 1 ? 150 : 86} rx="14" fill="#4E3A28" />
      {dest.map((line, i) => (
        <text key={i} x="878" y={dest.length > 1 ? 1582 + i * 58 : 1578}
          textAnchor="middle" fontSize={dest.length > 1 ? 44 : 48}
          fontWeight="900" fill="#FFF3D8">{line}</text>
      ))}
      {/* garis rute putus-putus + garis emas tergambar mengikuti pesawat */}
      <path d={`M ${x0} ${y0} Q ${x1} ${y1} ${x2} ${y2}`} fill="none"
        stroke="#FFFFFF" strokeWidth="8" strokeDasharray="24 20" strokeLinecap="round" opacity="0.55" />
      <path d={`M ${x0} ${y0} Q ${x1} ${y1} ${x2} ${y2}`} fill="none"
        stroke="#FFD24A" strokeWidth="12" strokeLinecap="round"
        pathLength={100} strokeDasharray={`${k * 100} 100`} opacity="0.98" />
      <circle cx={x0} cy={y0} r="17" fill="#FFFFFF" stroke="#C62F2F" strokeWidth="8" />
      <circle cx={x2} cy={y2} r="17" fill="#FFFFFF" stroke="#C62F2F" strokeWidth="8" />
      {/* pesawat 2D sederhana */}
      <g transform={`translate(${px} ${py + bob}) rotate(${ang})`}>
        <polygon points="-150,-8 -196,-72 -128,-70 -92,-16" fill="#00205B" />
        <polygon points="-148,14 -198,58 -128,62 -92,22" fill="#C62F2F" />
        <path d="M -160,0 Q -150,-42 -40,-46 L 110,-46 Q 196,-42 214,-12 Q 220,0 196,14 Q 150,40 60,42 L -90,42 Q -152,38 -160,0 Z"
          fill="#F2F7FC" stroke="rgba(20,40,70,.55)" strokeWidth="5" />
        <rect x="-120" y="24" width="290" height="11" fill="#C62F2F" />
        {[-40, -2, 36, 74, 112].map((x, i) => (
          <circle key={i} cx={x} cy="-16" r="10" fill="#16324F" />
        ))}
        <ellipse cx="172" cy="-20" rx="26" ry="13" fill="#16324F" transform="rotate(-14 172 -20)" />
        <polygon points="-10,34 62,34 112,112 44,116" fill="#D9532B" stroke="rgba(20,40,70,.45)" strokeWidth="4" />
        {variant === "ambulance" && (
          <g fill="#C62F2F">
            <rect x="-118" y="-34" width="17" height="52" />
            <rect x="-135" y="-17" width="52" height="17" />
          </g>
        )}
        {variant === "coffin" && (
          <g>
            {/* tali + peti kecil sopan dengan setangkai bunga */}
            <line x1="-52" y1="40" x2="-34" y2="104" stroke="#4E3A28" strokeWidth="5" />
            <line x1="52" y1="40" x2="34" y2="104" stroke="#4E3A28" strokeWidth="5" />
            <polygon points="-34,104 34,104 58,138 42,182 -42,182 -58,138"
              fill="#8A6A46" stroke="#4E3A28" strokeWidth="6" strokeLinejoin="round" />
            <polygon points="-34,104 34,104 46,128 -46,128" fill="#A8845C" />
            <circle cx="0" cy="150" r="13" fill="#F6E8D2" />
            {[0, 1, 2, 3, 4].map((i) => {
              const a = (i / 5) * Math.PI * 2;
              return <circle key={i} cx={Math.cos(a) * 17} cy={150 + Math.sin(a) * 17} r="10" fill="#E8B7C8" />;
            })}
          </g>
        )}
      </g>
    </svg>
  );
};

/* ---------- properti ---------- */
const Board: React.FC<{ p: V3; rotY?: number; w: number; h: number; tex: THREE.Texture; postH?: number }> =
  ({ p, rotY = 0, w, h, tex, postH = 1.1 }) => (
    <group position={p} rotation={[0, rotY, 0]}>
      {[-w * 0.34, w * 0.34].map((x, i) => (
        <Cyl key={i} p={[x, postH / 2, -0.06]} rt={0.055} rb={0.07} h={postH} c="#4E3A28" rough={1} />
      ))}
      <mesh position={[0, postH + h / 2, 0]} castShadow>
        <boxGeometry args={[w, h, 0.09]} />
        <meshStandardMaterial map={tex} roughness={0.9} />
      </mesh>
      <B p={[0, postH + h + 0.045, 0]} s={[w + 0.1, 0.09, 0.2]} c="#F2F7FC" rough={1} />
    </group>
  );

/* S16: partikel virus berdenyut, lalu meredup dan pecah jadi serpihan */
const VirusCloud: React.FC<{ t: number; f: number }> = ({ t, f }) => {
  const rnd = lcg(16016);
  const balls = Array.from({ length: 7 }).map(() => ({
    p: [(rnd() - 0.5) * 2.6, 2.15 + rnd() * 1.15, -8.7 + (rnd() - 0.5) * 1.6] as V3,
    r: 0.20 + rnd() * 0.17, ph: rnd() * 9,
  }));
  const dim = clamp01((t - 1.15) / 1.5);          // meredup
  const burst = easeInOutSoft(clamp01((t - 1.55) / 1.15)); // pecah
  const alive = 1 - burst;
  const shards = Array.from({ length: 26 }).map((_, i) => {
    const r2 = lcg(700 + i);
    const b = balls[i % balls.length];
    const dir: V3 = [(r2() - 0.5) * 2.4, r2() * 1.1 - 0.15, (r2() - 0.5) * 2.0];
    return {
      p: [b.p[0] + dir[0] * burst * 1.5,
        Math.max(0.08, b.p[1] + dir[1] * burst - burst * burst * 2.6),
        b.p[2] + dir[2] * burst * 1.5] as V3,
      rot: [burst * (2 + i), burst * (3 + i * 0.7), burst * i] as V3,
      s: 0.05 + r2() * 0.075,
    };
  });
  return (
    <group>
      {alive > 0.01 && balls.map((b, i) => {
        const pulse = 1 + Math.sin(f * 0.24 + b.ph) * 0.10 * (1 - dim);
        const rr = b.r * pulse * (1 - burst * 0.75);
        const bobY = Math.sin(f * 0.09 + b.ph) * 0.13;
        return (
          <group key={i} position={[b.p[0], b.p[1] + bobY, b.p[2]]}>
            <mesh castShadow>
              <icosahedronGeometry args={[rr, 1]} />
              <meshStandardMaterial color="#7A4FA3" roughness={0.55} flatShading
                emissive="#B45FE0" emissiveIntensity={0.85 * (1 - dim)}
                transparent opacity={0.96 * alive} />
            </mesh>
            {Array.from({ length: 8 }).map((_, j) => {
              const a = (j / 8) * Math.PI * 2 + b.ph;
              const el = Math.sin(j * 2.4 + b.ph) * 0.8;
              return (
                <Sph key={j}
                  p={[Math.cos(a) * rr * 1.28, Math.sin(el) * rr * 1.28, Math.sin(a) * rr * 1.28]}
                  r={rr * 0.30} c="#C94F6D" rough={0.5}
                  emissive="#E05F8A" ei={0.7 * (1 - dim)} opacity={0.96 * alive} />
              );
            })}
          </group>
        );
      })}
      {burst > 0.02 && shards.map((s, i) => (
        <mesh key={i} position={s.p} rotation={s.rot}>
          <tetrahedronGeometry args={[s.s]} />
          <meshStandardMaterial color={i % 2 ? "#9A7FB8" : "#C9A8C8"} roughness={0.8}
            flatShading transparent opacity={0.95 * (1 - clamp01((t - 2.55) / 0.5))} />
        </mesh>
      ))}
      <pointLight position={[0, 2.7, -8.7]} intensity={16 * (1 - dim)} distance={8} color="#C98AE8" />
    </group>
  );
};

/* Gerbang kuburan dalam koordinat lokal Cemetery (World: posisi
   [-5.6,0.45,-29.5], skala 1.25, rotY 0.22; celah gerbang x -0.45..0.45
   di z=2.15). closeK 0=terbuka lebar, 1=tertutup+rantai+gembok beku. */
const CemeteryGate: React.FC<{ closeK: number; frostK: number }> = ({ closeK, frostK }) => {
  const ang = lerp(-1.95, 0, easeInOutSoft(closeK));
  const chainK = clamp01((closeK - 0.72) / 0.28);
  return (
    <group position={[-5.6, 0.45, -29.5]} scale={1.25} rotation={[0, 0.22, 0]}>
      {/* pintu pagar berputar pada engsel kiri */}
      <group position={[-0.47, 0, 2.15]} rotation={[0, ang, 0]}>
        {[0.14, 0.47, 0.80].map((x, i) => (
          <B key={i} p={[x, 0.42, 0]} s={[0.09, 0.95, 0.09]} c="#6E5133" rough={1} />
        ))}
        {[0.68, 0.34].map((y) => (
          <B key={y} p={[0.47, y, 0]} s={[0.94, 0.07, 0.05]} c="#7A5C36" rough={1} />
        ))}
        <Sph p={[0.86, 0.52, 0.07]} r={0.055} c="#3A3F4A" rough={0.4} metal={0.6} />
        {/* salju di atas pintu */}
        <B p={[0.47, 0.93, 0]} s={[0.95, 0.07, 0.14]} c="#F2F7FC" rough={1} />
      </group>
      {/* rantai + gembok, membeku (lapisan es putih tumbuh) */}
      {chainK > 0.01 && (
        <group>
          {Array.from({ length: 9 }).map((_, i) => {
            const u = i / 8;
            const x = lerp(-0.52, 0.52, u);
            const y = 0.66 - Math.sin(u * Math.PI) * 0.13;
            return (
              <mesh key={i} position={[x, y, 2.24]}
                rotation={[0, i % 2 ? Math.PI / 2 : 0, (i % 2 ? 0.5 : -0.5)]}
                scale={chainK}>
                <torusGeometry args={[0.055, 0.016, 8, 14]} />
                <meshStandardMaterial color="#4A5058" roughness={0.45} metalness={0.7} />
              </mesh>
            );
          })}
          <group position={[0, 0.42, 2.28]} scale={chainK}>
            <mesh rotation={[0, 0, 0]} position={[0, 0.10, 0]}>
              <torusGeometry args={[0.075, 0.022, 8, 16, Math.PI]} />
              <meshStandardMaterial color="#8A93A0" roughness={0.35} metalness={0.8} />
            </mesh>
            <B p={[0, -0.05, 0]} s={[0.20, 0.24, 0.09]} c="#B8862B" rough={0.4} metal={0.65} />
            <Sph p={[0, -0.03, 0.055]} r={0.032} c="#2A1E33" rough={0.6} />
            {/* embun beku menutup gembok */}
            <B p={[0, 0.05, 0.02]} s={[0.22 * frostK, 0.10 * frostK, 0.12]}
              c="#EAF4FF" rough={0.35} opacity={0.92} />
          </group>
          {frostK > 0.05 && Array.from({ length: 7 }).map((_, i) => (
            <mesh key={i} position={[-0.45 + i * 0.15, 0.60 - Math.sin((i / 6) * Math.PI) * 0.12, 2.27]}
              rotation={[0.5, i * 1.2, 0.3]} scale={frostK}>
              <coneGeometry args={[0.035, 0.13, 5]} />
              <meshStandardMaterial color="#DFF2FF" roughness={0.2}
                emissive="#7FC4F0" emissiveIntensity={0.35} flatShading />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
};

/* S21: rumah sakit mungil dibangun bertahap dalam dunia */
const Hospital: React.FC<{ t: number }> = ({ t }) => {
  const seg = (a: number, b: number) => easeInOutSoft(clamp01((t - a) / (b - a)));
  const baseK = seg(14.15, 14.55);
  const wallK = seg(14.45, 15.25);
  const roofK = seg(15.15, 15.75);
  const signK = seg(15.65, 16.05);
  const glowK = seg(15.85, 16.35);
  const ambK = seg(15.75, 16.75);
  return (
    <group>
      <group position={[6.3, 0, -16.2]} rotation={[0, -Math.PI / 2 + 0.30, 0]}>
        {/* fondasi tiang + lantai */}
        <group scale={[1, Math.max(0.001, baseK), 1]}>
          {[-1.3, -0.45, 0.45, 1.3].map((x) => [-1.0, 1.0].map((z) => (
            <Cyl key={`${x}-${z}`} p={[x, 0.30, z]} rt={0.08} rb={0.09} h={0.6} c="#4E3A28" rough={1} />
          )))}
          <B p={[0, 0.66, 0]} s={[3.1, 0.14, 2.6]} c="#8A6A46" rough={1} />
        </group>
        {/* dinding putih tumbuh */}
        <group position={[0, 0.73, 0]} scale={[1, Math.max(0.001, wallK), 1]}>
          <B p={[0, 0.85, 0]} s={[3.0, 1.7, 2.5]} c="#EDF2F7" rough={0.85} />
          <B p={[0, 0.18, 0]} s={[3.04, 0.36, 2.54]} c="#C62F2F" rough={0.8} />
          {/* pintu + jendela hangat di muka depan (+z lokal) */}
          <B p={[0, 0.62, 1.27]} s={[0.62, 1.24, 0.06]} c="#33507E" rough={0.7} />
          {[-1.0, 1.0].map((x) => (
            <B key={x} p={[x, 1.05, 1.27]} s={[0.72, 0.72, 0.06]}
              c="#FFE2B0" rough={0.3} emissive="#FFB35C" ei={1.5 * glowK} />
          ))}
          {/* palang merah besar di dinding */}
          <B p={[0, 1.48, 1.28]} s={[0.17, 0.52, 0.05]} c="#C62F2F" rough={0.6} />
          <B p={[0, 1.48, 1.28]} s={[0.52, 0.17, 0.05]} c="#C62F2F" rough={0.6} />
        </group>
        {/* atap turun + salju */}
        <group position={[0, lerp(4.6, 2.43, roofK), 0]}>
          <mesh rotation={[0, 0, 0]} castShadow>
            <boxGeometry args={[3.35, 0.16, 1.62]} />
            <meshStandardMaterial color="#8A3B2E" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.30, -0.72]} rotation={[0.62, 0, 0]} castShadow>
            <boxGeometry args={[3.35, 0.13, 1.62]} />
            <meshStandardMaterial color="#9A4636" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.30, 0.72]} rotation={[-0.62, 0, 0]} castShadow>
            <boxGeometry args={[3.35, 0.13, 1.62]} />
            <meshStandardMaterial color="#9A4636" roughness={0.85} />
          </mesh>
          <B p={[0, 0.62, 0]} s={[3.4, 0.10, 0.34]} c="#F2F7FC" rough={1} />
        </group>
        {glowK > 0.05 && (
          <pointLight position={[0, 1.7, 2.1]} intensity={13 * glowK} distance={9} color="#FFC98A" />
        )}
      </group>
      {/* papan RUMAH SAKIT di tepi jalan */}
      {signK > 0.01 && (
        <group position={[3.55, lerp(-1.6, 0, signK), -14.35]} rotation={[0, -0.28, 0]}>
          <Board p={[0, 0, 0]} w={1.85} h={0.72} tex={hospitalTex()} postH={0.95} />
        </group>
      )}
      {/* ambulans salju sederhana meluncur masuk */}
      {ambK > 0.01 && (
        <group position={[4.65, 0, lerp(-20.8, -18.75, ambK)]} rotation={[0, Math.PI, 0]}>
          <B p={[0, 0.62, 0]} s={[1.05, 0.78, 2.15]} c="#F7FAFD" rough={0.5} />
          <B p={[0, 0.42, 1.18]} s={[0.98, 0.5, 0.55]} c="#E8F0F8" rough={0.5} />
          <B p={[0, 0.66, 1.42]} s={[0.82, 0.34, 0.06]} c="#16324F" rough={0.25} />
          <B p={[0.54, 0.72, -0.25]} s={[0.04, 0.52, 0.18]} c="#C62F2F" rough={0.6} />
          <B p={[0.54, 0.72, -0.25]} s={[0.04, 0.18, 0.52]} c="#C62F2F" rough={0.6} />
          <B p={[-0.54, 0.72, -0.25]} s={[0.04, 0.52, 0.18]} c="#C62F2F" rough={0.6} />
          <B p={[-0.54, 0.72, -0.25]} s={[0.04, 0.18, 0.52]} c="#C62F2F" rough={0.6} />
          <B p={[0, 1.10, 0.55]} s={[0.5, 0.13, 0.3]} c="#C62F2F" rough={0.4}
            emissive="#FF4A3A" ei={0.8 + Math.sin(t * 14) * 0.8} />
          {[-0.48, 0.48].map((x) => [-0.72, 0.78].map((z) => (
            <Cyl key={`${x}-${z}`} p={[x, 0.24, z]} rt={0.24} rb={0.24} h={0.16}
              r={[0, 0, Math.PI / 2]} c="#26304A" rough={0.9} />
          )))}
          {[-0.42, 0.42].map((x) => (
            <B key={x} p={[x, 0.05, 0]} s={[0.14, 0.07, 2.5]} c="#8A93A0" rough={0.4} metal={0.5} />
          ))}
        </group>
      )}
    </group>
  );
};

/* S22: pesawat 3D sederhana terparkir di fjord membeku */
const ParkedPlane: React.FC = () => (
  <group position={[-10.6, 0.62, -20.5]} rotation={[0, 0.85, 0]}>
    <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
      <capsuleGeometry args={[0.55, 3.4, 6, 16]} />
      <meshStandardMaterial color="#EDF2F7" roughness={0.35} metalness={0.25} />
    </mesh>
    <B p={[0, 0.02, 0.35]} s={[5.9, 0.11, 1.05]} c="#C62F2F" rough={0.5} />
    <B p={[0, 0.45, -2.35]} s={[2.1, 0.09, 0.65]} c="#C62F2F" rough={0.5} />
    <B p={[0, 0.78, -2.4]} s={[0.11, 1.05, 0.72]} c="#00205B" rough={0.5} />
    {[-0.9, -0.3, 0.3, 0.9].map((z, i) => (
      <Sph key={i} p={[0.52, 0.22, z]} r={0.13} c="#16324F" rough={0.2} />
    ))}
    <Sph p={[0, 0.30, 1.95]} r={0.20} c="#16324F" rough={0.2} sc={[1.4, 0.8, 1]} />
    <B p={[0.57, -0.05, -1.1]} s={[0.04, 0.55, 0.18]} c="#C62F2F" rough={0.5} />
    <B p={[0.57, -0.05, -1.1]} s={[0.04, 0.18, 0.55]} c="#C62F2F" rough={0.5} />
    {/* ski pendaratan + tangga naik */}
    {[-0.55, 0.55].map((x) => (
      <group key={x}>
        <B p={[x, -0.58, 0.2]} s={[0.16, 0.08, 3.0]} c="#8A93A0" rough={0.4} metal={0.5} />
        <Cyl p={[x, -0.32, 0.9]} rt={0.045} rb={0.045} h={0.55} c="#4A5058" rough={0.5} />
        <Cyl p={[x, -0.32, -0.6]} rt={0.045} rb={0.045} h={0.55} c="#4A5058" rough={0.5} />
      </group>
    ))}
    <group position={[1.15, -0.62, 1.15]} rotation={[0, 0.5, 0]}>
      {[0, 1, 2, 3].map((i) => (
        <B key={i} p={[0, 0.16 + i * 0.24, -i * 0.30]} s={[0.72, 0.07, 0.34]} c="#8A6A46" rough={1} />
      ))}
    </group>
    <pointLight position={[0, 0.4, 2.6]} intensity={7} distance={10} color="#FFE2B0" />
  </group>
);

/* S23: set ranjang bayi kosong di teras terbuka */
const BabySet: React.FC<{ t: number; f: number }> = ({ t, f }) => {
  const sway = Math.sin(t * 1.5) * 0.035;
  const mobileA = t * 0.55;
  return (
    <group position={[-4.05, 0, -12.8]} rotation={[0, 0.42, 0]}>
      {/* dinding teras + jendela hangat di belakang */}
      <B p={[0, 1.25, -1.05]} s={[2.7, 2.5, 0.16]} c="#3E7CB1" rough={0.9} />
      <B p={[-0.62, 1.55, -0.95]} s={[0.95, 1.05, 0.07]} c="#FFE2B0" rough={0.3}
        emissive="#FFB35C" ei={1.35} />
      <B p={[-0.62, 1.55, -0.90]} s={[0.07, 1.05, 0.05]} c="#4E3A28" rough={1} />
      <B p={[-0.62, 1.55, -0.90]} s={[0.95, 0.07, 0.05]} c="#4E3A28" rough={1} />
      <B p={[0, 2.62, -0.85]} s={[3.0, 0.14, 0.85]} c="#F2F7FC" rough={1} />
      <pointLight position={[-0.6, 1.6, -0.2]} intensity={9} distance={7} color="#FFC98A" />
      {/* lantai teras */}
      <B p={[0, 0.10, 0]} s={[2.9, 0.20, 2.2]} c="#8A6A46" rough={1} />
      {/* ranjang bayi kosong bergoyang sangat pelan */}
      <group position={[0.25, 0.20, 0.15]} rotation={[0, 0, sway]}>
        {[-0.62, 0.62].map((x) => [-0.34, 0.34].map((z) => (
          <Cyl key={`${x}-${z}`} p={[x, 0.34, z]} rt={0.04} rb={0.05} h={0.68} c="#E8D9B8" rough={0.8} />
        )))}
        <B p={[0, 0.46, 0]} s={[1.34, 0.13, 0.78]} c="#F7FAFD" rough={0.95} />
        <B p={[-0.28, 0.56, 0]} s={[0.72, 0.09, 0.66]} c="#BFD9F2" rough={1} />
        <B p={[0.42, 0.57, 0]} s={[0.42, 0.10, 0.58]} c="#FFFFFF" rough={1} />
        {/* jeruji keliling */}
        {Array.from({ length: 9 }).map((_, i) => {
          const x = -0.60 + i * 0.15;
          return (
            <group key={i}>
              <Cyl p={[x, 0.72, 0.37]} rt={0.022} rb={0.022} h={0.56} c="#E8D9B8" rough={0.8} />
              <Cyl p={[x, 0.72, -0.37]} rt={0.022} rb={0.022} h={0.56} c="#E8D9B8" rough={0.8} />
            </group>
          );
        })}
        {[0.37, -0.37].map((z) => (
          <B key={z} p={[0, 1.02, z]} s={[1.36, 0.07, 0.07]} c="#E8D9B8" rough={0.8} />
        ))}
        {[-0.66, 0.66].map((x) => (
          <B key={x} p={[x, 0.78, 0]} s={[0.08, 0.72, 0.80]} c="#D9C49A" rough={0.85} />
        ))}
      </group>
      {/* mobile berputar pelan di atas ranjang kosong */}
      <group position={[0.25, 0.20, 0.15]}>
        <Cyl p={[-0.66, 1.15, 0]} rt={0.03} rb={0.03} h={1.5} c="#8A6A46" rough={1} />
        <B p={[-0.33, 1.88, 0]} s={[0.72, 0.05, 0.05]} c="#8A6A46" rough={1} />
        <group position={[0, 1.88, 0]} rotation={[0, mobileA, 0]}>
          {[0, 1, 2, 3].map((i) => {
            const a = (i / 4) * Math.PI * 2;
            const x = Math.cos(a) * 0.34, z = Math.sin(a) * 0.34;
            return (
              <group key={i} position={[x, 0, z]}>
                <Cyl p={[0, -0.16, 0]} rt={0.008} rb={0.008} h={0.32} c="#4E3A28" rough={1} />
                {i % 2 === 0 ? (
                  <mesh position={[0, -0.40, 0]} rotation={[0.4, a, 0.2]} castShadow>
                    <octahedronGeometry args={[0.085]} />
                    <meshStandardMaterial color="#FFD24A" roughness={0.35}
                      emissive="#FFB35C" emissiveIntensity={0.55} flatShading />
                  </mesh>
                ) : (
                  <Sph p={[0, -0.40, 0]} r={0.075} c="#E8B7C8" rough={0.6}
                    emissive="#E88AB0" ei={0.4} />
                )}
              </group>
            );
          })}
          <Sph p={[0, -0.05, 0]} r={0.05} c="#C94F6D" rough={0.6} />
        </group>
      </group>
      {/* papan kecil botol susu dicoret */}
      <group position={[1.28, 0, 0.85]} rotation={[0, -0.25, 0]}>
        <Cyl p={[0, 0.5, -0.04]} rt={0.045} rb={0.06} h={1.0} c="#4E3A28" rough={1} />
        <mesh position={[0, 1.32, 0]} castShadow>
          <circleGeometry args={[0.40, 32]} />
          <meshStandardMaterial map={bottleSignTex()} transparent roughness={0.75} side={THREE.DoubleSide} />
        </mesh>
        <B p={[0, 1.76, 0]} s={[0.62, 0.08, 0.16]} c="#F2F7FC" rough={1} />
      </group>
      {/* jejak salju segar + kilau */}
      <Sph p={[-1.15, 0.02, 0.95]} r={0.5} sc={[1.3, 0.28, 0.9]} c="#F2F7FC" rough={1} />
      <Sph p={[1.05, 0.02, -0.75]} r={0.42} sc={[1.2, 0.26, 0.9]} c="#F2F7FC" rough={1} />
      {Array.from({ length: 8 }).map((_, i) => (
        <Sph key={i} p={[-1.2 + ((i * 37) % 24) / 10, 0.24 + Math.sin(f * 0.2 + i * 1.7) * 0.02, 0.9 - (i % 3) * 0.7]}
          r={0.022} c="#FFFFFF" rough={0.2} emissive="#DFF2FF" ei={0.9} />
      ))}
    </group>
  );
};

/* S24: bunga beku di gerbang (koordinat lokal kuburan) */
const FrozenFlower: React.FC<{ k: number }> = ({ k }) => (
  <group position={[-5.6, 0.45, -29.5]} scale={1.25} rotation={[0, 0.22, 0]}>
    <group position={[0.66, 0, 2.38]} rotation={[0.10, 0, -0.14]} scale={Math.max(0.001, k)}>
      <Cyl p={[0, 0.30, 0]} rt={0.022} rb={0.03} h={0.60} c="#5E7A5A" rough={0.9} />
      <Sph p={[0.09, 0.34, 0]} r={0.07} sc={[1.5, 0.45, 0.8]} c="#6E8A66" rough={0.9} />
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const a = (i / 6) * Math.PI * 2;
        return (
          <Sph key={i} p={[Math.cos(a) * 0.11, 0.66, Math.sin(a) * 0.11]} r={0.085}
            sc={[1, 0.55, 1]} c="#E8B7C8" rough={0.45}
            emissive="#C97A9A" ei={0.25} />
        );
      })}
      <Sph p={[0, 0.69, 0]} r={0.065} c="#FFD24A" rough={0.5} />
      {/* lapisan es bening di kelopak */}
      <Sph p={[0, 0.67, 0]} r={0.20} sc={[1, 0.62, 1]} c="#DFF2FF" rough={0.15} opacity={0.38} />
      <Sph p={[0, 0.04, 0]} r={0.22} sc={[1.3, 0.35, 1.1]} c="#F2F7FC" rough={1} />
    </group>
  </group>
);

/* ---------- komposisi ---------- */
export const Bagian3: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const shotIdx = Math.max(0, SHOTS.findIndex((s) => t < s.b));
  const shot = SHOTS[shotIdx] ?? SHOTS[SHOTS.length - 1];
  const raw = clamp01((t - shot.a) / (shot.b - shot.a));
  const e = easeInOutSoft(raw);
  const look = lerpV(shot.lookA, shot.lookB, e);
  /* kamera orbit sinematik seperti Bagian1: busur ayun berbobot di
     tengah bidikan, arah bergantian, titik awal/akhir tetap persis */
  const baseCam = lerpV(shot.camA, shot.camB, e);
  const arcAmp = shot.a >= 21.62 ? 0.05 : 0.10;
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

  /* tokoh utama per kalimat; lajur jalan bersih, hadap searah jalan */
  let charPos: V3 = [-0.7, 0, -7.6];
  let charRot = 0.35, walk = 0, nod = 0;
  let pose: "idle" | "lantern" | "wave" | "rifle" = "idle";
  if (t < 3.10) {
    // S16 menatap virus/papan, lalu mengangguk (gerak badan kecil)
    charPos = [-0.7, 0, -7.6];
    charRot = angLerp(0.55, 0.30, seg(1.2, 1.9));
    nod = t > 1.85 ? Math.max(0, Math.sin((t - 1.85) * 5.4)) * 0.13 * (1 - seg(2.75, 3.10)) : 0;
  } else if (t < 6.06) {
    // S17 berdiri di jalan dekat gerbang, lentera, menyaksikan penutupan
    const r = pathAt([[-1.1, -21.6], [-1.35, -23.4], [-2.15, -24.55]], eSeg(3.10, 4.15));
    charPos = r.pos; walk = t < 4.15 ? 1 : 0; pose = "lantern";
    charRot = t < 4.15 ? r.heading : angLerp(r.heading, -2.05, seg(4.15, 4.65));
  } else if (t < 8.46) {
    // S18 menatap kamera di tengah lajur barat
    charPos = [-0.45, 0, -15.2];
    charRot = 0.12 + Math.sin((t - 6.06) * 1.6) * 0.07;
    nod = Math.sin((t - 6.06) * 2.2) * 0.03;
  } else if (t < 14.08) {
    // S19–S20 di balik panel 2D: berjalan lambat ke utara lajur timur
    const r = pathAt([[1.0, -12.6], [0.95, -14.6]], eSeg(8.46, 14.08));
    charPos = r.pos; charRot = r.heading; walk = 1;
  } else if (t < 17.00) {
    // S21 menyaksikan rumah sakit dibangun dari lajur timur
    charPos = [0.95, 0, -14.6]; pose = "lantern";
    charRot = angLerp(3.14, 1.85, seg(14.08, 14.7));
  } else if (t < 19.58) {
    // S22 melambai melepas ibu hamil
    charPos = [1.15, 0, -14.7];
    charRot = angLerp(1.85, -1.15, seg(17.0, 17.6));
    pose = t > 17.7 ? "wave" : "idle";
  } else if (t < 21.62) {
    // S23 menatap ranjang bayi kosong dari tepi jalan
    charPos = [-1.35, 0, -12.35]; pose = "lantern";
    charRot = angLerp(-0.6, -1.35, seg(19.58, 20.1));
  } else {
    // S24 diam di dekat kuburan, membelakangi drone yang mundur
    charPos = [-2.5, 0, -24.3]; pose = "lantern"; charRot = -2.15;
  }

  /* ibu hamil S22: lajur bersih jalan -> celah salju -> pesawat */
  const momK = eSeg(17.05, 18.95);
  const mom = pathAt(
    [[-0.7, -13.6], [-1.7, -15.2], [-3.4, -16.5], [-5.3, -17.7], [-6.6, -18.5]], momK);
  const momWave = t >= 18.95;
  const momRot = momWave ? angLerp(mom.heading, 0.85, seg(18.95, 19.25)) : mom.heading;

  const gateCloseK = t < 3.10 ? 0 : eSeg(3.55, 5.05) + (t > 5.05 && t < 5.45 ? Math.sin((t - 5.05) * 16) * 0.012 * (1 - seg(5.05, 5.45)) : 0);
  const gateFrostK = eSeg(5.0, 6.0);
  const boardK = eSeg(0.45, 1.35);
  const bubbleK = eSeg(6.45, 6.95) * (1 - seg(8.15, 8.46));

  return (
    <PhotoLoader>
      <Canvas45 camPos={cam} fov={fov} bg="#33507E" exposure={1.18} camFar={260}>
        <World f={f} cemetery1918 />
        {/* tokoh utama (anggukan = rotasi badan kecil) */}
        <group position={charPos} rotation={[0, charRot, 0]}>
          <group rotation={[nod, 0, 0]}>
            <StickChar pos={[0, 0, 0]} rotY={0} phase={f * 0.30}
              pose={pose} walk={walk} />
          </group>
        </group>

        {/* S16 virus + papan WASPADA dipasang (naik dari salju, mantap) */}
        {t < 3.35 && <VirusCloud t={t} f={f} />}
        <group position={[2.55, lerp(-1.9, 0, boardK), -10.5]}
          rotation={[Math.sin(boardK * Math.PI) * -0.06, -0.16, Math.sin(boardK * Math.PI * 2) * 0.03]}>
          <Board p={[0, 0, 0]} w={1.95} h={1.22} tex={waspadaTex()} postH={1.0} />
        </group>
        {boardK > 0.55 && boardK < 1 && [0, 1, 2, 3].map((i) => (
          <Sph key={i} p={[2.1 + i * 0.3, 0.10 + Math.sin(boardK * Math.PI) * 0.22, -10.15 + (i % 2) * 0.35]}
            r={0.13} sc={[1.25, 0.6, 1]} c="#F2F7FC" rough={1} opacity={0.9} />
        ))}

        {/* S17+ gerbang tertutup berantai; S24 bunga beku */}
        <CemeteryGate closeK={clamp01(gateCloseK)} frostK={gateFrostK} />
        {t >= 21.62 && <FrozenFlower k={eSeg(21.75, 22.25)} />}
        {/* jejak kaki menuju gerbang tertutup salju segar (S17) */}
        {t >= 3.10 && t < 8.46 && Array.from({ length: 9 }).map((_, i) => {
          const u = i / 8;
          const x = lerp(-2.55, -4.85, u) + (i % 2 ? 0.14 : -0.14);
          const z = lerp(-24.7, -26.55, u);
          const cover = eSeg(4.55 + u * 0.5, 5.75 + u * 0.5);
          return (
            <group key={i}>
              <mesh position={[x, 0.035, z]} rotation={[-Math.PI / 2, 0, 0.7]} scale={[0.62, 1.25, 1]}>
                <circleGeometry args={[0.115, 14]} />
                <meshBasicMaterial color="#8FA6C6" transparent opacity={0.6 * (1 - cover)} depthWrite={false} />
              </mesh>
              <Sph p={[x, 0.015, z]} r={0.17} sc={[1.15 * cover, 0.30 * cover, 1.5 * cover]}
                c="#F2F7FC" rough={1} />
            </group>
          );
        })}

        {/* S18 balon pikir + hembusan angin salju */}
        {bubbleK > 0.01 && (
          <sprite position={[charPos[0] + 0.95, 3.05, charPos[2] + 0.25]}
            scale={[2.05 * bubbleK, 1.37 * bubbleK, 1]}>
            <spriteMaterial map={bubbleTex()} transparent depthWrite={false} />
          </sprite>
        )}
        {t >= 6.06 && t < 8.46 && Array.from({ length: 24 }).map((_, i) => {
          const r2 = lcg(900 + i);
          const speed = 3.2 + r2() * 2.6;
          const x = -6 + ((r2() * 12 + (t - 6.06) * speed) % 12);
          const y = 0.35 + r2() * 2.6 + Math.sin(t * 3 + i) * 0.08;
          const z = -17.5 + r2() * 5.5;
          return (
            <mesh key={i} position={[x, y, z]} rotation={[0, 0, -0.06]}>
              <boxGeometry args={[0.85 + r2() * 0.7, 0.022, 0.022]} />
              <meshBasicMaterial color="#EAF4FF" transparent opacity={0.5} depthWrite={false} />
            </mesh>
          );
        })}

        {/* S21+ rumah sakit (tetap berdiri untuk bidikan berikutnya) */}
        {t >= 14.08 && <Hospital t={t} />}

        {/* S22 pesawat terparkir + ibu hamil berkoper */}
        {t >= 16.6 && t < 21.62 && <ParkedPlane />}
        {t >= 17.0 && t < 19.58 && (
          <group position={mom.pos} rotation={[0, momRot, 0]}>
            <StickChar pos={[0, 0, 0]} rotY={0} phase={f * 0.30 + 3}
              pose={momWave ? "wave" : "idle"} walk={momWave ? 0 : 1}
              shirt="#0E7C86" face="calm" />
            {/* perut hamil: bola jaket teal di depan badan */}
            <Sph p={[0, 1.02, 0.30]} r={0.30} sc={[0.94, 1.06, 0.88]}
              c="#12939E" rough={0.85} />
            <Sph p={[0, 1.02, 0.44]} r={0.20} sc={[0.9, 1.0, 0.7]}
              c="#17A8B5" rough={0.85} />
            {/* sanggul rambut */}
            <Sph p={[0, 2.16, -0.30]} r={0.16} c="#26221F" rough={0.95} />
            {/* koper di sisi kiri, bergoyang mengikuti langkah */}
            <group position={[-0.62, 0, 0.05]}
              rotation={[momWave ? 0 : Math.sin(f * 0.30 + 3) * 0.10, 0, 0.04]}>
              <B p={[0, 0.42, 0]} s={[0.20, 0.72, 0.52]} c="#C94F6D" rough={0.7} />
              <B p={[0, 0.42, 0]} s={[0.22, 0.10, 0.54]} c="#8A3350" rough={0.7} />
              <B p={[0, 0.86, 0]} s={[0.07, 0.18, 0.30]} c="#4E3A28" rough={0.8} />
              <Sph p={[0.11, 0.62, 0.14]} r={0.055} c="#FFD24A" rough={0.5} />
            </group>
          </group>
        )}

        {/* S23+ set ranjang bayi (tetap ada di latar S24) */}
        {t >= 19.58 && <BabySet t={t} f={f} />}

        {/* S24 salju segar berkilau di kuburan */}
        {t >= 21.62 && Array.from({ length: 18 }).map((_, i) => {
          const r2 = lcg(2400 + i);
          const x = -8.6 + r2() * 6.4, z = -31.5 + r2() * 6.0;
          const tw = 0.5 + 0.5 * Math.sin(f * 0.22 + i * 1.9);
          return (
            <Sph key={i} p={[x, 0.55 + r2() * 0.25, z]} r={0.028 + tw * 0.02}
              c="#FFFFFF" rough={0.15} emissive="#DFF2FF" ei={0.6 + tw} />
          );
        })}

        <RigCam pos={cam} look={look} fov={fov} />
      </Canvas45>
      {/* panel 2D simple garis rute (S19 jenazah, S20 ambulans) */}
      {t >= 8.46 && t < 11.68 && (
        <RoutePanel t={t} t0={8.46} dur={3.22} dest={["DARATAN", "NORWEGIA"]} variant="coffin" />
      )}
      {t >= 11.68 && t < 14.08 && (
        <RoutePanel t={t} t0={11.68} dur={2.40} dest={["TROMSØ"]} variant="ambulance" />
      )}
      <CineGrade />
    </PhotoLoader>
  );
};
