import React from "react";
import * as THREE from "three";
import { useCurrentFrame } from "remotion";
import { Canvas45, CineGrade } from "./shell";
import { RigCam, ctex, clamp01, lerp, lerpV, easeInOutSoft, lcg, type V3 } from "./rig";
import { PhotoLoader } from "./phototex";
import { World, StickChar, B, Cyl, Sph } from "./Longyear";

export const B1_FRAMES = 791; // 0–26.37 dtk @30fps (S01–S08)
const FPS = 30;

/* TANPA subtitle narasi (keputusan Falken 11 Des 00:43 WITA):
   subtitle ditambahkan manual oleh Falken di Edits. Teks dalam-dunia
   (papan, label peta, balon pikir) tetap ada. */

type Shot = {
  a: number; b: number;
  camA: V3; camB: V3; lookA: V3; lookB: V3; fovA: number; fovB: number;
};
const SHOTS: Shot[] = [
  // 1a drone menukik ke kota + papan
  { a: 0, b: 1.46, camA: [11, 15, 19], camB: [3.2, 5.2, 11], lookA: [0, 1, -8], lookB: [0.4, 1.6, -2], fovA: 55, fovB: 50 },
  // 1b zoom-sambar tokoh + balon + papan LONGYEARBYEN (melebar: huruf L utuh)
  { a: 1.46, b: 2.92, camA: [2.6, 2.8, 11.2], camB: [-0.55, 2.25, 10.6], lookA: [0.35, 1.6, -1], lookB: [0.35, 1.55, -1.6], fovA: 52, fovB: 52 },
  // 2a tokoh berjalan, pesawat mulai lepas landas di fjord
  { a: 2.92, b: 5.0, camA: [3.4, 2.6, 6.5], camB: [1.5, 3.2, 2.5], lookA: [-3, 1.3, -4], lookB: [-11, 2.4, -15], fovA: 50, fovB: 52 },
  // 2b kamera mengikuti pesawat naik meninggalkan kota
  { a: 5.0, b: 7.08, camA: [-4, 4.5, 2], camB: [-13, 10, -6], lookA: [-13, 3.5, -16], lookB: [-20, 9, -34], fovA: 52, fovB: 50 },
  // 3a papan peta Norwegia -> Svalbard
  { a: 7.08, b: 9.14, camA: [0.4, 2.5, -2.8], camB: [1.15, 2.15, -5.2], lookA: [3.0, 1.8, -9.5], lookB: [3.35, 1.85, -9.5], fovA: 50, fovB: 44 },
  // 3b bendera Norwegia + kota lebar
  { a: 9.14, b: 11.2, camA: [3.6, 2.6, -3.5], camB: [5.2, 3.4, -6.5], lookA: [-2.6, 2.6, -10], lookB: [-1.5, 2.2, -12], fovA: 52, fovB: 54 },
  // 4a DRONE SINEMATIK: sapuan busur lebar di atas fjord membeku,
  // parallax dalam gunung-rumah-jalan, cahaya senja (revisi Falken)
  { a: 11.2, b: 12.35, camA: [-17, 6.0, 13], camB: [-6.5, 13.5, -15], lookA: [3, 1.2, -5], lookB: [0.5, 1.0, -19], fovA: 56, fovB: 52 },
  // 4b PETA KUTUB FOTOREAL: lempeng es Arktik tampak atas, garis rute
  // bergerak Norwegia -> Longyearbyen -> Kutub Utara (revisi Falken)
  { a: 12.35, b: 14.28, camA: [0, 4.6, -0.5], camB: [0, 5.4, -4.2], lookA: [0, 5.2, -24], lookB: [0, 5.4, -24], fovA: 50, fovB: 46 },
  // 5a jalan utama hidup, warga berjalan
  { a: 14.28, b: 15.68, camA: [-0.55, 2.6, 0.4], camB: [-0.75, 2.4, -4.0], lookA: [-0.4, 1.3, -9], lookB: [-0.7, 1.3, -12], fovA: 52, fovB: 50 },
  // 5b zoom-sambar papan penduduk
  { a: 15.68, b: 17.08, camA: [2.1, 2.55, -4.9], camB: [1.7, 2.3, -7.7], lookA: [-1.9, 1.5, -12.5], lookB: [-2.05, 1.55, -12.6], fovA: 48, fovB: 42 },
  // 6a kuburan lama, gerbang tertutup
  { a: 17.08, b: 19.23, camA: [2.2, 2.7, -15.5], camB: [1.0, 2.4, -19.5], lookA: [-3.2, 1.1, -27], lookB: [-3.9, 1.15, -28.5], fovA: 52, fovB: 50 },
  // 6b dorong ke papan 1950 membeku + salib
  { a: 19.23, b: 21.38, camA: [2.4, 3.1, -18.0], camB: [1.7, 2.85, -20.2], lookA: [-4.0, 1.25, -27.5], lookB: [-4.4, 1.3, -27.7], fovA: 50, fovB: 46 },
  // 7 tokoh menggeleng, papan larangan, ? -> !
  { a: 21.38, b: 23.86, camA: [1.4, 2.2, -13.5], camB: [0.7, 2.0, -15.2], lookA: [-0.15, 1.5, -18], lookB: [-0.2, 1.5, -18.2], fovA: 48, fovB: 44 },
  // 8a kamera MELEBAR, belahan tanah muncul jauh di depan (revisi Falken:
  // penjelasan tidak mepet di belakang karakter)
  { a: 23.86, b: 25.12, camA: [-6.2, 6.0, -6.0], camB: [-4.8, 4.8, -9.8], lookA: [0.2, 1.3, -21], lookB: [0.4, 1.1, -21.5], fovA: 52, fovB: 50 },
  // 8b dorong perlahan, belahan tanah terbaca utuh: rumah tiang di atas,
  // lapisan tanah beku + es di bawah, tokoh di sisi kiri tidak menutupi
  { a: 25.12, b: 26.38, camA: [-4.8, 4.8, -9.8], camB: [-4.2, 4.4, -11.2], lookA: [0.4, 1.1, -21.5], lookB: [0.4, 1.05, -21.5], fovA: 50, fovB: 48 },
];

/* ---------- tekstur papan ---------- */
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

const mapTex = () => boardTex("b1-map", (g) => {
  g.fillStyle = "#16324F"; g.fillRect(60, 60, 904, 520);
  g.strokeStyle = "rgba(160,200,240,.35)"; g.lineWidth = 3;
  for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(60, 130 + i * 82); g.lineTo(964, 130 + i * 82); g.stroke(); }
  // daratan Norwegia (stilasi) di bawah, Svalbard di atas
  g.fillStyle = "#7FA36B";
  g.beginPath();
  g.moveTo(430, 580); g.lineTo(470, 430); g.lineTo(520, 360); g.lineTo(560, 300);
  g.lineTo(610, 330); g.lineTo(600, 440); g.lineTo(640, 580); g.closePath(); g.fill();
  g.fillStyle = "#EAF2FA";
  const isl: [number, number, number][] = [[500, 150, 52], [585, 128, 40], [450, 205, 30], [640, 190, 26], [545, 215, 22]];
  for (const [x, y, r] of isl) { g.beginPath(); g.ellipse(x, y, r, r * 0.62, 0.4, 0, Math.PI * 2); g.fill(); }
  g.strokeStyle = "#FFD24A"; g.lineWidth = 7; g.setLineDash([16, 12]);
  g.beginPath(); g.moveTo(545, 320); g.quadraticCurveTo(500, 250, 512, 168); g.stroke();
  g.setLineDash([]);
  g.fillStyle = "#FFD24A"; g.beginPath(); g.arc(512, 160, 15, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#FFFFFF"; g.textAlign = "center";
  g.font = "900 54px Arial"; g.fillText("SVALBARD", 512, 105);
  g.font = "900 46px Arial"; g.fillText("NORWEGIA", 700, 520);
  g.font = "700 34px Arial"; g.fillStyle = "#BFD9F2";
  g.fillText("LONGYEARBYEN", 512, 262);
});

const popTex = () => boardTex("b1-pop", (g) => {
  g.fillStyle = "#FFF3D8"; g.textAlign = "center";
  g.font = "900 92px Arial"; g.fillText("PENDUDUK", 512, 205);
  g.font = "900 215px Arial"; g.fillStyle = "#FFD24A";
  g.fillText("±2.500", 512, 445);
  g.font = "700 52px Arial"; g.fillStyle = "#FFF3D8";
  g.fillText("ORANG", 512, 545);
});

const year1950Tex = () => boardTex("b1-1950", (g) => {
  g.fillStyle = "#FFF3D8"; g.textAlign = "center";
  g.font = "900 250px Georgia, serif"; g.fillText("1950", 512, 360);
  g.font = "700 54px Arial"; g.fillText("PEMAKAMAN DITUTUP", 512, 505);
  // embun beku di tepi
  g.fillStyle = "rgba(220,238,255,.75)";
  for (let i = 0; i < 90; i++) {
    const x = (i * 173) % 1024, y = i % 2 ? (i * 37) % 90 : 550 + (i * 29) % 90;
    g.beginPath(); g.arc(x, y, 4 + (i % 5) * 3, 0, Math.PI * 2); g.fill();
  }
});

const prohibitTex = () => ctex("b1-prohibit", 640, 640, (g) => {
  g.clearRect(0, 0, 640, 640);
  g.fillStyle = "#F4EFE2"; g.beginPath(); g.arc(320, 320, 300, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "#C62F2F"; g.lineWidth = 64;
  g.beginPath(); g.arc(320, 320, 262, 0, Math.PI * 2); g.stroke();
  g.fillStyle = "#26304A"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = "900 250px Arial"; g.fillText("✕", 320, 330);
  g.strokeStyle = "#C62F2F"; g.lineWidth = 58;
  g.beginPath(); g.moveTo(130, 510); g.lineTo(510, 130); g.stroke();
  // retakan
  g.strokeStyle = "rgba(30,30,40,.8)"; g.lineWidth = 6;
  g.beginPath(); g.moveTo(320, 60); g.lineTo(355, 190); g.lineTo(320, 300);
  g.lineTo(380, 430); g.lineTo(350, 580); g.stroke();
});

const glyphTex = (ch: string, col: string) => ctex(`b1-glyph-${ch}`, 320, 420, (g) => {
  g.clearRect(0, 0, 320, 420);
  g.font = "900 340px Arial"; g.textAlign = "center"; g.textBaseline = "middle";
  g.lineWidth = 26; g.strokeStyle = "#1D2A4A"; g.strokeText(ch, 160, 215);
  g.fillStyle = col; g.fillText(ch, 160, 215);
});

const flagTex = () => ctex("b1-flag-no", 640, 460, (g) => {
  g.fillStyle = "#BA0C2F"; g.fillRect(0, 0, 640, 460);
  g.fillStyle = "#FFFFFF"; g.fillRect(150, 0, 150, 460); g.fillRect(0, 155, 640, 150);
  g.fillStyle = "#00205B"; g.fillRect(185, 0, 80, 460); g.fillRect(0, 190, 640, 80);
});

/* ---------- jalur berjalan bersih (revisi Falken: gerakan bertujuan,
   tidak menabrak properti; arah hadap selalu searah jalan) ---------- */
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

/* ---------- peta kutub fotoreal (S04, revisi Falken) ----------
   Lempeng es Arktik tampak atas: samudra, retakan es, daratan di tepi,
   Norwegia di bawah, Svalbard/Longyearbyen di tengah jalan, Kutub
   Utara di pusat. Garis rute + titik cahaya bergerak digambar 3D. */
const polarTex = () => ctex("b1-polar", 2048, 2048, (g) => {
  const rnd = lcg(20261211);
  const cx = 1024, cy = 1024;
  // samudra dalam
  const oc = g.createRadialGradient(cx, cy, 200, cx, cy, 1024);
  oc.addColorStop(0, "#274E7E"); oc.addColorStop(0.55, "#17365E");
  oc.addColorStop(0.85, "#0E2748"); oc.addColorStop(1, "#081A33");
  g.fillStyle = oc; g.fillRect(0, 0, 2048, 2048);
  // riak samudra
  for (let i = 0; i < 2600; i++) {
    const a = rnd() * Math.PI * 2, r = 760 + rnd() * 260;
    g.fillStyle = `rgba(150,195,235,${0.05 + rnd() * 0.13})`;
    g.beginPath();
    g.ellipse(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 6 + rnd() * 26, 1.6 + rnd() * 3, a + Math.PI / 2, 0, Math.PI * 2);
    g.fill();
  }
  // daratan tepi (blob tak beraturan): Greenland kiri, Kanada kiri-atas,
  // Rusia kanan, Norwegia bawah-tengah
  const land = (x: number, y: number, rx: number, ry: number, col: string, seed: number) => {
    const r2 = lcg(seed);
    g.beginPath();
    for (let i = 0; i <= 26; i++) {
      const a = (i / 26) * Math.PI * 2;
      const w = 0.72 + r2() * 0.5;
      const px = x + Math.cos(a) * rx * w, py = y + Math.sin(a) * ry * w;
      if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
    g.closePath();
    g.fillStyle = col; g.fill();
    g.strokeStyle = "rgba(235,245,255,.85)"; g.lineWidth = 7; g.stroke();
    // salju di daratan
    for (let i = 0; i < 130; i++) {
      const a = r2() * Math.PI * 2, rr = Math.sqrt(r2());
      g.fillStyle = `rgba(240,248,255,${0.25 + r2() * 0.5})`;
      g.beginPath();
      g.ellipse(x + Math.cos(a) * rx * rr * 0.9, y + Math.sin(a) * ry * rr * 0.9,
        8 + r2() * 28, 5 + r2() * 14, a, 0, Math.PI * 2);
      g.fill();
    }
  };
  land(120, 1420, 430, 520, "#5E7050", 11);   // Greenland
  land(180, 420, 520, 430, "#66755A", 22);    // Kanada arktik
  land(1960, 760, 560, 760, "#5C6E52", 33);   // Rusia
  land(1024, 2075, 330, 330, "#4E7A4E", 44);  // Norwegia (bawah)
  land(1560, 1880, 300, 240, "#5E7050", 55);  // Skandinavia timur
  // lempeng es kutub
  const ice = g.createRadialGradient(cx, cy, 60, cx, cy, 800);
  ice.addColorStop(0, "#F2F8FE"); ice.addColorStop(0.55, "#DFEDFA");
  ice.addColorStop(0.85, "#CFE4F6"); ice.addColorStop(1, "rgba(190,220,245,0)");
  g.fillStyle = ice;
  g.beginPath(); g.arc(cx, cy, 800, 0, Math.PI * 2); g.fill();
  // gumpalan es melayang di tepi lempeng
  for (let i = 0; i < 240; i++) {
    const a = rnd() * Math.PI * 2, r = 700 + rnd() * 240;
    g.fillStyle = `rgba(240,248,255,${0.35 + rnd() * 0.55})`;
    g.beginPath();
    g.ellipse(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 5 + rnd() * 24, 3 + rnd() * 11, a, 0, Math.PI * 2);
    g.fill();
  }
  // retakan es (garis air gelap bercabang)
  for (let i = 0; i < 46; i++) {
    let a = rnd() * Math.PI * 2, r = 90 + rnd() * 620;
    let x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
    g.strokeStyle = `rgba(38,92,148,${0.35 + rnd() * 0.4})`;
    g.lineWidth = 2.5 + rnd() * 5;
    g.beginPath(); g.moveTo(x, y);
    const steps = 4 + Math.floor(rnd() * 6);
    for (let s = 0; s < steps; s++) {
      a += (rnd() - 0.5) * 1.1;
      x += Math.cos(a) * (46 + rnd() * 90); y += Math.sin(a) * (46 + rnd() * 90);
      g.lineTo(x, y);
    }
    g.stroke();
  }
  // butiran salju/es fotoreal
  for (let i = 0; i < 9000; i++) {
    const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 790;
    g.fillStyle = rnd() > 0.5 ? `rgba(255,255,255,${0.12 + rnd() * 0.3})` : `rgba(150,190,230,${0.10 + rnd() * 0.22})`;
    g.fillRect(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 2.4, 2.4);
  }
  // kepulauan Svalbard di titik tengah jalan (y = cy + 433)
  const sval: [number, number, number][] = [[0, 0, 46], [64, -34, 30], [-58, 26, 26], [30, 52, 20], [-34, -52, 18]];
  for (const [dx, dy, r] of sval) {
    g.fillStyle = "#F4F9FE";
    g.beginPath(); g.ellipse(cx + dx, cy + 433 + dy, r, r * 0.66, 0.5, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "rgba(120,165,210,.8)"; g.lineWidth = 3; g.stroke();
  }
  // lingkaran lintang + garis bujur tipis
  g.strokeStyle = "rgba(190,220,250,.30)"; g.lineWidth = 3;
  for (const r of [216, 433, 650, 866]) { g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke(); }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    g.beginPath();
    g.moveTo(cx + Math.cos(a) * 60, cy + Math.sin(a) * 60);
    g.lineTo(cx + Math.cos(a) * 990, cy + Math.sin(a) * 990);
    g.stroke();
  }
  // awan tipis melayang
  for (let i = 0; i < 26; i++) {
    const x = rnd() * 2048, y = rnd() * 2048, w = 160 + rnd() * 380;
    const cg = g.createRadialGradient(x, y, 2, x, y, w);
    cg.addColorStop(0, `rgba(255,255,255,${0.05 + rnd() * 0.10})`);
    cg.addColorStop(1, "rgba(255,255,255,0)");
    g.save(); g.translate(x, y); g.scale(1, 0.32); g.translate(-x, -y);
    g.fillStyle = cg; g.beginPath(); g.arc(x, y, w, 0, Math.PI * 2); g.fill(); g.restore();
  }
  // label terbaca (teks penjelasan gambar, bukan subtitle)
  g.textAlign = "left"; g.textBaseline = "middle";
  const label = (txt: string, x: number, y: number, size: number, col = "#FFFFFF") => {
    g.font = `900 ${size}px Arial`;
    g.lineWidth = size / 6; g.strokeStyle = "rgba(6,22,44,.92)";
    g.strokeText(txt, x, y);
    g.fillStyle = col; g.fillText(txt, x, y);
  };
  label("NORWEGIA", cx + 60, cy + 838, 58);
  label("LONGYEARBYEN", cx + 66, cy + 433, 52, "#FFD24A");
  label("SVALBARD", cx + 66, cy + 508, 42, "#CFE6FA");
  label("KUTUB UTARA", cx + 60, cy - 6, 56, "#FFD24A");
  // penanda titik awal + tengah + pusat
  for (const [y, r] of [[cy + 866, 17], [cy + 433, 19], [cy, 21]] as [number, number][]) {
    g.fillStyle = "#FFFFFF"; g.beginPath(); g.arc(cx, y, r, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "#C62F2F"; g.lineWidth = 8; g.stroke();
  }
});

let _polarUrl = "";
const polarUrl = () => {
  if (!_polarUrl) _polarUrl = (polarTex().image as HTMLCanvasElement).toDataURL();
  return _polarUrl;
};
/* Overlay layar penuh: peta tidak tertutup properti dunia. Cakram
   setinggi layar, rute vertikal Norwegia -> Longyearbyen (tengah)
   -> Kutub Utara (pusat), garis + titik cahaya bergerak. */
const PolarMap: React.FC<{ t: number; f: number }> = ({ t, f }) => {
  const draw = easeInOutSoft(clamp01((t - 12.5) / 1.35));
  const cx = 540, yBot = 1772, yMid = 1366, yTop = 960;
  const dotY = lerp(yBot, yTop, draw);
  const pulse = 1 + Math.sin(f * 0.35) * 0.16;
  const zoom = lerp(1.0, 1.07, easeInOutSoft(clamp01((t - 12.35) / 1.93)));
  return (
    <div style={{ position: "absolute", inset: 0, background: "#081A33", overflow: "hidden" }}>
      <img src={polarUrl()} style={{
        position: "absolute", left: 540 - 960 * zoom, top: 960 - 960 * zoom,
        width: 1920 * zoom, height: 1920 * zoom,
      }} />
      <svg viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
        <line x1={cx} y1={yBot} x2={cx} y2={dotY} stroke="#FFD24A" strokeWidth="13" strokeLinecap="round" />
        {draw >= 0.5 && (
          <circle cx={cx} cy={yMid} r={46 * pulse} fill="none" stroke="#FFD24A" strokeWidth="9" opacity="0.95" />
        )}
        <circle cx={cx} cy={dotY} r="34" fill="#FFD24A" opacity="0.35" />
        <circle cx={cx} cy={dotY} r="19" fill="#FFF6D8" stroke="#C62F2F" strokeWidth="6" />
      </svg>
    </div>
  );
};

/* ---------- pesawat 2D sederhana (S02, revisi Falken) ----------
   Penjelasan "diterbangkan keluar kota" dibuat animasi 2D bersih:
   ikon pesawat datar + garis rute putus-putus dari Longyearbyen
   menuju Tromsø, langsung terbaca. */
const plane2dTex = () => ctex("b1-plane2d", 640, 320, (g) => {
  g.clearRect(0, 0, 640, 320);
  g.lineJoin = "round";
  // ekor
  g.fillStyle = "#00205B";
  g.beginPath(); g.moveTo(70, 150); g.lineTo(30, 62); g.lineTo(105, 58); g.lineTo(150, 138); g.closePath(); g.fill();
  g.fillStyle = "#C62F2F";
  g.beginPath(); g.moveTo(78, 168); g.lineTo(28, 222); g.lineTo(96, 228); g.lineTo(150, 182); g.closePath(); g.fill();
  // badan
  const bg = g.createLinearGradient(0, 110, 0, 215);
  bg.addColorStop(0, "#FFFFFF"); bg.addColorStop(0.55, "#E8F0F8"); bg.addColorStop(1, "#B9CBDE");
  g.fillStyle = bg;
  g.beginPath();
  g.moveTo(60, 168);
  g.quadraticCurveTo(70, 118, 190, 112);
  g.lineTo(470, 112);
  g.quadraticCurveTo(590, 116, 612, 152);
  g.quadraticCurveTo(618, 168, 590, 184);
  g.quadraticCurveTo(520, 208, 420, 210);
  g.lineTo(170, 210);
  g.quadraticCurveTo(78, 206, 60, 168);
  g.closePath(); g.fill();
  g.strokeStyle = "rgba(20,40,70,.55)"; g.lineWidth = 5; g.stroke();
  // garis merah badan + jendela
  g.fillStyle = "#C62F2F"; g.fillRect(120, 186, 430, 13);
  g.fillStyle = "#16324F";
  for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(215 + i * 38, 148, 11, 0, Math.PI * 2); g.fill(); }
  g.beginPath(); g.ellipse(548, 140, 30, 15, -0.25, 0, Math.PI * 2); g.fill();
  // palang merah ambulans udara
  g.fillStyle = "#C62F2F";
  g.fillRect(128, 128, 16, 48); g.fillRect(112, 144, 48, 16);
  // sayap
  g.fillStyle = "#D9532B";
  g.beginPath(); g.moveTo(300, 196); g.lineTo(392, 196); g.lineTo(452, 286); g.lineTo(372, 290); g.closePath(); g.fill();
  g.strokeStyle = "rgba(20,40,70,.45)"; g.lineWidth = 4; g.stroke();
});

let _plane2dUrl = "";
const plane2dUrl = () => {
  if (!_plane2dUrl) _plane2dUrl = (plane2dTex().image as HTMLCanvasElement).toDataURL();
  return _plane2dUrl;
};
const Plane2DRoute: React.FC<{ t: number }> = ({ t }) => {
  // 5,00–7,08: panel 2D penuh, pesawat menyusuri busur rute
  const k = easeInOutSoft(clamp01((t - 5.05) / 1.85));
  const x0 = 190, y0 = 1420, x1 = 540, y1 = 620, x2 = 890, y2 = 1420;
  const q = (a: number, b: number, c: number) =>
    (1 - k) * (1 - k) * a + 2 * (1 - k) * k * b + k * k * c;
  const px = q(x0, x1, x2), py = q(y0, y1, y2);
  const dx = 2 * (1 - k) * (x1 - x0) + 2 * k * (x2 - x1);
  const dy = 2 * (1 - k) * (y1 - y0) + 2 * k * (y2 - y1);
  const ang = Math.atan2(dy, dx) * 180 / Math.PI;
  const bob = Math.sin(t * 7) * 7;
  return (
    <svg viewBox="0 0 1080 1920" style={{
      position: "absolute", inset: 0, width: "100%", height: "100%",
      fontFamily: "Arial, sans-serif",
    }}>
      <defs>
        <linearGradient id="sky2d" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#274E7E" />
          <stop offset="0.55" stopColor="#7E97BC" />
          <stop offset="0.8" stopColor="#F0A184" />
          <stop offset="1" stopColor="#F9C49A" />
        </linearGradient>
      </defs>
      <rect width="1080" height="1920" fill="url(#sky2d)" />
      {/* gunung + tanah salju */}
      <polygon points="0,1500 240,1180 430,1500" fill="#54698C" />
      <polygon points="650,1500 860,1150 1080,1500" fill="#46597C" />
      <polygon points="240,1180 310,1290 170,1290" fill="#EDF5FD" />
      <polygon points="860,1150 940,1270 780,1270" fill="#EDF5FD" />
      <rect y="1480" width="1080" height="440" fill="#EDF5FD" />
      {/* awan 2D */}
      {[[180, 420, 1], [820, 330, 0.8], [560, 240, 0.65], [300, 760, 0.55]].map(([x, y, s], i) => (
        <g key={i} transform={`translate(${x + Math.sin(t * 0.7 + i * 2) * 14} ${y}) scale(${s})`} fill="#FFFFFF" opacity="0.92">
          <ellipse cx="0" cy="0" rx="105" ry="42" />
          <ellipse cx="-62" cy="14" rx="66" ry="32" />
          <ellipse cx="64" cy="14" rx="72" ry="34" />
        </g>
      ))}
      {/* kota asal: rumah warna-warni + papan */}
      {[[70, "#D9532B"], [150, "#E8A33D"], [230, "#3E7CB1"]].map(([x, c], i) => (
        <g key={i}>
          <rect x={x as number} y="1360" width="66" height="120" fill={c as string} />
          <polygon points={`${(x as number) - 8},1362 ${(x as number) + 33},1306 ${(x as number) + 74},1362`} fill="#3A3F4A" />
          <rect x={(x as number) + 22} y="1400" width="22" height="26" fill="#FFE2B0" />
        </g>
      ))}
      <rect x="30" y="1520" width="344" height="86" rx="14" fill="#4E3A28" />
      <text x="202" y="1576" textAnchor="middle" fontSize="37" fontWeight="900" fill="#FFF3D8">LONGYEARBYEN</text>
      {/* kota tujuan */}
      {[[742, "#4E9B6A"], [822, "#C94F6D"], [902, "#E8A33D"]].map(([x, c], i) => (
        <g key={i}>
          <rect x={x as number} y="1360" width="66" height="120" fill={c as string} />
          <polygon points={`${(x as number) - 8},1362 ${(x as number) + 33},1306 ${(x as number) + 74},1362`} fill="#3A3F4A" />
          <rect x={(x as number) + 22} y="1400" width="22" height="26" fill="#FFE2B0" />
        </g>
      ))}
      <rect x="742" y="1520" width="286" height="86" rx="14" fill="#4E3A28" />
      <text x="885" y="1578" textAnchor="middle" fontSize="48" fontWeight="900" fill="#FFF3D8">TROMSØ</text>
      <text x="885" y="1662" textAnchor="middle" fontSize="40" fontWeight="700" fill="#33507E">(luar kota)</text>
      {/* garis rute putus-putus yang tergambar mengikuti pesawat */}
      <path d={`M ${x0} ${y0} Q ${x1} ${y1} ${x2} ${y2}`} fill="none"
        stroke="#FFFFFF" strokeWidth="8" strokeDasharray="24 20" strokeLinecap="round" opacity="0.55" />
      <path d={`M ${x0} ${y0} Q ${x1} ${y1} ${x2} ${y2}`} fill="none"
        stroke="#FFD24A" strokeWidth="12" strokeLinecap="round"
        pathLength={100} strokeDasharray={`${k * 100} 100`} opacity="0.98" />
      <circle cx={x0} cy={y0} r="17" fill="#FFFFFF" stroke="#C62F2F" strokeWidth="8" />
      <circle cx={x2} cy={y2} r="17" fill="#FFFFFF" stroke="#C62F2F" strokeWidth="8" />
      {/* pesawat 2D */}
      <g transform={`translate(${px} ${py + bob}) rotate(${ang})`}>
        <image href={plane2dUrl()} x="-190" y="-95" width="380" height="190" />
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

const Plane: React.FC<{ p: V3; pitch: number; yaw: number }> = ({ p, pitch, yaw }) => (
  <group position={p} rotation={[pitch, yaw, 0.06]}>
    <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
      <capsuleGeometry args={[0.42, 2.6, 6, 14]} />
      <meshStandardMaterial color="#EDF2F7" roughness={0.35} metalness={0.25} />
    </mesh>
    <B p={[0, 0.02, 0.25]} s={[4.6, 0.09, 0.85]} c="#C62F2F" rough={0.5} />
    <B p={[0, 0.38, -1.85]} s={[1.7, 0.08, 0.55]} c="#C62F2F" rough={0.5} />
    <B p={[0, 0.62, -1.9]} s={[0.09, 0.85, 0.6]} c="#00205B" rough={0.5} />
    {[-0.3, 0, 0.3].map((x, i) => (
      <Sph key={i} p={[x, 0.30, 1.15 - Math.abs(x)]} r={0.11} c="#16324F" rough={0.2} />
    ))}
    {/* palang merah ambulans udara */}
    <B p={[0.44, 0.05, 0.6]} s={[0.03, 0.5, 0.16]} c="#C62F2F" rough={0.5} />
    <B p={[0.44, 0.05, 0.6]} s={[0.03, 0.16, 0.5]} c="#C62F2F" rough={0.5} />
    <pointLight position={[0, 0, 2]} intensity={6} distance={9} color="#FFE2B0" />
  </group>
);

const Flag: React.FC<{ p: V3; f: number }> = ({ p, f }) => (
  <group position={p}>
    <Cyl p={[0, 3.1, 0]} rt={0.045} rb={0.07} h={6.2} c="#8A93A0" rough={0.4} />
    <Sph p={[0, 6.28, 0]} r={0.09} c="#FFD24A" rough={0.35} />
    {[0, 1, 2, 3].map((i) => {
      const ft = flagTex().clone();
      ft.wrapS = THREE.RepeatWrapping; ft.repeat.set(0.25, 1); ft.offset.set(i * 0.25, 0);
      ft.needsUpdate = true;
      return (
      <mesh key={i}
        position={[0.28 + i * 0.52, 5.72 + Math.sin(f * 0.22 + i * 0.9) * 0.07, Math.sin(f * 0.19 + i) * 0.10]}
        rotation={[0, Math.sin(f * 0.21 + i * 0.8) * 0.28, Math.sin(f * 0.17 + i) * 0.06]}
        castShadow>
        <planeGeometry args={[0.54, 1.15]} />
        <meshStandardMaterial map={ft} side={THREE.DoubleSide} roughness={0.85} />
      </mesh>
      );
    })}
    <B p={[0, 0.22, 0]} s={[0.9, 0.45, 0.9]} c="#E8F0F8" rough={1} />
  </group>
);

const XrayGround: React.FC<{ p: V3; k: number }> = ({ p, k }) => {
  // belahan tanah terbaca: salju -> tanah beku cokelat -> es biru dalam
  const layers: [string, number][] = [
    ["#F2F7FC", 0.30], ["#7A6650", 0.42], ["#5E5040", 0.46],
    ["#7FB6E4", 0.52], ["#2E5E94", 0.62],
  ];
  let y = 0;
  return (
    <group position={p} scale={[1, Math.max(0.001, k), 1]}>
      {layers.map(([c, h], i) => {
        y -= h / 2;
        const cy = y; y -= h / 2;
        return (
          <mesh key={i} position={[0, cy, 0]} castShadow receiveShadow>
            <boxGeometry args={[4.6 - i * 0.12, h, 1.15]} />
            <meshStandardMaterial color={c} roughness={0.32} metalness={0.05}
              transparent opacity={0.94} emissive={i > 1 ? "#1E4E7E" : "#000000"}
              emissiveIntensity={0.35} />
          </mesh>
        );
      })}
      {/* kristal es berkilau di lapisan */}
      {Array.from({ length: 16 }).map((_, i) => (
        <mesh key={i}
          position={[-2 + ((i * 53) % 40) / 10, -0.55 - ((i * 29) % 16) / 10, 0.62]}
          rotation={[0.4, i * 1.1, 0.3]}>
          <coneGeometry args={[0.07, 0.3, 5]} />
          <meshStandardMaterial color="#DFF2FF" roughness={0.15}
            emissive="#7FC4F0" emissiveIntensity={0.7} flatShading />
        </mesh>
      ))}
      {/* tiang rumah menembus ke lapisan es */}
      {[-1.7, -0.6, 0.6, 1.7].map((x, i) => (
        <Cyl key={i} p={[x, 0.55, 0]} rt={0.07} rb={0.07} h={1.5} c="#4E3A28" rough={1} />
      ))}
      <B p={[0, 1.38, 0]} s={[4.4, 0.22, 1.3]} c="#8A4A2B" rough={0.9} />
    </group>
  );
};


/* ---------- komposisi ---------- */
export const Bagian1: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const shotIdx = Math.max(0, SHOTS.findIndex((s) => t < s.b));
  const shot = SHOTS[shotIdx] ?? SHOTS[SHOTS.length - 1];
  const raw = clamp01((t - shot.a) / (shot.b - shot.a));
  const e = easeInOutSoft(raw);
  const look = lerpV(shot.lookA, shot.lookB, e);
  // KAMERA SINEMATIK BEROTASI (revisi Falken): kamera mengorbit halus
  // mengelilingi subjek di tengah bidikan (busur ayun berbobot, arah
  // bergantian antar-bidikan), titik awal/akhir bidikan tetap persis,
  // parallax dalam tanpa membuat pusing.
  const baseCam = lerpV(shot.camA, shot.camB, e);
  const isMap = shot.a >= 12.35 && shot.b <= 14.28;
  const arcAmp = isMap ? 0.0 : shot.a >= 23.86 ? 0.06 : shot.a >= 11.2 && shot.b <= 12.35 ? 0.14 : 0.10;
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

  /* tokoh utama: jalur lajur jalan bersih (revisi Falken), arah hadap
     selalu searah jalan, jarak aman dari papan/lampu/tong/pagar */
  let charPos: V3 = [-0.8, 0, 1.9];
  let charRot = 0.22, walk = 0, bubble = false;
  let pose: "idle" | "lantern" | "wave" | "rifle" = "idle";
  if (t < 2.92) { bubble = t > 0.85; }
  else if (t < 5.0) { // berjalan di lajur barat menuju titik pandang fjord
    const r = pathAt([[-0.8, 1.9], [-0.95, -0.4], [-1.55, -1.8]], eSeg(2.92, 5.0));
    charPos = r.pos; charRot = r.heading; walk = 1;
  } else if (t < 7.08) { // berhenti, berputar halus menghadap pesawat, melambai
    charPos = [-1.55, 0, -1.8];
    charRot = angLerp(-2.72, -2.58, seg(5.0, 5.45)); pose = "wave";
  } else if (t < 9.14) { // ke papan peta: lajur barat -> menyeberang di celah
    // kosong z=-6.3 (jauh dari papan kota/plakat Gen) -> lajur timur
    const k = eSeg(7.08, 9.14);
    const r = pathAt([[-1.55, -1.8], [-0.95, -4.8], [-0.6, -6.3], [0.9, -6.9], [1.5, -7.35]], k);
    charPos = r.pos; walk = 1;
    charRot = angLerp(r.heading, 2.44, seg(8.55, 9.14)); // akhir menghadap papan
  } else if (t < 11.2) { charPos = [1.5, 0, -7.35]; charRot = 2.44; }
  else if (t < 14.28) { // berjalan ke utara di lajur timur (drone + peta)
    const r = pathAt([[1.5, -7.35], [1.15, -9.6], [0.95, -11.8]], eSeg(11.2, 14.28));
    charPos = r.pos; charRot = r.heading; walk = 1;
  } else if (t < 17.08) { // menyeberang ke titik pandang papan penduduk,
    // berhenti di tenggara papan (angka tidak tertutup tokoh)
    const k = eSeg(14.28, 15.68);
    const r = pathAt([[0.95, -11.8], [0.25, -11.55], [-0.55, -11.9]], k);
    charPos = r.pos; walk = t < 15.68 ? 1 : 0;
    charRot = t < 15.68 ? r.heading : angLerp(r.heading, -2.17, seg(15.68, 16.15));
  } else if (t < 21.38) { // ke kuburan: lajur barat lurus, lalu melengkung
    // ke gerbang (jauh dari lampu -2.75/-21.8 dan tanggul salju)
    const k = eSeg(17.08, 21.38);
    const r = pathAt([[-0.55, -11.9], [-0.85, -15.0], [-0.85, -20.5], [-1.6, -23.2], [-2.55, -24.7]], k);
    charPos = r.pos; walk = 1; pose = "lantern";
    charRot = angLerp(r.heading, -2.22, seg(20.7, 21.38));
  } else if (t < 23.86) { // menggeleng di depan papan larangan
    charPos = [-0.6, 0, -18.2];
    charRot = 0.1 + Math.sin((t - 21.38) * 5.2) * 0.42;
  } else { // berdiri di sisi kiri, menunjuk belahan tanah yang jauh di depan
    charPos = [-1.2, 0, -16.5]; charRot = 3.05; pose = "lantern";
  }


  /* warga lain berjalan (S05): lajur terpisah, tidak ada yang menembus
     papan penduduk (-2.15,-12.7) atau tokoh utama */
  const warga: { path: WP; shirt: string; ph: number }[] = [
    { path: [[1.55, -15.5], [1.55, -8.5]], shirt: "#3E7CB1", ph: 2 },   // ke selatan, lajur timur luar
    { path: [[-1.5, -6.8], [-1.5, -10.9]], shirt: "#4E9B6A", ph: 5 },   // ke utara, berhenti sebelum papan
    { path: [[0.75, -8.0], [0.75, -15.0]], shirt: "#C94F6D", ph: 8 },   // ke utara, lajur timur dalam
    { path: [[-1.55, -15.8], [-1.55, -13.9]], shirt: "#E8A33D", ph: 11 }, // ke selatan, utara papan
  ];
  const wk = clamp01((t - 13.6) / 3.8);

  const glyphK = seg(21.7, 22.0);
  const bangK = seg(22.75, 23.0);
  const xrayK = eSeg(24.15, 25.3);

  return (
    <PhotoLoader>
      <Canvas45 camPos={cam} fov={fov} bg="#33507E" exposure={1.18} camFar={260}>
        <World f={f} cemetery1918={false} />
        <StickChar pos={charPos} rotY={charRot} phase={f * 0.30}
          pose={pose} bubble={bubble} walk={walk} />
        {/* pesawat 2D datar melintas langit (S02) */}
        {t > 3.0 && t < 5.05 && (
          <sprite position={[lerp(-13, -3.5, eSeg(3.0, 5.05)), lerp(4.6, 7.6, eSeg(3.0, 5.05)), -17]}
            scale={[4.6, 2.3, 1]}>
            <spriteMaterial map={plane2dTex()} transparent depthWrite={false} />
          </sprite>
        )}
        {/* papan peta + titik cahaya bergerak */}
        <Board p={[3.4, 0, -9.6]} rotY={-0.30} w={2.5} h={1.56} tex={mapTex()} postH={1.15} />
        {t > 7.0 && t < 9.4 && (
          <Sph p={[3.4 + lerp(0.12, 0.02, eSeg(7.3, 8.9)), lerp(1.55, 2.42, eSeg(7.3, 8.9)), -9.42]}
            r={0.085} c="#FFD24A" rough={0.3} />
        )}
        <Flag p={[-3.1, 0, -10.5]} f={f} />
        {/* panah cahaya ke utara di jalan (akhir drone S04, sebelum peta) */}
        {t > 11.85 && t < 12.35 && (
          <group position={[0, 0.06, -8.5]}>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -1.6]}>
              <planeGeometry args={[0.55, 3.6]} />
              <meshBasicMaterial color="#FFD24A" transparent opacity={0.55 + Math.sin(f * 0.3) * 0.2} depthWrite={false} />
            </mesh>
            <mesh rotation={[-Math.PI / 2, 0, Math.PI]} position={[0, 0, -3.9]}>
              <coneGeometry args={[0.75, 1.5, 3]} />
              <meshBasicMaterial color="#FFD24A" transparent opacity={0.8} depthWrite={false} />
            </mesh>
            <pointLight position={[0, 0.6, -2]} intensity={14} distance={8} color="#FFD24A" />
          </group>
        )}
        {/* warga + mobil salju melintas */}
        {t > 13.4 && t < 15.68 && warga.map((w, i) => {
          const r = pathAt(w.path, wk);
          return (
            <StickChar key={i} pos={r.pos} rotY={r.heading}
              phase={f * 0.30 + w.ph} walk={1} shirt={w.shirt} face="calm" />
          );
        })}
        <Board p={[-2.15, 0, -12.7]} rotY={0.16} w={1.9} h={1.19} tex={popTex()} postH={1.05} />
        <Board p={[-6.0, 0.45, -27.3]} rotY={0.30} w={2.0} h={1.25} tex={year1950Tex()} postH={1.0} />
        {/* papan larangan retak + ? -> ! (S07) */}
        {t > 21.2 && t < 24.1 && (
          <group position={[0.62, 0, -18.5]} rotation={[0, -0.15, 0]}>
            <Cyl p={[0, 0.75, 0]} rt={0.05} rb={0.065} h={1.5} c="#4E3A28" rough={1} />
            <mesh position={[0, 1.95, 0]} castShadow>
              <circleGeometry args={[0.72, 36]} />
              <meshStandardMaterial map={prohibitTex()} transparent roughness={0.7} side={THREE.DoubleSide} />
            </mesh>
          </group>
        )}
        {t > 21.6 && t < 22.8 && (
          <sprite position={[-0.55, 3.05, -18.1]} scale={[0.85 * glyphK, 1.12 * glyphK, 1]}>
            <spriteMaterial map={glyphTex("?", "#FFD24A")} transparent depthWrite={false} />
          </sprite>
        )}
        {t >= 22.8 && t < 24.1 && (
          <sprite position={[-0.55, 3.05, -18.1]}
            scale={[0.85 * (0.6 + bangK * 0.55), 1.12 * (0.6 + bangK * 0.55), 1]}>
            <spriteMaterial map={glyphTex("!", "#FF6B4A")} transparent depthWrite={false} />
          </sprite>
        )}
        {/* belahan tanah S08: jauh di depan tokoh, lebar, terbaca utuh */}
        {t > 23.9 && (
          <group scale={[1.15, 1.05, 1]}>
            <XrayGround p={[-0.55, 2.42, -21.5]} k={xrayK} />
          </group>
        )}
        <RigCam pos={cam} look={look} fov={fov} />
      </Canvas45>
      {t >= 5.0 && t < 7.08 && <Plane2DRoute t={t} />}
      {/* peta kutub fotoreal S04 (kisah 1918 baru di Bagian 2) */}
      {t >= 12.35 && t < 14.28 && <PolarMap t={t} f={f} />}
      <CineGrade />
    </PhotoLoader>
  );
};
