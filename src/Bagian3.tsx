import React from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { GEN_PX_W, GEN_PX_H, GEN_RGB_B64 } from "./GenPixels";
import { Canvas45, CineGrade } from "./shell";
import { RigCam, ctex, clamp01, lerp, lerpV, easeInOutSoft, lcg, type V3 } from "./rig";
import { PhotoLoader } from "./phototex";
import { World, StickChar, B, Cyl, Sph } from "./Longyear";

export const B3_FRAMES = 708; // 0–23,60 dtk @30fps (S16–S24)
const FPS = 30;

/* TANPA subtitle narasi (keputusan Falken): teks hanya dalam-dunia
   (papan WASPADA, papan RUMAH SAKIT, label panel 2D, balon pikir).
   Semua gerak deterministik fungsi frame; jalur tokoh selalu di
   lajur jalan / celah kosong, tidak menabrak properti.

   BAHASA KAMERA REVISI (disetujui Falken di Bagian 2, 11 Des 11:22):
   kamera SANTAI — satu bidikan per kalimat, gerakan sangat pelan
   satu arah, TANPA orbit berputar/zoom-sambar/ganti arah mendadak.
   Bidikan penjelasan (S16/S19/S20/S21/S23) praktis DIAM terfokus
   lebar; yang bergerak animasi dunianya, label/papan terbaca utuh,
   tokoh tidak menutupi elemen penjelasan. Drone penutup S24 mundur
   pelan satu arah teratur. Perpindahan antar-segmen ditangani
   TRANSISI dissolve bervariatif ±0,62 dtk (lihat TRANSITIONS). */

type Shot = {
  a: number; b: number;
  camA: V3; camB: V3; lookA: V3; lookB: V3; fovA: number; fovB: number;
};
const SHOTS: Shot[] = [
  // S16 PENJELASAN virus meredup/pecah + papan WASPADA: kamera diam
  // lebar terfokus, animasi virus/papan yang bergerak
  { a: 0, b: 3.10, camA: [0.2, 3.25, -6.4], camB: [0.2, 3.18, -6.78], lookA: [0.2, 1.85, -16.2], lookB: [0.2, 1.82, -16.2], fovA: 50, fovB: 50 },
  // S17 gerbang kuburan ditutup berantai: push-in sangat pelan satu arah
  { a: 3.10, b: 6.06, camA: [0.8, 3.7, -15.8], camB: [0.65, 3.63, -16.18], lookA: [-4.5, 1.05, -27.7], lookB: [-4.55, 1.03, -27.7], fovA: 54, fovB: 54 },
  // S18 tokoh + balon "Terus gimana?": diam, angin salju yang bergerak
  { a: 6.06, b: 8.46, camA: [0.1, 2.95, -8.1], camB: [0.1, 2.9, -8.45], lookA: [0.1, 1.78, -15.5], lookB: [0.1, 1.76, -15.5], fovA: 50, fovB: 50 },
  // S19 panel 2D rute jenazah: penjelasan diam, garis rute tergambar progresif
  { a: 8.46, b: 11.68, camA: [0.2, 3.2, -8], camB: [0.2, 3.2, -8], lookA: [0, 1.5, -18], lookB: [0, 1.5, -18], fovA: 50, fovB: 50 },
  // S20 panel 2D pesawat ambulans ke Tromsø: diam, rute progresif
  { a: 11.68, b: 14.08, camA: [0.2, 3.2, -8], camB: [0.2, 3.2, -8], lookA: [0, 1.5, -18], lookB: [0, 1.5, -18], fovA: 50, fovB: 50 },
  // S21 PENJELASAN rumah sakit dibangun di LAHAN LAPANG tersendiri
  // di dataran salju timur kota (revisi putaran 2, catatan Falken
  // 13:41: jangan menimpa/menutupi bangunan lain): kamera diam lebar
  // dari tenggara lahan, tidak ada rumah di antara kamera dan RS,
  // bangunan/papan/ambulans yang bergerak, papan utuh terbaca
  { a: 14.08, b: 17.00, camA: [26.4, 5.7, -0.9], camB: [26.15, 5.6, -1.3], lookA: [17.2, 1.75, -15.4], lookB: [17.2, 1.73, -15.4], fovA: 54, fovB: 54 },
  // S22 ibu hamil berkoper naik pesawat di lapangan salju barat daya
  // yang lapang (pesawat utuh terlihat, tanpa tiang/rumah menutupi):
  // drift pelan satu arah, lalu panel rute 2D LONGYEARBYEN->TROMSO
  { a: 17.00, b: 19.58, camA: [-3.0, 3.7, 13.4], camB: [-3.25, 3.62, 13.05], lookA: [-12.2, 1.2, 4.0], lookB: [-12.3, 1.18, 4.0], fovA: 54, fovB: 54 },
  // S23 PENJELASAN ranjang bayi kosong: diam terfokus, mobile berputar
  { a: 19.58, b: 21.62, camA: [1.15, 2.7, -8.4], camB: [1.07, 2.65, -8.75], lookA: [-2.1, 1.3, -13.15], lookB: [-2.1, 1.28, -13.15], fovA: 52, fovB: 52 },
  // S24 kuburan sunyi + bunga beku: drone mundur pelan satu arah teratur
  { a: 21.62, b: 23.60, camA: [-0.9, 3.3, -18.2], camB: [1.6, 7.6, -11.2], lookA: [-4.8, 1.0, -27.6], lookB: [-4.0, 0.8, -26.6], fovA: 50, fovB: 54 },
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


/* plakat logo Gen asli tertanam di tiang papan WASPADA (properti set,
   ukuran sopan, terbaca di bidikan S16/S18) */
let _genCv3: HTMLCanvasElement | null = null;
const genPlaqueTex3 = () => ctex("b3-gen-plaque", 512, 512, (g) => {
  g.fillStyle = "#5E4630"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 86) {
    g.fillStyle = y % 172 ? "#654E36" : "#543E28"; g.fillRect(0, y, 512, 82);
    g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(0, y + 80, 512, 6);
  }
  g.strokeStyle = "#3E2C14"; g.lineWidth = 12; g.strokeRect(12, 12, 488, 488);
  if (!_genCv3) {
    const bin = atob(GEN_RGB_B64);
    const px = new Uint8ClampedArray(bin.length);
    for (let i = 0; i < bin.length; i++) px[i] = bin.charCodeAt(i);
    _genCv3 = document.createElement("canvas");
    _genCv3.width = GEN_PX_W; _genCv3.height = GEN_PX_H;
    _genCv3.getContext("2d")!.putImageData(new ImageData(px, GEN_PX_W, GEN_PX_H), 0, 0);
  }
  g.drawImage(_genCv3, 76, 76, 360, 360);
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
  t: number; t0: number; dur: number; dest: string[]; variant: "coffin" | "ambulance" | "mom"; chip?: string; opacity?: number;
}> = ({ t, t0, dur, dest, variant, chip, opacity = 1 }) => {
  const k = easeInOutSoft(clamp01((t - t0 - 0.08) / (dur - 0.35)));
  // varian mom mendarat di samping RS daratan (tidak menabrak gedung)
  const x0 = 190, y0 = 1400, x1 = 500, y1 = 590;
  const x2 = variant === "mom" ? 688 : 872, y2 = variant === "mom" ? 1396 : 1388;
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
      fontFamily: "Arial, sans-serif", opacity,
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
        stroke="#FFD24A" strokeWidth={variant === "mom" ? 17 : 12} strokeLinecap="round"
        pathLength={100} strokeDasharray={`${k * 100} 100`} opacity="0.98" />
      {variant === "mom" && k > 0.02 && (
        <circle cx={px} cy={py + bob} r="34" fill="none" stroke="#FFD24A"
          strokeWidth="7" opacity={0.35 + Math.sin(t * 8) * 0.18} />
      )}
      <circle cx={x0} cy={y0} r="17" fill="#FFFFFF" stroke="#C62F2F" strokeWidth="8" />
      <circle cx={x2} cy={y2} r="17" fill="#FFFFFF" stroke="#C62F2F" strokeWidth="8" />
      {k > 0.9 && (
        <circle cx={x2} cy={y2} r={30 + Math.sin(t * 6) * 9} fill="none"
          stroke="#FFD24A" strokeWidth="9" opacity={0.55 + Math.sin(t * 6) * 0.3} />
      )}
      {/* chip judul penjelasan + bilah progres rute (label progresif) */}
      <rect x="215" y="118" width="650" height="92" rx="20" fill="#4E3A28" opacity="0.94" />
      <text x="540" y="180" textAnchor="middle" fontSize="46" fontWeight="900" fill="#FFF3D8">
        {chip ?? (variant === "coffin" ? "JALUR EVAKUASI" : "EVAKUASI MEDIS")}
      </text>
      <rect x="240" y="1762" width="600" height="30" rx="15" fill="rgba(22,50,79,.35)" />
      <rect x="240" y="1762" width={600 * k} height="30" rx="15" fill="#FFD24A" />
      {variant === "mom" && (
        <g>
          {/* rumah sakit besar di daratan tujuan */}
          <rect x="742" y="1172" width="272" height="308" fill="#F7FAFD" stroke="#B9C9DA" strokeWidth="6" />
          <polygon points="726,1176 878,1086 1030,1176" fill="#8A3B2E" />
          <rect x="742" y="1436" width="272" height="44" fill="#C62F2F" />
          <g fill="#C62F2F">
            <rect x="862" y="1206" width="32" height="96" />
            <rect x="830" y="1238" width="96" height="32" />
          </g>
          {[772, 946].map((x) => [1226, 1336].map((y) => (
            <rect key={`${x}-${y}`} x={x} y={y} width="42" height="52" fill="#FFE2B0" stroke="#B9C9DA" strokeWidth="4" />
          )))}
          <rect x="846" y="1352" width="64" height="128" fill="#33507E" />
          {/* ibu hamil berkoper tiba di depan RS */}
          {k > 0.86 && (
            <g opacity={Math.min(1, (k - 0.86) / 0.1)}>
              <circle cx="758" cy="1338" r="27" fill="#FFF3E2" stroke="#1D2A4A" strokeWidth="5" />
              <path d="M 731 1330 A 27 27 0 0 1 785 1330 L 785 1318 A 27 27 0 0 0 731 1318 Z" fill="#26221F" />
              <path d="M 758 1365 L 758 1432" stroke="#0E7C86" strokeWidth="30" strokeLinecap="round" />
              <ellipse cx="776" cy="1406" rx="24" ry="29" fill="#12939E" />
              <path d="M 758 1432 L 738 1492 M 758 1432 L 778 1492" stroke="#26304A" strokeWidth="15" strokeLinecap="round" />
              <rect x="690" y="1418" width="42" height="62" rx="8" fill="#C94F6D" />
              <rect x="702" y="1396" width="18" height="24" fill="none" stroke="#4E3A28" strokeWidth="6" />
            </g>
          )}
        </g>
      )}
      {/* pesawat 2D sederhana */}
      <g transform={`translate(${px} ${py + bob}) rotate(${ang}) scale(${variant === "mom" ? 1.22 : 1})`} opacity={k > 0.92 ? Math.max(0.22, 1 - (k - 0.92) * 9) : 1}>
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
        {(variant === "ambulance" || variant === "mom") && (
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
    p: [(rnd() - 0.5) * 2.6, 2.15 + rnd() * 1.15, -15.0 + (rnd() - 0.5) * 1.6] as V3,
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
      <pointLight position={[0, 2.7, -15.0]} intensity={16 * (1 - dim)} distance={8} color="#C98AE8" />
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

/* S21: RUMAH SAKIT BESAR tersendiri (catatan Falken 11 Des 11:26 +
   revisi putaran 2 13:41) — dibangun di LAHAN LAPANG dataran salju
   timur kota [17,-16], jauh dari baris rumah (rumah terdekat
   >5 satuan, tidak ada bangunan tertutup/menutupi): halaman parkir
   bersih, pagar sisi, bollard menyala, tiang bendera palang merah,
   dua lantai, papan RUMAH SAKIT utuh terbaca, jendela menyala
   berderet, palang merah besar, kanopi UGD, ambulans salju di depan.
   Dibangun bertahap dalam dunia; kamera diam terfokus. */
const Hospital: React.FC<{ t: number }> = ({ t }) => {
  const seg = (a: number, b: number) => easeInOutSoft(clamp01((t - a) / (b - a)));
  const baseK = seg(14.15, 14.55);
  const wallK = seg(14.45, 15.35);
  const roofK = seg(15.25, 15.85);
  const signK = seg(15.7, 16.1);
  const glowK = seg(15.85, 16.4);
  const ambK = seg(15.75, 16.8);
  return (
    <group>
      {/* halaman lahan RS: pelataran bersih + jalur + pagar sisi +
          bollard menyala + gundukan salju tepi (ruang lapang terbaca) */}
      <group scale={[Math.max(0.001, baseK), 1, Math.max(0.001, baseK)]}
        position={[17.7, 0, -14.6]}>
        <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[10.5, 8.6]} />
          <meshStandardMaterial color="#D9E4F2" roughness={0.92} />
        </mesh>
        <mesh position={[0, 0.045, 2.9]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[9.6, 2.1]} />
          <meshStandardMaterial color="#AFC0D8" roughness={0.95} />
        </mesh>
        {[-4.9, -3.3, -1.7, 1.7, 3.3, 4.9].map((x) => (
          <group key={x} position={[x, 0, 4.05]}>
            <Cyl p={[0, 0.32, 0]} rt={0.07} rb={0.09} h={0.64} c="#4A5058" rough={0.6} />
            <Sph p={[0, 0.72, 0]} r={0.11} c="#FFE2B0" rough={0.3}
              emissive="#FFB35C" ei={1.8 * glowK} />
          </group>
        ))}
        {[-5.05, 5.05].map((x) => (
          <group key={x}>
            {[-3.6, -1.8, 0, 1.8, 3.6].map((z) => (
              <Cyl key={z} p={[x, 0.42, z]} rt={0.05} rb={0.06} h={0.84} c="#6E5133" rough={1} />
            ))}
            <B p={[x, 0.72, 0]} s={[0.07, 0.09, 7.6]} c="#7A5C36" rough={1} />
            <B p={[x, 0.38, 0]} s={[0.07, 0.09, 7.6]} c="#7A5C36" rough={1} />
          </group>
        ))}
        {[[-4.4, -3.9], [4.5, -3.8], [-4.7, 1.2], [4.8, 0.6]].map(([x, z], i) => (
          <Sph key={i} p={[x, 0.02, z]} r={0.85} sc={[1.5, 0.34, 1.05]}
            c="#F2F7FC" rough={1} />
        ))}
      </group>
      {/* tiang bendera palang merah di sudut halaman */}
      {signK > 0.01 && (
        <group position={[22.0, 0, -12.35]}>
          <Cyl p={[0, 2.1 * signK, 0]} rt={0.045} rb={0.06} h={4.2 * signK}
            c="#8A93A0" metal={0.55} rough={0.4} />
          <group position={[0.62, 3.78 * signK, 0]} rotation={[0, 0.5, Math.sin(t * 3.2) * 0.05]}>
            <B p={[0, 0, 0]} s={[1.24, 0.78, 0.035]} c="#F7FAFD" rough={0.85} />
            <B p={[0, 0, 0.025]} s={[0.20, 0.56, 0.02]} c="#C62F2F" rough={0.7} />
            <B p={[0, 0, 0.025]} s={[0.56, 0.20, 0.02]} c="#C62F2F" rough={0.7} />
          </group>
        </group>
      )}
      <group position={[17.7, 0, -16]} rotation={[0, 0.14, 0]}>
        {/* fondasi tiang + lantai lebar */}
        <group scale={[1, Math.max(0.001, baseK), 1]}>
          {[-2.3, -1.15, 0, 1.15, 2.3].map((x) => [-1.5, 1.5].map((z) => (
            <Cyl key={`${x}-${z}`} p={[x, 0.30, z]} rt={0.09} rb={0.10} h={0.6} c="#4E3A28" rough={1} />
          )))}
          <B p={[0, 0.66, 0]} s={[5.5, 0.14, 3.8]} c="#8A6A46" rough={1} />
        </group>
        {/* badan dua lantai tumbuh */}
        <group position={[0, 0.73, 0]} scale={[1, Math.max(0.001, wallK), 1]}>
          <B p={[0, 1.6, 0]} s={[5.3, 3.2, 3.6]} c="#EDF2F7" rough={0.85} />
          <B p={[0, 0.22, 0]} s={[5.36, 0.44, 3.66]} c="#C62F2F" rough={0.8} />
          <B p={[0, 1.62, 0]} s={[5.36, 0.14, 3.66]} c="#B9C9DA" rough={0.8} />
          {/* pintu masuk + kanopi UGD di muka depan (+z lokal) */}
          <B p={[0, 0.78, 1.82]} s={[1.0, 1.56, 0.07]} c="#33507E" rough={0.6} />
          <B p={[-0.26, 0.86, 1.87]} s={[0.34, 1.1, 0.04]} c="#FFE2B0" emissive="#FFB35C" ei={1.6 * glowK} rough={0.3} />
          <B p={[0.26, 0.86, 1.87]} s={[0.34, 1.1, 0.04]} c="#FFE2B0" emissive="#FFB35C" ei={1.6 * glowK} rough={0.3} />
          <B p={[0, 1.78, 2.12]} s={[2.2, 0.12, 0.85]} c="#C62F2F" rough={0.7} />
          {[-0.95, 0.95].map((x) => (
            <Cyl key={x} p={[x, 0.88, 2.42]} rt={0.05} rb={0.05} h={1.76} c="#8A93A0" metal={0.5} rough={0.45} />
          ))}
          {/* jendela menyala berderet dua lantai */}
          {[-2.05, -1.25, 1.25, 2.05].map((x) => (
            <B key={`a${x}`} p={[x, 0.95, 1.82]} s={[0.58, 0.78, 0.06]}
              c="#FFE2B0" rough={0.3} emissive="#FFB35C" ei={1.7 * glowK} />
          ))}
          {[-2.05, -1.25, -0.42, 0.42, 1.25, 2.05].map((x) => (
            <B key={`b${x}`} p={[x, 2.42, 1.82]} s={[0.58, 0.78, 0.06]}
              c="#FFE2B0" rough={0.3} emissive="#FFB35C" ei={1.7 * glowK} />
          ))}
          {/* palang merah BESAR di fasad atas */}
          <B p={[0, 3.02, 1.84]} s={[0.30, 0.92, 0.06]} c="#C62F2F" rough={0.55} emissive="#E03A3A" ei={0.55 * glowK} />
          <B p={[0, 3.02, 1.84]} s={[0.92, 0.30, 0.06]} c="#C62F2F" rough={0.55} emissive="#E03A3A" ei={0.55 * glowK} />
        </group>
        {/* atap besar turun + salju */}
        <group position={[0, lerp(6.4, 3.98, roofK), 0]}>
          <mesh position={[0, 0.34, -1.02]} rotation={[0.55, 0, 0]} castShadow>
            <boxGeometry args={[5.85, 0.15, 2.15]} />
            <meshStandardMaterial color="#8A3B2E" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.34, 1.02]} rotation={[-0.55, 0, 0]} castShadow>
            <boxGeometry args={[5.85, 0.15, 2.15]} />
            <meshStandardMaterial color="#8A4034" roughness={0.85} />
          </mesh>
          <B p={[0, 0.72, 0]} s={[5.9, 0.11, 0.4]} c="#F2F7FC" rough={1} />
          <Cyl p={[1.9, 0.75, -0.5]} rt={0.16} rb={0.18} h={0.8} c="#6E5133" rough={1} />
        </group>
        {glowK > 0.05 && (
          <pointLight position={[0, 2.0, 3.2]} intensity={20 * glowK} distance={12} color="#FFC98A" />
        )}
      </group>
      {/* papan RUMAH SAKIT besar di tepi jalan, utuh terbaca */}
      {signK > 0.01 && (
        <group position={[15.3, lerp(-1.9, 0, signK), -12.2]} rotation={[0, 0.62, 0]}>
          <Board p={[0, 0, 0]} w={2.45} h={0.96} tex={hospitalTex()} postH={1.05} />
        </group>
      )}
      {/* ambulans salju besar meluncur masuk ke depan RS */}
      {ambK > 0.01 && (
        <group position={[lerp(24.2, 19.15, ambK), 0, -12.55]} rotation={[0, -Math.PI / 2 + 0.14, 0]} scale={1.28}>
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

/* S22: pesawat 3D terparkir di lapangan salju lapang barat daya
   (revisi putaran 2: pesawat yang dinaiki ibu hamil tampil UTUH
   jelas, jauh dari rumah/tiang; hidung ke barat daya, tangga dan
   pintu di sisi tenggara menghadap kamera) */
const ParkedPlane: React.FC = () => (
  <group position={[-14.0, 0.82, 3.6]} rotation={[0, -0.785, 0]} scale={1.3}>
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
    {/* pintu penumpang terbuka di sisi tangga (+x lokal) */}
    <B p={[0.54, 0.02, 1.02]} s={[0.05, 0.78, 0.46]} c="#16324F" rough={0.4} />
    <B p={[0.60, 0.02, 1.34]} s={[0.04, 0.72, 0.10]} c="#C62F2F" rough={0.5} />
    {/* ski pendaratan + tangga naik */}
    {[-0.55, 0.55].map((x) => (
      <group key={x}>
        <B p={[x, -0.58, 0.2]} s={[0.16, 0.08, 3.0]} c="#8A93A0" rough={0.4} metal={0.5} />
        <Cyl p={[x, -0.32, 0.9]} rt={0.045} rb={0.045} h={0.55} c="#4A5058" rough={0.5} />
        <Cyl p={[x, -0.32, -0.6]} rt={0.045} rb={0.045} h={0.55} c="#4A5058" rough={0.5} />
      </group>
    ))}
    <group position={[1.05, -0.62, 1.58]} rotation={[0, 0.5, 0]}>
      {[0, 1, 2, 3].map((i) => (
        <B key={i} p={[0, 0.16 + i * 0.24, -i * 0.30]} s={[0.72, 0.07, 0.34]} c="#8A6A46" rough={1} />
      ))}
    </group>
    <pointLight position={[0, 0.4, 2.6]} intensity={7} distance={10} color="#FFE2B0" />
  </group>
);

/* S23: ruang bayi DI DALAM rumah (catatan Falken 11 Des 11:26) —
   bidikan interior: dinding ruangan hangat, jendela berembun dengan
   salju/bulan di luar, ranjang bayi kosong, mobile, kursi goyang,
   lampu meja, karpet, rak selimut. Kamera diam di dalam ruangan. */
const frostWindowTex = () => ctex("b3-frost-window", 512, 640, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 640);
  gr.addColorStop(0, "#0E2247"); gr.addColorStop(0.6, "#274E7E"); gr.addColorStop(1, "#5E7CA6");
  g.fillStyle = gr; g.fillRect(0, 0, 512, 640);
  g.fillStyle = "#F4F8FF"; g.beginPath(); g.arc(392, 118, 44, 0, Math.PI * 2); g.fill();
  g.fillStyle = "rgba(210,226,248,.85)"; g.beginPath(); g.arc(374, 104, 38, 0, Math.PI * 2); g.fill();
  const rnd = lcg(2311);
  g.fillStyle = "#FFFFFF";
  for (let i = 0; i < 160; i++) {
    g.globalAlpha = 0.35 + rnd() * 0.65;
    g.beginPath(); g.arc(rnd() * 512, rnd() * 640, 1.5 + rnd() * 3.4, 0, Math.PI * 2); g.fill();
  }
  g.globalAlpha = 1;
  g.fillStyle = "#EDF5FD";
  g.beginPath(); g.moveTo(0, 640); g.lineTo(0, 540);
  g.quadraticCurveTo(150, 492, 300, 538); g.quadraticCurveTo(420, 574, 512, 536);
  g.lineTo(512, 640); g.closePath(); g.fill();
  // embun beku merambat dari sudut-sudut jendela
  for (const [cx, cy] of [[0, 0], [512, 0], [0, 640], [512, 640]] as const) {
    const fg = g.createRadialGradient(cx, cy, 8, cx, cy, 205);
    fg.addColorStop(0, "rgba(248,252,255,.62)"); fg.addColorStop(1, "rgba(248,252,255,0)");
    g.fillStyle = fg; g.fillRect(0, 0, 512, 640);
  }
});
const BabySet: React.FC<{ t: number; f: number }> = ({ t, f }) => {
  const sway = Math.sin(t * 1.5) * 0.035;
  const mobileA = t * 0.55;
  return (
    <group position={[-2.2, 0, -12.8]} rotation={[0, 0.42, 0]}>
      {/* lantai kayu ruangan + karpet */}
      <B p={[0, 0.06, 0.4]} s={[7.8, 0.12, 5.8]} c="#9A7448" rough={0.9} />
      {[-2.1, -1.05, 0, 1.05, 2.1].map((x) => (
        <B key={x} p={[x, 0.125, 0.4]} s={[0.05, 0.012, 4.6]} c="#7A5A34" rough={1} />
      ))}
      <mesh position={[0.25, 0.135, 0.55]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[1.35, 36]} />
        <meshStandardMaterial color="#C94F6D" roughness={1} />
      </mesh>
      <mesh position={[0.25, 0.14, 0.55]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.02, 36]} />
        <meshStandardMaterial color="#E8B7C8" roughness={1} />
      </mesh>
      {/* dinding belakang + dinding kiri ruangan */}
      <B p={[0, 1.95, -1.72]} s={[7.8, 3.9, 0.16]} c="#E9DCC4" rough={0.95} />
      <B p={[0, 0.42, -1.62]} s={[7.8, 0.84, 0.05]} c="#B98A5E" rough={0.9} />
      <B p={[-3.55, 1.95, 0.4]} s={[0.16, 3.9, 5.8]} c="#DFD0B2" rough={0.95} />
      <B p={[0, 3.82, -0.2]} s={[7.8, 0.16, 3.6]} c="#F2EAD8" rough={1} />
      {/* jendela berembun: salju + bulan di luar, hangat di dalam */}
      <group position={[-1.35, 2.05, -1.62]}>
        <mesh>
          <planeGeometry args={[1.5, 1.9]} />
          <meshBasicMaterial map={frostWindowTex()} />
        </mesh>
        <B p={[0, 1.0, 0.03]} s={[1.66, 0.12, 0.08]} c="#6E5133" rough={0.9} />
        <B p={[0, -1.0, 0.05]} s={[1.78, 0.12, 0.22]} c="#8A6A46" rough={0.9} />
        {[-0.81, 0.81].map((x) => (
          <B key={x} p={[x, 0, 0.03]} s={[0.12, 2.06, 0.08]} c="#6E5133" rough={0.9} />
        ))}
        <B p={[0, 0, 0.03]} s={[0.07, 1.9, 0.05]} c="#6E5133" rough={0.9} />
        <B p={[0, 0, 0.03]} s={[1.5, 0.07, 0.05]} c="#6E5133" rough={0.9} />
        {/* tirai */}
        {[-0.98, 0.98].map((x) => (
          <B key={x} p={[x, 0.12, 0.10]} s={[0.34, 2.25, 0.07]} c="#C94F6D" rough={1} />
        ))}
        <Cyl p={[0, 1.22, 0.10]} rt={0.03} rb={0.03} h={2.5} r={[0, 0, Math.PI / 2]} c="#8A6A46" rough={0.8} />
      </group>
      {/* lukisan + jam dinding */}
      <group position={[1.55, 2.55, -1.62]}>
        <B p={[0, 0, 0]} s={[0.95, 0.72, 0.06]} c="#6E5133" rough={0.9} />
        <B p={[0, 0, 0.04]} s={[0.80, 0.57, 0.03]} c="#BFD9F2" rough={0.8} />
        <Sph p={[-0.18, 0.12, 0.07]} r={0.11} sc={[1, 1, 0.35]} c="#FFD24A" rough={0.7} />
        <Sph p={[0.16, -0.12, 0.07]} r={0.16} sc={[1.5, 0.62, 0.35]} c="#4E9B6A" rough={0.9} />
      </group>
      <group position={[2.42, 2.72, -1.62]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.30, 0.30, 0.06, 28]} />
          <meshStandardMaterial color="#F7FAFD" roughness={0.7} />
        </mesh>
        <B p={[0, 0.09, 0.05]} s={[0.045, 0.20, 0.02]} c="#26304A" rough={0.7} />
        <B p={[0.07, -0.02, 0.05]} s={[0.16, 0.04, 0.02]} c="#26304A" rough={0.7} />
      </group>
      {/* ranjang bayi kosong bergoyang sangat pelan */}
      <group position={[0.25, 0.14, 0.15]} rotation={[0, 0, sway]}>
        {[-0.62, 0.62].map((x) => [-0.34, 0.34].map((z) => (
          <Cyl key={`${x}-${z}`} p={[x, 0.34, z]} rt={0.04} rb={0.05} h={0.68} c="#E8D9B8" rough={0.8} />
        )))}
        <B p={[0, 0.46, 0]} s={[1.34, 0.13, 0.78]} c="#F7FAFD" rough={0.95} />
        <B p={[-0.28, 0.56, 0]} s={[0.72, 0.09, 0.66]} c="#BFD9F2" rough={1} />
        <B p={[0.42, 0.57, 0]} s={[0.42, 0.10, 0.58]} c="#FFFFFF" rough={1} />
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
      <group position={[0.25, 0.14, 0.15]}>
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
      {/* kursi goyang kosong + lampu meja hangat */}
      <group position={[-1.85, 0.12, 0.55]} rotation={[0, 0.55, 0]}>
        <B p={[0, 0.48, 0]} s={[0.72, 0.09, 0.68]} c="#8A6A46" rough={0.9} />
        <B p={[0, 1.02, -0.34]} s={[0.72, 1.05, 0.09]} r={[-0.14, 0, 0]} c="#9A7448" rough={0.9} />
        {[-0.30, 0.30].map((x) => (
          <B key={x} p={[x, 0.22, 0]} s={[0.08, 0.48, 0.08]} c="#6E5133" rough={0.9} />
        ))}
        {[-0.32, 0.32].map((x) => (
          <mesh key={x} position={[x, 0.05, 0]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.52, 0.035, 8, 20, Math.PI]} />
            <meshStandardMaterial color="#6E5133" roughness={0.9} />
          </mesh>
        ))}
        <B p={[0, 0.58, -0.18]} s={[0.56, 0.42, 0.10]} c="#BFD9F2" rough={1} />
      </group>
      <group position={[1.85, 0.12, -0.55]}>
        <B p={[0, 0.42, 0]} s={[0.72, 0.84, 0.55]} c="#8A6A46" rough={0.9} />
        <B p={[0, 0.62, 0.29]} s={[0.56, 0.30, 0.03]} c="#A8845C" rough={0.9} />
        <Sph p={[0, 0.62, 0.32]} r={0.04} c="#4E3A28" rough={0.8} />
        <Cyl p={[0, 1.05, 0]} rt={0.035} rb={0.06} h={0.42} c="#4E3A28" rough={0.8} />
        <mesh position={[0, 1.38, 0]}>
          <coneGeometry args={[0.34, 0.42, 24, 1, true]} />
          <meshStandardMaterial color="#FFE2B0" emissive="#FFB35C" emissiveIntensity={1.5}
            roughness={0.8} side={THREE.DoubleSide} />
        </mesh>
        <pointLight position={[0, 1.45, 0.35]} intensity={16} distance={8} color="#FFC98A" />
      </group>
      {/* rak selimut + boneka di dinding kanan ruangan */}
      <group position={[2.15, 0, 0.75]} rotation={[0, -0.5, 0]}>
        {[-0.42, 0.42].map((x) => (
          <B key={x} p={[x, 0.85, 0]} s={[0.08, 1.7, 0.42]} c="#8A6A46" rough={0.9} />
        ))}
        {[0.35, 0.92, 1.49].map((y) => (
          <B key={y} p={[0, y, 0]} s={[0.92, 0.07, 0.46]} c="#9A7448" rough={0.9} />
        ))}
        <B p={[-0.2, 0.52, 0]} s={[0.44, 0.26, 0.36]} c="#BFD9F2" rough={1} />
        <B p={[0.22, 0.52, 0]} s={[0.36, 0.26, 0.36]} c="#E8B7C8" rough={1} />
        <B p={[0, 1.09, 0]} s={[0.62, 0.26, 0.36]} c="#F6E8D2" rough={1} />
        <Sph p={[0, 1.72, 0]} r={0.20} c="#C9A06A" rough={1} />
        <Sph p={[0, 1.98, 0]} r={0.15} c="#D9B47E" rough={1} />
        {[-0.13, 0.13].map((x) => (
          <Sph key={x} p={[x, 2.10, 0]} r={0.065} c="#C9A06A" rough={1} />
        ))}
      </group>
      {/* papan kecil botol susu dicoret, tergantung di dinding */}
      <group position={[0.72, 2.62, -1.60]}>
        <mesh castShadow>
          <circleGeometry args={[0.34, 32]} />
          <meshStandardMaterial map={bottleSignTex()} transparent roughness={0.75} side={THREE.DoubleSide} />
        </mesh>
      </group>
      <pointLight position={[0, 2.6, 1.2]} intensity={10} distance={9} color="#FFE0C4" />
    </group>
  );
};

/* S24: bunga beku di gerbang (koordinat lokal kuburan) */
const FrozenFlower: React.FC<{ k: number }> = ({ k }) => (
  <group position={[-5.6, 0.45, -29.5]} scale={1.25} rotation={[0, 0.22, 0]}>
    <group position={[0.66, 0, 2.38]} rotation={[0.10, 0, -0.14]} scale={Math.max(0.001, k * 1.45)}>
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

/* ---------- komposisi ----------
   SceneAt(t): satu adegan utuh pada waktu t (deterministik).
   Bagian3: memilih adegan + TRANSISI dissolve bervariatif antar-
   segmen (±0,62 dtk mengangkangi batas kalimat, dominan dissolve
   lembut ala Mind Sebentar): frost (S16->S17), kabut salju
   (S17->S18), celup langit panel (S18->S19), dissolve rute
   (S19->S20), kabut salju (S20->S21), dissolve hangat (S21->S22),
   lingkaran cahaya lentera (S22->S23), kabut salju (S23->S24). */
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

  /* tokoh utama per kalimat; lajur jalan bersih, hadap searah jalan */
  let charPos: V3 = [-1.2, 0, -14.4];
  let charRot = 0.35, walk = 0, nod = 0;
  let pose: "idle" | "lantern" | "wave" | "rifle" = "idle";
  if (t < 3.10) {
    // S16 menatap virus/papan, lalu mengangguk (gerak badan kecil)
    charPos = [-1.2, 0, -14.4];
    charRot = angLerp(0.55, 0.30, seg(1.2, 1.9));
    nod = t > 1.85 ? Math.max(0, Math.sin((t - 1.85) * 5.4)) * 0.13 * (1 - seg(2.75, 3.10)) : 0;
  } else if (t < 6.06) {
    // S17 berdiri di jalan dekat gerbang, lentera, menyaksikan penutupan
    const r = pathAt([[-0.7, -20.8], [-0.85, -22.0], [-1.05, -22.9]], eSeg(3.10, 4.15));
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
    // S21 menyaksikan rumah sakit dibangun dari tepi halamannya
    charPos = [17.6, 0, -9.7]; pose = "lantern";
    charRot = angLerp(2.4, 3.05, seg(14.08, 14.7));
  } else if (t < 19.58) {
    // S22 melambai melepas ibu hamil dari tepi lapangan pesawat
    charPos = [-7.8, 0, 8.4];
    charRot = angLerp(-0.9, -1.85, seg(17.0, 17.6));
    pose = t > 17.7 ? "wave" : "idle";
  } else if (t < 21.62) {
    // S23 menatap ranjang bayi kosong dari tepi jalan
    charPos = [-0.55, 0.12, -12.5]; pose = "idle";
    charRot = angLerp(-1.2, -1.95, seg(19.58, 20.1));
  } else {
    // S24 diam di dekat kuburan, membelakangi drone yang mundur
    charPos = [-2.5, 0, -24.3]; pose = "lantern"; charRot = -2.15;
  }

  /* ibu hamil S22: berkoper melintasi lapangan lapang mengelilingi
     ujung sayap -> tangga pesawat -> NAIK tangga ke pintu, melambai,
     lalu panel rute 2D LONGYEARBYEN -> TROMSO -> RS daratan */
  const momK = eSeg(17.05, 17.88);
  const mom = pathAt(
    [[-6.6, 7.2], [-9.8, 7.7], [-12.0, 7.3], [-13.25, 6.35]], momK);
  const climbK = eSeg(17.88, 18.28);
  const momPos: V3 = [
    lerp(mom.pos[0], -13.45, climbK),
    lerp(0, 0.52, climbK),
    lerp(mom.pos[2], 5.45, climbK),
  ];
  const momWave = t >= 18.16;
  const momRot = climbK > 0.01
    ? angLerp(mom.heading, -3.05, seg(17.88, 18.12))
    : mom.heading;

  const gateCloseK = t < 3.10 ? 0 : eSeg(3.55, 5.05) + (t > 5.05 && t < 5.45 ? Math.sin((t - 5.05) * 16) * 0.012 * (1 - seg(5.05, 5.45)) : 0);
  const gateFrostK = eSeg(5.0, 6.0);
  const boardK = eSeg(0.45, 1.35);
  const bubbleK = eSeg(6.45, 6.95) * (1 - seg(8.15, 8.46));

  return (
    <>
      <Canvas45 camPos={cam} fov={fov} bg="#33507E" exposure={1.18} camFar={260}>
        <World f={f} cemetery1918={false} />
        {/* tokoh utama (anggukan = rotasi badan kecil) */}
        <group position={charPos} rotation={[0, charRot, 0]}>
          <group rotation={[nod, 0, 0]}>
            <StickChar pos={[0, 0, 0]} rotY={0} phase={f * 0.30}
              pose={pose} walk={walk} />
          </group>
        </group>

        {/* S16 virus + papan WASPADA dipasang (naik dari salju, mantap) */}
        {t < 3.35 && <VirusCloud t={t} f={f} />}
        <group position={[1.72, lerp(-1.9, 0, boardK), -16.9]}
          rotation={[Math.sin(boardK * Math.PI) * -0.06, -0.14, Math.sin(boardK * Math.PI * 2) * 0.03]}>
          <Board p={[0, 0, 0]} w={1.85} h={1.16} tex={waspadaTex()} postH={1.0} />
          {/* plakat Gen tertanam di bawah papan, properti set */}
          <mesh position={[-0.55, 0.52, 0.10]} castShadow>
            <boxGeometry args={[0.68, 0.68, 0.07]} />
            <meshStandardMaterial map={genPlaqueTex3()} roughness={0.85} />
          </mesh>
        </group>
        {boardK > 0.55 && boardK < 1 && [0, 1, 2, 3].map((i) => (
          <Sph key={i} p={[1.3 + i * 0.3, 0.10 + Math.sin(boardK * Math.PI) * 0.22, -16.55 + (i % 2) * 0.35]}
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
          <group position={momPos} rotation={[0, momRot, 0]}>
            <StickChar pos={[0, 0, 0]} rotY={0} phase={f * 0.30 + 3}
              pose={momWave ? "wave" : "idle"} walk={momWave ? 0 : 1}
              shirt="#0E7C86" face="calm" />
            {/* perut hamil: bola jaket teal di depan badan */}
            <Sph p={[0, 1.02, 0.32]} r={0.34} sc={[0.98, 1.08, 0.92]}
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
      {/* S22 lanjutan: ibu naik pesawat -> rute 2D ke TROMSØ -> tiba
          di rumah sakit besar daratan (tujuan terbaca jelas) */}
      {t >= 18.30 && t < 19.58 && (
        <RoutePanel t={t} t0={18.38} dur={1.04} dest={["TROMSØ"]} variant="mom"
          chip="MELAHIRKAN DI TROMSØ" opacity={seg(18.30, 18.48)} />
      )}
    </>
  );
};

type TransType = "frost" | "snow" | "sky" | "dissolve" | "warm" | "lantern";
const TRANSITIONS: { at: number; type: TransType }[] = [
  { at: 3.10, type: "frost" },
  { at: 6.06, type: "snow" },
  { at: 8.46, type: "sky" },
  { at: 11.68, type: "dissolve" },
  { at: 14.08, type: "snow" },
  { at: 17.00, type: "warm" },
  { at: 19.58, type: "lantern" },
  { at: 21.62, type: "snow" },
];
const TRANS_DUR = 0.62; // mengangkangi batas: mulai at-0.27, selesai at+0.35
const smooth = (a: number, b: number, x: number) => easeInOutSoft(clamp01((x - a) / (b - a)));

export const Bagian3: React.FC = () => {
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
      case "frost": // dissolve berkabut es ungu virus
        inStyle = { opacity: smooth(0, 1, k), filter: `blur(${(1 - k) * 14}px)`, transform: `scale(${1.04 - k * 0.04})` };
        outStyle = { filter: `blur(${k * 9}px)`, transform: `scale(${1 + k * 0.025})` };
        overlay = { background: "radial-gradient(ellipse 90% 70% at 50% 45%, rgba(235,225,255,0.85), rgba(190,170,240,0.32) 60%, rgba(170,150,235,0) 100%)", opacity: bell * 0.48 };
        break;
      case "snow": // dissolve kabut salju (dominan, acuan Mind Sebentar)
        inStyle = { opacity: smooth(0, 1, k), filter: `blur(${(1 - k) * 12}px)`, transform: `scale(${1.03 - k * 0.03})` };
        outStyle = { filter: `blur(${k * 8}px)` };
        overlay = { background: "radial-gradient(ellipse 95% 75% at 50% 50%, rgba(248,251,255,0.9), rgba(220,235,250,0.3) 65%, rgba(210,230,250,0) 100%)", opacity: bell * 0.55 };
        break;
      case "sky": // celup langit senja menuju panel rute
        inStyle = { opacity: smooth(0.25, 1, k), filter: `blur(${(1 - k) * 10}px)` };
        overlay = { background: "linear-gradient(180deg, #274E7E 0%, #7E97BC 55%, #F0A184 100%)", opacity: bell * 0.82 };
        break;
      case "dissolve": // dissolve rute panel ke panel
        inStyle = { opacity: smooth(0, 1, k) };
        overlay = { background: "radial-gradient(ellipse 85% 65% at 50% 48%, rgba(255,240,205,0.75), rgba(255,220,170,0) 70%)", opacity: bell * 0.26 };
        break;
      case "warm": // dissolve hangat jendela rumah sakit
        inStyle = { opacity: smooth(0, 1, k), filter: `blur(${(1 - k) * 11}px)`, transform: `scale(${1.03 - k * 0.03})` };
        outStyle = { filter: `blur(${k * 8}px)` };
        overlay = { background: "radial-gradient(ellipse 90% 70% at 50% 50%, rgba(255,226,176,0.85), rgba(255,190,120,0.3) 62%, rgba(255,180,110,0) 100%)", opacity: bell * 0.5 };
        break;
      case "lantern": // lingkaran cahaya lentera membuka ke ranjang bayi
        inStyle = { clipPath: `circle(${k * 135}% at 50% 58%)`, filter: `blur(${(1 - k) * 7}px)` };
        overlay = { background: "radial-gradient(circle at 50% 58%, rgba(255,190,100,0.85), rgba(255,160,70,0) 55%)", opacity: bell * 0.4 };
        break;
    }
  }
  // fade masuk lembut dari Bagian 2 + fade keluar menuju Bagian 4
  const edgeFade = t < 0.5 ? (1 - t / 0.5) * 0.5 : t > 23.15 ? ((t - 23.15) / 0.45) * 0.45 : 0;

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
      {edgeFade > 0 && (
        <AbsoluteFill style={{ pointerEvents: "none", background: "#0E1E3E", opacity: edgeFade }} />
      )}
      <CineGrade />
    </PhotoLoader>
  );
};
