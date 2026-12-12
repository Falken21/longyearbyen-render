import React from "react";
import * as THREE from "three";
import { useCurrentFrame } from "remotion";
import { Canvas45, CineGrade } from "./shell";
import { RigCam, ctex, lcg, type V3 } from "./rig";
import { PhotoLoader } from "./phototex";
import { Fig } from "./figures";
import { B, Cyl, Sph, Seg, PhotoMat, GenPlaque, Glow, FogSheet, Sky, Mountains, Clouds, FarTreeline } from "./scenes";

/* KURSI NOMOR 13 — contoh frame Video 1. Rig stickman kanon set-C,
   tekstur foto CC0, plakat Gen tertanam. Mode kamera horor malam:
   kabut, lampu terminal/kabin kuning, spion. Tanpa subtitle bakar. */

/* tulisan papan AUTO-FIT: font mengecil sampai muat di dalam papan,
   tidak pernah lewat tepi (vonis Falken 12 Des 02:02) */
export const fitFont = (g: CanvasRenderingContext2D, text: string, start: number, maxW: number) => {
  let size = start;
  g.font = `bold ${size}px sans-serif`;
  while (g.measureText(text).width > maxW && size > 24) {
    size -= 6; g.font = `bold ${size}px sans-serif`;
  }
  return size;
};
export const signTex = (key: string, l1: string, l2: string, bg = "#12233F", fg = "#F5E9C8") =>
  ctex(key, 1024, 384, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, 1024, 384);
    g.strokeStyle = fg; g.lineWidth = 10; g.strokeRect(18, 18, 988, 348);
    g.fillStyle = fg; g.textAlign = "center";
    fitFont(g, l1, 118, 900); g.fillText(l1, 512, 168);
    fitFont(g, l2, 84, 900); g.fillText(l2, 512, 292);
  });
export const Sign: React.FC<{ p: V3; w: number; h: number; tex: THREE.Texture; r?: V3; emissive?: number }> =
  ({ p, w, h, tex, r, emissive = 0.25 }) => (
    <mesh position={p} rotation={r}>
      <planeGeometry args={[w, h]} />
      <meshStandardMaterial map={tex} emissive="#FFFFFF" emissiveMap={tex} emissiveIntensity={emissive} roughness={0.7} />
    </mesh>
  );


/* objek detail TANPA cast-shadow (render cepat di SwiftShader) */
type NM = { c?: string; rough?: number; metal?: number; emissive?: string; ei?: number; opacity?: number };
const nm = (m: NM) => ({ color: m.c ?? "#888", roughness: m.rough ?? 0.8, metalness: m.metal ?? 0,
  emissive: m.emissive ?? "#000000", emissiveIntensity: m.ei ?? 0,
  transparent: m.opacity !== undefined, opacity: m.opacity ?? 1 });
export const NB: React.FC<{ p: V3; s: V3; r?: V3 } & NM> = ({ p, s, r, ...m }) => (
  <mesh position={p} rotation={r} receiveShadow><boxGeometry args={s} /><meshStandardMaterial {...nm(m)} /></mesh>
);
export const NCyl: React.FC<{ p: V3; rt: number; rb: number; h: number; seg?: number; r?: V3 } & NM> =
  ({ p, rt, rb, h, seg = 16, r, ...m }) => (
    <mesh position={p} rotation={r} receiveShadow><cylinderGeometry args={[rt, rb, h, seg]} /><meshStandardMaterial {...nm(m)} /></mesh>
  );
export const NSph: React.FC<{ p: V3; r: number; sc?: V3 } & NM> = ({ p, r, sc, ...m }) => (
  <mesh position={p} scale={sc} receiveShadow><sphereGeometry args={[r, 16, 12]} /><meshStandardMaterial {...nm(m)} /></mesh>
);

export const seatLabelTex = (n: string, hot = false) => ctex(`k13-seat-${n}-${hot}`, 256, 256, (g) => {
  g.fillStyle = hot ? "#7A1616" : "#1D2A44"; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = "#E8D9A8"; g.lineWidth = 10; g.strokeRect(14, 14, 228, 228);
  g.fillStyle = "#FFF3D0"; g.textAlign = "center"; g.font = "bold 150px sans-serif";
  g.fillText(n, 128, 182);
});

export const manifestTex = () => ctex("k13-manifest", 768, 1024, (g) => {
  g.fillStyle = "#F3EAD2"; g.fillRect(0, 0, 768, 1024);
  g.fillStyle = "#12233F"; g.fillRect(0, 0, 768, 118);
  g.fillStyle = "#F5E9C8"; g.textAlign = "center";
  fitFont(g, "MANIFES PENUMPANG", 56, 680); g.fillText("MANIFES PENUMPANG", 384, 78);
  g.fillStyle = "#333"; g.font = "34px sans-serif"; g.textAlign = "left";
  fitFont(g, "GORONTALO — MANADO   23.00", 34, 660);
  g.fillText("GORONTALO — MANADO   23.00", 48, 172);
  const names = ["Rahmat H.", "Sari W.", "Bambang S.", "Nia P.", "Yusuf A.", "Dewi L.",
    "Fajar M.", "Intan R.", "Hendra K.", "Maya T.", "Rudi S.", "Lilis A."];
  names.forEach((nm, i) => {
    const y = 238 + i * 56;
    g.strokeStyle = "#B9A97E"; g.lineWidth = 2;
    g.beginPath(); g.moveTo(40, y + 14); g.lineTo(728, y + 14); g.stroke();
    g.fillStyle = "#222"; g.font = "36px sans-serif";
    g.fillText(`${i + 1}.`, 52, y); g.fillText(nm, 140, y);
    g.fillStyle = "#2E7D32"; g.fillText("✓", 660, y);
  });
  const y13 = 238 + 12 * 56;
  g.strokeStyle = "#B9A97E"; g.beginPath(); g.moveTo(40, y13 + 14); g.lineTo(728, y13 + 14); g.stroke();
  g.fillStyle = "#8A1616"; g.font = "bold 40px sans-serif"; g.fillText("13.", 52, y13);
  g.strokeStyle = "#C62828"; g.lineWidth = 7;
  g.beginPath(); g.ellipse(400, y13 - 14, 250, 40, -0.03, 0, Math.PI * 2); g.stroke();
});

/* ---------- bus eksterior rapi (samping +z, depan +x) ----------
   Revisi vonis Falken 12 Des 02:02: jendela berbingkai jelas,
   kaca depan dua bidang, pintu, lampu, roda berlingkungan,
   garis bodi rapi, papan nama muat di papannya. */
export const BusWindow: React.FC<{ x: number; lit: number }> = ({ x, lit }) => (
  <group position={[x, 2.28, 1.315]}>
    {/* bingkai karet gelap */}
    <B p={[0, 0, 0]} s={[1.06, 1.0, 0.05]} c="#141A24" rough={0.6} />
    {/* kaca menyala hangat */}
    <B p={[0, 0, 0.028]} s={[0.94, 0.88, 0.03]} c="#3A2A14" emissive="#FFB84D" ei={lit} rough={0.25} />
    {/* tiang tengah jendela geser */}
    <B p={[0, 0, 0.048]} s={[0.045, 0.88, 0.02]} c="#141A24" />
    <B p={[0, 0.10, 0.048]} s={[0.94, 0.04, 0.02]} c="#141A24" />
    {/* siluet sandaran kursi + kepala penumpang di dalam */}
    <B p={[-0.24, -0.28, 0.045]} s={[0.34, 0.34, 0.015]} c="#4A2E16" opacity={0.85} />
    <B p={[0.25, -0.28, 0.045]} s={[0.34, 0.34, 0.015]} c="#4A2E16" opacity={0.85} />
    <Sph p={[-0.24, -0.02, 0.045]} r={0.105} c="#5E3A1E" opacity={0.9} sc={[1, 1, 0.35]} />
    {/* pantulan cahaya diagonal di kaca */}
    <B p={[-0.18, 0.05, 0.052]} s={[0.16, 0.95, 0.008]} c="#DCEAF8" opacity={0.20} r={[0, 0, 0.42]} />
    <B p={[0.22, 0.02, 0.052]} s={[0.07, 0.9, 0.008]} c="#DCEAF8" opacity={0.13} r={[0, 0, 0.42]} />
    {/* gorden atas */}
    <B p={[0, 0.36, 0.045]} s={[0.94, 0.16, 0.015]} c="#7E2A2A" opacity={0.9} />
  </group>
);

export const BusSide: React.FC<{ p: V3; rotY?: number; wheelSpin?: number }> = ({ p, rotY = 0, wheelSpin = 0 }) => (
  <group position={p} rotation={[0, rotY, 0]}>
    {/* bodi utama: putih atas, biru bawah, atap */}
    <B p={[0, 2.02, 0]} s={[9.2, 1.95, 2.6]} c="#E9EDF3" rough={0.42} />
    <B p={[0, 0.82, 0]} s={[9.2, 0.95, 2.6]} c="#17457E" rough={0.48} />
    <B p={[0, 3.08, 0]} s={[9.05, 0.2, 2.5]} c="#17457E" rough={0.5} />
    <B p={[0, 3.22, 0]} s={[8.5, 0.1, 2.1]} c="#D8DEE8" rough={0.6} />
    {/* AC atap */}
    <B p={[-0.6, 3.34, 0]} s={[3.6, 0.16, 1.5]} c="#B9C4D4" rough={0.55} />
    {/* garis oranye + garis tipis rapi sepanjang bodi */}
    <B p={[0, 1.36, 1.315]} s={[9.22, 0.17, 0.03]} c="#E8862E" rough={0.5} />
    <B p={[0, 1.22, 1.315]} s={[9.22, 0.05, 0.03]} c="#F5E9C8" rough={0.5} />
    <B p={[0, 2.86, 1.315]} s={[9.22, 0.06, 0.03]} c="#17457E" rough={0.5} />
    {/* jendela samping berbingkai */}
    {[-3.85, -2.62, -1.39, -0.16, 1.07, 2.30].map((x, i) => (
      <BusWindow key={i} x={x} lit={i === 3 ? 0.22 : 0.8} />
    ))}
    {/* pintu depan: bingkai, dua daun, kaca, gagang, tangga */}
    <group position={[3.62, 0, 1.315]}>
      <B p={[0, 1.62, 0]} s={[0.98, 2.5, 0.05]} c="#10161F" rough={0.6} />
      <B p={[-0.24, 1.62, 0.03]} s={[0.44, 2.38, 0.03]} c="#C9D3E0" rough={0.45} />
      <B p={[0.24, 1.62, 0.03]} s={[0.44, 2.38, 0.03]} c="#C9D3E0" rough={0.45} />
      <B p={[-0.24, 2.22, 0.055]} s={[0.34, 0.95, 0.02]} c="#2A1E0E" emissive="#FFB84D" ei={0.55} rough={0.25} />
      <B p={[0.24, 2.22, 0.055]} s={[0.34, 0.95, 0.02]} c="#2A1E0E" emissive="#FFB84D" ei={0.55} rough={0.25} />
      <B p={[0, 1.62, 0.06]} s={[0.035, 2.38, 0.02]} c="#141A24" />
      <Seg a={[-0.09, 1.35, 0.09]} b={[-0.09, 1.05, 0.09]} r={0.022} c="#3A3F48" />
      <Seg a={[0.09, 1.35, 0.09]} b={[0.09, 1.05, 0.09]} r={0.022} c="#3A3F48" />
      <B p={[0, 0.30, 0.10]} s={[0.9, 0.09, 0.28]} c="#3A3F48" rough={0.7} />
      <B p={[0, 0.12, 0.16]} s={[0.9, 0.09, 0.36]} c="#2A2E36" rough={0.7} />
    </group>
    {/* papan nama PO — tulisan muat di papannya */}
    <Sign p={[-1.05, 1.60, 1.33]} w={3.6} h={0.37}
      tex={signTex("k13-po2", "BINTANG TIMUR", "ANTAR KOTA ANTAR PROVINSI", "#17457E")} emissive={0.18} />
    {/* bagasi bawah: pintu-pintu kompartemen + gagang */}
    {[-3.3, -1.7, -0.1, 1.5].map((x, i) => (
      <group key={i} position={[x, 0.78, 1.315]}>
        <B p={[0, 0, 0]} s={[1.42, 0.78, 0.03]} c="#123A6E" rough={0.55} />
        <B p={[0, 0, 0.02]} s={[1.30, 0.66, 0.015]} c="#1A4E8C" rough={0.5} />
        <B p={[0.48, 0.12, 0.04]} s={[0.2, 0.045, 0.03]} c="#9AA4B2" metal={0.6} rough={0.35} />
      </group>
    ))}
    {/* lampu penanda samping */}
    {[-4.35, 4.35].map((x, i) => (
      <B key={i} p={[x, 1.05, 1.33]} s={[0.16, 0.09, 0.04]} c="#FFB84D" emissive="#FF9A2E" ei={1.2} />
    ))}
    {/* roda + lingkungan roda */}
    {[-3.15, 3.05].map((x, i) => (
      <group key={i}>
        <Cyl p={[x, 0.58, 1.24]} rt={0.72} rb={0.72} h={0.1} seg={28} r={[Math.PI / 2, 0, 0]} c="#0D1016" rough={0.95} />
        {/* roda BERPUTAR searah laju bus (wheelSpin = -jarak/r) */}
        <group position={[x, 0.55, 0]} rotation={[0, 0, wheelSpin]}>
          <Cyl p={[0, 0, 1.26]} rt={0.55} rb={0.55} h={0.34} seg={28} r={[Math.PI / 2, 0, 0]} c="#14161A" rough={0.95} />
          <Cyl p={[0, 0, 1.44]} rt={0.30} rb={0.30} h={0.05} seg={24} r={[Math.PI / 2, 0, 0]} c="#9AA4B2" metal={0.65} rough={0.32} />
          <Cyl p={[0, 0, 1.47]} rt={0.11} rb={0.11} h={0.05} seg={16} r={[Math.PI / 2, 0, 0]} c="#5A6270" metal={0.6} rough={0.4} />
          {[0, 1, 2, 3, 4, 5].map((j) => (
            <Sph key={j} p={[Math.cos(j * Math.PI / 3) * 0.20, Math.sin(j * Math.PI / 3) * 0.20, 1.47]}
              r={0.035} c="#3A3F48" sc={[1, 1, 0.5]} />
          ))}
          {Array.from({ length: 12 }, (_, j) => {
            const a = (j / 12) * Math.PI * 2;
            return <NB key={`tp${j}`} p={[Math.cos(a) * 0.555, Math.sin(a) * 0.555, 1.30]}
              s={[0.13, 0.07, 0.30]} c="#0B0D10" rough={1} r={[0, 0, a + Math.PI / 2]} />;
          })}
        </group>
      </group>
    ))}
    {/* ===== muka depan bus (+x): kaca depan, papan rute, lampu, bemper ===== */}
    <group position={[4.61, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
      {/* kaca depan dua bidang + tiang tengah + wiper */}
      <B p={[0, 2.32, 0]} s={[2.36, 1.18, 0.06]} c="#141A24" rough={0.6} />
      <B p={[-0.58, 2.32, 0.04]} s={[1.08, 1.04, 0.03]} c="#16263E" emissive="#7FA8C9" ei={0.4} rough={0.2} />
      <B p={[0.58, 2.32, 0.04]} s={[1.08, 1.04, 0.03]} c="#16263E" emissive="#7FA8C9" ei={0.4} rough={0.2} />
      <B p={[0, 2.32, 0.06]} s={[0.07, 1.1, 0.03]} c="#141A24" />
      <Seg a={[-0.95, 1.86, 0.08]} b={[-0.45, 2.42, 0.08]} r={0.022} c="#0D1016" />
      <Seg a={[0.95, 1.86, 0.08]} b={[0.45, 2.42, 0.08]} r={0.022} c="#0D1016" />
      {/* siluet sopir di balik kaca kiri (kanan dari depan = sopir Indonesia) */}
      <Sph p={[0.58, 2.28, 0.02]} r={0.21} c="#E9E2D4" opacity={0.95} sc={[1, 1, 0.4]} />
      <B p={[0.58, 2.48, 0.03]} s={[0.44, 0.1, 0.03]} c="#14161C" />
      {/* papan rute di atas kaca — muat */}
      <Sign p={[0, 3.02, 0.05]} w={2.1} h={0.4}
        tex={signTex("k13-rute2", "GORONTALO — MANADO", "BERANGKAT 23.00", "#0B1526")} emissive={0.75} />
      {/* gril + lampu utama + sein */}
      <B p={[0, 1.28, 0.03]} s={[1.15, 0.42, 0.05]} c="#141A24" rough={0.6} />
      {[-0.32, 0, 0.32].map((x, i) => <B key={i} p={[x, 1.28, 0.065]} s={[0.2, 0.3, 0.02]} c="#3A434F" metal={0.5} />)}
      {[-0.88, 0.88].map((x, i) => (
        <group key={i}>
          <B p={[x, 1.30, 0.04]} s={[0.52, 0.34, 0.05]} c="#2A2E36" rough={0.5} />
          <Cyl p={[x - 0.12, 1.30, 0.08]} rt={0.115} rb={0.115} h={0.05} seg={20} r={[Math.PI / 2, 0, 0]}
            c="#FFF3C4" emissive="#FFD76A" ei={1.9} />
          <Cyl p={[x + 0.15, 1.30, 0.08]} rt={0.085} rb={0.085} h={0.05} seg={18} r={[Math.PI / 2, 0, 0]}
            c="#FFE9A8" emissive="#FFC95E" ei={1.4} />
          <B p={[x, 1.02, 0.05]} s={[0.46, 0.11, 0.04]} c="#FF9A2E" emissive="#FF8A1E" ei={1.0} />
        </group>
      ))}
      {/* bemper + pelat nomor */}
      <B p={[0, 0.52, 0.08]} s={[2.5, 0.34, 0.16]} c="#2A2E36" rough={0.65} />
      <Sign p={[0, 0.52, 0.17]} w={0.78} h={0.24}
        tex={signTex("k13-plat", "DM 7313 K", "GORONTALO", "#101216", "#F5E9C8")} emissive={0.3} />
    </group>
    {/* muka belakang bus (-x): kaca, lampu rem, pelat */}
    <group position={[-4.61, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
      <B p={[0, 2.35, 0.02]} s={[1.9, 0.95, 0.05]} c="#141A24" rough={0.6} />
      <B p={[0, 2.35, 0.05]} s={[1.74, 0.82, 0.03]} c="#101E30" emissive="#4A6E96" ei={0.22} rough={0.2} />
      <Sign p={[0, 1.62, 0.05]} w={1.7} h={0.32}
        tex={signTex("k13-po-belakang", "BINTANG TIMUR", "GORONTALO — MANADO", "#17457E")} emissive={0.35} />
      {[-0.95, 0.95].map((x, i) => (
        <group key={i}>
          <B p={[x, 1.05, 0.04]} s={[0.34, 0.52, 0.05]} c="#2A2E36" rough={0.5} />
          <B p={[x, 1.18, 0.07]} s={[0.24, 0.2, 0.03]} c="#C62828" emissive="#E53935" ei={1.4} />
          <B p={[x, 0.92, 0.07]} s={[0.24, 0.16, 0.03]} c="#FF9A2E" emissive="#FF8A1E" ei={0.9} />
        </group>
      ))}
      <B p={[0, 0.52, 0.08]} s={[2.5, 0.34, 0.16]} c="#2A2E36" rough={0.65} />
      <Sign p={[0, 0.52, 0.17]} w={0.78} h={0.24}
        tex={signTex("k13-plat-b", "DM 7313 K", "GORONTALO", "#101216", "#F5E9C8")} emissive={0.3} />
    </group>
    {/* spion luar kanan-kiri depan */}
    <Seg a={[4.55, 2.75, 1.25]} b={[4.95, 2.85, 1.62]} r={0.035} c="#14161C" />
    <B p={[4.98, 2.72, 1.66]} s={[0.09, 0.42, 0.24]} c="#14161C" rough={0.5} r={[0, 0.35, 0]} />
    <Glow p={[5.15, 1.3, 0.85]} s={2.0} opacity={0.5} />
    <Glow p={[5.15, 1.3, -0.85]} s={2.0} opacity={0.5} />
    {/* ===== lapisan detail fotoreal: lengkung bodi, panel, tekstur ===== */}
    {/* tepi atap + pilar membulat (silinder panjang), bukan kotak tajam */}
    <NCyl p={[0, 3.16, 1.22]} rt={0.17} rb={0.17} h={9.0} seg={20} r={[0, 0, Math.PI / 2]} c="#E9EDF3" rough={0.38} metal={0.12} />
    <NCyl p={[0, 3.16, -1.22]} rt={0.17} rb={0.17} h={9.0} seg={20} r={[0, 0, Math.PI / 2]} c="#D8DEE8" rough={0.42} metal={0.12} />
    <NCyl p={[4.52, 2.0, 1.22]} rt={0.16} rb={0.16} h={2.5} seg={18} c="#E9EDF3" rough={0.38} metal={0.12} />
    <NCyl p={[-4.52, 2.0, 1.22]} rt={0.16} rb={0.16} h={2.5} seg={18} c="#D8DEE8" rough={0.42} metal={0.12} />
    <NCyl p={[0, 0.38, 1.26]} rt={0.13} rb={0.13} h={9.0} seg={16} r={[0, 0, Math.PI / 2]} c="#123A6E" rough={0.5} metal={0.1} />
    {/* panel bodi bertekstur foto + kilau cat */}
    <NB p={[0, 1.62, 1.318]} s={[9.15, 0.52, 0.015]} c="#F2F5F9" rough={0.32} metal={0.14} />
    <NB p={[0, 0.62, 1.318]} s={[9.15, 0.42, 0.015]} c="#1D5296" rough={0.4} metal={0.12} />
    {/* sambungan panel vertikal + rivet baris bawah jendela */}
    {[-4.45, -3.24, -2.0, -0.77, 0.46, 1.69, 2.92].map((x, i) => (
      <NB key={`seam${i}`} p={[x, 1.95, 1.325]} s={[0.022, 1.95, 0.012]} c="#9AA8BC" rough={0.5} />
    ))}
    {Array.from({ length: 12 }, (_, i) => (
      <NSph key={`rv${i}`} p={[-4.4 + i * 0.8, 1.74, 1.335]} r={0.018} c="#7E8CA0" metal={0.6} rough={0.35} sc={[1, 1, 0.5]} />
    ))}
    {/* livery swoosh diagonal oranye-biru */}
    <NB p={[-2.9, 1.18, 1.33]} s={[3.4, 0.30, 0.02]} c="#E8862E" rough={0.42} r={[0, 0, 0.10]} />
    <NB p={[1.8, 1.10, 1.33]} s={[4.6, 0.20, 0.02]} c="#2E7FC9" rough={0.42} r={[0, 0, -0.06]} />
    {/* AC atap: kisi ventilasi + kipas */}
    {[-1.9, -0.6, 0.7].map((x, i) => (
      <group key={`ac${i}`} position={[x, 3.43, 0]}>
        <NCyl p={[0, 0, 0]} rt={0.34} rb={0.34} h={0.05} seg={24} c="#8B98AC" metal={0.4} rough={0.45} />
        {[0, 1, 2].map((j) => <NB key={j} p={[0, 0.035, 0]} s={[0.62, 0.02, 0.07]} c="#5A6A80" r={[0, j * Math.PI / 3, 0]} />)}
      </group>
    ))}
    {Array.from({ length: 9 }, (_, i) => (
      <NB key={`acv${i}`} p={[-2.15 + i * 0.39, 3.30, 0.77]} s={[0.2, 0.09, 0.02]} c="#6E7E94" rough={0.5} />
    ))}
    {/* lampu penanda atap depan */}
    {[-0.9, -0.45, 0, 0.45, 0.9].map((z, i) => (
      <NSph key={`mk${i}`} p={[4.62, 3.24, z]} r={0.055} c="#FFB84D" emissive="#FF9A2E" ei={1.5} sc={[0.6, 1, 1]} />
    ))}
    {/* tapak ban + dinding ban + mudflap + knalpot + tutup tangki */}
    {[-3.15, 3.05].map((x, i) => (
      <group key={`tyre${i}`}>
        <NCyl p={[x, 0.55, 1.435]} rt={0.43} rb={0.43} h={0.03} seg={28} r={[Math.PI / 2, 0, 0]} c="#1E2228" rough={0.9} />
        <NB p={[x - 0.72, 0.30, 1.28]} s={[0.06, 0.52, 0.34]} c="#101216" rough={0.95} />
      </group>
    ))}
    <NCyl p={[-4.35, 0.28, 0.9]} rt={0.07} rb={0.08} h={0.55} seg={14} r={[0, 0, Math.PI / 2]} c="#4A5058" metal={0.65} rough={0.4} />
    <NCyl p={[2.55, 1.02, 1.335]} rt={0.11} rb={0.11} h={0.03} seg={18} r={[Math.PI / 2, 0, 0]} c="#9AA4B2" metal={0.6} rough={0.35} />
    {/* berkas sorot lampu depan */}
    {[0.85, -0.85].map((z, i) => (
      <mesh key={`beam${i}`} position={[6.6, 1.05, z]} rotation={[0, 0, Math.PI / 2 + 0.10]}>
        <coneGeometry args={[0.85, 4.2, 20, 1, true]} />
        <meshBasicMaterial color="#FFE9B8" transparent opacity={0.10} depthWrite={false} />
      </mesh>
    ))}
  </group>
);

export const LampPost: React.FC<{ p: V3 }> = ({ p }) => (
  <group position={p}>
    <Cyl p={[0, 2.4, 0]} rt={0.06} rb={0.08} h={4.8} c="#2A2E36" metal={0.5} rough={0.5} />
    <Seg a={[0, 4.8, 0]} b={[0.8, 5.0, 0]} r={0.045} c="#2A2E36" />
    <Sph p={[0.9, 4.95, 0]} r={0.16} c="#FFE9A8" emissive="#FFC95E" ei={2.2} />
    <Glow p={[0.9, 4.95, 0]} s={2.6} opacity={0.6} />
    <pointLight position={[0.9, 4.8, 0.4]} intensity={26} distance={15} color="#FFC98A" />
  </group>
);

export const Luggage: React.FC<{ p: V3; c: string; rotY?: number }> = ({ p, c, rotY = 0 }) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <B p={[0, 0.42, 0]} s={[0.62, 0.84, 0.3]} c={c} rough={0.8} />
    <B p={[0, 0.42, 0.16]} s={[0.5, 0.7, 0.02]} c="#000000" opacity={0.18} />
    <Seg a={[-0.14, 0.84, 0]} b={[-0.14, 1.02, 0]} r={0.025} c="#333" />
    <Seg a={[0.14, 0.84, 0]} b={[0.14, 1.02, 0]} r={0.025} c="#333" />
    <Seg a={[-0.14, 1.02, 0]} b={[0.14, 1.02, 0]} r={0.03} c="#333" />
  </group>
);

/* sosok penumpang 13: gaun putih kusam, rambut panjang, wajah bayangan */
export const Ghost13: React.FC<{ p: V3; s?: number; rotY?: number; opacity?: number }> =
  ({ p, s = 1, rotY = 0, opacity = 0.92 }) => (
    <group position={p} rotation={[0, rotY, 0]} scale={s}>
      <Cyl p={[0, 0.55, 0]} rt={0.20} rb={0.34} h={1.05} seg={18} c="#D8D2C4" opacity={opacity} rough={1} />
      <Sph p={[0, 1.32, 0]} r={0.30} c="#E9E2D4" opacity={opacity} />
      {/* rambut panjang menutup separuh wajah */}
      <B p={[0, 1.05, -0.10]} s={[0.56, 1.05, 0.30]} c="#0C0C10" opacity={opacity} rough={1} />
      <B p={[-0.20, 1.02, 0.16]} s={[0.16, 0.95, 0.10]} c="#0C0C10" opacity={opacity} />
      <B p={[0.20, 1.02, 0.16]} s={[0.16, 0.95, 0.10]} c="#0C0C10" opacity={opacity} />
      <Sph p={[-0.10, 1.36, 0.27]} r={0.035} c="#0A0A0A" />
      <Sph p={[0.10, 1.36, 0.27]} r={0.035} c="#0A0A0A" />
      <Seg a={[-0.20, 0.95, 0.05]} b={[-0.30, 0.45, 0.22]} r={0.055} c="#D8D2C4" opacity={opacity} />
      <Seg a={[0.20, 0.95, 0.05]} b={[0.30, 0.45, 0.22]} r={0.055} c="#D8D2C4" opacity={opacity} />
    </group>
  );

export const Seat: React.FC<{ p: V3; n?: string; hot?: boolean }> = ({ p, n, hot }) => (
  <group position={p}>
    <B p={[0, 0.48, 0]} s={[0.58, 0.16, 0.55]} c="#1D3A66" rough={0.95} />
    <B p={[0, 0.95, -0.28]} s={[0.58, 1.05, 0.16]} c="#24497E" rough={0.95} />
    <B p={[0, 1.42, -0.28]} s={[0.40, 0.22, 0.18]} c="#2E5A96" rough={0.95} />
    <B p={[-0.26, 0.22, 0.1]} s={[0.07, 0.45, 0.07]} c="#3A3F48" metal={0.5} />
    <B p={[0.26, 0.22, 0.1]} s={[0.07, 0.45, 0.07]} c="#3A3F48" metal={0.5} />
    {/* sandaran tangan kiri-kanan: bantalan + penyangga (vonis Falken 12 Des 13:02) */}
    {[-0.335, 0.335].map((ax, i) => (
      <group key={`arm${i}`}>
        <B p={[ax, 0.74, 0.02]} s={[0.09, 0.07, 0.52]} c="#2E5A96" rough={0.95} />
        <B p={[ax, 0.60, 0.20]} s={[0.06, 0.24, 0.06]} c="#3A3F48" metal={0.5} />
        <Seg a={[ax, 0.72, -0.20]} b={[ax, 0.95, -0.27]} r={0.028} c="#3A3F48" />
      </group>
    ))}
    {/* papan nomor tepat di atas kursi (tengah), penyangga ramping
        pendek dari sandaran kepala — vonis Falken 12 Des 11:14 */}
    {n && <><Seg a={[0, 1.50, -0.24]} b={[0, 1.72, -0.20]} r={0.007} c="#3A3F48" />
      <Sign p={[0, 1.83, -0.185]} w={0.22} h={0.22} tex={seatLabelTex(n, hot)} emissive={hot ? 0.55 : 0.34} />
      <Sign p={[0, 1.83, -0.195]} w={0.22} h={0.22} tex={seatLabelTex(n, hot)} emissive={hot ? 0.55 : 0.34} r={[0, Math.PI, 0]} /></>}
  </group>
);


/* kursi sopir bus sungguhan: pedestal + dudukan kain + sandaran
   punggung + sandaran kepala, di BELAKANG sopir (+z), menopang
   sopir duduk menghadap setir (-z). Dudukan atas y=0,82 pas di
   bawah pinggul duduk Fig (vonis Falken 12 Des 02:49). */
export const DriverSeat: React.FC<{ p: V3 }> = ({ p }) => (
  <group position={p}>
    {/* pedestal + rel geser */}
    <B p={[0, 0.045, 0.05]} s={[0.54, 0.09, 0.56]} c="#22262E" metal={0.5} rough={0.5} />
    <B p={[0, 0.34, 0.08]} s={[0.34, 0.52, 0.36]} c="#2C313B" metal={0.4} rough={0.55} />
    <B p={[-0.20, 0.63, 0.02]} s={[0.07, 0.07, 0.58]} c="#3A3F48" metal={0.6} rough={0.4} />
    <B p={[0.20, 0.63, 0.02]} s={[0.07, 0.07, 0.58]} c="#3A3F48" metal={0.6} rough={0.4} />
    {/* dudukan kain bertekstur */}
    <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
      <boxGeometry args={[0.68, 0.16, 0.64]} />
      <PhotoMat name="plaster" rx={2} ry={2} tint="#33598C" rough={0.98} />
    </mesh>
    <Cyl p={[0, 0.76, -0.31]} rt={0.085} rb={0.085} h={0.62} r={[0, 0, Math.PI / 2]} c="#2E5A96" rough={0.98} />
    <B p={[-0.33, 0.80, 0.02]} s={[0.10, 0.14, 0.56]} c="#24497E" rough={0.98} r={[0, 0, 0.18]} />
    <B p={[0.33, 0.80, 0.02]} s={[0.10, 0.14, 0.56]} c="#24497E" rough={0.98} r={[0, 0, -0.18]} />
    {/* sandaran punggung miring ringan ke belakang */}
    <group position={[0, 0.80, 0.34]} rotation={[0.10, 0, 0]}>
      <mesh position={[0, 0.46, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.66, 0.94, 0.16]} />
        <PhotoMat name="plaster" rx={2} ry={3} tint="#2E5A96" rough={0.98} />
      </mesh>
      <B p={[0, 0.46, -0.095]} s={[0.48, 0.76, 0.05]} c="#3A6EAE" rough={0.98} />
      <B p={[-0.31, 0.46, -0.04]} s={[0.10, 0.86, 0.14]} c="#24497E" rough={0.98} />
      <B p={[0.31, 0.46, -0.04]} s={[0.10, 0.86, 0.14]} c="#24497E" rough={0.98} />
      {[-0.16, 0, 0.16].map((x, i) => (
        <B key={i} p={[x, 0.46, -0.125]} s={[0.018, 0.72, 0.012]} c="#1D3A66" rough={1} />
      ))}
      {/* sandaran kepala + tiangnya */}
      <Cyl p={[-0.13, 1.00, 0.02]} rt={0.022} rb={0.022} h={0.18} c="#3A3F48" metal={0.6} />
      <Cyl p={[0.13, 1.00, 0.02]} rt={0.022} rb={0.022} h={0.18} c="#3A3F48" metal={0.6} />
      <mesh position={[0, 1.14, 0.02]} castShadow>
        <boxGeometry args={[0.42, 0.26, 0.15]} />
        <PhotoMat name="plaster" rx={2} ry={1} tint="#33598C" rough={0.98} />
      </mesh>
    </group>
    {/* sandaran tangan sisi jendela */}
    <B p={[0.42, 1.04, 0.02]} s={[0.09, 0.07, 0.48]} c="#1C222E" rough={0.8} />
    <B p={[0.42, 0.90, 0.20]} s={[0.06, 0.24, 0.06]} c="#2C313B" metal={0.4} />
  </group>
);

/* ============ FRAME 1 — terminal malam ============ */
export const F1: React.FC = () => (
  <>
    <Sky k="k13-sky1" top="#060B18" mid="#10203C" bot="#2A3A55" z={-34} />
    <Mountains dark /><Clouds dark seed={7} /><FarTreeline z={-16} dark seed={4} />
    <ambientLight intensity={0.55} color="#8FA8CC" />
    <directionalLight position={[-6, 10, 7]} intensity={0.7} color="#B9CCEA" castShadow
      shadow-mapSize={[1024, 1024]} shadow-camera-left={-12} shadow-camera-right={12} shadow-camera-top={12} shadow-camera-bottom={-6} />
    {/* tanah aspal terminal */}
    <mesh position={[0, -0.01, 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[46, 30]} /><PhotoMat name="concrete" rx={10} ry={7} tint="#5A6270" />
    </mesh>
    {/* gedung terminal */}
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
      <GenPlaque p={[-7.9, 2.2, 0.68]} s={0.62} />
    </group>
    <BusSide p={[-0.65, 0, -0.6]} />
    <LampPost p={[-5.6, 0, 2.6]} /><LampPost p={[6.2, 0, 2.2]} />
    {/* Dedi + Pak Udin + penumpang menunggu */}
    <Fig p={[3.9, 0, 1.9]} face="calm" gear={{ kind: "cap", color: "#14161C" }} shirt="#1D3A66" lowerColor="#2A2E36" body="C" rotY={-0.5} />
    <Fig p={[5.1, 0, 1.4]} face="puzzled" gear={{ kind: "peci" }} shirt="#6E5136" lowerColor="#3A3226" body="C" rotY={-0.9} />
    <Fig p={[-3.4, 0, 2.4]} face="sleepy" gear={{ kind: "kerudung", color: "#7E4A68" }} shirt="#8E5A7A" lowerColor="#4A3A44" body="C" rotY={0.4} seated />
    <Fig p={[-4.6, 0, 2.2]} face="calm" shirt="#3E6E4E" lowerColor="#2E3430" body="C" rotY={0.2} />
    <Luggage p={[3.2, 0, 2.5]} c="#8A3324" rotY={0.3} />
    <Luggage p={[-2.7, 0, 2.7]} c="#24507E" rotY={-0.2} />
    <Luggage p={[5.8, 0, 2.1]} c="#5E6E2E" rotY={0.7} />
    {/* bangku tunggu + warung kecil */}
    <B p={[-3.9, 0.45, 1.9]} s={[2.6, 0.1, 0.55]} c="#5E4630" />
    <B p={[-3.9, 0.85, 1.65]} s={[2.6, 0.5, 0.08]} c="#5E4630" />
    <group position={[7.6, 0, -1.6]}>
      <B p={[0, 1.1, 0]} s={[2.2, 2.2, 1.6]} c="#4A3A2A" />
      <B p={[0, 2.45, 0.2]} s={[2.6, 0.12, 2.0]} c="#7A3A2A" r={[0.18, 0, 0]} />
      <B p={[0, 1.35, 0.82]} s={[1.8, 0.9, 0.04]} c="#2A1E0E" emissive="#FFB84D" ei={1.0} />
      <pointLight position={[0, 1.6, 1.4]} intensity={14} distance={8} color="#FFC98A" />
    </group>
    <FogSheet p={[0, 1.2, -3.4]} w={20} h={3.4} opacity={0.13} color="#AFC4DE" />
  </>
);

/* ============ FRAME 2 — interior, kursi 13 berisi ============ */
export const F2: React.FC = () => {
  const rows = [1.6, 0.2, -1.2, -2.6];
  const skins = ["#7A4A3A", "#3E6E4E", "#8E5A2A", "#5A4A7E", "#7E3A4A", "#2A5A6E"];
  return (
    <>
      <ambientLight intensity={0.5} color="#FFE0B0" />
      <pointLight position={[0, 2.5, 0.5]} intensity={20} distance={11} color="#FFC98A" />
      <pointLight position={[0, 2.5, -2.9]} intensity={14} distance={9} color="#FFBE78" />
      {/* kabin: lantai, plafon, dinding jendela */}
      <mesh position={[0, -0.01, -0.2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[3.4, 7.2]} /><PhotoMat name="concrete" rx={3} ry={6} tint="#3E4654" />
      </mesh>
      <B p={[0, 2.78, -0.2]} s={[3.4, 0.14, 7.2]} c="#D8DCE4" rough={0.8} />
      {[-1.68, 1.68].map((x, i) => (
        <group key={i}>
          <B p={[x, 0.75, -0.2]} s={[0.1, 1.5, 7.2]} c="#24497E" rough={0.8} />
          <B p={[x, 2.0, -0.2]} s={[0.08, 1.0, 7.2]} c="#0A1424" emissive="#35507E" ei={0.5} rough={0.25} />
          {[2.2, 0.8, -0.6, -2.0, -3.4].map((z, j) => (
            <group key={j}>
              <B p={[x * 0.985, 2.0, z]} s={[0.05, 1.04, 0.09]} c="#141A24" />
              <B p={[x * 0.985, 2.42, z - 0.62]} s={[0.04, 0.2, 1.15]} c="#7E2A2A" opacity={0.92} />
            </group>
          ))}
          <B p={[x, 2.56, -0.2]} s={[0.1, 0.16, 7.2]} c="#D8DCE4" />
        </group>
      ))}
      {/* lampu kabin + rak bagasi */}
      {[1.2, -1.4, -3.0].map((z, i) => (
        <group key={i}>
          <B p={[0, 2.68, z]} s={[0.5, 0.06, 0.9]} c="#FFE9A8" emissive="#FFD76A" ei={1.8} />
          <Glow p={[0, 2.6, z]} s={1.7} opacity={0.4} />
        </group>
      ))}
      {[-1.25, 1.25].map((x, i) => <B key={i} p={[x, 2.42, -0.4]} s={[0.7, 0.07, 6.2]} c="#8B93A4" rough={0.7} />)}
      {/* TOTAL HANYA 13 KURSI: baris1=1-4, baris2=5-8, baris3=9-12
          terisi; baris belakang hanya kursi 13 (kiri), kanan bagasi */}
      {rows.map((z, ri) => (
        <group key={ri}>
          {ri < 3 && [-1.02, -0.40, 0.40, 1.02].map((x, ci) => (
            <Seat key={ci} p={[x, 0, z]} n={String(ri * 4 + ci + 1)} />
          ))}
          {ri === 3 && <Seat p={[-1.02, 0, z]} n="13" hot />}
          {ri < 3 && [-1.02, -0.40, 0.40, 1.02].map((x, ci) => (
            <Fig key={`f${ci}`} p={[x, 0.42, z + 0.05]} face="sleepy" shirt={skins[(ri * 4 + ci) % 6]}
              lowerColor="#333A44" body="C" seated headRx={0.32} headRy={(ci % 2 ? 0.25 : -0.2)} s={0.92} />
          ))}
        </group>
      ))}
      {/* penumpang 13: duduk di kursi 13, satu-satunya kursi belakang */}
      <Ghost13 p={[-1.02, 0.58, -2.55]} s={1.08} />
      <Luggage p={[0.42, 0, -2.62]} c="#8A3324" rotY={0.12} />
      <Luggage p={[1.05, 0, -2.58]} c="#24507E" rotY={-0.18} />
      <B p={[0.72, 0.62, -2.66]} s={[0.85, 0.42, 0.6]} c="#7A6248" rough={0.95} r={[0, 0.14, 0]} />
      {/* dinding belakang kabin pendek (bus kecil/medium 13 kursi) */}
      <B p={[0, 1.4, -3.78]} s={[3.4, 2.8, 0.12]} c="#1D3A66" rough={0.85} />
      <B p={[0, 2.05, -3.70]} s={[2.3, 0.95, 0.05]} c="#0E2038" emissive="#2A4A72" ei={0.5} rough={0.25} />
      <Glow p={[-1.02, 1.5, -2.2]} s={1.5} opacity={0.16} color="#BFD4EE" />
      <GenPlaque p={[-1.60, 2.15, -3.35]} s={0.4} r={[0, Math.PI / 2, 0]} />
      <FogSheet p={[0, 0.5, -2.9]} w={3.2} h={1.4} opacity={0.10} color="#C7D4E8" />
    </>
  );
};

/* ============ FRAME 3 — sopir + spion (revisi vonis 12 Des 02:18) ============
   Kaca depan memperlihatkan jalan malam nyata (aspal, marka, sorot lampu,
   pohon/tiang tepi, kabut, rambu jauh); jendela samping sopir tembus ke luar;
   spion tengah berbingkai jelas, pantulannya barisan kursi belakang dengan
   sosok gaun putih DUDUK di kursi 13 (bukan melayang). */
export const RoadAhead: React.FC = () => (
  <group>
    {/* aspal jalan melaju ke depan (-z), lebar terbaca lewat kaca depan */}
    <mesh position={[0, -0.02, -13]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[7.4, 27]} /><PhotoMat name="concrete" rx={3} ry={14} tint="#46505E" />
    </mesh>
    <mesh position={[0, -0.05, -13]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[46, 30]} /><PhotoMat name="ground" rx={10} ry={8} tint="#1E2C20" />
    </mesh>
    {/* marka garis tengah putus-putus + garis tepi, menyusut ke kejauhan */}
    {Array.from({ length: 11 }, (_, i) => (
      <B key={i} p={[0, 0.015, -1.6 - i * 2.3]} s={[0.17, 0.02, 1.25]}
        c="#F2E3AC" emissive="#E8D9A8" ei={0.55} />
    ))}
    {[-3.45, 3.45].map((x, i) => (
      <B key={i} p={[x, 0.015, -13]} s={[0.14, 0.02, 26]} c="#D8DEE8" emissive="#B9CCEA" ei={0.3} />
    ))}
    {/* sorot lampu bus: dua kolam cahaya di aspal + pijar jauh */}
    <Glow p={[-1.5, 0.35, -6.5]} s={5.2} sy={2.0} opacity={0.5} color="#FFD98A" />
    <Glow p={[1.5, 0.35, -6.5]} s={5.2} sy={2.0} opacity={0.5} color="#FFD98A" />
    <Glow p={[0, 0.8, -13]} s={9} sy={3.2} opacity={0.32} color="#FFE9B8" />
    <pointLight position={[0, 1.1, -4.5]} intensity={46} distance={17} color="#FFD98A" />
    {/* pohon + tiang listrik tepi jalan berderet menyusut */}
    {[-4.6, 4.6].map((x, side) => (
      <group key={side}>
        {[-3.5, -7, -11, -15.5, -20].map((z, j) => (
          <group key={j} position={[x, 0, z]}>
            <Cyl p={[0, 1.9, 0]} rt={0.10} rb={0.17} h={3.8} c="#241C14" />
            <Sph p={[0, 4.7, 0]} r={1.65} c="#162E21" sc={[1, 1.3, 1]} />
            <Sph p={[side === 0 ? 0.8 : -0.8, 3.9, 0.3]} r={1.05} c="#1B3826" />
          </group>
        ))}
        {[-5.2, -9.2, -13.4, -18].map((z, j) => (
          <group key={`p${j}`} position={[x * 0.88, 0, z]}>
            <Cyl p={[0, 2.6, 0]} rt={0.07} rb={0.09} h={5.2} c="#2E2A24" />
            <B p={[0, 5.0, 0]} s={[1.15, 0.09, 0.09]} c="#2E2A24" />
            <Sph p={[0, 4.72, 0]} r={0.13} c="#FFE9A8" emissive="#FFC95E" ei={1.8} />
            <Glow p={[0, 4.72, 0]} s={1.9} opacity={0.5} />
          </group>
        ))}
      </group>
    ))}
    {/* rambu jauh di kanan jalan */}
    <group position={[2.35, 0, -7.4]} rotation={[0, 0.22, 0]}>
      <Cyl p={[0, 1.3, 0]} rt={0.055} rb={0.055} h={2.6} c="#4A5058" metal={0.6} />
      <B p={[0, 2.85, 0]} s={[1.95, 0.8, 0.06]} c="#3A434F" metal={0.4} rough={0.5} />
      <Sign p={[0, 2.85, 0.045]} w={1.84} h={0.7}
        tex={signTex("k13-rambu3", "MANADO →", "142 KM", "#0E4D2E")} emissive={0.55} />
    </group>
    <FogSheet p={[0, 1.7, -11]} w={17} h={4.6} opacity={0.26} color="#B9CBE2" />
    <FogSheet p={[0, 2.4, -18]} w={26} h={6.5} opacity={0.34} color="#A9BED8" />
  </group>
);

/* pantulan spion: kabin belakang — barisan sandaran kursi, sosok DUDUK
   di kursi 13 di antara kursi lain, label 13 di atasnya */
export const MirrorSeat: React.FC<{ x: number; hot?: boolean; headrest?: boolean }> = ({ x, hot, headrest = true }) => (
  <group position={[x, 0, 0]}>
    <B p={[0, -0.10, 0]} s={[0.34, 0.42, 0.05]} c={hot ? "#2E5A96" : "#24497E"} rough={0.95} />
    {headrest && <B p={[0, 0.16, 0]} s={[0.24, 0.13, 0.055]} c={hot ? "#3A6EAE" : "#2E5A96"} rough={0.95} />}
    {/* sandaran tangan pantulan */}
    <B p={[-0.20, -0.14, 0.01]} s={[0.055, 0.045, 0.06]} c="#2E5A96" rough={0.95} />
    <B p={[0.20, -0.14, 0.01]} s={[0.055, 0.045, 0.06]} c="#2E5A96" rough={0.95} />
  </group>
);
/* sosok di pantulan spion: hanya kepala+torso di atas sandaran kursi
   depannya — terbaca DUDUK, gaun tidak melayang keluar cermin */
export const MirrorGhost: React.FC = () => (
  <group position={[-0.56, 0, 0.055]}>
    <Cyl p={[0, -0.10, 0]} rt={0.075} rb={0.13} h={0.24} seg={16} c="#D8D2C4" rough={1} />
    <Sph p={[0, 0.115, 0.01]} r={0.105} c="#E9E2D4" />
    <B p={[0, 0.10, -0.045]} s={[0.20, 0.34, 0.07]} c="#0C0C10" rough={1} />
    <B p={[-0.085, 0.0, 0.055]} s={[0.055, 0.30, 0.04]} c="#0C0C10" />
    <B p={[0.085, 0.0, 0.055]} s={[0.055, 0.30, 0.04]} c="#0C0C10" />
    <Sph p={[-0.037, 0.13, 0.105]} r={0.014} c="#0A0A0A" />
    <Sph p={[0.037, 0.13, 0.105]} r={0.014} c="#0A0A0A" />
    <Seg a={[-0.08, -0.02, 0.03]} b={[-0.12, -0.16, 0.07]} r={0.022} c="#D8D2C4" />
    <Seg a={[0.08, -0.02, 0.03]} b={[0.12, -0.16, 0.07]} r={0.022} c="#D8D2C4" />
  </group>
);
/* penumpang lain di pantulan spion: kepala+torso di atas sandaran,
   warna lebih redup dari sosok kursi 13 supaya sosok tetap menonjol */
export const MirrorPassenger: React.FC<{ x: number; skin: string; shirt: string; hair: string; tilt?: number; cap?: boolean; bun?: boolean }> =
  ({ x, skin, shirt, hair, tilt = 0, cap, bun }) => (
  <group position={[x, 0, 0.05]}>
    <Cyl p={[0, -0.11, 0]} rt={0.095} rb={0.125} h={0.24} seg={14} c={shirt} rough={1} />
    <Cyl p={[tilt * 0.18, -0.005, 0.005]} rt={0.032} rb={0.038} h={0.09} seg={10} c={skin} />
    <group position={[tilt * 0.35, 0.055, 0.01]} rotation={[0, 0, tilt]}>
      <Sph p={[0, 0, 0]} r={0.088} c={skin} />
      {cap
        ? <><Sph p={[0, 0.035, -0.012]} r={0.092} c={hair} sc={[1, 0.62, 1]} />
            <B p={[0, 0.028, 0.085]} s={[0.15, 0.022, 0.09]} c={hair} /></>
        : <Sph p={[0, 0.032, -0.018]} r={0.092} c={hair} sc={[1, 0.72, 1]} />}
      {bun && <Sph p={[0, 0.085, -0.055]} r={0.045} c={hair} />}
      {/* mata terpejam (tidur) */}
      <Seg a={[-0.045, -0.005, 0.082]} b={[-0.018, -0.005, 0.086]} r={0.007} c="#14100C" />
      <Seg a={[0.018, -0.005, 0.086]} b={[0.045, -0.005, 0.082]} r={0.007} c="#14100C" />
    </group>
  </group>
);
export const F3: React.FC = () => (
  <>
    <Sky k="k13-sky3" top="#050A16" mid="#0E1E38" bot="#24344E" z={-34} />
    <Sph p={[6.5, 8.6, -27]} r={1.0} c="#E8EEF6" emissive="#C9D8EE" ei={0.9} />
    <ambientLight intensity={0.55} color="#AFC4DE" />
    <pointLight position={[-0.7, 2.7, 1.8]} intensity={15} distance={9} color="#FFC98A" />
    <RoadAhead />
    {/* ===== bingkai kaca depan: pilar, header atas, kaca tembus ===== */}
    <B p={[-1.72, 2.02, -0.85]} s={[0.16, 2.3, 0.16]} c="#24497E" r={[0, 0, 0.07]} />
    <B p={[1.72, 2.02, -0.85]} s={[0.16, 2.3, 0.16]} c="#24497E" r={[0, 0, -0.07]} />
    <B p={[0, 2.02, -0.88]} s={[0.07, 2.15, 0.07]} c="#1C2E4A" />
    <B p={[0, 3.12, -0.55]} s={[3.6, 0.30, 0.9]} c="#24497E" rough={0.7} />
    <B p={[0, 2.94, -0.86]} s={[3.5, 0.09, 0.09]} c="#141A24" />
    {/* kaca depan bening (sangat tipis, jalan tetap terbaca) */}
    <B p={[-0.87, 2.02, -0.87]} s={[1.62, 1.85, 0.015]} c="#BFD4EE" opacity={0.07} rough={0.1} />
    <B p={[0.87, 2.02, -0.87]} s={[1.62, 1.85, 0.015]} c="#BFD4EE" opacity={0.07} rough={0.1} />
    {/* wiper di kaca */}
    <Seg a={[-1.35, 1.18, -0.90]} b={[-0.75, 1.78, -0.90]} r={0.025} c="#0D1016" />
    <Seg a={[1.35, 1.18, -0.90]} b={[0.75, 1.78, -0.90]} r={0.025} c="#0D1016" />
    {/* dasbor rendah — tidak menutup jalan */}
    <B p={[0, 0.86, -0.55]} s={[3.45, 0.42, 0.95]} c="#1C222E" rough={0.7} />
    <B p={[0, 1.09, -0.62]} s={[3.45, 0.06, 0.8]} c="#2A3242" rough={0.6} />
    <B p={[0.85, 1.02, -0.30]} s={[0.8, 0.3, 0.06]} c="#0A0E16" emissive="#3E7EB9" ei={0.4} r={[-0.35, 0, 0]} />
    <B p={[-0.75, 1.0, -0.35]} s={[0.55, 0.26, 0.05]} c="#0A0E16" emissive="#FFC95E" ei={0.35} r={[-0.35, 0, 0]} />
    <B p={[0, 0.38, -0.42]} s={[3.45, 0.78, 0.55]} c="#161C28" rough={0.8} />
    {/* setir */}
    <group position={[0.85, 1.32, 0.02]} rotation={[-0.5, 0, 0]}>
      <mesh castShadow><torusGeometry args={[0.42, 0.045, 12, 36]} />
        <meshStandardMaterial color="#14161C" roughness={0.6} /></mesh>
      <B p={[0, 0, 0]} s={[0.8, 0.07, 0.05]} c="#2A2E36" />
      <Cyl p={[0, 0, 0]} rt={0.11} rb={0.11} h={0.09} r={[Math.PI / 2, 0, 0]} c="#3A3F48" metal={0.5} />
    </group>
    <Seg a={[0.85, 1.28, 0.02]} b={[0.85, 1.05, -0.35]} r={0.05} c="#2A2E36" />
    {/* plafon kabin + lampu */}
    <B p={[0, 3.22, 1.9]} s={[3.6, 0.14, 2.6]} c="#7E8898" rough={0.85} />
    <B p={[0.3, 3.13, 1.7]} s={[0.45, 0.05, 0.7]} c="#FFE9A8" emissive="#FFD76A" ei={1.2} />
    {/* lantai kabin menutup aspal di bawah bus */}
    <mesh position={[0, 0.005, 1.9]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[3.7, 4.6]} /><PhotoMat name="concrete" rx={3} ry={4} tint="#333B48" />
    </mesh>
    {/* Dedi DUDUK MENGHADAP SETIR, tangan di setir, kepala menoleh ke spion */}
    <DriverSeat p={[0.85, 0, 0.72]} />
    <Fig p={[0.85, 0.42, 0.72]} face="shock" gear={{ kind: "cap", color: "#14161C" }} shirt="#1D3A66"
      lowerColor="#2A2E36" body="C" seated rotY={Math.PI + 0.30} headRy={0.95} headRx={-0.12}
      armR={-1.05} armL={-1.05} armRz={0.38} armLz={-0.38} s={1.02} />
    <Seg a={[0.28, 0.62, 0.36]} b={[0.24, 1.02, 0.24]} r={0.03} c="#2A2E36" />
    <Sph p={[0.24, 1.05, 0.23]} r={0.06} c="#14161C" />
    {/* ===== jendela samping sopir: bingkai + kaca tembus ke luar =====
        di luar terlihat pohon/tiang tepi jalan yang lewat */}
    <group position={[1.78, 2.05, 0.30]}>
      <B p={[0, 0.56, 0]} s={[0.09, 0.10, 1.85]} c="#141A24" rough={0.6} />
      <B p={[0, -0.56, 0]} s={[0.09, 0.10, 1.85]} c="#141A24" rough={0.6} />
      <B p={[0, 0, -0.90]} s={[0.09, 1.2, 0.10]} c="#141A24" rough={0.6} />
      <B p={[0, 0, 0.90]} s={[0.09, 1.2, 0.10]} c="#141A24" rough={0.6} />
      <B p={[0, 0, 0.05]} s={[0.05, 1.05, 0.06]} c="#141A24" />
      <B p={[-0.01, 0, 0]} s={[0.02, 1.05, 1.75]} c="#BFD4EE" opacity={0.08} rough={0.1} />
    </group>
    {/* pohon + tiang di luar jendela samping kiri */}
    {[3.4, 5.6].map((x, i) => (
      <group key={i} position={[x, 0, -1.2 - i * 2.6]}>
        <Cyl p={[0, 1.9, 0]} rt={0.10} rb={0.17} h={3.8} c="#241C14" />
        <Sph p={[0, 4.6, 0]} r={1.6} c="#162E21" sc={[1, 1.3, 1]} />
      </group>
    ))}
    <group position={[4.3, 0, 0.9]}>
      <Cyl p={[0, 2.6, 0]} rt={0.07} rb={0.09} h={5.2} c="#2E2A24" />
      <Sph p={[-0.35, 4.72, 0]} r={0.13} c="#FFE9A8" emissive="#FFC95E" ei={1.8} />
      <Glow p={[-0.35, 4.72, 0]} s={2.0} opacity={0.55} />
    </group>
    {/* dinding kabin kiri (sisi penumpang depan) */}
    <B p={[-1.80, 1.55, 0.55]} s={[0.10, 3.1, 2.6]} c="#24497E" rough={0.8} />
    <B p={[-1.74, 2.05, 0.35]} s={[0.04, 0.95, 1.55]} c="#16263E" emissive="#35507E" ei={0.4} rough={0.25} />
    {/* ===== spion tengah berbingkai jelas ===== */}
    <group position={[-0.30, 2.54, -0.72]} rotation={[0.05, 0.10, 0]} scale={0.84}>
      {/* tangkai ke header */}
      <Seg a={[0, 0.34, -0.04]} b={[0, 0.62, -0.14]} r={0.035} c="#14161C" />
      <Sph p={[0, 0.34, -0.04]} r={0.06} c="#2A2E36" />
      {/* rumah spion + bingkai tebal */}
      <B p={[0, 0, -0.045]} s={[1.62, 0.70, 0.09]} c="#0E1118" rough={0.45} />
      <B p={[0, 0.325, 0.01]} s={[1.62, 0.07, 0.05]} c="#2E3542" metal={0.4} rough={0.4} />
      <B p={[0, -0.325, 0.01]} s={[1.62, 0.07, 0.05]} c="#2E3542" metal={0.4} rough={0.4} />
      <B p={[-0.775, 0, 0.01]} s={[0.07, 0.70, 0.05]} c="#2E3542" metal={0.4} rough={0.4} />
      <B p={[0.775, 0, 0.01]} s={[0.07, 0.70, 0.05]} c="#2E3542" metal={0.4} rough={0.4} />
      {/* permukaan cermin: kabin belakang kebiruan */}
      <B p={[0, 0, 0.005]} s={[1.48, 0.56, 0.02]} c="#1B2E4A" emissive="#33527E" ei={0.5} rough={0.15} />
      {/* jendela belakang + lampu kabin di pantulan */}
      <B p={[0, 0.17, 0.02]} s={[1.30, 0.20, 0.015]} c="#0E1E38" emissive="#4A6E9E" ei={0.55} />
      <B p={[-0.35, 0.26, 0.025]} s={[0.30, 0.045, 0.015]} c="#FFE9A8" emissive="#FFD76A" ei={1.6} />
      {/* barisan kursi belakang (sandaran menghadap cermin) */}
      {/* baris belakang pantulan: HANYA kursi 13, kanan bagasi */}
      <group position={[0, -0.06, 0.035]}>
        <MirrorSeat x={-0.56} hot />
        <B p={[0.28, -0.16, 0]} s={[0.62, 0.3, 0.05]} c="#4A3A2A" rough={0.95} />
        <B p={[0.62, -0.05, 0]} s={[0.4, 0.24, 0.05]} c="#5E4A34" rough={0.95} />
      </group>
      {/* penumpang kursi 9-12 baris depan pantulan */}
      <group position={[0, -0.10, 0.03]} scale={0.92}>
        <MirrorPassenger x={-0.61} skin="#A87E5E" shirt="#44557E" hair="#14100C" />
        <MirrorPassenger x={-0.21} skin="#C89B78" shirt="#5E4A3A" hair="#1E1A16" />
        <MirrorPassenger x={0.21} skin="#B98A66" shirt="#3E5648" hair="#24344E" cap />
        <MirrorPassenger x={0.61} skin="#D2A884" shirt="#6E4456" hair="#2A1E16" bun />
      </group>
      {/* sosok DUDUK di kursi 13: badan di atas sandaran kursinya,
          gaun tertutup sandaran kursi depan di pantulan */}
      <MirrorGhost />
      <group position={[0, -0.16, 0.095]}>
        <MirrorSeat x={-0.56} headrest={false} /><MirrorSeat x={-0.19} headrest={false} />
        <MirrorSeat x={0.19} headrest={false} /><MirrorSeat x={0.56} headrest={false} />
      </group>
      <Sign p={[-0.56, 0.235, 0.04]} w={0.11} h={0.11} tex={seatLabelTex("13", true)} emissive={0.8} />
      {/* kilau diagonal cermin */}
      <B p={[-0.42, 0.05, 0.09]} s={[0.16, 0.62, 0.01]} c="#DCEAF8" opacity={0.13} r={[0, 0, 0.5]} />
    </group>
    <GenPlaque p={[-1.68, 1.75, 0.95]} s={0.36} r={[0, Math.PI / 2, 0]} />
  </>
);

/* ============ FRAME 4 — jalan malam berkabut ============ */
export const F4: React.FC = () => {
  const rnd = lcg(1313);
  return (
    <>
      <Sky k="k13-sky4" top="#040814" mid="#0C1C36" bot="#22344E" z={-38} />
      <Sph p={[-7.5, 9.5, -26]} r={1.15} c="#E8EEF6" emissive="#C9D8EE" ei={0.9} />
      <Glow p={[-7.5, 9.5, -25]} s={6} opacity={0.35} color="#BFD4EE" />
      <Mountains dark /><Clouds dark seed={11} />
      <ambientLight intensity={0.5} color="#8FA8CC" />
      <directionalLight position={[-7, 11, 5]} intensity={0.65} color="#B9CCEA" castShadow
        shadow-mapSize={[1024, 1024]} shadow-camera-left={-13} shadow-camera-right={13} shadow-camera-top={13} shadow-camera-bottom={-6} />
      {/* jalan aspal + garis tengah */}
      <mesh position={[0, -0.01, -4]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[7.6, 44]} /><PhotoMat name="concrete" rx={3} ry={16} tint="#39424F" />
      </mesh>
      <mesh position={[0, -0.03, -4]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[44, 44]} /><PhotoMat name="ground" rx={10} ry={10} tint="#22301F" />
      </mesh>
      {Array.from({ length: 12 }, (_, i) => (
        <B key={i} p={[0, 0.012, 6 - i * 2.4]} s={[0.16, 0.015, 1.2]} c="#E8D9A8" emissive="#E8D9A8" ei={0.25} />
      ))}
      {/* pohon tepi jalan + semak */}
      {[-5.2, 5.4].map((x, side) => (
        <group key={side}>
          {[-2, -7, -12, -17].map((z, j) => (
            <group key={j} position={[x + (rnd() - 0.5) * 1.4, 0, z]}>
              <Cyl p={[0, 1.9, 0]} rt={0.11} rb={0.18} h={3.8} c="#241C14" />
              <Sph p={[0, 4.6, 0]} r={1.7} c="#13261D" sc={[1, 1.3, 1]} />
              <Sph p={[0.9, 3.8, 0.3]} r={1.1} c="#18301F" />
            </group>
          ))}
        </group>
      ))}
      {/* bus datang miring, lampu menembus kabut */}
      <group position={[-1.9, 0, -3.9]} rotation={[0, Math.PI / 2, 0]}>
        <BusSide p={[0, 0, 0]} />
      </group>
      <Glow p={[-1.9, 0.85, -9.2]} s={4.2} opacity={0.65} />
      <pointLight position={[-1.9, 1.0, -8.6]} intensity={40} distance={16} color="#FFD98A" />
      <FogSheet p={[0, 1.5, -8.5]} w={20} h={4.6} opacity={0.34} color="#B9CBE2" />
      <FogSheet p={[-2, 1.1, -5.5]} w={13} h={3.2} opacity={0.26} color="#C7D6EA" />
      <FogSheet p={[1, 2.4, -14]} w={26} h={6.5} opacity={0.4} color="#A9BED8" />
      {/* rambu arah */}
      <group position={[4.45, 0, -1.5]} rotation={[0, -0.12, 0]}>
        <Cyl p={[0, 1.35, 0]} rt={0.06} rb={0.06} h={2.7} c="#4A5058" metal={0.6} />
        <B p={[0, 2.92, 0]} s={[2.06, 0.84, 0.06]} c="#3A434F" metal={0.4} rough={0.5} />
        <Sign p={[0, 2.92, 0.045]} w={1.94} h={0.73} tex={signTex("k13-rambu2", "MANADO →", "← GORONTALO", "#0E4D2E")} emissive={0.4} />
      </group>
      <GenPlaque p={[-4.1, 1.15, 2.4]} s={0.55} r={[0, 0.4, 0]} />
      <Cyl p={[-4.1, 0.45, 2.32]} rt={0.05} rb={0.05} h={0.95} c="#4A3A28" />
    </>
  );
};

/* ============ FRAME 5 — close-up manifes ============ */
export const F5: React.FC = () => (
  <>
    <ambientLight intensity={0.55} color="#FFE0B0" />
    <pointLight position={[0.8, 3.0, 2.2]} intensity={22} distance={10} color="#FFC98A" />
    {/* latar kabin buram: dasbor, setir, kaca berkabut */}
    <B p={[0, 0.55, -1.3]} s={[4.4, 1.1, 0.9]} c="#1C222E" rough={0.8} />
    <B p={[0, 2.6, -1.9]} s={[4.6, 2.6, 0.1]} c="#0E1C30" emissive="#2A4468" ei={0.5} />
    <FogSheet p={[0, 2.4, -1.7]} w={5.5} h={2.4} opacity={0.35} color="#B9CBE2" />
    <group position={[-1.45, 1.15, -0.55]} rotation={[-0.5, 0.3, 0]}>
      <mesh><torusGeometry args={[0.55, 0.055, 12, 36]} />
        <meshStandardMaterial color="#14161C" roughness={0.6} /></mesh>
    </group>
    <B p={[1.35, 1.05, -0.95]} s={[0.8, 0.4, 0.06]} c="#0A0E16" emissive="#3E7EB9" ei={0.7} r={[-0.35, -0.2, 0]} />
    {/* papan klip manifes */}
    <group position={[0.12, 1.72, 0]} rotation={[-0.10, -0.06, 0.03]}>
      <mesh castShadow><boxGeometry args={[1.72, 2.3, 0.06]} /><PhotoMat name="wood" rx={2} ry={3} tint="#9A7A55" /></mesh>
      <mesh position={[0, -0.04, 0.045]}>
        <planeGeometry args={[1.52, 2.02]} />
        <meshStandardMaterial map={manifestTex()} roughness={0.9} />
      </mesh>
      <B p={[0, 1.12, 0.07]} s={[0.55, 0.16, 0.08]} c="#8B93A4" metal={0.7} rough={0.3} />
      <Cyl p={[0, 1.12, 0.12]} rt={0.07} rb={0.07} h={0.05} r={[Math.PI / 2, 0, 0]} c="#5A6270" metal={0.7} />
    </group>
    {/* tangan Dedi memegang papan + lengan kaos biru */}
    <Seg a={[-1.7, 0.55, 0.35]} b={[-0.72, 1.28, 0.16]} r={0.13} c="#1D3A66" />
    <Sph p={[-0.70, 1.32, 0.18]} r={0.145} c="#F2C29B" sc={[1, 1.15, 0.8]} />
    <Seg a={[1.75, 0.45, 0.3]} b={[0.92, 1.05, 0.14]} r={0.13} c="#1D3A66" />
    <Sph p={[0.90, 1.08, 0.16]} r={0.145} c="#F2C29B" sc={[1, 1.15, 0.8]} />
    {/* pulpen terselip + label 13 kecil di dasbor */}
    <Seg a={[0.62, 0.78, 0.22]} b={[0.86, 1.18, 0.24]} r={0.028} c="#C62828" />
    <Sign p={[-1.15, 0.98, -0.82]} w={0.42} h={0.42} tex={seatLabelTex("13", true)} r={[-0.3, 0.15, 0]} emissive={0.5} />
    <GenPlaque p={[1.62, 2.35, -1.2]} s={0.42} r={[0, -0.25, 0]} />
    <Glow p={[0.4, 2.6, 0.8]} s={2.4} opacity={0.35} />
  </>
);

const FRAMES: Record<number, { el: React.FC; cam: V3; look: V3; fov: number; bg: string; exposure: number }> = {
  1: { el: F1, cam: [1.2, 2.9, 14.6], look: [-0.1, 2.15, -1], fov: 50, bg: "#060B18", exposure: 1.12 },
  2: { el: F2, cam: [0.25, 2.5, 5.9], look: [-0.35, 1.2, -2.8], fov: 56, bg: "#0A0E16", exposure: 1.1 },
  3: { el: F3, cam: [-2.25, 2.28, 5.3], look: [0.55, 1.82, -0.9], fov: 52, bg: "#050A16", exposure: 1.12 },
  4: { el: F4, cam: [2.2, 3.2, 12.5], look: [-0.5, 2.0, -4], fov: 52, bg: "#040814", exposure: 1.12 },
  5: { el: F5, cam: [0, 1.85, 4.4], look: [0.05, 1.65, -0.4], fov: 50, bg: "#0A0E16", exposure: 1.12 },
};

export const ContohKursi: React.FC<{ variant: number }> = ({ variant }) => {
  useCurrentFrame();
  const f = FRAMES[variant];
  const El = f.el;
  return (
    <PhotoLoader>
      <Canvas45 camPos={f.cam} fov={f.fov} bg={f.bg} exposure={f.exposure} camFar={95}>
        <RigCam pos={f.cam} look={f.look} fov={f.fov} />
        <El />
      </Canvas45>
      <CineGrade />
    </PhotoLoader>
  );
};
