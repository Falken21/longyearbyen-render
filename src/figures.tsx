import React from "react";
import * as THREE from "three";
import { ctex, clamp01, lcg, type V3 } from "./rig";

// ============================================================
// FANS TOKOH POLITIK — FIGUR STICKMAN 3D (keluarga model rumah:
// kepala bola putih besar + wajah garis di bola, torso kapsul +
// outline toon, tungkai stik; pola CicipFigures/JanganJawab).
// Berkas aditif: wajah baru untuk cerita ini + pose duduk main HP
// + ayun kaki berjalan + properti ponsel/stiker/perisai hati.
// ============================================================

const INK = "#26314B";
const STICK = "#20242E";
const SKIN = "#F2C29B";

export type FansFace =
  | "calm" | "smile" | "shock" | "angry" | "type" | "soft" | "proud"
  | "sneaky" | "victim" | "eater" | "keeper" | "sad" | "sleepy" | "laugh" | "puzzled";

const faceTexF = (kind: FansFace) =>
  ctex(`fans-face-${kind}`, 1024, 512, (g) => {
    const grad = g.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, "#FFFFFF");
    grad.addColorStop(0.55, "#EEF0F3");
    grad.addColorStop(1, "#B3B8C3");
    g.fillStyle = grad; g.fillRect(0, 0, 1024, 512);
    const cx = 256;
    g.strokeStyle = INK; g.fillStyle = INK;
    g.lineCap = "round"; g.lineJoin = "round";
    const arc = (x: number, y: number, r: number, a0: number, a1: number, lw = 13) => {
      g.lineWidth = lw; g.beginPath(); g.arc(x, y, r, a0, a1); g.stroke();
    };
    const line = (x1: number, y1: number, x2: number, y2: number, lw = 12) => {
      g.lineWidth = lw; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
    };
    const eyeOpen = (dx: number, r = 1, dy = 0) => {
      g.beginPath(); g.ellipse(cx + dx, 240 + dy, 13 * r, 18 * r, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#FFFFFF";
      g.beginPath(); g.arc(cx + dx - 4, 233 + dy, 4.5, 0, Math.PI * 2); g.fill();
      g.fillStyle = INK;
    };
    const blush = (col = "rgba(240,130,130,0.5)") => {
      g.fillStyle = col;
      g.beginPath(); g.ellipse(cx - 118, 284, 22, 12, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(cx + 118, 284, 22, 12, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = INK;
    };
    const browSoft = (dy = 0) => { arc(cx - 64, 192 + dy, 30, Math.PI * 1.12, Math.PI * 1.88, 13); arc(cx + 64, 192 + dy, 30, Math.PI * 1.12, Math.PI * 1.88, 13); };
    if (kind === "calm") {
      browSoft(); eyeOpen(-64); eyeOpen(64);
      arc(cx, 288, 19, Math.PI * 0.18, Math.PI * 0.82, 13);
    } else if (kind === "smile") {
      arc(cx - 64, 178, 30, Math.PI * 1.12, Math.PI * 1.88, 14);
      arc(cx + 64, 178, 30, Math.PI * 1.12, Math.PI * 1.88, 14);
      eyeOpen(-64, 1.1); eyeOpen(64, 1.1);
      arc(cx, 282, 27, Math.PI * 0.12, Math.PI * 0.88, 14);
      blush();
    } else if (kind === "shock") {
      arc(cx - 64, 166, 30, Math.PI * 1.12, Math.PI * 1.88, 13);
      arc(cx + 64, 166, 30, Math.PI * 1.12, Math.PI * 1.88, 13);
      eyeOpen(-64, 1.24); eyeOpen(64, 1.24);
      arc(cx, 302, 12, 0, Math.PI * 2, 12);
    } else if (kind === "angry") {
      // alis miring turun ke tengah, mata menyipit, mulut bergerigi marah
      line(cx - 96, 176, cx - 34, 200, 14);
      line(cx + 34, 200, cx + 96, 176, 14);
      line(cx - 88, 232, cx - 40, 232, 12); line(cx + 40, 232, cx + 88, 232, 12);
      g.beginPath(); g.ellipse(cx - 64, 242, 11, 7, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(cx + 64, 242, 11, 7, 0, 0, Math.PI * 2); g.fill();
      g.lineWidth = 12; g.beginPath();
      g.moveTo(cx - 30, 300);
      for (let i = 0; i < 4; i++) { g.lineTo(cx - 15 + i * 15, 290); g.lineTo(cx + i * 15, 300); }
      g.stroke();
      blush("rgba(232,72,77,0.45)");
      // urat marah kecil di pelipis
      g.strokeStyle = "#D23B3B"; g.lineWidth = 7;
      g.beginPath(); g.moveTo(cx + 128, 168); g.lineTo(cx + 128, 196); g.moveTo(cx + 114, 182); g.lineTo(cx + 142, 182); g.stroke();
      g.strokeStyle = INK;
    } else if (kind === "type") {
      line(cx - 94, 182, cx - 36, 196, 13);
      line(cx + 36, 196, cx + 94, 182, 13);
      eyeOpen(-64, 0.95, 12); eyeOpen(64, 0.95, 12); // pupil menunduk ke HP
      line(cx - 84, 222, cx - 44, 226, 9); line(cx + 44, 226, cx + 84, 222, 9);
      line(cx - 22, 302, cx + 22, 302, 12);
    } else if (kind === "soft") {
      browSoft(4); eyeOpen(-64, 1.02); eyeOpen(64, 1.02);
      arc(cx, 290, 21, Math.PI * 0.16, Math.PI * 0.84, 13);
      blush("rgba(240,150,130,0.42)");
    } else if (kind === "proud") {
      line(cx - 92, 188, cx - 36, 192, 13);
      line(cx + 36, 192, cx + 92, 188, 13);
      eyeOpen(-64); eyeOpen(64);
      arc(cx, 286, 23, Math.PI * 0.14, Math.PI * 0.86, 14);
    } else if (kind === "sneaky") {
      arc(cx - 64, 172, 30, Math.PI * 1.12, Math.PI * 1.88, 13);
      line(cx + 34, 200, cx + 94, 196, 13);
      // mata setengah terpejam melirik samping
      line(cx - 88, 234, cx - 40, 234, 12); line(cx + 40, 234, cx + 88, 234, 12);
      g.beginPath(); g.ellipse(cx - 58, 242, 10, 7, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(cx + 70, 242, 10, 7, 0, 0, Math.PI * 2); g.fill();
      arc(cx + 10, 292, 25, Math.PI * 0.08, Math.PI * 0.62, 13);
      line(cx + 32, 296, cx + 48, 282, 11);
    } else if (kind === "sad") {
      // alis naik di tengah (sedih), mata sayu, mulut melengkung ke bawah
      arc(cx - 64, 202, 28, Math.PI * 1.02, Math.PI * 1.68, 13);
      arc(cx + 64, 202, 28, Math.PI * 1.32, Math.PI * 1.98, 13);
      eyeOpen(-64, 0.9, 5); eyeOpen(64, 0.9, 5);
      arc(cx, 332, 17, Math.PI * 1.18, Math.PI * 1.82, 13);
    } else if (kind === "sleepy") {
      // kelopak berat setengah tertutup, pupil menunduk ke HP, mulut menguap
      browSoft(8);
      line(cx - 88, 230, cx - 40, 235, 12); line(cx + 40, 235, cx + 88, 230, 12);
      g.beginPath(); g.ellipse(cx - 64, 246, 10, 6, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(cx + 64, 246, 10, 6, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(cx, 306, 10, 13, 0, 0, Math.PI * 2);
      g.fillStyle = "#6E2A24"; g.fill(); g.fillStyle = INK;
    } else if (kind === "victim") {
      browSoft(6); eyeOpen(-64, 0.95, 12); eyeOpen(64, 0.95, 12);
      arc(cx, 292, 17, Math.PI * 0.2, Math.PI * 0.8, 12);
    } else if (kind === "eater") {
      arc(cx - 64, 246, 25, Math.PI * 1.08, Math.PI * 1.92, 14);
      arc(cx + 64, 246, 25, Math.PI * 1.08, Math.PI * 1.92, 14);
      browSoft(-2);
      arc(cx, 292, 20, Math.PI * 0.15, Math.PI * 0.85, 13);
      blush();
    } else if (kind === "laugh") {
      // MENGgelitik: mata terpejam melengkung ke atas, mulut terbuka lebar tertawa
      arc(cx - 64, 252, 27, Math.PI * 1.05, Math.PI * 1.95, 15);
      arc(cx + 64, 252, 27, Math.PI * 1.05, Math.PI * 1.95, 15);
      browSoft(-6);
      g.beginPath(); g.ellipse(cx, 308, 34, 30, 0, 0, Math.PI * 2);
      g.fillStyle = "#6E2A24"; g.fill();
      g.beginPath(); g.ellipse(cx, 324, 20, 12, 0, 0, Math.PI * 2);
      g.fillStyle = "#E87A7A"; g.fill(); g.fillStyle = INK;
      g.fillStyle = "#FFFFFF"; g.fillRect(cx - 30, 282, 60, 12); g.fillStyle = INK;
      blush("rgba(240,120,120,0.6)");
    } else if (kind === "puzzled") {
      // bingung: satu alis naik, mata melirik, mulut gelombang kecil
      arc(cx - 64, 168, 30, Math.PI * 1.12, Math.PI * 1.88, 13);
      line(cx + 34, 198, cx + 94, 202, 13);
      eyeOpen(-56, 1.0); eyeOpen(72, 1.0);
      g.lineWidth = 12; g.beginPath();
      g.moveTo(cx - 26, 304);
      g.quadraticCurveTo(cx - 13, 292, cx, 304);
      g.quadraticCurveTo(cx + 13, 316, cx + 26, 304);
      g.stroke();
    } else {
      // keeper: ramah melayani
      browSoft(); eyeOpen(-64); eyeOpen(64);
      g.beginPath(); g.ellipse(cx, 300, 16, 20, 0, 0, Math.PI * 2); g.fillStyle = "#6E2A24"; g.fill();
      g.fillStyle = INK; blush();
    }
  });

const clothTexF = (base: string, stripe: string, key: string) =>
  ctex(`fans-cloth-${key}`, 256, 256, (g) => {
    g.fillStyle = base; g.fillRect(0, 0, 256, 256);
    g.fillStyle = stripe;
    for (let i = 0; i < 4; i++) g.fillRect(0, i * 64 + 22, 256, 18);
    g.fillStyle = "rgba(0,0,0,0.13)";
    for (let i = 0; i <= 4; i++) { g.fillRect(i * 64 - 2, 0, 4, 256); g.fillRect(0, i * 64 - 2, 256, 4); }
  });

/* BATIK SOEKARNO (DIKUNCI Falken 7 Des 17:29 — pakaian Soekarno batik,
   beda dari semua tokoh lain): mega mendung prosedural — pita awan
   berlapis indigo di atas dasar sogan-indigo tua (cokelat keunguan
   gelap), tiap awan = kubah konsentris 5 lapis dari indigo tua ke muda
   bergaris tepi krem tipis, ditaburi cecek (titik krem kecil). */
export const batikTex = () => {
  const t = ctex("proklamasi-batik-soekarno-v2", 512, 512, (g) => {
    const grad = g.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, "#33222B");
    grad.addColorStop(0.5, "#2C1E2A");
    grad.addColorStop(1, "#37251D");
    g.fillStyle = grad; g.fillRect(0, 0, 512, 512);
    // awan HALUS & RAPAT (v2): motif besar v1 terbaca sebagai lambang
    // di still solo — motif kain harus kecil agar terbaca sebagai
    // kain batik, bukan emblem; pengulangan 2×2,5 di bawah juga
    // melawan regangan vertikal UV kapsul torso.
    const shades = ["#2A3A63", "#3A5290", "#4E6CA8", "#6E8CC2", "#97B1DC"];
    const dome = (cx: number, cy: number) => {
      for (let i = 0; i < 5; i++) {
        const r = 37 - i * 7;
        g.beginPath();
        g.arc(cx, cy, r, Math.PI, 0);
        g.closePath();
        g.fillStyle = shades[i];
        g.fill();
        g.strokeStyle = "rgba(226,205,160,0.55)";
        g.lineWidth = 1.2;
        g.stroke();
      }
    };
    for (let y = -10, ri = 0; y <= 512 + 54; y += 54, ri++) {
      const off = ri % 2 === 0 ? 0 : 40;
      for (let cx = -40 + off; cx <= 512 + 40; cx += 80) dome(cx, y + 38);
    }
    const rnd = lcg(19450817);
    g.fillStyle = "rgba(232,217,176,0.5)";
    for (let i = 0; i < 420; i++) {
      g.beginPath();
      g.arc(rnd() * 512, rnd() * 512, 1.2, 0, Math.PI * 2);
      g.fill();
    }
  });
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 1.5);
  return t;
};

/* Geometri torso khusus baju bermotif: UV bawaan CapsuleGeometry
   (turunan LatheGeometry) membagi v menurut INDEKS titik profil —
   bagian lurus kapsul hanya kebagian irisan v sempit sehingga motif
   meregang vertikal ekstrem (terlihat di still solo v1–v2). Di sini
   v dihitung ulang LINEAR menurut tinggi y: motif terbaca sebagai
   kain di seluruh torso. Hanya dipakai saat shirtMap ada; torso
   polos tetap memakai kapsul bawaan. */
let _torsoGeoMotif: THREE.CapsuleGeometry | null = null;
const torsoGeoMotif = () => {
  if (_torsoGeoMotif) return _torsoGeoMotif;
  const geo = new THREE.CapsuleGeometry(0.21, 0.36, 6, 14);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setY(i, (pos.getY(i) + 0.39) / 0.78);
  uv.needsUpdate = true;
  _torsoGeoMotif = geo;
  return geo;
};

const B: React.FC<{ p: V3; s: V3; c: string; r?: V3; rough?: number }> = ({ p, s, c, r, rough = 0.92 }) => (
  <mesh position={p} rotation={r} castShadow receiveShadow>
    <boxGeometry args={s} />
    <meshStandardMaterial color={c} roughness={rough} />
  </mesh>
);
const Sph: React.FC<{ p: V3; r: number; c: string; sc?: V3 }> = ({ p, r, c, sc }) => (
  <mesh position={p} scale={sc} castShadow receiveShadow>
    <sphereGeometry args={[r, 12, 9]} />
    <meshStandardMaterial color={c} roughness={0.95} flatShading />
  </mesh>
);

export type GearF =
  | { kind: "none" } | { kind: "peci" } | { kind: "songkok" } | { kind: "cap"; color: string } | { kind: "kerudung"; color: string } | { kind: "caping" } | { kind: "hair2" };

/* ---------- PROPORSI TUBUH (perintah Falken 9 Des 00:49–00:50:
   "kepala karakter bisa diperkecil sedikit ga?" → "Buat proporsi
   tubuh lebih natural") — SATU set parameter menggerakkan SEMUA
   tokoh (Rian, Kakek, warga latar) lewat prop `body` di Fig:
    A = kanon lama (kepala Ø0,92 dari tinggi 2,24 ≈ 2,4 kepala —
        terbaca chibi);
    B = natural SEDANG (set kerja Bagian 2–5): kepala 0,85×, kaki
        lebih panjang, torso diangkat, lengan mencapai paha atas;
    C = natural LEBIH KUAT: kepala 0,72×, kaki lebih panjang lagi.
   Tinggi total dijaga ≈ sama (2,21–2,24) supaya framing, posisi
   duduk di motor, dan titik pandang kamera kanon tidak bergeser.
   Pilihan final Falken dari still perbandingan
   qa/b2-b5-v3/head-scale-compare.png; mengganti set = satu kata.
   FINAL (9 Des 06:55): set C berlaku untuk SEMUA bagian
   (B1 v6, B2–B5 v4). Leher silinder sempat ditambah lalu
   DITOLAK Falken 9 Des 09:21 — diganti celah tipis kepala–badan
   (lihat field `neck` di BodySpec).
   KOREKSI LENGAN (Falken 9 Des 17:28: "Tangannya terlalu
   panjang, atur yg baik"): armLen B 0,72→0,60 dan C 0,78→0,60
   (A tetap 0,60 — sejak awal pas dengan tangan bola). Ukuran
   patokan per set, diukur dari geometri: pergelangan ≈ garis
   pinggul (dasar blok pinggang) dan dasar tangan bola berhenti
   ≈ PERTENGAHAN PAHA (paha = pinggul→lutut; lutut ≈ hipY −
   legLen/2). Set C: bahu 1,40 → pergelangan 0,80 (pinggul
   0,92/blok pinggang 0,82–1,08), dasar bola 0,728 vs tengah
   paha 0,71. Set B: pergelangan 0,76, dasar bola 0,688 vs
   tengah paha 0,665. Set A: dasar bola 0,628 vs 0,62. */
export type BodySet = "A" | "B" | "C";
export type BodySpec = {
  head: number; headY: number; torsoY: number; torsoR: number;
  shoulderY: number; shoulderX: number; armLen: number;
  waistY: number; legHipY: number; legLen: number;
  /* CELAH KEPALA–BADAN (KOREKSI Falken 9 Des 09:21: silinder
     leher 0,05 DITOLAK — "lehernya terlalu besar", "beri celah
     tipis saja dari kepala ke badan"): TIDAK ADA geometri leher
     yang digambar sama sekali. Field ini kini hanya ANGKAT
     kepala di atas headY dasar; di set C nilainya 0 dan celah
     tipisnya murni hasil geometri: dasar siluet kepala C
     (headY − 0,46·0,72·1,055 = 1,88 − 0,349 = 1,531) dikurangi
     puncak kapsul torso (torsoY + 0,18 + torsoR = 1,495) =
     celah udara TERLIHAT ≈ 0,036 ≈ 0,11× jari-jari kepala C
     (0,331) — kepala nyaris menempel badan, terpisah sehelai
     garis. Kepala efektif duduk di headY + neck. */
  neck: number;
};
export const BODY_SPECS: Record<BodySet, BodySpec> = {
  A: { head: 1, headY: 1.78, torsoY: 1.06, torsoR: 0.21, shoulderY: 1.30, shoulderX: 0.25, armLen: 0.60, waistY: 0.85, legHipY: 0.80, legLen: 0.72, neck: 0 },
  B: { head: 0.85, headY: 1.84, torsoY: 1.10, torsoR: 0.20, shoulderY: 1.36, shoulderX: 0.24, armLen: 0.60, waistY: 0.90, legHipY: 0.86, legLen: 0.78, neck: 0 },
  C: { head: 0.72, headY: 1.88, torsoY: 1.13, torsoR: 0.185, shoulderY: 1.40, shoulderX: 0.225, armLen: 0.60, waistY: 0.95, legHipY: 0.92, legLen: 0.84, neck: 0 },
};

const HeadF: React.FC<{ face: FansFace; gear: GearF; rx?: number; ry?: number; y?: number; hs?: number }> = ({ face, gear, rx = 0, ry = 0, y = 1.78, hs = 1 }) => (
  <group position={[0, y, 0]} rotation={[rx, ry, 0]} scale={hs}>
    <mesh scale={1.055}>
      <sphereGeometry args={[0.46, 28, 22]} />
      <meshBasicMaterial color={INK} side={THREE.BackSide} />
    </mesh>
    <mesh castShadow>
      <sphereGeometry args={[0.46, 36, 26]} />
      <meshStandardMaterial map={faceTexF(face)} roughness={0.6} />
    </mesh>
    {gear.kind === "hair2" && (
      /* RAMBUT TEMAN (Menggelitik): cokelat sanggul + jambang panjang,
         beda jelas dari rambut hitam pendek tokoh utama */
      <group>
        <mesh position={[0, 0.06, -0.05]} rotation={[-0.50, 0, 0]} castShadow>
          <sphereGeometry args={[0.472, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.48]} />
          <meshStandardMaterial color="#5A3620" roughness={0.92} />
        </mesh>
        <mesh position={[0, 0.42, -0.30]} castShadow>
          <sphereGeometry args={[0.17, 18, 14]} />
          <meshStandardMaterial color="#5A3620" roughness={0.92} />
        </mesh>
        {[-1, 1].map((sd) => (
          <mesh key={sd} position={[sd * 0.42, -0.16, 0.02]} rotation={[0.06, 0, sd * 0.10]} castShadow>
            <capsuleGeometry args={[0.085, 0.34, 6, 12]} />
            <meshStandardMaterial color="#5A3620" roughness={0.92} />
          </mesh>
        ))}
      </group>
    )}
    {gear.kind !== "kerudung" && gear.kind !== "caping" && gear.kind !== "hair2" && (
      <mesh position={[0, 0.045, -0.04]} rotation={[-0.52, 0, 0]} castShadow>
        <sphereGeometry args={[0.468, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.46]} />
        <meshStandardMaterial color="#26221F" roughness={0.92} />
      </mesh>
    )}
    {gear.kind === "peci" && (
      <group position={[0, 0.335, 0]} rotation={[-0.03, 0, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.315, 0.345, 0.21, 20]} />
          <meshStandardMaterial color="#1E1E24" roughness={0.95} />
        </mesh>
        <mesh position={[0, 0.108, 0]}>
          <cylinderGeometry args={[0.315, 0.315, 0.015, 20]} />
          <meshStandardMaterial color="#26262E" roughness={0.95} />
        </mesh>
      </group>
    )}
    {gear.kind === "songkok" && (
      /* SONGKOK SOEKARNO (DIKUNCI Falken 7 Des 17:29): lebih tinggi dan
         berwibawa dari peci biasa — badan oval sedikit lonjong, tutup
         atas RATA dengan lis tepi halus, beludru hitam pekat. Inilah
         pembeda kepala Soekarno dari peci Hatta. */
      <group position={[0, 0.345, 0]} rotation={[-0.04, 0, 0]}>
        <mesh castShadow scale={[1, 1, 0.93]}>
          <cylinderGeometry args={[0.298, 0.338, 0.28, 24]} />
          <meshStandardMaterial color="#131318" roughness={0.88} />
        </mesh>
        <mesh position={[0, 0.128, 0]} scale={[1, 1, 0.93]}>
          <cylinderGeometry args={[0.306, 0.306, 0.014, 24]} />
          <meshStandardMaterial color="#26262E" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.143, 0]} scale={[1, 1, 0.93]}>
          <cylinderGeometry args={[0.298, 0.298, 0.012, 24]} />
          <meshStandardMaterial color="#1B1B21" roughness={0.85} />
        </mesh>
      </group>
    )}
    {gear.kind === "cap" && (
      <group position={[0, 0.10, 0.01]} rotation={[-0.08, 0, 0]}>
        <mesh castShadow>
          <sphereGeometry args={[0.478, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.44]} />
          <meshStandardMaterial color={gear.color} roughness={0.85} />
        </mesh>
        <mesh position={[0, -0.015, 0.30]} scale={[1.05, 1, 0.8]} castShadow>
          <cylinderGeometry args={[0.30, 0.32, 0.035, 18]} />
          <meshStandardMaterial color={gear.color} roughness={0.85} />
        </mesh>
      </group>
    )}
    {gear.kind === "caping" && (
      /* CAPING PETANI (Kakek — "Berteduh di Bawah Pohon"): tudung
         kerucut anyaman bambu lebar + tali dagu; properti identitas
         Kakek yang dikunci naskah (muncul konsisten S04 → akhir). */
      <group position={[0, 0.40, 0]} rotation={[-0.05, 0, 0]}>
        {/* kerucut DITAMBAH TINGGI + diangkat (QA solo v1: kerucut
            tenggelam di dalam bola kepala — hanya kenop puncak yang
            keluar — dan cakram brim memotong wajah setinggi mata.
            Kini kerucut muncul dari y≈0,30 ke atas, brim di atas
            garis mata.) */}
        <mesh position={[0, 0.03, 0]} castShadow>
          <coneGeometry args={[0.46, 0.50, 24, 1, true]} />
          <meshStandardMaterial color="#C9A86A" roughness={0.95} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, -0.20, 0]} castShadow>
          <cylinderGeometry args={[0.50, 0.51, 0.022, 24]} />
          <meshStandardMaterial color="#B9975A" roughness={0.95} />
        </mesh>
        <mesh position={[0, 0.30, 0]}>
          <sphereGeometry args={[0.045, 10, 8]} />
          <meshStandardMaterial color="#8A6D3B" roughness={0.9} />
        </mesh>
        {/* tali dagu: dua sisi turun + lengkung bawah dagu */}
        {[-1, 1].map((s, i) => (
          <mesh key={i} position={[s * 0.28, -0.45, 0.10]} rotation={[0.12, 0, s * 0.10]}>
            <cylinderGeometry args={[0.008, 0.008, 0.50, 6]} />
            <meshStandardMaterial color="#5A4632" roughness={0.9} />
          </mesh>
        ))}
        <mesh position={[0, -0.68, 0.155]} rotation={[Math.PI / 2, 0, Math.PI / 2]}>
          <torusGeometry args={[0.115, 0.008, 6, 16, Math.PI]} />
          <meshStandardMaterial color="#5A4632" roughness={0.9} />
        </mesh>
      </group>
    )}
    {gear.kind === "kerudung" && (
      <group>
        <mesh position={[0, 0.05, -0.055]} rotation={[0.42, 0, 0]} castShadow>
          <sphereGeometry args={[0.505, 30, 22, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
          <meshStandardMaterial color={gear.color} roughness={0.95} side={THREE.DoubleSide} />
        </mesh>
        <B p={[0, -0.28, -0.40]} s={[0.58, 0.52, 0.07]} c={gear.color} r={[0.1, 0, 0]} />
        <B p={[-0.44, -0.22, -0.05]} s={[0.09, 0.44, 0.34]} c={gear.color} r={[0, 0, 0.06]} />
        <B p={[0.44, -0.22, -0.05]} s={[0.09, 0.44, 0.34]} c={gear.color} r={[0, 0, -0.06]} />
      </group>
    )}
  </group>
);

/* ---------- TANGAN — BOLA POLOS ASLI (DIKEMBALIKAN Falken
   9 Des 17:28: "buat telapak tangan seperti awalnya saja") —
   tangan beranatomi HandF (telapak + 4 jari + ibu jari dua
   ruas + prop grip, perbaikan 9 Des 17:04) DITOLAK dan
   dipensiunkan total: kembali ke tangan bola sederhana r0,052
   bahan SKIN di ujung lengan (−(len+0,02) dari bahu) persis
   seperti lembar v1 dan salinan petir-render. Pegangan
   properti adegan (HP/kentongan) kembali ke perilaku bola
   asli — properti ditata koordinat adegan, bukan grip. */

const ArmF: React.FC<{ x: number; y: number; rx?: number; rz?: number; len?: number }> = ({ x, y, rx = 0, rz = 0, len = 0.6 }) => (
  <group position={[x, y, 0]} rotation={[rx, 0, rz]}>
    <mesh position={[0, -len / 2, 0]} castShadow>
      <cylinderGeometry args={[0.03, 0.028, len, 8]} />
      <meshStandardMaterial color={STICK} roughness={0.85} />
    </mesh>
    <mesh position={[0, -(len + 0.02), 0]}>
      <sphereGeometry args={[0.052, 10, 8]} />
      <meshStandardMaterial color={SKIN} roughness={0.85} />
    </mesh>
  </group>
);

const LegF: React.FC<{ x: number; hipY: number; len: number; fwd?: number }> = ({ x, hipY, len, fwd = 0 }) => (
  <group position={[x, hipY, 0]} rotation={[fwd, 0, 0]}>
    <mesh position={[0, -len / 2, 0]} castShadow>
      <cylinderGeometry args={[0.032, 0.03, len, 8]} />
      <meshStandardMaterial color={STICK} roughness={0.85} />
    </mesh>
    <Sph p={[0, -len, 0.045]} r={0.058} c="#2E2A26" sc={[1, 0.5, 1.7]} />
  </group>
);

/* Kaki celana panjang (REVISI v2 — Falken 6 Des 01:42: celana v1 terbaca
   seperti rok karena satu kerucut melebar; kini dua kaki celana TERPISAH
   dengan celah terlihat, potongan lurus, manset terbaca di ujung bawah) */
const shadeOf = (hex: string, k: number) =>
  `#${new THREE.Color(hex).multiplyScalar(k).getHexString()}`;

const TrouserLeg: React.FC<{ x: number; fwd?: number; color: string; hipY?: number; len?: number }> = ({ x, fwd = 0, color, hipY = 0.80, len = 0.72 }) => (
  <group position={[x, hipY, 0]} rotation={[fwd, 0, 0]}>
    <mesh position={[0, -len / 2, 0]} castShadow>
      <cylinderGeometry args={[0.088, 0.077, len, 10]} />
      <meshStandardMaterial color={color} roughness={0.95} />
    </mesh>
    <mesh position={[0, -(len - 0.035), 0]} castShadow>
      <cylinderGeometry args={[0.085, 0.085, 0.07, 10]} />
      <meshStandardMaterial color={shadeOf(color, 0.68)} roughness={0.95} />
    </mesh>
    <Sph p={[0, -(len + 0.055), 0.045]} r={0.058} c="#2E2A26" sc={[1, 0.5, 1.7]} />
  </group>
);

const sstep = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/* ---------- FIGUR UTAMA ---------- */
export const Fig: React.FC<{
  p: V3; face: FansFace; gear?: GearF;
  shirt: string; shirtMap?: THREE.Texture; lowerColor?: string;
  seated?: boolean; rotY?: number; s?: number;
  armR?: number; armL?: number; armRz?: number; armLz?: number;
  headRx?: number; headRy?: number;
  legRfwd?: number; legLfwd?: number; bobY?: number;
  body?: BodySet;
}> = ({
  p, face, gear = { kind: "none" }, shirt, shirtMap, lowerColor = "#5A4632",
  seated, rotY = 0, s = 1, armR = 0, armL = 0, armRz = 0, armLz = 0,
  headRx = 0, headRy = 0, legRfwd = 0, legLfwd = 0, bobY = 0,
  body = "A",
}) => {
  const bp = BODY_SPECS[body];
  /* POSE ISTIRAHAT LENGAN (PERBAIKAN Falken 9 Des 17:16: "coba
     perhatikan tangannya, tersembunyi di badan" + tangkapan layar
     tampak depan) — dahulu lengan menggantung MIRING KE DALAM
     (rz kiri +0,14 / kanan −0,14) sehingga pusat telapak jatuh di
     |x|≈0,116: tertelan siluet blok pinggang (r 0,225–0,235) dan
     kaki celana (tepi luar 0,218); dari depan hanya tersisa
     irisan lengan gelap di sisi torso. Kini pada pose istirahat
     lengan miring KELUAR 0,10 (tangan menggantung ±0,078 di luar
     garis bahu → pusat telapak |x|≈0,30, tepi dalam telapak
     ≈0,283 vs tepi pinggang 0,235: celah terlihat jelas) plus
     condong ringan ke depan rx −0,05 (tangan ±0,039 di depan
     bidang paha — terbaca bersih juga dari samping/belakang).
     Kemiringan istirahat MEMUDAR mulus saat lengan dipose:
     |rx| ≥ 0,9 → fade 0 dan rz/rx PERSIS seperti sebelumnya,
     jadi pose properti yang sudah ditata presisi (genggam HP
     armR −1,12; angkat kentongan −1,32) tidak bergeser seujung
     pun; saat berjalan (|ayunan| ≤ 0,26) fade ≈ 1 sehingga
     tangan menyapu di samping pinggul tanpa menyentuh celana. */
  const fadeL = 1 - sstep(0.25, 0.9, Math.abs(armL));
  const fadeR = 1 - sstep(0.25, 0.9, Math.abs(armR));
  const rzL = armLz + (-0.10 * fadeL + 0.14 * (1 - fadeL));
  const rzR = armRz + (0.10 * fadeR - 0.14 * (1 - fadeR));
  const rxL = armL - 0.05 * fadeL;
  const rxR = armR - 0.05 * fadeR;
  return (
  <group position={[p[0], p[1] + bobY, p[2]]} rotation={[0, rotY, 0]} scale={s}>
    <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[0.55, 18]} />
      <meshBasicMaterial color="#000000" transparent opacity={0.26} depthWrite={false} />
    </mesh>
    {seated ? (
      <group>
        {/* duduk: pinggul lurus + paha & betis BAHAN CELANA (bukan stik),
            manset terbaca di atas sepatu — REVISI v2 */}
        {[-0.12, 0.12].map((x, i) => (
          <group key={i}>
            <mesh position={[x, 0.46, 0.15]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.082, 0.078, 0.32, 10]} />
              <meshStandardMaterial color={lowerColor} roughness={0.95} />
            </mesh>
            <mesh position={[x, 0.24, 0.31]} castShadow>
              <cylinderGeometry args={[0.072, 0.068, 0.40, 10]} />
              <meshStandardMaterial color={lowerColor} roughness={0.95} />
            </mesh>
            <mesh position={[x, 0.075, 0.31]} castShadow>
              <cylinderGeometry args={[0.08, 0.08, 0.07, 10]} />
              <meshStandardMaterial color={shadeOf(lowerColor, 0.68)} roughness={0.95} />
            </mesh>
            <Sph p={[x, 0.02, 0.38]} r={0.058} c="#2E2A26" sc={[1, 0.5, 1.7]} />
          </group>
        ))}
        <mesh position={[0, 0.55, 0]} castShadow>
          <cylinderGeometry args={[0.26, 0.27, 0.30, 16]} />
          <meshStandardMaterial color={lowerColor} roughness={0.95} />
        </mesh>
      </group>
    ) : (
      <group>
        {/* berdiri: pinggang celana lurus (BUKAN kerucut melebar) + dua
            kaki celana terpisah — REVISI v2, menggantikan "rok" v1.
            QA stills B2: radius pinggang 0,30 (lebar 0,63) tetap melebar
            seperti rok di layar — diperkecil ke 0,225/0,235 (≈ lebar torso
            0,21) agar siluet pinggang lurus menempel badan. */}
        <mesh position={[0, bp.waistY, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.225, 0.235, 0.26, 16]} />
          <meshStandardMaterial color={lowerColor} roughness={0.95} />
        </mesh>
        <TrouserLeg x={-0.13} fwd={legLfwd} color={lowerColor} hipY={bp.legHipY} len={bp.legLen} />
        <TrouserLeg x={0.13} fwd={legRfwd} color={lowerColor} hipY={bp.legHipY} len={bp.legLen} />
      </group>
    )}
    {/* duduk: grup torso digeser turun sejauh (torsoY − 0,66) —
        pinggul duduk tetap di ketinggian dudukan kanon 0,66 untuk
        SEMUA set proporsi (A: −0,40 persis seperti sebelumnya) */}
    <group position={[0, seated ? -(bp.torsoY - 0.66) : 0, 0]}>
      <group position={[0, bp.torsoY, 0]}>
        <mesh scale={1.09}>
          <capsuleGeometry args={[bp.torsoR, 0.36, 6, 14]} />
          <meshBasicMaterial color={INK} side={THREE.BackSide} />
        </mesh>
        {shirtMap ? (
          <mesh castShadow geometry={torsoGeoMotif()}>
            <meshStandardMaterial map={shirtMap} color="#FFFFFF" roughness={0.92} />
          </mesh>
        ) : (
          <mesh castShadow>
            <capsuleGeometry args={[bp.torsoR, 0.36, 6, 14]} />
            <meshStandardMaterial color={shirt} roughness={0.9} />
          </mesh>
        )}
      </group>
      <ArmF x={-bp.shoulderX} y={bp.shoulderY} rx={rxL} rz={rzL} len={bp.armLen} />
      <ArmF x={bp.shoulderX} y={bp.shoulderY} rx={rxR} rz={rzR} len={bp.armLen} />
      {/* TANPA LEHER (koreksi Falken 9 Des 09:21): tidak ada
          silinder/kolom leher — kepala melayang sehelai celah
          tipis di atas torso (set C: celah terlihat ≈0,036 ≈
          0,11× jari-jari kepala; lihat field `neck`). */}
      <HeadF face={face} gear={gear} rx={headRx} ry={headRy} y={bp.headY + bp.neck} hs={bp.head} />
    </group>
  </group>
  );
};

/* ---------- PONSEL (bodi + slot layar dinamis/statis) ---------- */
export const PhoneBody: React.FC<{ p: V3; r?: V3; s?: number }> = ({ p, r = [0, 0, 0], s = 1 }) => (
  <group position={p} rotation={r} scale={s}>
    <mesh castShadow>
      <boxGeometry args={[0.115, 0.235, 0.016]} />
      <meshStandardMaterial color="#14161c" roughness={0.4} metalness={0.3} />
    </mesh>
    <mesh position={[0, 0.075, -0.009]}>
      <boxGeometry args={[0.028, 0.028, 0.004]} />
      <meshStandardMaterial color="#2c313c" roughness={0.35} metalness={0.4} />
    </mesh>
  </group>
);

/* ---------- STIKER LABEL (diegetik, di punggung korban) ---------- */
export const stickerTex = (label: string, bg: string) =>
  ctex(`fans-sticker-${label}`, 256, 176, (g) => {
    g.fillStyle = bg; (g as any).roundRect(4, 4, 248, 168, 22); g.fill();
    g.strokeStyle = "rgba(0,0,0,0.35)"; g.lineWidth = 5; (g as any).roundRect(4, 4, 248, 168, 22); g.stroke();
    g.fillStyle = "#3a2c02"; g.font = "900 46px Arial, sans-serif";
    g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(label, 128, 92);
  });

export const Sticker: React.FC<{ label: string; bg: string; p: V3; r?: V3; pop?: number }> = ({ label, bg, p, r = [0, 0, 0], pop = 1 }) => (
  <group position={p} rotation={r} scale={Math.max(0.001, pop)}>
    <mesh>
      <planeGeometry args={[0.25, 0.172]} />
      <meshBasicMaterial map={stickerTex(label, bg)} toneMapped={false} transparent />
    </mesh>
  </group>
);

/* ---------- PERISAI HATI (E1 — proses di dada, digambar di kanvas) ---------- */
export const heartShieldTex = (k: number) =>
  ctex(`fans-heartshield-${Math.round(k * 20)}`, 256, 256, (g) => {
    g.clearRect(0, 0, 256, 256);
    const cx = 128, cy = 132;
    // hati menyala
    const pulse = 1 + 0.05 * Math.sin(k * Math.PI * 4);
    g.save(); g.translate(cx, cy); g.scale(pulse, pulse); g.translate(-cx, -cy);
    const grd = g.createRadialGradient(cx, cy - 10, 8, cx, cy, 95);
    grd.addColorStop(0, "rgba(255,110,110,0.85)");
    grd.addColorStop(0.6, "rgba(229,72,77,0.55)");
    grd.addColorStop(1, "rgba(229,72,77,0)");
    g.fillStyle = grd; g.beginPath(); g.arc(cx, cy, 96, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#E5484D";
    g.beginPath();
    g.moveTo(cx, cy + 62);
    g.bezierCurveTo(cx - 88, cy + 6, cx - 56, cy - 66, cx, cy - 26);
    g.bezierCurveTo(cx + 56, cy - 66, cx + 88, cy + 6, cx, cy + 62);
    g.closePath(); g.fill();
    g.fillStyle = "rgba(255,255,255,0.5)";
    g.beginPath(); g.ellipse(cx - 30, cy - 26, 15, 9, -0.6, 0, Math.PI * 2); g.fill();
    g.restore();
    // garis perisai menggambar diri mengelilingi hati (proses)
    const pk = clamp01((k - 0.25) / 0.65);
    if (pk > 0) {
      g.strokeStyle = "#FFC94D"; g.lineWidth = 11; g.lineCap = "round";
      g.shadowColor = "#FFB52E"; g.shadowBlur = 16;
      const pts: [number, number][] = [];
      const N = 40;
      for (let i = 0; i <= N; i++) {
        const t = (i / N) * pk;
        // jalur perisai: mulai puncak tengah → kanan turun → ujung bawah → kiri naik
        const a = -Math.PI / 2 + t * Math.PI * 2;
        const rx = 96, ry = 104;
        pts.push([cx + Math.cos(a) * rx * (a > Math.PI / 2 && a < Math.PI * 1.5 ? 0.92 : 1), cy + 4 + Math.sin(a) * ry * (Math.sin(a) > 0.6 ? 1.12 : 1)]);
      }
      g.beginPath();
      pts.forEach(([x, y], i) => (i === 0 ? g.moveTo(x, y) : g.lineTo(x, y)));
      g.stroke();
      g.shadowBlur = 0;
    }
  });

export const HeartShield: React.FC<{ p: V3; k: number; s?: number }> = ({ p, k, s = 1 }) => {
  if (k <= 0) return null;
  const pop = k < 0.18 ? 0.4 + 0.6 * (k / 0.18) : 1;
  return (
    <mesh position={p} scale={s * pop}>
      <planeGeometry args={[0.42, 0.42]} />
      <meshBasicMaterial map={heartShieldTex(k)} transparent toneMapped={false} depthWrite={false} />
    </mesh>
  );
};
