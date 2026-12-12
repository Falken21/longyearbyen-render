import React from "react";
import * as THREE from "three";
import { useCurrentFrame } from "remotion";
import { Canvas45, CineGrade } from "./shell";
import { RigCam, ctex, lcg, type V3 } from "./rig";
import { PhotoLoader, photoSet, type PhotoName } from "./phototex";
import { Fig } from "./figures";
import { GEN_PX_W, GEN_PX_H, GEN_RGB_B64 } from "./GenPixels";

// ============================================================
// PULAU BONEKA (Isla de las Muñecas) — contoh frame 3D Gerobak
// Rig stickman kanon set-C + tekstur foto CC0 Poly Haven dipakai
// ulang dari proyek Menggelitik/uji-gaya-sticman (tidak bikin rig
// baru). Mode kamera horor/suspense dipelajari dari narasi:
// lambat menegangkan, kabut kanal, cahaya lentera — gerak
// tersirat di frame (perahu meluncur + jejak air, boneka
// bergoyang miring, penjaga melangkah). Tanpa elemen penjelasan
// (tidak ada rontgen/otak), tangan bola polos tanpa jari.
// ============================================================

/* ---------- primitif ---------- */
type Mat = { c?: string; rough?: number; metal?: number; emissive?: string; ei?: number; opacity?: number; flat?: boolean };
const mp = (m: Mat) => ({
  color: m.c ?? "#FFFFFF", roughness: m.rough ?? 0.92, metalness: m.metal ?? 0,
  emissive: m.emissive ?? "#000000", emissiveIntensity: m.ei ?? 1,
  transparent: m.opacity !== undefined, opacity: m.opacity ?? 1, flatShading: m.flat ?? false,
});
export const B: React.FC<{ p: V3; s: V3; r?: V3 } & Mat> = ({ p, s, r, ...m }) => (
  <mesh position={p} rotation={r} castShadow receiveShadow>
    <boxGeometry args={s} /><meshStandardMaterial {...mp(m)} />
  </mesh>
);
export const Cyl: React.FC<{ p: V3; rt: number; rb: number; h: number; seg?: number; r?: V3; sc?: V3 } & Mat> =
  ({ p, rt, rb, h, seg = 16, r, sc, ...m }) => (
    <mesh position={p} rotation={r} scale={sc} castShadow receiveShadow>
      <cylinderGeometry args={[rt, rb, h, seg]} /><meshStandardMaterial {...mp(m)} />
    </mesh>
  );
export const Sph: React.FC<{ p: V3; r: number; sc?: V3; rot?: V3 } & Mat> = ({ p, r, sc, rot, ...m }) => (
  <mesh position={p} scale={sc} rotation={rot} castShadow receiveShadow>
    <sphereGeometry args={[r, 22, 16]} /><meshStandardMaterial {...mp(m)} />
  </mesh>
);
/* segmen silinder antara dua titik: dahan, tali, alang-alang, lengan boneka */
export const Seg: React.FC<{ a: V3; b: V3; r: number; r2?: number } & Mat> = ({ a, b, r, r2, ...m }) => {
  const mid: V3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const len = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  const e = new THREE.Euler().setFromQuaternion(q);
  return (
    <mesh position={mid} rotation={[e.x, e.y, e.z]} castShadow receiveShadow>
      <cylinderGeometry args={[r2 ?? r, r, len, 9]} /><meshStandardMaterial {...mp(m)} />
    </mesh>
  );
};
/* permukaan bertekstur foto CC0 */
export const PhotoMat: React.FC<{ name: PhotoName; rx: number; ry: number; tint?: string; rough?: number }> =
  ({ name, rx, ry, tint = "#FFFFFF", rough = 1 }) => {
    const ps = photoSet(name, rx, ry);
    return <meshStandardMaterial map={ps.diff} normalMap={ps.nor} roughnessMap={ps.rough}
      normalScale={ps.normalScale} color={tint} roughness={rough} />;
  };

/* ---------- plakat Gen tertanam di dunia (logo asli, idiom rumah) ---------- */
let _genCv: HTMLCanvasElement | null = null;
const genLogoCanvas = (): HTMLCanvasElement => {
  if (_genCv) return _genCv;
  const bin = atob(GEN_RGB_B64);
  const px = new Uint8ClampedArray(bin.length);
  for (let i = 0; i < bin.length; i++) px[i] = bin.charCodeAt(i);
  const cv = document.createElement("canvas");
  cv.width = GEN_PX_W; cv.height = GEN_PX_H;
  cv.getContext("2d")!.putImageData(new ImageData(px, GEN_PX_W, GEN_PX_H), 0, 0);
  _genCv = cv;
  return cv;
};
const genPlaqueTex = () => ctex("pb-gen-plaque", 512, 512, (g) => {
  g.fillStyle = "#5E4630"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 86) {
    g.fillStyle = y % 172 ? "#664E36" : "#553F2C"; g.fillRect(0, y, 512, 82);
    g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(0, y + 80, 512, 6);
  }
  g.strokeStyle = "#3E2C14"; g.lineWidth = 12; g.strokeRect(12, 12, 488, 488);
  g.drawImage(genLogoCanvas(), 76, 76, 360, 360);
});
export const GenPlaque: React.FC<{ p: V3; s?: number; r?: V3 }> = ({ p, s = 0.55, r = [0, 0, 0] }) => (
  <group position={p} rotation={r}>
    <B p={[0, 0, -0.03]} s={[s + 0.07, s + 0.07, 0.05]} c="#4A3520" />
    <mesh position={[0, 0, 0.001]}>
      <planeGeometry args={[s, s]} />
      <meshStandardMaterial map={genPlaqueTex()} roughness={0.85} />
    </mesh>
  </group>
);

/* ---------- glow / kabut lembut ---------- */
const glowTex = () => ctex("pb-glow", 256, 256, (g) => {
  const gr = g.createRadialGradient(128, 128, 2, 128, 128, 128);
  gr.addColorStop(0, "rgba(255,244,205,1)");
  gr.addColorStop(0.3, "rgba(255,180,90,.45)");
  gr.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
});
export const Glow: React.FC<{ p: V3; s: number; opacity?: number; color?: string; sy?: number }> =
  ({ p, s, opacity = 0.8, color, sy }) => (
    <sprite position={p} scale={[s, sy ?? s, 1]}>
      <spriteMaterial map={glowTex()} color={color} transparent opacity={opacity} depthWrite={false} blending={THREE.AdditiveBlending} />
    </sprite>
  );
/* lembar kabut: sprite lebar pucat, bukan aditif */
export const FogSheet: React.FC<{ p: V3; w: number; h: number; opacity?: number; color?: string }> =
  ({ p, w, h, opacity = 0.16, color = "#C7D4CC" }) => (
    <sprite position={p} scale={[w, h, 1]}>
      <spriteMaterial map={glowTex()} color={color} transparent opacity={opacity} depthWrite={false} />
    </sprite>
  );

/* ---------- langit latar gradien ---------- */
const skyTex = (key: string, top: string, mid: string, bot: string) =>
  ctex(`pb-sky-${key}`, 64, 512, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0, top); gr.addColorStop(0.55, mid); gr.addColorStop(1, bot);
    g.fillStyle = gr; g.fillRect(0, 0, 64, 512);
  });
export const Sky: React.FC<{ k: string; top: string; mid: string; bot: string; z?: number }> =
  ({ k, top, mid, bot, z = -34 }) => (
    <mesh position={[0, 10, z]}>
      <planeGeometry args={[110, 46]} />
      <meshBasicMaterial map={skyTex(k, top, mid, bot)} fog={false} />
    </mesh>
  );

/* ============================================================
   BONEKA RUSAK — kepala porselen kotor (wajah kanvas: mata
   hilang/rongga, retak, noda), rambut kusut, gaun pudar,
   lengan/kaki stik menggantung. Varian: 0 bermata satu,
   1 rongga dua mata, 2 satu lengan hilang + mata terpejam retak,
   3 menatap (pupil kecil), 4 tanpa kepala.
   ============================================================ */
const dollFaceTex = (v: number) => ctex(`pb-dollface-${v}`, 512, 256, (g) => {
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, "#E9DFD2"); grad.addColorStop(0.6, "#D8C9B4"); grad.addColorStop(1, "#A89478");
  g.fillStyle = grad; g.fillRect(0, 0, 512, 256);
  const rnd = lcg(100 + v * 17);
  for (let i = 0; i < 90; i++) { // noda lumpur/usia
    g.fillStyle = `rgba(${90 + rnd() * 40},${70 + rnd() * 30},${45 + rnd() * 25},${0.05 + rnd() * 0.16})`;
    g.beginPath(); g.ellipse(rnd() * 512, rnd() * 256, 4 + rnd() * 26, 3 + rnd() * 14, rnd() * 3, 0, Math.PI * 2); g.fill();
  }
  const cx = 128; // u=0.25 = depan bola (+z), idiom wajah rig kanon
  g.lineCap = "round";
  const socket = (x: number, y: number) => {
    g.fillStyle = "#17120E";
    g.beginPath(); g.ellipse(x, y, 15, 19, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "rgba(60,45,30,0.8)"; g.lineWidth = 3;
    g.beginPath(); g.ellipse(x, y, 17, 21, 0, 0, Math.PI * 2); g.stroke();
  };
  const eye = (x: number, y: number, look = 0) => {
    g.fillStyle = "#F4EFE4";
    g.beginPath(); g.ellipse(x, y, 14, 17, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#241A12";
    g.beginPath(); g.arc(x + look, y + 2, 7, 0, Math.PI * 2); g.fill();
    g.fillStyle = "rgba(255,255,255,0.85)";
    g.beginPath(); g.arc(x + look - 2.5, y - 2, 2.2, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "rgba(50,38,26,0.9)"; g.lineWidth = 3.5;
    g.beginPath(); g.ellipse(x, y, 14.5, 17.5, 0, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
  };
  const brow = (x: number, y: number, tilt: number) => {
    g.strokeStyle = "rgba(70,52,36,0.75)"; g.lineWidth = 5;
    g.beginPath(); g.moveTo(x - 17, y + tilt); g.quadraticCurveTo(x, y - 7, x + 17, y - tilt); g.stroke();
  };
  if (v === 0) { socket(cx - 34, 118); eye(cx + 34, 118, -3); brow(cx - 34, 88, 4); brow(cx + 34, 88, -4); }
  else if (v === 1) { socket(cx - 34, 118); socket(cx + 34, 118); brow(cx - 34, 90, 5); brow(cx + 34, 90, -5); }
  else if (v === 2) {
    g.strokeStyle = "#2A2018"; g.lineWidth = 5;
    g.beginPath(); g.moveTo(cx - 50, 120); g.quadraticCurveTo(cx - 34, 130, cx - 18, 120); g.stroke();
    eye(cx + 34, 116, 4); brow(cx - 34, 92, 2); brow(cx + 34, 86, -6);
  } else { eye(cx - 34, 118, 0); eye(cx + 34, 118, 0); brow(cx - 34, 86, 6); brow(cx + 34, 86, -6); }
  // pipi pudar + mulut kecil retak
  g.fillStyle = "rgba(196,110,105,0.35)";
  g.beginPath(); g.ellipse(cx - 58, 152, 15, 9, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(cx + 58, 152, 15, 9, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "#7A3B38"; g.lineWidth = 6;
  g.beginPath(); g.moveTo(cx - 13, 172); g.quadraticCurveTo(cx, 179, cx + 13, 171); g.stroke();
  // retakan porselen menjalar
  g.strokeStyle = "rgba(52,40,28,0.85)"; g.lineWidth = 2.4;
  const crack = (x: number, y: number, seed: number) => {
    const r2 = lcg(seed); let px = x, py = y;
    g.beginPath(); g.moveTo(px, py);
    for (let i = 0; i < 6; i++) { px += (r2() - 0.5) * 34; py += 12 + r2() * 16; g.lineTo(px, py); }
    g.stroke();
  };
  crack(cx - 52, 66, 7 + v); crack(cx + 58, 92, 21 + v); if (v !== 3) crack(cx + 6, 40, 33 + v);
  // lelehan kotor dari mata
  g.fillStyle = "rgba(70,54,36,0.30)";
  g.fillRect(cx - 38, 132, 7, 44); if (v === 1) g.fillRect(cx + 30, 132, 7, 38);
});

export const DRESSES = ["#B98A8E", "#7E8FA3", "#C9BFA6", "#A3905E", "#8E7A94", "#6E7F72", "#B4A29A"];
/* kain gaun kotor: anyaman + noda lumpur + sobek di bawah */
const dressTex = (dc: string) => ctex(`pb-dress-${dc}`, 256, 256, (g) => {
  g.fillStyle = dc; g.fillRect(0, 0, 256, 256);
  const rnd = lcg(dc.length * 131 + dc.charCodeAt(1));
  for (let y = 0; y < 256; y += 3) { g.fillStyle = `rgba(0,0,0,${0.05 + (y % 6 === 0 ? 0.05 : 0)})`; g.fillRect(0, y, 256, 1.4); }
  for (let x = 0; x < 256; x += 3) { g.fillStyle = "rgba(255,255,255,0.045)"; g.fillRect(x, 0, 1.2, 256); }
  for (let i = 0; i < 46; i++) {
    g.fillStyle = `rgba(${52 + rnd() * 30},${42 + rnd() * 22},${26 + rnd() * 16},${0.10 + rnd() * 0.30})`;
    g.beginPath(); g.ellipse(rnd() * 256, 90 + rnd() * 166, 5 + rnd() * 30, 4 + rnd() * 18, rnd() * 3, 0, Math.PI * 2); g.fill();
  }
  g.fillStyle = "rgba(38,30,20,0.55)";
  for (let x = 0; x < 256; x += 14) { const h = 8 + rnd() * 26; g.beginPath(); g.moveTo(x, 256); g.lineTo(x + 7, 256 - h); g.lineTo(x + 14, 256); g.fill(); }
});
export const Doll: React.FC<{
  p: V3; s?: number; variant?: number; dress?: string; swing?: number;
  rotY?: number; hair?: string; glint?: boolean; dark?: boolean; stringLen?: number; headRy?: number;
}> = ({ p, s = 1, variant = 0, dress, swing = 0, rotY = 0, hair = "#3A2C20", glint, dark, stringLen = 0.38, headRy = 0 }) => {
  const dc = dress ?? DRESSES[variant % DRESSES.length];
  const tint = dark ? "#5A5A5E" : "#FFFFFF";
  return (
    <group position={p} rotation={[0, rotY, swing]} scale={s}>
      {/* tali gantungan dari titik p (dahan/kawat) */}
      <Seg a={[0, 0, 0]} b={[0, -stringLen, 0]} r={0.012} c="#2E2620" />
      <group position={[0, -stringLen, 0]} rotation={[0, 0, swing * 0.7]}>
        {variant !== 4 ? (
          <group position={[0, -0.20, 0]} rotation={[0.10, headRy, variant === 0 ? 0.16 : variant === 2 ? -0.22 : 0.06]}>
            <mesh castShadow>
              <sphereGeometry args={[0.195, 28, 20]} />
              <meshStandardMaterial map={dollFaceTex(variant)} color={tint} roughness={0.55} />
            </mesh>
            {/* rambut kusut: tudung + juntai samping */}
            <mesh position={[0, 0.035, -0.03]} rotation={[-0.55, 0, 0.08]} castShadow>
              <sphereGeometry args={[0.205, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.52]} />
              <meshStandardMaterial color={hair} roughness={0.98} />
            </mesh>
            {[-1, 1].map((sd) => (
              <mesh key={sd} position={[sd * 0.175, -0.14, -0.01]} rotation={[0.05, 0, sd * 0.14]} castShadow>
                <capsuleGeometry args={[0.045, 0.20, 5, 10]} />
                <meshStandardMaterial color={hair} roughness={0.98} />
              </mesh>
            ))}
            {/* helai rambut kusut menjuntai tak beraturan */}
            {Array.from({ length: 14 }, (_, i) => {
              const a = (i / 14) * Math.PI * 1.5 + 2.35;
              const hx = Math.cos(a) * 0.185, hz = Math.sin(a) * 0.185 - 0.02;
              const len = 0.16 + ((i * 37) % 10) * 0.022;
              return <Seg key={i} a={[hx, 0.06, hz]} b={[hx * 1.12 + ((i % 3) - 1) * 0.03, 0.06 - len, hz * 1.1]} r={0.0085} c={hair} rough={1} />;
            })}
            {glint && (
              <>
                <Sph p={[-0.072, 0.015, 0.182]} r={0.013} c="#FFE9B0" emissive="#FFD98A" ei={2.4} />
                <Sph p={[0.072, 0.015, 0.182]} r={0.013} c="#FFE9B0" emissive="#FFD98A" ei={2.4} />
              </>
            )}
          </group>
        ) : (
          <Cyl p={[0, -0.06, 0]} rt={0.055} rb={0.07} h={0.14} c="#C9BBA2" />
        )}
        {/* gaun pudar: torso + rok kerucut + kerah */}
        <mesh position={[0, -0.52, 0]} castShadow>
          <capsuleGeometry args={[0.115, 0.20, 6, 14]} />
          <meshStandardMaterial map={dressTex(dc)} color={tint} roughness={0.96} />
        </mesh>
        <mesh position={[0, -0.78, 0]} castShadow>
          <cylinderGeometry args={[0.13, 0.27, 0.42, 18, 1, true]} />
          <meshStandardMaterial map={dressTex(dc)} color={tint} roughness={0.96} side={THREE.DoubleSide} />
        </mesh>
        {/* pita pinggang pudar + kancing */}
        <mesh position={[0, -0.63, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.125, 0.022, 8, 20]} />
          <meshStandardMaterial color="#8A4A4E" roughness={0.9} />
        </mesh>
        {[0, 1, 2].map((i) => <Sph key={i} p={[0, -0.47 - i * 0.09, 0.115]} r={0.016} c="#3A2E24" />)}
        <mesh position={[0, -0.40, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.105, 0.028, 8, 20]} />
          <meshStandardMaterial color="#D9CFBB" roughness={0.95} />
        </mesh>
        {/* lengan stik menggantung (varian 2: satu hilang) */}
        <Seg a={[-0.11, -0.46, 0]} b={[-0.30, -0.78, 0.05]} r={0.032} c="#D8C6AC" />
        <Sph p={[-0.31, -0.80, 0.05]} r={0.045} c="#D8C6AC" />
        {variant !== 2 && (
          <>
            <Seg a={[0.11, -0.46, 0]} b={[0.29, -0.72, -0.03]} r={0.032} c="#D8C6AC" />
            <Sph p={[0.30, -0.74, -0.03]} r={0.045} c="#D8C6AC" />
          </>
        )}
        {/* kaki dangling, satu menekuk */}
        <Seg a={[-0.07, -0.92, 0]} b={[-0.11, -1.22, 0.04]} r={0.036} c="#D8C6AC" />
        <Sph p={[-0.11, -1.25, 0.09]} r={0.05} sc={[1, 0.55, 1.7]} c="#4A3A30" />
        <Seg a={[0.07, -0.92, 0]} b={[0.16, -1.10, 0.10]} r={0.036} c="#D8C6AC" />
        <Seg a={[0.16, -1.10, 0.10]} b={[0.13, -1.30, 0.02]} r={0.033} c="#D8C6AC" />
        <Sph p={[0.13, -1.33, 0.07]} r={0.05} sc={[1, 0.55, 1.7]} c="#4A3A30" />
      </group>
    </group>
  );
};

/* ---------- pohon boneka ---------- */
const BRANCHES: { end: V3; mid: V3 }[] = [
  { end: [-1.9, 3.55, 0.35], mid: [-1.0, 3.05, 0.15] },
  { end: [1.85, 3.75, -0.25], mid: [0.95, 3.2, -0.1] },
  { end: [-1.35, 4.25, -0.7], mid: [-0.7, 3.7, -0.4] },
  { end: [1.3, 4.45, 0.55], mid: [0.65, 3.85, 0.3] },
  { end: [0.15, 4.9, -0.5], mid: [0.05, 4.1, -0.3] },
  { end: [-2.25, 2.85, -0.45], mid: [-1.25, 2.6, -0.25] },
  { end: [2.3, 3.05, 0.5], mid: [1.3, 2.75, 0.3] },
];
export const DollTree: React.FC<{
  p: V3; s?: number; seed?: number; dolls?: number; dark?: boolean; glint?: boolean; lean?: number;
}> = ({ p, s = 1, seed = 1, dolls = 8, dark, glint, lean = 0 }) => {
  const rnd = lcg(seed * 7919);
  const bark = dark ? "#2C241C" : "#4A3826";
  const leafTint = dark ? "#3A4A36" : "#71855F";
  const spots: { pos: V3; v: number; ds: number; sw: number; ry: number }[] = [];
  for (let i = 0; i < dolls; i++) {
    const br = BRANCHES[i % BRANCHES.length];
    const t = 0.55 + rnd() * 0.45;
    const pos: V3 = [
      br.mid[0] + (br.end[0] - br.mid[0]) * t + (rnd() - 0.5) * 0.25,
      br.mid[1] + (br.end[1] - br.mid[1]) * t - 0.05,
      br.mid[2] + (br.end[2] - br.mid[2]) * t + (rnd() - 0.5) * 0.3,
    ];
    spots.push({ pos, v: Math.floor(rnd() * 5), ds: 0.66 + rnd() * 0.34, sw: (rnd() - 0.5) * 0.30, ry: (rnd() - 0.5) * 1.1 });
  }
  return (
    <group position={p} scale={s} rotation={[0, seed * 0.7, lean]}>
      {/* batang bengkok dua ruas + akar */}
      <mesh position={[0.11, 0.8, 0.025]} rotation={[0, 0, -0.13]} castShadow receiveShadow>
        <cylinderGeometry args={[0.21, 0.32, 1.85, 14]} />
        <PhotoMat name="wood" rx={2.2} ry={2.6} tint={dark ? "#5A4C3E" : "#8A7460"} />
      </mesh>
      <mesh position={[0.085, 2.5, 0]} rotation={[0, 0, 0.17]} castShadow receiveShadow>
        <cylinderGeometry args={[0.115, 0.21, 1.7, 14]} />
        <PhotoMat name="wood" rx={1.8} ry={2.4} tint={dark ? "#544638" : "#826E5A"} />
      </mesh>
      {/* tonjolan buku + lumut di batang */}
      {[[0.30, 0.9, 0.18], [-0.24, 1.55, 0.20], [0.20, 2.3, -0.14]].map((pos, i) => (
        <Sph key={i} p={pos as V3} r={0.085} sc={[1, 0.8, 1]} c={dark ? "#2E3A2A" : "#5E6E46"} rough={1} />
      ))}
      {[0.4, 2.2, 4.0, 5.5].map((a, i) => (
        <Seg key={i} a={[0, 0.25, 0]} b={[Math.cos(a) * 0.75, -0.08, Math.sin(a) * 0.75]} r={0.11} r2={0.05} c={bark} rough={1} />
      ))}
      {BRANCHES.map((br, i) => (
        <React.Fragment key={i}>
          <Seg a={[-0.02, 3.0, -0.02]} b={br.mid} r={0.105} r2={0.07} c={bark} rough={1} />
          <Seg a={br.mid} b={br.end} r={0.07} r2={0.035} c={bark} rough={1} />
        </React.Fragment>
      ))}
      {/* tajuk daun foto CC0, gelap lembap */}
      {[[0, 4.95, -0.2, 1.30], [-1.45, 4.45, 0.2, 0.95], [1.5, 4.6, 0.1, 1.0], [-0.7, 5.4, -0.6, 0.9], [0.95, 5.45, -0.4, 0.86], [0.1, 4.45, 0.75, 0.8],
        [-2.15, 4.05, -0.3, 0.62], [2.2, 4.2, -0.5, 0.66], [-0.15, 5.85, -0.3, 0.72], [1.65, 5.2, 0.55, 0.6], [-1.8, 5.15, 0.4, 0.58],
        [0.55, 4.15, -0.85, 0.62], [-0.85, 4.2, 0.85, 0.55]].map((c, i) => (
        <mesh key={i} position={[c[0], c[1], c[2]]} scale={[1, 0.78, 1]} castShadow receiveShadow>
          <sphereGeometry args={[c[3], 18, 12]} />
          <PhotoMat name="leaves" rx={3.4} ry={2.2} tint={i % 3 === 0 ? leafTint : i % 3 === 1 ? (dark ? "#46543E" : "#7E9268") : (dark ? "#303E2E" : "#647854")} />
        </mesh>
      ))}
      {/* ranting kecil menjulur + daun gantung */}
      {BRANCHES.map((br, i) => (
        <React.Fragment key={i}>
          <Seg a={br.end} b={[br.end[0] * 1.18, br.end[1] + 0.42, br.end[2] * 1.2]} r={0.032} r2={0.014} c={bark} rough={1} />
          <Seg a={br.end} b={[br.end[0] * 1.05, br.end[1] - 0.55, br.end[2] + 0.3]} r={0.024} r2={0.010} c={bark} rough={1} />
        </React.Fragment>
      ))}
      {spots.map((d, i) => (
        <Doll key={i} p={d.pos} s={d.ds} variant={d.v} swing={d.sw} rotY={d.ry}
          dress={DRESSES[(seed + i) % DRESSES.length]} dark={dark} glint={glint && i % 3 === 0} />
      ))}
    </group>
  );
};

/* ---------- kanal: air, lili, alang-alang, riak ---------- */
const waterTex = () => { const t = ctex("pb-water", 512, 512, (g) => {
  g.fillStyle = "#2C4A44"; g.fillRect(0, 0, 512, 512);
  const rnd = lcg(1234);
  for (let i = 0; i < 900; i++) {
    const y = rnd() * 512, x = rnd() * 512, w = 14 + rnd() * 70;
    g.strokeStyle = rnd() > 0.55 ? `rgba(190,216,204,${0.05 + rnd() * 0.16})` : `rgba(10,26,24,${0.10 + rnd() * 0.22})`;
    g.lineWidth = 1 + rnd() * 2.4;
    g.beginPath(); g.moveTo(x, y);
    g.quadraticCurveTo(x + w / 2, y + (rnd() - 0.5) * 7, x + w, y + (rnd() - 0.5) * 4); g.stroke();
  }
  for (let i = 0; i < 130; i++) {
    g.fillStyle = `rgba(96,128,84,${0.08 + rnd() * 0.16})`;
    g.beginPath(); g.ellipse(rnd() * 512, rnd() * 512, 8 + rnd() * 34, 3 + rnd() * 9, 0, 0, Math.PI * 2); g.fill();
  }
  }); t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; t.repeat.set(11, 9); return t; };
export const Water: React.FC<{ p: V3; s: [number, number]; c?: string }> = ({ p, s, c = "#9FB8AE" }) => (
  <mesh position={p} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
    <planeGeometry args={s} />
    <meshStandardMaterial map={waterTex()} color={c} roughness={0.14} metalness={0.30} />
  </mesh>
);
/* kilau pantulan cahaya di air: garis-garis terang memanjang */
export const WaterGlints: React.FC<{ cx: number; cz: number; n?: number; seed?: number; spread?: number; warm?: boolean }> =
  ({ cx, cz, n = 26, seed = 7, spread = 4, warm }) => {
    const rnd = lcg(seed * 977);
    return (
      <group>
        {Array.from({ length: n }, (_, i) => (
          <mesh key={i} position={[cx + (rnd() - 0.5) * spread * 2, 0.018, cz + (rnd() - 0.5) * spread]}
            rotation={[-Math.PI / 2, 0, (rnd() - 0.5) * 0.5]}>
            <planeGeometry args={[0.35 + rnd() * 1.15, 0.035 + rnd() * 0.05]} />
            <meshBasicMaterial color={warm ? "#FFC98A" : "#D8E8DC"} transparent
              opacity={0.10 + rnd() * 0.30} depthWrite={false} />
          </mesh>
        ))}
      </group>
    );
  };
export const LilyPads: React.FC<{ cx: number; cz: number; n?: number; seed?: number; spread?: number; y?: number }> =
  ({ cx, cz, n = 14, seed = 3, spread = 3, y = 0.02 }) => {
    const rnd = lcg(seed * 331);
    return (
      <group>
        {Array.from({ length: n }, (_, i) => {
          const x = cx + (rnd() - 0.5) * spread * 2, z = cz + (rnd() - 0.5) * spread;
          const r = 0.16 + rnd() * 0.24;
          return (
            <React.Fragment key={i}>
              <Cyl p={[x, y, z]} rt={r} rb={r} h={0.025} seg={14} c={i % 3 ? "#3E5C3A" : "#4E6E42"} rough={0.7} />
              {i % 5 === 0 && <Sph p={[x + r * 0.4, y + 0.07, z]} r={0.055} sc={[1, 1.25, 1]} c="#D9A7B8" />}
            </React.Fragment>
          );
        })}
      </group>
    );
  };
export const Reeds: React.FC<{ p: V3; n?: number; seed?: number; h?: number }> = ({ p, n = 16, seed = 5, h = 1.6 }) => {
  const rnd = lcg(seed * 613);
  return (
    <group position={p}>
      {Array.from({ length: n }, (_, i) => {
        const x = (rnd() - 0.5) * 1.5, z = (rnd() - 0.5) * 0.9, hh = h * (0.7 + rnd() * 0.55);
        const bend = (rnd() - 0.5) * 0.55;
        return (
          <React.Fragment key={i}>
            <Seg a={[x, -0.1, z]} b={[x + bend, hh, z]} r={0.022} r2={0.010} c={i % 3 ? "#4A5E3C" : "#5E6E42"} />
            {i % 4 === 0 && <Cyl p={[x + bend, hh - 0.12, z]} rt={0.035} rb={0.04} h={0.3} c="#5A4630" r={[0, 0, -bend * 0.4]} />}
          </React.Fragment>
        );
      })}
    </group>
  );
};
export const Ripples: React.FC<{ p: V3; n?: number; base?: number; opacity?: number }> =
  ({ p, n = 4, base = 0.5, opacity = 0.35 }) => (
    <group position={p}>
      {Array.from({ length: n }, (_, i) => (
        <mesh key={i} position={[0, 0.015 + i * 0.004, i * 0.34]} rotation={[-Math.PI / 2, 0, 0]} scale={[1, 0.62, 1]}>
          <torusGeometry args={[base + i * 0.34, 0.016, 6, 40]} />
          <meshBasicMaterial color="#CFE0D8" transparent opacity={opacity * (1 - i / (n + 1))} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );

/* ---------- tanah pulau + jalur ---------- */
export const IslandGround: React.FC<{ p: V3; rx: number; rz: number; h?: number; tint?: string }> =
  ({ p, rx, rz, h = 0.4, tint = "#77806A" }) => (
    <group position={p}>
      <mesh position={[0, -h / 2, 0]} scale={[rx, 1, rz]} receiveShadow>
        <cylinderGeometry args={[1, 1.08, h, 36]} />
        <PhotoMat name="ground" rx={7} ry={7} tint="#5E5A48" />
      </mesh>
      <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[rx, rz, 1]} receiveShadow>
        <circleGeometry args={[1, 36]} />
        <PhotoMat name="ground" rx={6} ry={6} tint={tint} />
      </mesh>
    </group>
  );

/* ---------- pondok penjaga ---------- */
export const Hut: React.FC<{ p: V3; rotY?: number; s?: number; litWindow?: boolean; plaque?: boolean }> =
  ({ p, rotY = 0, s = 1, litWindow, plaque = true }) => (
    <group position={p} rotation={[0, rotY, 0]} scale={s}>
      <mesh position={[0, 1.05, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.6, 2.1, 2.1]} />
        <PhotoMat name="wood" rx={2.4} ry={1.6} tint="#9A8878" />
      </mesh>
      {/* atap genteng dua lereng */}
      {[-1, 1].map((sd) => (
        <mesh key={sd} position={[0, 2.52, sd * 0.62]} rotation={[sd * 0.62, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.05, 0.09, 1.62]} />
          <PhotoMat name="roof" rx={3} ry={1.4} tint="#8E7A6E" />
        </mesh>
      ))}
      <B p={[0, 2.86, 0]} s={[3.1, 0.12, 0.24]} c="#4A3826" />
      {/* pintu gelap + jendela */}
      <B p={[-0.62, 0.85, 1.06]} s={[0.72, 1.7, 0.06]} c="#2A1F16" />
      <B p={[-0.62, 0.85, 1.10]} s={[0.60, 1.58, 0.03]} c="#3E2E20" />
      <Sph p={[-0.38, 0.85, 1.14]} r={0.035} c="#8A7A5A" metal={0.5} rough={0.4} />
      <B p={[0.68, 1.35, 1.06]} s={[0.78, 0.78, 0.06]} c="#3E2E20" />
      <mesh position={[0.68, 1.35, 1.10]}>
        <planeGeometry args={[0.64, 0.64]} />
        <meshStandardMaterial color={litWindow ? "#FFC978" : "#1C2622"}
          emissive={litWindow ? "#FF9E3D" : "#000000"} emissiveIntensity={litWindow ? 1.6 : 0} roughness={0.3} />
      </mesh>
      <B p={[0.68, 1.35, 1.12]} s={[0.05, 0.64, 0.02]} c="#3E2E20" />
      <B p={[0.68, 1.35, 1.12]} s={[0.64, 0.05, 0.02]} c="#3E2E20" />
      {/* beranda kecil + tiang */}
      <mesh position={[0, 0.09, 1.55]} castShadow receiveShadow>
        <boxGeometry args={[2.7, 0.16, 1.05]} />
        <PhotoMat name="wood" rx={2.6} ry={1} tint="#7E6E5E" />
      </mesh>
      {[-1.2, 1.2].map((x, i) => <Cyl key={i} p={[x, 1.0, 1.95]} rt={0.055} rb={0.065} h={1.9} c="#4A3826" />)}
      <mesh position={[0, 1.98, 1.62]} rotation={[0.28, 0, 0]} castShadow>
        <boxGeometry args={[2.85, 0.07, 1.25]} />
        <PhotoMat name="roof" rx={3} ry={1} tint="#7E6A5E" />
      </mesh>
      {plaque && <GenPlaque p={[1.18, 1.72, 1.09]} s={0.46} />}
      {/* boneka kecil di beranda */}
      <Doll p={[-1.18, 1.95, 1.9]} s={0.42} variant={3} swing={0.12} dress="#B98A8E" />
    </group>
  );

/* ---------- papan nama kayu terbaca ---------- */
const signTex = (l1: string, l2: string) => ctex(`pb-sign-${l1}-${l2}`, 1024, 512, (g) => {
  g.fillStyle = "#4E3A26"; g.fillRect(0, 0, 1024, 512);
  for (let y = 0; y < 512; y += 104) {
    g.fillStyle = y % 208 ? "#573F2A" : "#463320"; g.fillRect(0, y, 1024, 100);
    g.fillStyle = "rgba(0,0,0,0.4)"; g.fillRect(0, y + 98, 1024, 6);
  }
  const rnd = lcg(77);
  for (let i = 0; i < 500; i++) {
    g.fillStyle = `rgba(0,0,0,${0.04 + rnd() * 0.1})`;
    g.fillRect(rnd() * 1024, rnd() * 512, 20 + rnd() * 70, 2.5);
  }
  g.strokeStyle = "#D9C9A3"; g.lineWidth = 10; g.strokeRect(26, 26, 972, 460);
  g.fillStyle = "#EFE3C2"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = "900 118px Georgia, serif";
  g.fillText(l1, 512, l2 ? 168 : 256);
  if (l2) { g.font = "900 118px Georgia, serif"; g.fillText(l2, 512, 348); }
});
export const SignBoard: React.FC<{ p: V3; l1: string; l2?: string; w?: number; rotY?: number; tilt?: number }> =
  ({ p, l1, l2 = "", w = 2.2, rotY = 0, tilt = 0 }) => (
    <group position={p} rotation={[0, rotY, tilt]}>
      {[-0.38, 0.38].map((fx, i) => (
        <Cyl key={i} p={[fx * w, -w * 0.52, -0.06]} rt={0.055} rb={0.07} h={w * 1.05} c="#3E2E20" />
      ))}
      <B p={[0, 0, -0.045]} s={[w + 0.08, w * 0.52, 0.07]} c="#3E2E20" />
      <mesh position={[0, 0, 0.001]}>
        <planeGeometry args={[w, w * 0.5]} />
        <meshStandardMaterial map={signTex(l1, l2)} roughness={0.9} />
      </mesh>
    </group>
  );

/* ---------- penjaga (Don Julián): rig kanon set-C + topi lebar caping, TANPA kumis (Falken 11 Des 22:07) ---------- */
export const Keeper: React.FC<{
  p: V3; rotY?: number; s?: number; face?: "calm" | "sad" | "shock";
  armR?: number; armL?: number; legR?: number; legL?: number; bobY?: number; headRx?: number; headRy?: number;
}> = ({ p, rotY = 0, s = 1, face = "sad", armR = 0, armL = 0, legR = 0, legL = 0, bobY = 0, headRx = 0, headRy = 0 }) => (
  <group position={p} rotation={[0, rotY, 0]} scale={s}>
    <Fig p={[0, 0, 0]} face={face} gear={{ kind: "caping" }} shirt="#8A7F5C" lowerColor="#4E4234"
      body="C" armR={armR} armL={armL} legRfwd={legR} legLfwd={legL} bobY={bobY} headRx={headRx} headRy={headRy} />
  </group>
);

/* ---------- lentera ---------- */
export const Lantern: React.FC<{ p: V3; s?: number; light?: boolean }> = ({ p, s = 1, light = true }) => (
  <group position={p} scale={s}>
    <Seg a={[0, 0.34, 0]} b={[0, 0.16, 0]} r={0.014} c="#2A2622" metal={0.4} rough={0.5} />
    <Cyl p={[0, 0.15, 0]} rt={0.055} rb={0.11} h={0.09} seg={12} c="#33291F" metal={0.45} rough={0.45} />
    <Cyl p={[0, -0.17, 0]} rt={0.11} rb={0.09} h={0.07} seg={12} c="#33291F" metal={0.45} rough={0.45} />
    {[0, 1, 2, 3].map((i) => {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      return <Seg key={i} a={[Math.cos(a) * 0.105, 0.12, Math.sin(a) * 0.105]}
        b={[Math.cos(a) * 0.105, -0.15, Math.sin(a) * 0.105]} r={0.011} c="#2A2622" metal={0.4} rough={0.5} />;
    })}
    <mesh position={[0, -0.01, 0]}>
      <cylinderGeometry args={[0.082, 0.09, 0.24, 14]} />
      <meshStandardMaterial color="#FFD9A0" emissive="#FF9E3D" emissiveIntensity={2.6} roughness={0.4} />
    </mesh>
    <Sph p={[0, -0.03, 0]} r={0.038} sc={[1, 1.5, 1]} c="#FFF3D0" emissive="#FFC978" ei={3.2} />
    <Glow p={[0, 0, 0.05]} s={1.5} opacity={0.75} />
    {light && <pointLight position={[0, 0, 0.1]} intensity={26} distance={13} decay={2} color="#FFB35C" castShadow
      shadow-mapSize={[1024, 1024]} shadow-bias={-0.004} />}
  </group>
);

/* ---------- trajinera Xochimilco ---------- */
const canopyTex = () => ctex("pb-trajinera-canopy", 512, 256, (g) => {
  const cols = ["#A84A42", "#E4D6BC", "#3E6E6A", "#E4D6BC", "#C98A3D", "#E4D6BC"];
  for (let i = 0; i < 8; i++) { g.fillStyle = cols[i % cols.length]; g.fillRect(i * 64, 0, 64, 256);
    g.fillStyle = "rgba(0,0,0,0.28)"; g.fillRect(i * 64, 0, 3, 256);
    g.fillStyle = "rgba(255,255,255,0.20)"; g.fillRect(i * 64 + 5, 0, 2, 256); }
  for (let y = 0; y < 256; y += 4) { g.fillStyle = "rgba(0,0,0,0.05)"; g.fillRect(0, y, 512, 1.5); }
  const rnd = lcg(41);
  for (let i = 0; i < 700; i++) {
    g.fillStyle = `rgba(40,34,24,${0.04 + rnd() * 0.12})`;
    g.fillRect(rnd() * 512, rnd() * 256, 3 + rnd() * 22, 2 + rnd() * 6);
  }
});
const hullTex = () => ctex("pb-hull", 1024, 256, (g) => {
  g.fillStyle = "#2E5E5A"; g.fillRect(0, 0, 1024, 256);
  const rnd = lcg(55);
  for (let y = 0; y < 256; y += 36) {
    g.fillStyle = y % 72 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.10)"; g.fillRect(0, y, 1024, 34);
    g.fillStyle = "rgba(0,0,0,0.45)"; g.fillRect(0, y + 33, 1024, 3);
  }
  for (let i = 0; i < 260; i++) { // cat mengelupas + goresan kayu
    g.fillStyle = rnd() > 0.5 ? `rgba(122,92,62,${0.15 + rnd() * 0.4})` : `rgba(16,34,32,${0.15 + rnd() * 0.35})`;
    g.beginPath(); g.ellipse(rnd() * 1024, rnd() * 256, 3 + rnd() * 26, 2 + rnd() * 8, (rnd() - 0.5) * 0.4, 0, Math.PI * 2); g.fill();
  }
  g.fillStyle = "rgba(20,40,38,0.65)"; g.fillRect(0, 208, 1024, 48); // garis air berlumut
  g.fillStyle = "rgba(96,128,84,0.5)";
  for (let i = 0; i < 90; i++) g.fillRect(rnd() * 1024, 196 + rnd() * 56, 8 + rnd() * 40, 3);
  g.strokeStyle = "#E4D6BC"; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 30); g.lineTo(1024, 30); g.stroke();
  g.fillStyle = "#EFE3C2"; g.textAlign = "center"; g.font = "900 74px Georgia, serif";
  g.fillText("LA AGUSTINA", 512, 128);
  g.font = "700 34px Georgia, serif"; g.fillStyle = "#D9C9A3";
  g.fillText("· XOCHIMILCO ·", 512, 182);
});
export const Trajinera: React.FC<{ p: V3; rotY?: number; s?: number }> = ({ p, rotY = 0, s = 1 }) => (
  <group position={p} rotation={[0, rotY, 0.012]} scale={s}>
    {/* lambung BESAR proporsional: panjang 5,6 — lebar 1,95 */}
    <mesh position={[0, 0.34, 0]} castShadow receiveShadow>
      <boxGeometry args={[1.95, 0.62, 4.7]} />
      <meshStandardMaterial map={hullTex()} roughness={0.72} />
    </mesh>
    <mesh position={[0, 0.70, 0]} castShadow receiveShadow>
      <boxGeometry args={[2.08, 0.13, 4.85]} />
      <PhotoMat name="wood" rx={2} ry={4.4} tint="#A88A70" />
    </mesh>
    {/* dek papan */}
    <mesh position={[0, 0.79, 0]} receiveShadow>
      <boxGeometry args={[1.86, 0.06, 4.6]} />
      <PhotoMat name="wood" rx={1.8} ry={4.2} tint="#B49A7E" />
    </mesh>
    <mesh position={[0, 0.52, -2.78]} rotation={[0.52, Math.PI / 4, 0]} castShadow>
      <coneGeometry args={[0.98, 1.55, 4]} />
      <meshStandardMaterial map={hullTex()} roughness={0.72} flatShading />
    </mesh>
    <mesh position={[0, 0.52, 2.78]} rotation={[-0.52, Math.PI / 4, 0]} castShadow>
      <coneGeometry args={[0.98, 1.55, 4]} />
      <meshStandardMaterial map={hullTex()} roughness={0.72} flatShading />
    </mesh>
    {/* pagar haluan ukiran: tiang kecil + palang + bunga kertas */}
    {[-0.8, -0.4, 0, 0.4, 0.8].map((x, i) => (
      <Cyl key={i} p={[x, 1.06, -2.28]} rt={0.032} rb={0.038} h={0.55} c="#A84A42" />
    ))}
    <Seg a={[-0.86, 1.34, -2.28]} b={[0.86, 1.34, -2.28]} r={0.04} c="#A84A42" />
    {[-0.62, -0.21, 0.21, 0.62].map((x, i) => (
      <Sph key={i} p={[x, 1.42, -2.28]} r={0.075} c={["#C96E7E", "#D9A441", "#B98A8E", "#C96E7E"][i]} rough={0.9} />
    ))}
    {/* bangku panjang dua sisi + meja tengah + botol/gelas */}
    {[-1.55, -0.55, 0.45].map((z, i) => (
      <React.Fragment key={i}>
        <mesh position={[-0.62, 1.02, z]} castShadow><boxGeometry args={[0.52, 0.09, 0.78]} /><PhotoMat name="wood" rx={0.6} ry={0.8} tint="#9A7E62" /></mesh>
        <mesh position={[0.62, 1.02, z]} castShadow><boxGeometry args={[0.52, 0.09, 0.78]} /><PhotoMat name="wood" rx={0.6} ry={0.8} tint="#9A7E62" /></mesh>
        <B p={[-0.62, 0.90, z]} s={[0.44, 0.16, 0.66]} c="#5E4630" />
        <B p={[0.62, 0.90, z]} s={[0.44, 0.16, 0.66]} c="#5E4630" />
      </React.Fragment>
    ))}
    <mesh position={[0, 1.14, -0.55]} castShadow><boxGeometry args={[0.66, 0.07, 2.5]} /><PhotoMat name="wood" rx={0.7} ry={2.4} tint="#A88A68" /></mesh>
    <Cyl p={[0.12, 1.32, -1.25]} rt={0.045} rb={0.055} h={0.30} c="#3E5E46" rough={0.25} />
    <Cyl p={[-0.15, 1.26, -0.25]} rt={0.05} rb={0.04} h={0.16} c="#C9BFA6" rough={0.4} />
    <Cyl p={[0.16, 1.26, 0.25]} rt={0.05} rb={0.04} h={0.16} c="#C9BFA6" rough={0.4} />
    {/* tiang atap TINGGI: puncak 3,42 — kepala tokoh (±2,85) jelas di bawah atap */}
    {[[-0.88, -1.95], [0.88, -1.95], [-0.88, 1.75], [0.88, 1.75], [-0.88, -0.1], [0.88, -0.1]].map(([x, z], i) => (
      <Cyl key={i} p={[x, 2.16, z]} rt={0.045} rb={0.055} h={2.70} c="#4E3A26" />
    ))}
    <mesh position={[0, 3.62, -0.1]} castShadow>
      <boxGeometry args={[1.30, 0.07, 4.35]} />
      <meshStandardMaterial map={canopyTex()} roughness={0.92} />
    </mesh>
    {[-1, 1].map((sd) => (
      <mesh key={sd} position={[sd * 0.94, 3.41, -0.1]} rotation={[0, 0, sd * -0.50]} castShadow>
        <boxGeometry args={[0.92, 0.06, 4.35]} />
        <meshStandardMaterial map={canopyTex()} roughness={0.92} side={THREE.DoubleSide} />
      </mesh>
    ))}
    {/* rumbai tepi atap */}
    {Array.from({ length: 15 }, (_, i) => (
      <Cyl key={i} p={[-1.32, 3.14, -2.05 + i * 0.28]} rt={0.016} rb={0.026} h={0.20} seg={6} c={i % 2 ? "#A84A42" : "#E4D6BC"} />
    ))}
    {Array.from({ length: 15 }, (_, i) => (
      <Cyl key={i} p={[1.32, 3.14, -2.05 + i * 0.28]} rt={0.016} rb={0.026} h={0.20} seg={6} c={i % 2 ? "#3E6E6A" : "#E4D6BC"} />
    ))}
    {/* pot bunga berderet di haluan + buritan */}
    {[-0.62, -0.21, 0.21, 0.62].map((x, i) => (
      <React.Fragment key={i}>
        <Cyl p={[x, 0.95, -2.02]} rt={0.14} rb={0.10} h={0.26} c="#8A5638" />
        <Sph p={[x, 1.20, -2.02]} r={0.17} c="#4E6E42" />
        <Sph p={[x + 0.09, 1.30, -1.96]} r={0.055} c={i % 2 ? "#C96E7E" : "#D9A441"} />
        <Sph p={[x - 0.10, 1.27, -2.09]} r={0.05} c="#C96E7E" />
        <Sph p={[x + 0.02, 1.36, -2.06]} r={0.045} c="#E4D6BC" />
      </React.Fragment>
    ))}
    {/* lentera gantung di bawah atap */}
    <Lantern p={[0, 3.06, -1.55]} s={0.72} light={false} />
    <Lantern p={[0, 3.06, 1.35]} s={0.72} light={false} />
    {/* pengemudi berdiri DI BAWAH atap di buritan, mendorong galah ke samping */}
    <Fig p={[0.58, 0.82, 1.42]} face="calm" gear={{ kind: "cap", color: "#7A4A3A" }}
      shirt="#6E7F72" lowerColor="#3E3A34" body="C" rotY={Math.PI + 0.35} s={0.94}
      armR={-0.95} armL={-0.55} legRfwd={0.30} legLfwd={-0.24} bobY={0.02} />
    <Seg a={[0.78, 2.45, 1.15]} b={[1.55, -0.30, 2.30]} r={0.038} c="#6E5638" />
    {/* penumpang: penjaga duduk tegak di bangku (kepala jauh di bawah atap) */}
    <group position={[-0.62, 0.42, -0.55]}>
      <Keeper p={[0, 0, 0]} rotY={0.30} s={0.94} face="sad" armR={-0.35} armL={-0.35} legR={0.9} legL={0.9} headRx={0.10} />
    </group>
  </group>
);

/* ---------- gagak di dahan ---------- */
export const Crow: React.FC<{ p: V3; rotY?: number }> = ({ p, rotY = 0 }) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <Sph p={[0, 0.13, 0]} r={0.13} sc={[0.85, 0.95, 1.35]} c="#191C22" rough={0.85} />
    <Sph p={[0, 0.27, 0.14]} r={0.085} c="#191C22" rough={0.85} />
    <mesh position={[0, 0.26, 0.27]} rotation={[Math.PI / 2 + 0.25, 0, 0]} castShadow>
      <coneGeometry args={[0.032, 0.14, 8]} />
      <meshStandardMaterial color="#0E1014" roughness={0.6} />
    </mesh>
    <B p={[0, 0.10, -0.24]} s={[0.10, 0.025, 0.30]} r={[0.5, 0, 0]} c="#14171E" />
    <Sph p={[-0.055, 0.29, 0.19]} r={0.014} c="#E8E2D2" emissive="#FFFFFF" ei={0.35} />
    <Sph p={[0.055, 0.29, 0.19]} r={0.014} c="#E8E2D2" emissive="#FFFFFF" ei={0.35} />
  </group>
);

/* ---------- garis pohon latar jauh (dunia tidak kosong) ---------- */
export const FarTreeline: React.FC<{ z: number; seed?: number; dark?: boolean }> = ({ z, seed = 9, dark }) => {
  const rnd = lcg(seed * 101);
  return (
    <group position={[0, 0, z]}>
      {Array.from({ length: 16 }, (_, i) => {
        const x = -22 + i * 2.9 + (rnd() - 0.5) * 1.4;
        const h = 3.4 + rnd() * 2.6;
        return (
          <React.Fragment key={i}>
            <Cyl p={[x, h * 0.32, (rnd() - 0.5) * 2]} rt={0.10} rb={0.17} h={h * 0.65} c={dark ? "#1A2018" : "#3C4438"} />
            <Sph p={[x, h * 0.78, 0]} r={h * 0.34} sc={[1.15, 0.85, 1]} c={dark ? "#1E2A20" : "#46543E"} rough={1} />
            <Sph p={[x + h * 0.22, h * 0.62, 0.3]} r={h * 0.24} c={dark ? "#1A241C" : "#3E4C38"} rough={1} />
          </React.Fragment>
        );
      })}
    </group>
  );
};

/* ============================================================
   LAPISAN DUNIA (revisi Falken 21:36: dunia jangan sempit/
   kosong) — gunung berlapis, awan, barisan ahuejote, chinampa
   tetangga, bingkai dahan depan, rumput & semak pengisi.
   ============================================================ */
export const Mountains: React.FC<{ dark?: boolean }> = ({ dark }) => (
  <group>
    {[[-17, -38, 15, 8.5], [-3, -42, 19, 11], [13, -39, 16, 9], [26, -44, 18, 10]].map(([x, z, w, h], i) => (
      <mesh key={i} position={[x, h / 2 - 0.6, z]} scale={[1, 1, 0.55]}>
        <coneGeometry args={[w / 2, h, 7]} />
        <meshStandardMaterial color={dark ? "#16222E" : i % 2 ? "#47635C" : "#55736A"} roughness={1} flatShading />
      </mesh>
    ))}
    {/* punggung bukit dekat */}
    {[[-14, -30, 20, 4.2], [10, -31, 24, 4.8]].map(([x, z, w, h], i) => (
      <mesh key={i} position={[x, h / 2 - 0.7, z]} scale={[1, 1, 0.5]}>
        <coneGeometry args={[w / 2, h, 8]} />
        <meshStandardMaterial color={dark ? "#12201C" : "#4E6454"} roughness={1} flatShading />
      </mesh>
    ))}
  </group>
);
export const Clouds: React.FC<{ dark?: boolean; seed?: number }> = ({ dark, seed = 3 }) => {
  const rnd = lcg(seed * 271);
  return (
    <group>
      {Array.from({ length: 11 }, (_, i) => {
        const x = -20 + i * 4.1 + (rnd() - 0.5) * 2.4;
        const y = 8.2 + rnd() * 4.6, z = -27 - rnd() * 9;
        const w = 5.5 + rnd() * 6;
        return <FogSheet key={i} p={[x, y, z]} w={w} h={w * 0.30}
          opacity={dark ? 0.20 : 0.48 + rnd() * 0.24} color={dark ? "#3E5A72" : "#E2EAE0"} />;
      })}
    </group>
  );
};
/* pohon ahuejote: batang lurus tinggi, tajuk kolom daun menjuntai */
export const Ahuejote: React.FC<{ p: V3; s?: number; seed?: number; dark?: boolean }> =
  ({ p, s = 1, seed = 1, dark }) => {
    const rnd = lcg(seed * 449);
    const tint = dark ? "#2E4034" : "#5E7A52";
    return (
      <group position={p} scale={s} rotation={[0, seed * 1.3, (rnd() - 0.5) * 0.05]}>
        <mesh position={[0, 2.1, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.16, 0.30, 4.3, 12]} />
          <PhotoMat name="wood" rx={1.6} ry={3.4} tint={dark ? "#4E4234" : "#7E6A56"} />
        </mesh>
        {[4.9, 5.7, 6.45, 7.1].map((y, i) => (
          <mesh key={i} position={[(rnd() - 0.5) * 0.5, y, (rnd() - 0.5) * 0.5]} scale={[1, 1.25, 1]} castShadow>
            <sphereGeometry args={[1.05 - i * 0.17, 16, 12]} />
            <PhotoMat name="leaves" rx={3} ry={2.6} tint={i % 2 ? tint : dark ? "#243428" : "#4E6A46"} />
          </mesh>
        ))}
        {/* juntai daun seperti tirai */}
        {Array.from({ length: 9 }, (_, i) => {
          const a = (i / 9) * Math.PI * 2;
          return <Seg key={i} a={[Math.cos(a) * 0.85, 5.5, Math.sin(a) * 0.85]}
            b={[Math.cos(a) * 1.05, 3.6 + rnd() * 0.7, Math.sin(a) * 1.05]} r={0.045} r2={0.02}
            c={dark ? "#243428" : "#4E6A46"} rough={1} />;
        })}
      </group>
    );
  };
export const AhuejoteRow: React.FC<{ x: number; z0: number; n?: number; dz?: number; seed?: number; dark?: boolean }> =
  ({ x, z0, n = 5, dz = -4.6, seed = 5, dark }) => (
    <group>
      {Array.from({ length: n }, (_, i) => (
        <Ahuejote key={i} p={[x + ((i * 37) % 5 - 2) * 0.35, 0.1, z0 + i * dz]}
          s={0.92 + ((i * 53) % 10) * 0.035} seed={seed + i * 3} dark={dark} />
      ))}
    </group>
  );
/* chinampa tetangga: petak kebun terapung, baris tanaman, gubuk, pagar */
export const Chinampa: React.FC<{ p: V3; rotY?: number; seed?: number; dark?: boolean }> =
  ({ p, rotY = 0, seed = 2, dark }) => {
    const rnd = lcg(seed * 887);
    return (
      <group position={p} rotation={[0, rotY, 0]}>
        <mesh position={[0, 0.16, 0]} receiveShadow>
          <boxGeometry args={[5.6, 0.42, 3.6]} />
          <PhotoMat name="ground" rx={4} ry={2.6} tint={dark ? "#3A4436" : "#66744F"} />
        </mesh>
        {[-1.25, -0.42, 0.42, 1.25].map((z, r) => (
          <React.Fragment key={r}>
            <mesh position={[0, 0.40, z]} receiveShadow>
              <boxGeometry args={[5.2, 0.10, 0.52]} />
              <PhotoMat name="ground" rx={4} ry={0.5} tint={dark ? "#2E382A" : "#4E5C3E"} />
            </mesh>
            {Array.from({ length: 9 }, (_, i) => (
              <Sph key={i} p={[-2.3 + i * 0.58 + (rnd() - 0.5) * 0.16, 0.62 + rnd() * 0.14, z + (rnd() - 0.5) * 0.2]}
                r={0.20 + rnd() * 0.10} sc={[1, 0.85, 1]} c={dark ? "#2A3C2C" : r % 2 ? "#5E7E46" : "#6E8E50"} rough={1} />
            ))}
          </React.Fragment>
        ))}
        {/* bunga marigold di tepi */}
        {Array.from({ length: 12 }, (_, i) => (
          <Sph key={i} p={[-2.6 + i * 0.47, 0.52, 1.72]} r={0.075} c={i % 2 ? "#D98A2E" : "#C96E3D"} rough={0.9} />
        ))}
        <Hut p={[1.9, 0.38, -1.15]} rotY={0.5} s={0.62} plaque={false} litWindow={dark} />
        {[-2.6, -1.3, 0, 1.3, 2.6].map((x, i) => (
          <Cyl key={i} p={[x, 0.62, -1.78]} rt={0.035} rb={0.045} h={0.62} c="#4A3826" />
        ))}
        <Seg a={[-2.7, 0.88, -1.78]} b={[2.7, 0.88, -1.78]} r={0.028} c="#5E4630" />
      </group>
    );
  };
/* semak + rumput pengisi tanah (tidak ada bidang tanah kosong) */
export const GroundFill: React.FC<{ cx: number; cz: number; n?: number; seed?: number; spread?: number; y?: number; dark?: boolean }> =
  ({ cx, cz, n = 22, seed = 4, spread = 4, y = 0.34, dark }) => {
    const rnd = lcg(seed * 659);
    return (
      <group>
        {Array.from({ length: n }, (_, i) => {
          const x = cx + (rnd() - 0.5) * spread * 2, z = cz + (rnd() - 0.5) * spread * 1.15;
          return i % 3 === 0
            ? <Sph key={i} p={[x, y + 0.22, z]} r={0.30 + rnd() * 0.26} sc={[1.15, 0.72, 1]}
                c={dark ? "#243428" : i % 2 ? "#4E6A46" : "#5E7A52"} rough={1} />
            : <Reeds key={i} p={[x, y - 0.04, z]} n={7} seed={seed * 10 + i} h={0.42 + rnd() * 0.3} />;
        })}
        {/* batu + kayu lapuk berserak */}
        {Array.from({ length: 7 }, (_, i) => (
          <Sph key={`r${i}`} p={[cx + (rnd() - 0.5) * spread * 1.8, y + 0.05, cz + (rnd() - 0.5) * spread]}
            r={0.13 + rnd() * 0.17} sc={[1.2, 0.55, 1]} c={dark ? "#3A3E3A" : "#7E7A6C"} rough={1} />
        ))}
      </group>
    );
  };
/* bingkai dahan+daun di sudut atas/depan frame (kedalaman, langit terisi) */
export const ForegroundBranches: React.FC<{ dark?: boolean; dolls?: boolean }> = ({ dark, dolls }) => (
  <group>
    <Seg a={[-4.6, 4.9, 4.6]} b={[-1.2, 4.05, 3.4]} r={0.13} r2={0.06} c={dark ? "#1C1610" : "#3A2C1E"} rough={1} />
    <Seg a={[4.8, 5.1, 4.2]} b={[1.6, 4.25, 3.2]} r={0.12} r2={0.055} c={dark ? "#1C1610" : "#3A2C1E"} rough={1} />
    {[[-3.5, 4.85, 4.2, 1.05], [-2.2, 4.55, 3.7, 0.85], [3.6, 5.0, 3.9, 1.0], [2.4, 4.7, 3.4, 0.8], [-4.4, 4.15, 4.8, 0.8], [4.6, 4.35, 4.5, 0.85]].map((c, i) => (
      <mesh key={i} position={[c[0], c[1], c[2]]} scale={[1, 0.75, 1]}>
        <sphereGeometry args={[c[3], 16, 11]} />
        <PhotoMat name="leaves" rx={3} ry={2} tint={dark ? "#22301F" : "#46543A"} />
      </mesh>
    ))}
    {dolls && (
      <>
        <Doll p={[-1.85, 4.18, 3.55]} s={0.72} variant={1} swing={0.12} rotY={0.4} dark={dark} />
        <Doll p={[2.15, 4.38, 3.35]} s={0.66} variant={0} swing={-0.10} rotY={-0.5} dark={dark} />
      </>
    )}
  </group>
);
/* bintang malam */
export const Stars: React.FC<{ n?: number }> = ({ n = 90 }) => {
  const rnd = lcg(4242);
  return (
    <group>
      {Array.from({ length: n }, (_, i) => (
        <Sph key={i} p={[-24 + rnd() * 48, 7.5 + rnd() * 11, -30 - rnd() * 8]} r={0.045 + rnd() * 0.06}
          c="#E8EEF2" emissive="#DCE8F2" ei={1.6} />
      ))}
    </group>
  );
};

/* ---------- pencahayaan per suasana ---------- */
export const DirLight: React.FC<{ p: V3; c: string; i: number }> = ({ p, c, i }) => (
  <directionalLight position={p} color={c} intensity={i} castShadow
    shadow-mapSize={[2048, 2048]} shadow-camera-left={-13} shadow-camera-right={13}
    shadow-camera-top={13} shadow-camera-bottom={-13} shadow-camera-near={1}
    shadow-camera-far={45} shadow-bias={-0.00045} />
);

/* ============================================================
   FRAME 1 — HOOK: kanal berkabut, trajinera meluncur mendekati
   pulau, pohon boneka samar di kejauhan.
   ============================================================ */
const Frame1: React.FC = () => (
  <>
    <color attach="background" args={["#93A8A0"]} />
    <fogExp2 attach="fog" args={["#9DB3A8", 0.030]} />
    <Sky k="f1" top="#6E8A8C" mid="#9DB3A8" bot="#C2CFC0" />
    <hemisphereLight args={["#B9CCC2", "#33413A", 0.85]} />
    <DirLight p={[-9, 11, 4]} c="#D8E4D2" i={1.5} />
    <Glow p={[-7.5, 7.5, -26]} s={11} opacity={0.5} color="#E8EEDC" />
    <Mountains />
    <Clouds seed={11} />
    <Water p={[0, 0, -9]} s={[80, 56]} />
    <WaterGlints cx={-2} cz={2} n={30} seed={12} spread={5} />
    <WaterGlints cx={3} cz={-6} n={24} seed={13} spread={6} />
    {/* pulau jauh kanan-tengah: gundukan + pohon boneka samar + pondok */}
    <IslandGround p={[3.4, 0.32, -14.5]} rx={7.5} rz={5.2} tint="#66705C" />
    <DollTree p={[1.6, 0.35, -15.5]} s={1.25} seed={11} dolls={9} />
    <DollTree p={[5.6, 0.35, -14.2]} s={1.05} seed={12} dolls={8} />
    <DollTree p={[3.7, 0.35, -17.5]} s={1.45} seed={13} dolls={7} />
    <Hut p={[4.15, 0.35, -13.4]} rotY={-0.30} s={0.95} />
    {/* penjaga kecil berdiri di tepi pulau menghadap perahu */}
    <Keeper p={[0.4, 0.35, -11.6]} rotY={0.25} s={0.95} face="sad" />
    <FarTreeline z={-24} seed={21} />
    <AhuejoteRow x={-7.8} z0={-3} n={5} dz={-4.8} seed={17} />
    <AhuejoteRow x={9.6} z0={-5} n={4} dz={-5.2} seed={23} />
    <Chinampa p={[-8.6, 0, -16.5]} rotY={0.35} seed={8} />
    <Chinampa p={[10.8, 0, -11]} rotY={-0.4} seed={9} />
    {/* tepian kiri kanal */}
    <IslandGround p={[-8.5, 0.25, -10]} rx={5.5} rz={9} tint="#5E6A54" />
    <DollTree p={[-7.6, 0.3, -12]} s={1.15} seed={14} dolls={5} />
    <Reeds p={[-4.6, 0, -6]} n={20} seed={31} h={1.9} />
    <Reeds p={[5.2, 0, -7.5]} n={16} seed={32} h={1.7} />
    {/* trajinera meluncur diagonal ke pulau + jejak riak di belakang */}
    <Trajinera p={[0.35, 0.06, 0.15]} rotY={-0.42} s={0.97} />
    <group position={[-1.42, 0, 3.15]} rotation={[0, -0.50, 0]}>
      <Ripples p={[0, 0, 0]} n={3} base={0.30} opacity={0.30} />
    </group>
    <Ripples p={[-0.2, 0, 0.4]} n={3} base={0.4} opacity={0.3} />
    <LilyPads cx={2.9} cz={1.8} n={22} seed={41} spread={2.4} />
    <LilyPads cx={-3.6} cz={-2.5} n={18} seed={42} spread={2.8} />
    <LilyPads cx={0.6} cz={5.4} n={18} seed={43} spread={3.2} />
    <Reeds p={[-3.1, 0, 3.2]} n={22} seed={35} h={2.0} />
    <Reeds p={[3.6, 0, 0.6]} n={20} seed={36} h={1.9} />
    <GroundFill cx={3.2} cz={-12.6} n={20} seed={18} spread={4.6} y={0.36} />
    <ForegroundBranches dolls />
    {/* tiang dermaga kanan-depan + plakat Gen kecil + tali */}
    <Cyl p={[1.18, 0.75, 5.15]} rt={0.09} rb={0.11} h={2.3} c="#4A3826" r={[0, 0, 0.05]} />
    <GenPlaque p={[1.16, 1.50, 5.27]} s={0.48} r={[0, 0.15, 0.03]} />
    <Seg a={[1.18, 1.92, 5.15]} b={[2.0, 0.15, 6.7]} r={0.02} c="#6E5C42" />
    <Reeds p={[1.72, 0, 6.1]} n={14} seed={33} h={1.5} />
    <Reeds p={[-2.35, 0, 5.6]} n={15} seed={34} h={1.65} />
    {[[-3.4, 8.6, -19], [-1.6, 9.3, -20], [0.4, 8.9, -19.5], [2.6, 9.6, -21]].map((pos, i) => (
      <group key={i} position={pos as V3}>
        <Seg a={[-0.42, 0.14, 0]} b={[0, 0, 0]} r={0.035} c="#232B28" />
        <Seg a={[0, 0, 0]} b={[0.42, 0.20, 0]} r={0.035} c="#232B28" />
      </group>
    ))}
    <FogSheet p={[0.5, 1.5, -8]} w={26} h={4.5} opacity={0.34} />
    <FogSheet p={[-2, 0.9, -3.5]} w={18} h={3} opacity={0.26} />
    <FogSheet p={[2.5, 2.4, -13]} w={22} h={5.5} opacity={0.30} />
  </>
);

/* ============================================================
   FRAME 2 — LEBAR PULAU: pohon-pohon penuh boneka, pondok,
   papan nama, kanal + latar penuh.
   ============================================================ */
const Frame2: React.FC = () => (
  <>
    <color attach="background" args={["#7E948C"]} />
    <fogExp2 attach="fog" args={["#8CA298", 0.020]} />
    <Sky k="f2" top="#546E6E" mid="#8CA298" bot="#B4C2AC" />
    <hemisphereLight args={["#AEC4B6", "#2E3A30", 0.8]} />
    <DirLight p={[-10, 12, 6]} c="#E2E8CE" i={1.65} />
    <Mountains />
    <Clouds seed={22} />
    <Water p={[0, -0.02, 4]} s={[80, 44]} />
    <WaterGlints cx={0} cz={5.5} n={30} seed={24} spread={6} />
    <IslandGround p={[0, 0.38, -4.2]} rx={9.5} rz={6.4} tint="#707A5E" />
    {/* jalur tanah ke pondok */}
    <mesh position={[0.6, 0.40, -2.6]} rotation={[-Math.PI / 2, 0, 0.35]} scale={[1.05, 3.4, 1]} receiveShadow>
      <circleGeometry args={[1, 24]} />
      <PhotoMat name="concrete" rx={2} ry={5} tint="#8A7A62" />
    </mesh>
    <DollTree p={[-4.7, 0.4, -4.6]} s={1.18} seed={21} dolls={10} />
    <DollTree p={[-1.7, 0.4, -6.8]} s={1.32} seed={22} dolls={10} />
    <DollTree p={[1.9, 0.4, -7.4]} s={1.22} seed={23} dolls={9} />
    <DollTree p={[5.4, 0.4, -3.4]} s={1.02} seed={24} dolls={9} />
    <DollTree p={[-6.8, 0.4, -7.6]} s={1.0} seed={25} dolls={7} />
    {/* kawat antar-pohon penuh boneka */}
    <Seg a={[-4.7, 4.35, -4.6]} b={[-1.7, 4.85, -6.8]} r={0.016} c="#2A241E" />
    <Seg a={[-1.7, 4.85, -6.8]} b={[1.9, 4.55, -7.4]} r={0.016} c="#2A241E" />
    <Seg a={[1.9, 4.55, -7.4]} b={[5.4, 3.95, -3.4]} r={0.016} c="#2A241E" />
    {[[-3.7, 4.48, -5.3], [-2.7, 4.66, -6.1], [-0.5, 4.78, -7.0], [0.8, 4.68, -7.2], [3.1, 4.38, -6.0], [4.3, 4.16, -4.7]].map((pos, i) => (
      <Doll key={i} p={pos as V3} s={0.55 + (i % 3) * 0.09} variant={i % 5}
        swing={(i % 2 ? 1 : -1) * 0.13} rotY={(i % 3 - 1) * 0.4} dress={DRESSES[i % DRESSES.length]} />
    ))}
    <Hut p={[3.9, 0.4, -5.6]} rotY={-0.22} s={1.02} />
    {/* penjaga di jalur menengadah ke boneka */}
    <Keeper p={[0.1, 0.4, -2.3]} rotY={0.55} s={0.98} face="sad" headRx={-0.28} armR={-0.55} />
    <Crow p={[-3.1, 4.62, -4.15]} rotY={0.7} />
    <Crow p={[2.9, 4.28, -6.9]} rotY={-0.9} />
    {/* dermaga papan depan + papan nama terbaca */}
    {[0, 1, 2, 3, 4, 5].map((i) => (
      <mesh key={i} position={[-0.55 + (i % 2) * 0.06, 0.30, 3.9 - i * 0.62]} castShadow receiveShadow>
        <boxGeometry args={[1.7, 0.10, 0.56]} />
        <PhotoMat name="wood" rx={1.6} ry={0.6} tint="#8A7A68" />
      </mesh>
    ))}
    {[-1.25, 0.15].map((x, i) => <Cyl key={i} p={[x, -0.1, 3.9]} rt={0.08} rb={0.09} h={0.9} c="#4A3826" />)}
    <SignBoard p={[-1.45, 1.80, 2.9]} l1="ISLA DE LAS" l2="MUÑECAS" w={2.25} rotY={0.22} tilt={-0.02} />
    <Reeds p={[3.4, 0, 3.4]} n={18} seed={51} h={1.8} />
    <Reeds p={[-4.9, 0, 2.2]} n={15} seed={52} h={1.6} />
    <LilyPads cx={3.1} cz={5.2} n={20} seed={53} spread={2.6} />
    <LilyPads cx={-3.9} cz={5.6} n={17} seed={54} spread={2.3} />
    <LilyPads cx={0.2} cz={7.6} n={16} seed={55} spread={3.4} />
    <Reeds p={[1.9, 0, 4.6]} n={18} seed={56} h={1.9} />
    <Reeds p={[-2.9, 0, 4.9]} n={16} seed={57} h={1.75} />
    <FarTreeline z={-19} seed={61} />
    <AhuejoteRow x={-10.5} z0={-2} n={4} dz={-5} seed={27} />
    <AhuejoteRow x={10.8} z0={-3} n={4} dz={-5} seed={29} />
    <Chinampa p={[-9.8, 0, 2.5]} rotY={0.5} seed={12} />
    <Chinampa p={[10.2, 0, 1.5]} rotY={-0.45} seed={13} />
    <GroundFill cx={0} cz={-3.6} n={30} seed={26} spread={6.4} y={0.42} />
    <DollTree p={[7.6, 0.4, -6.4]} s={0.95} seed={26} dolls={8} />
    <DollTree p={[-8.4, 0.4, -3.2]} s={0.9} seed={27} dolls={7} />
    <ForegroundBranches dolls />
    <FogSheet p={[0, 1.6, -11]} w={30} h={5} opacity={0.26} />
    <FogSheet p={[-3, 0.8, 0.5]} w={16} h={2.6} opacity={0.18} />
  </>
);

/* ============================================================
   FRAME 3 — PENJAGA membawa boneka hanyut, melangkah ke pohon.
   ============================================================ */
const Frame3: React.FC = () => (
  <>
    <color attach="background" args={["#8CA298"]} />
    <fogExp2 attach="fog" args={["#93A89A", 0.022]} />
    <Sky k="f3" top="#5E7A74" mid="#93A89A" bot="#C0C4A4" />
    <hemisphereLight args={["#B4C8B2", "#33402E", 0.85]} />
    <DirLight p={[8, 10, 7]} c="#F0DCAE" i={1.8} />
    <Glow p={[8.5, 6.5, -22]} s={10} opacity={0.42} color="#F2E2B8" />
    <Mountains />
    <Clouds seed={33} />
    <WaterGlints cx={-4.6} cz={1.5} n={24} seed={34} spread={3.4} warm />
    <Water p={[-7.5, -0.02, -2]} s={[16, 34]} />
    <IslandGround p={[2.2, 0.30, -2.5]} rx={8.6} rz={7.2} tint="#75805F" />
    {/* jalur batu pijakan penjaga */}
    {[[-1.9, 1.5], [-1.15, 0.75], [-0.35, 0.15], [0.5, -0.45], [1.35, -1.0]].map(([x, z], i) => (
      <Cyl key={i} p={[x, 0.33, z]} rt={0.34} rb={0.38} h={0.09} seg={12} c="#7E7A6C" rough={1} />
    ))}
    {/* penjaga melangkah: kaki berlawanan fase, badan condong, memeluk boneka basah */}
    <Keeper p={[-0.72, 0.38, 0.85]} rotY={1.12} s={1.04} face="sad"
      armR={-1.18} armL={-1.02} legR={0.52} legL={-0.42} bobY={0.045} headRx={0.16} headRy={-0.15} />
    <group position={[-0.27, 2.02, 1.22]} rotation={[0.35, 1.12, 0.18]}>
      <Doll p={[0, 0, 0]} s={0.62} variant={1} dress="#6E7F8E" stringLen={0.06} swing={0.05} />
    </group>
    {/* tetesan air dari gaun boneka basah */}
    {[[-0.19, 1.18, 1.30], [-0.35, 0.92, 1.16], [-0.11, 0.72, 1.38]].map((pos, i) => (
      <Sph key={i} p={pos as V3} r={0.028} sc={[0.8, 1.7, 0.8]} c="#BFD4CC" rough={0.15} metal={0.2} />
    ))}
    <Ripples p={[-2.9, 0.02, 1.9]} n={4} base={0.35} opacity={0.45} />
    {/* pohon tujuan kanan: tali kosong bergoyang menunggu */}
    <DollTree p={[2.75, 0.32, -1.9]} s={1.22} seed={31} dolls={9} lean={-0.02} />
    <Seg a={[1.15, 3.55, -1.15]} b={[1.38, 2.55, -1.05]} r={0.014} c="#2E2620" />
    <mesh position={[1.40, 2.48, -1.04]} rotation={[0, 0, 0.3]}>
      <torusGeometry args={[0.09, 0.016, 6, 18]} />
      <meshStandardMaterial color="#2E2620" roughness={0.9} />
    </mesh>
    <DollTree p={[-0.4, 0.32, -6.6]} s={1.3} seed={32} dolls={8} />
    <DollTree p={[5.6, 0.32, -5.8]} s={1.1} seed={33} dolls={8} />
    <Hut p={[-3.55, 0.32, -5.4]} rotY={0.42} s={0.98} />
    <Reeds p={[-3.3, 0, 0.6]} n={18} seed={71} h={1.85} />
    <Reeds p={[-3.0, 0, -3.4]} n={15} seed={72} h={1.6} />
    <LilyPads cx={-4.3} cz={2.6} n={12} seed={73} spread={1.9} />
    {/* rumput/rumpun di tanah */}
    {[[-2.2, -1.2], [0.9, 1.6], [2.0, 0.4], [-0.6, -2.6], [3.9, -0.6]].map(([x, z], i) => (
      <Reeds key={i} p={[x, 0.30, z]} n={9} seed={80 + i} h={0.55} />
    ))}
    <FarTreeline z={-18} seed={83} />
    <AhuejoteRow x={-8.6} z0={-1} n={4} dz={-4.8} seed={37} />
    <AhuejoteRow x={9.4} z0={-2} n={4} dz={-5} seed={39} />
    <Chinampa p={[-8.8, 0, -8.5]} rotY={0.4} seed={15} />
    <GroundFill cx={3.8} cz={-3.2} n={30} seed={38} spread={5.0} y={0.34} />
    <DollTree p={[7.3, 0.32, -1.6]} s={1.0} seed={34} dolls={8} />
    <LilyPads cx={-3.4} cz={4.4} n={16} seed={74} spread={2.2} />
    <Reeds p={[2.9, 0.3, 2.3]} n={14} seed={75} h={1.1} />
    <ForegroundBranches dolls />
    {/* DETAIL PROPERTI (catatan Falken 11 Des 22:01: elemen/properti
        lebih detail agar realistis) — lapisan detail frame 3:
        batu bertekstur, serasah daun, ranting jatuh, jamur, genangan
        memantul, peti + tong kayu dekat gubuk, lentera tiang di jalur */}
    {[[-2.6, 0.36, 2.6, 0.30], [1.9, 0.35, 1.9, 0.24], [3.4, 0.36, -0.9, 0.38], [-1.7, 0.34, -1.9, 0.22],
      [0.9, 0.34, -3.1, 0.28], [4.6, 0.36, 2.8, 0.34], [-3.1, 0.35, -0.4, 0.26]].map(([x, y, z, r], i) => (
      <mesh key={`rock${i}`} position={[x, y, z]} rotation={[i * 0.7, i * 1.3, i * 0.4]}
        scale={[1, 0.62, 0.85]} castShadow receiveShadow>
        <dodecahedronGeometry args={[r, 0]} />
        <PhotoMat name="concrete" rx={1.6} ry={1.6} tint="#8B8D84" />
      </mesh>
    ))}
    {[[-1.4, 2.9], [1.2, 2.4], [2.8, 0.9], [-2.4, -0.9], [0.4, -2.2], [3.9, -2.4], [-0.9, 0.9]].map(([x, z], i) => (
      <mesh key={`litter${i}`} position={[x, 0.325, z]} rotation={[-Math.PI / 2, 0, i * 0.9]} receiveShadow>
        <circleGeometry args={[0.55 + (i % 3) * 0.14, 18]} />
        <PhotoMat name="leaves" rx={2.4} ry={2.4} tint={i % 2 ? "#6E6248" : "#5C5A3E"} />
      </mesh>
    ))}
    <Seg a={[-2.9, 0.38, 1.7]} b={[-1.6, 0.42, 2.5]} r={0.045} r2={0.028} c="#4A3826" rough={1} />
    <Seg a={[-2.2, 0.42, 2.15]} b={[-1.85, 0.66, 2.75]} r={0.026} r2={0.014} c="#4A3826" rough={1} />
    <Seg a={[2.5, 0.37, -1.8]} b={[3.7, 0.40, -1.1]} r={0.05} r2={0.03} c="#43321F" rough={1} />
    {[[2.15, 1.35], [2.32, 1.22], [-2.05, -1.45], [3.15, 0.35]].map(([x, z], i) => (
      <group key={`mush${i}`} position={[x, 0.32, z]}>
        <Cyl p={[0, 0.07, 0]} rt={0.035} rb={0.05} h={0.14} seg={9} c="#D8CBB2" rough={0.95} />
        <mesh position={[0, 0.16, 0]} castShadow>
          <sphereGeometry args={[0.11, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.52]} />
          <meshStandardMaterial color={i % 2 ? "#8A5A3A" : "#A04A38"} roughness={0.85} />
        </mesh>
      </group>
    ))}
    <mesh position={[1.55, 0.328, 3.15]} rotation={[-Math.PI / 2, 0, 0.4]} receiveShadow>
      <circleGeometry args={[0.72, 24]} />
      <meshStandardMaterial color="#5E7268" roughness={0.08} metalness={0.55} />
    </mesh>
    <group position={[-3.05, 0.32, -3.55]} rotation={[0, 0.5, 0]}>
      <mesh position={[0, 0.31, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.72, 0.62, 0.72]} /><PhotoMat name="wood" rx={1.4} ry={1.2} tint="#8A7258" />
      </mesh>
      <mesh position={[0.16, 0.86, 0.05]} rotation={[0, 0.4, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.54, 0.46, 0.54]} /><PhotoMat name="wood" rx={1.2} ry={1} tint="#7A6248" />
      </mesh>
      <mesh position={[-0.78, 0.42, 0.18]} castShadow receiveShadow>
        <cylinderGeometry args={[0.30, 0.30, 0.84, 16]} /><PhotoMat name="wood" rx={2.2} ry={1.4} tint="#6E5840" />
      </mesh>
      {[-0.24, 0.24].map((dy, i) => (
        <mesh key={i} position={[-0.78, 0.42 + dy, 0.18]}>
          <torusGeometry args={[0.305, 0.018, 6, 24]} />
          <meshStandardMaterial color="#2E2A26" roughness={0.55} metalness={0.5} />
        </mesh>
      ))}
    </group>
    <group position={[2.05, 0.32, 0.55]}>
      <Cyl p={[0, 0.85, 0]} rt={0.045} rb={0.06} h={1.7} seg={10} c="#3E2E20" rough={1} />
      <Seg a={[0, 1.68, 0]} b={[-0.34, 1.74, 0]} r={0.032} c="#3E2E20" rough={1} />
      <Lantern p={[-0.38, 1.42, 0]} s={0.8} light={false} />
    </group>
    <FogSheet p={[0, 1.4, -9]} w={26} h={4.2} opacity={0.24} />
  </>
);

/* ============================================================
   FRAME 4 — CLOSE-UP boneka bermata satu bergoyang, label
   "AGUSTINA" terbaca, boneka lain buram di belakang.
   ============================================================ */
export const tagTex = () => ctex("pb-tag-agustina", 640, 320, (g) => {
  g.fillStyle = "#E4D6B4"; g.fillRect(0, 0, 640, 320);
  const rnd = lcg(19);
  for (let i = 0; i < 260; i++) {
    g.fillStyle = `rgba(110,86,52,${0.05 + rnd() * 0.14})`;
    g.beginPath(); g.ellipse(rnd() * 640, rnd() * 320, 3 + rnd() * 20, 2 + rnd() * 9, rnd() * 3, 0, Math.PI * 2); g.fill();
  }
  g.strokeStyle = "#7A5C36"; g.lineWidth = 9; g.strokeRect(18, 18, 604, 284);
  g.fillStyle = "#3E2C1A"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = "900 104px Georgia, serif";
  g.fillText("AGUSTINA", 320, 138);
  g.font = "700 52px Georgia, serif"; g.fillStyle = "#6E5230";
  g.fillText("boneka pertama", 320, 238);
  g.fillStyle = "#3E2C1A";
  g.beginPath(); g.arc(56, 56, 15, 0, Math.PI * 2); g.fill();
});
const Frame4: React.FC = () => (
  <>
    <color attach="background" args={["#46584F"]} />
    <fogExp2 attach="fog" args={["#54685C", 0.085]} />
    <Sky k="f4" top="#33463E" mid="#54685C" bot="#7E927E" z={-20} />
    <hemisphereLight args={["#9DB8A6", "#22302A", 0.75]} />
    <DirLight p={[-7, 9, 8]} c="#E8E4C4" i={1.9} />
    <pointLight position={[2.6, 2.2, 3.4]} intensity={7} distance={10} decay={2} color="#FFE2B0" />
    {/* batang + tajuk latar buram kabut */}
    <Seg a={[-2.9, -0.5, -3.2]} b={[-2.3, 4.6, -3.6]} r={0.34} r2={0.20} c="#3A2E20" rough={1} />
    <Seg a={[3.1, -0.5, -4.2]} b={[2.5, 4.8, -4.6]} r={0.38} r2={0.22} c="#342A1E" rough={1} />
    {[[-2.2, 4.7, -3.8, 1.9], [0.2, 5.3, -4.6, 2.2], [2.6, 4.8, -4.4, 1.8]].map((c, i) => (
      <mesh key={i} position={[c[0], c[1], c[2]]} scale={[1, 0.8, 1]}>
        <sphereGeometry args={[c[3], 18, 12]} />
        <PhotoMat name="leaves" rx={3} ry={2} tint="#42543E" />
      </mesh>
    ))}
    <IslandGround p={[0, -1.25, -3.6]} rx={8} rz={5} tint="#4E5C46" />
    {/* dahan diagonal tempat boneka utama tergantung */}
    <Seg a={[-3.4, 4.35, -0.35]} b={[3.2, 3.72, -0.85]} r={0.13} r2={0.085} c="#43331F" rough={1} />
    <Seg a={[-1.1, 4.12, -0.52]} b={[-1.9, 4.85, -0.9]} r={0.07} r2={0.04} c="#43331F" rough={1} />
    <Seg a={[1.5, 3.88, -0.72]} b={[2.3, 4.6, -1.1]} r={0.065} r2={0.038} c="#43331F" rough={1} />
    {[[-2.5, 4.62, -0.7, 0.95], [2.15, 4.35, -1.0, 0.9], [-0.2, 4.75, -1.2, 1.05]].map((c, i) => (
      <mesh key={i} position={[c[0], c[1], c[2]]} scale={[1, 0.75, 1]} castShadow>
        <sphereGeometry args={[c[3], 18, 12]} />
        <PhotoMat name="leaves" rx={3} ry={2} tint="#55684A" />
      </mesh>
    ))}
    {/* BONEKA UTAMA bermata satu, bergoyang miring */}
    <Doll p={[-0.62, 4.06, 0]} s={1.62} variant={0} dress="#B98A8E" swing={0.145} rotY={0.10} stringLen={0.34} />
    {/* boneka lain di belakang (kabut = buram) */}
    <Doll p={[1.62, 3.86, -2.1]} s={1.28} variant={1} dress="#7E8FA3" swing={-0.10} rotY={-0.25} />
    <Doll p={[-2.15, 4.18, -2.9]} s={1.15} variant={3} dress="#C9BFA6" swing={0.08} rotY={0.3} />
    <Doll p={[0.45, 4.30, -3.9]} s={1.05} variant={4} dress="#A3905E" swing={-0.16} />
    <Doll p={[2.9, 3.95, -3.4]} s={0.95} variant={2} dress="#8E7A94" swing={0.12} rotY={-0.4} />
    {/* siluet boneka depan kanan (bingkai horor, punggung gelap) */}
    <Doll p={[1.38, 3.20, 1.95]} s={1.28} variant={3} dress="#4A4448" swing={-0.07} rotY={2.85} dark />
    {/* label AGUSTINA tergantung dari gaun boneka utama, terbaca utuh */}
    <Seg a={[0.10, 1.98, 0.30]} b={[0.34, 1.60, 0.42]} r={0.011} c="#3A2E20" />
    <group position={[0.58, 1.32, 0.44]} rotation={[0, -0.06, -0.10]}>
      <B p={[0, 0, -0.025]} s={[0.98, 0.52, 0.04]} c="#6E5230" />
      <mesh position={[0, 0, 0.001]}>
        <planeGeometry args={[0.92, 0.46]} />
        <meshStandardMaterial map={tagTex()} roughness={0.9} />
      </mesh>
    </group>
    <Crow p={[1.95, 4.02, -0.78]} rotY={-0.6} />
    {/* pengisi bawah frame: semak, rumput, boneka kecil di tanah, pagar kawat */}
    <GroundFill cx={0} cz={-2.4} n={26} seed={44} spread={4.6} y={-0.92} dark />
    <Seg a={[-3.6, 0.55, -1.9]} b={[3.6, 0.75, -2.3]} r={0.014} c="#2A241E" />
    {[[-2.5, 0.60, -2.0], [-0.9, 0.65, -2.1], [0.9, 0.69, -2.18], [2.5, 0.73, -2.26]].map((pos, i) => (
      <Doll key={i} p={pos as V3} s={0.52} variant={(i + 1) % 5} swing={(i % 2 ? 1 : -1) * 0.12} dress={DRESSES[(i + 2) % DRESSES.length]} />
    ))}
    <Reeds p={[-2.6, -1.0, 0.4]} n={16} seed={45} h={1.5} />
    <Reeds p={[2.7, -1.0, 0.2]} n={15} seed={46} h={1.4} />
    {[[-3.3, 3.1, -1.6, 0.95], [3.4, 3.3, -1.8, 1.0], [-1.9, 4.9, -2.2, 0.9], [2.0, 5.1, -2.4, 0.95]].map((c, i) => (
      <mesh key={i} position={[c[0], c[1], c[2]]} scale={[1, 0.78, 1]}>
        <sphereGeometry args={[c[3], 16, 11]} />
        <PhotoMat name="leaves" rx={3} ry={2} tint="#3E5038" />
      </mesh>
    ))}
    <FogSheet p={[0, 1.5, -2.6]} w={13} h={3.6} opacity={0.30} color="#A9BFAE" />
    <FogSheet p={[-1.5, 0.55, -0.8]} w={9} h={2.0} opacity={0.20} color="#A9BFAE" />
    <Glow p={[-2.8, 4.4, -6]} s={7} opacity={0.30} color="#DCE8C8" />
  </>
);

/* ============================================================
   FRAME 5 — MALAM LENTERA: penjaga di antara boneka, bayangan
   panjang, mata boneka berkilau.
   ============================================================ */
const Frame5: React.FC = () => (
  <>
    <color attach="background" args={["#0B1620"]} />
    <fogExp2 attach="fog" args={["#101E28", 0.034]} />
    <Sky k="f5" top="#060D16" mid="#101E28" bot="#1C2E30" />
    <hemisphereLight args={["#3E5A72", "#0E1410", 0.55]} />
    {/* cahaya bulan dari belakang-kiri: bayangan panjang ke arah kamera */}
    <DirLight p={[-8, 10, -9]} c="#9FC0E0" i={1.35} />
    {/* bulan + halo */}
    <Sph p={[-4.3, 10.6, -26]} r={1.15} c="#E8EEF2" emissive="#DCE8F2" ei={1.1} />
    <Glow p={[-4.3, 10.6, -25]} s={7.5} opacity={0.55} color="#BFD4E8" />
    <Stars />
    <Mountains dark />
    <Clouds dark seed={55} />
    <WaterGlints cx={4.6} cz={2.5} n={22} seed={58} spread={3.2} warm />
    <Water p={[8.5, -0.04, -5]} s={[17, 16]} c="#0E2026" />
    <IslandGround p={[-0.6, 0.30, -3]} rx={9} rz={7} tint="#3E4A3A" />
    <mesh position={[-0.3, 0.325, 0.6]} rotation={[-Math.PI / 2, 0, 0.18]} scale={[1.0, 3.6, 1]} receiveShadow>
      <circleGeometry args={[1, 24]} />
      <PhotoMat name="concrete" rx={2} ry={5} tint="#5E5648" />
    </mesh>
    <DollTree p={[-3.6, 0.32, -3.2]} s={1.24} seed={41} dolls={10} dark glint />
    <DollTree p={[3.1, 0.32, -4.4]} s={1.14} seed={42} dolls={9} dark glint />
    <DollTree p={[-0.6, 0.32, -7.8]} s={1.36} seed={43} dolls={8} dark glint />
    <Hut p={[3.55, 0.32, -6.6]} rotY={-0.42} s={1.0} litWindow />
    {/* penjaga berhenti di jalur, lentera terangkat ke arah boneka */}
    <Keeper p={[-0.55, 0.34, 0.95]} rotY= {0.42} s={1.05} face="shock"
      armR={-1.08} armL={0.18} legR={0.30} legL={-0.18} headRx={-0.10} headRy={0.30} />
    <Lantern p={[0.06, 1.30, 1.78]} s={1.05} />
    {/* boneka dekat di kanan menatap lentera */}
    <Seg a={[2.5, 3.9, -0.6]} b={[1.55, 3.35, 0.35]} r={0.075} r2={0.045} c="#2C241C" rough={1} />
    <Doll p={[1.62, 3.38, 0.30]} s={0.92} variant={3} dress="#9A8A92" swing={0.10} rotY={-0.35} glint />
    <Doll p={[-2.35, 3.15, 0.15]} s={0.85} variant={0} dress="#6E7F72" swing={-0.13} rotY={0.4} glint />
    <Seg a={[-3.4, 3.7, -0.8]} b={[-2.35, 3.18, 0.12]} r={0.07} r2={0.042} c="#2C241C" rough={1} />
    {/* siluet boneka sangat dekat membingkai kiri-kanan depan */}
    <Doll p={[-1.66, 3.05, 4.55]} s={1.28} variant={1} dress="#3E3A40" swing={0.06} rotY={2.7} dark />
    <Doll p={[1.70, 3.35, 4.85]} s={1.16} variant={4} dress="#443E3A" swing={-0.09} rotY={-2.9} dark />
    <Reeds p={[3.6, 0, 2.6]} n={15} seed={91} h={1.7} />
    <LilyPads cx={4.2} cz={4.6} n={9} seed={92} spread={1.8} />
    {/* kunang-kunang / debu cahaya lentera */}
    {[[-1.6, 1.9, 0.4], [1.2, 2.5, -1.2], [-2.6, 2.8, -2.2], [2.2, 1.6, 0.9], [0.2, 3.1, -3.0]].map((pos, i) => (
      <Glow key={i} p={pos as V3} s={0.32} opacity={0.65} color="#FFD98A" />
    ))}
    <FarTreeline z={-20} seed={95} dark />
    <AhuejoteRow x={-9.2} z0={-2} n={4} dz={-5} seed={57} dark />
    <AhuejoteRow x={10.2} z0={-3} n={4} dz={-5} seed={59} dark />
    <Chinampa p={[10.4, 0, -8]} rotY={-0.4} seed={17} dark />
    <GroundFill cx={-0.4} cz={-2.6} n={28} seed={58} spread={6} y={0.34} dark />
    <LilyPads cx={3.4} cz={5.8} n={14} seed={93} spread={2.4} />
    <Reeds p={[-3.2, 0, 3.4]} n={17} seed={94} h={1.8} />
    <ForegroundBranches dark dolls />
    <FogSheet p={[0, 1.1, -6]} w={26} h={3.8} opacity={0.22} color="#5E7A86" />
    <FogSheet p={[-2, 0.55, 1.8]} w={15} h={2.2} opacity={0.16} color="#5E7A86" />
  </>
);

/* ---------- komposisi contoh frame ---------- */
const FRAMES: Record<number, { el: React.FC; cam: V3; look: V3; fov: number; bg: string; exposure: number }> = {
  1: { el: Frame1, cam: [0.4, 2.30, 9.2], look: [0.1, 2.05, -6], fov: 56, bg: "#93A8A0", exposure: 1.12 },
  2: { el: Frame2, cam: [0, 3.55, 12.2], look: [0, 2.45, -4], fov: 58, bg: "#7E948C", exposure: 1.12 },
  3: { el: Frame3, cam: [0.15, 2.05, 7.6], look: [0.15, 1.95, -1], fov: 54, bg: "#8CA298", exposure: 1.14 },
  4: { el: Frame4, cam: [0, 2.05, 5.6], look: [-0.1, 2.05, 0], fov: 50, bg: "#46584F", exposure: 1.13 },
  5: { el: Frame5, cam: [0, 2.25, 9.0], look: [0, 2.15, -2], fov: 56, bg: "#0B1620", exposure: 1.16 },
};

export const ContohBoneka: React.FC<{ variant: number }> = ({ variant }) => {
  useCurrentFrame();
  const f = FRAMES[variant];
  const El = f.el;
  return (
    <PhotoLoader>
      <Canvas45 camPos={f.cam} fov={f.fov} bg={f.bg} exposure={f.exposure} camFar={90}>
        <RigCam pos={f.cam} look={f.look} fov={f.fov} />
        <El />
      </Canvas45>
      <CineGrade />
    </PhotoLoader>
  );
};
