import React from "react";
import * as THREE from "three";
import { ctex, lcg, type V3 } from "./rig";
import { photoSet } from "./phototex";
import { GEN_PX_W, GEN_PX_H, GEN_RGB_B64 } from "./GenPixels";

// ============================================================
// DUNIA INTERIOR Menggelitik — set persisten satu geografi
// (Qfact: bangun sekali, syuting berkali-kali; latar tidak
// pernah kosong) + sudut lab London untuk B4.
// Tekstur foto CC0 Poly Haven 1K: plaster/wood/concrete/leaves.
// Geografi tetap: dinding belakang z=-3.4, sofa tengah-belakang,
// jendela kiri, rak kanan, plakat Gen kecil di dinding belakang
// kanan-atas (x=1.62,y=3.18) — sopan, tidak mendominasi.
// Jalur tokoh bersih di karpet tengah (z≈-0.2..0.4, x -1.6..1.6).
// ============================================================

type Mat = {
  c?: string; map?: THREE.Texture; rough?: number; metal?: number;
  emissive?: string; ei?: number; flat?: boolean; opacity?: number;
};
const matProps = (m: Mat) => ({
  color: m.c ?? "#FFFFFF", map: m.map, roughness: m.rough ?? 0.9,
  metalness: m.metal ?? 0, emissive: m.emissive ?? "#000000",
  emissiveIntensity: m.ei ?? 1, flatShading: m.flat ?? false,
  transparent: m.opacity !== undefined, opacity: m.opacity ?? 1,
});
export const B: React.FC<{ p: V3; s: V3; r?: V3 } & Mat> = ({ p, s, r, ...m }) => (
  <mesh position={p} rotation={r} castShadow receiveShadow>
    <boxGeometry args={s} />
    <meshStandardMaterial {...matProps(m)} />
  </mesh>
);
export const Cyl: React.FC<{ p: V3; rt: number; rb: number; h: number; seg?: number; r?: V3; open?: boolean } & Mat> =
  ({ p, rt, rb, h, seg = 18, r, open, ...m }) => (
    <mesh position={p} rotation={r} castShadow receiveShadow>
      <cylinderGeometry args={[rt, rb, h, seg, 1, open ?? false]} />
      <meshStandardMaterial {...matProps(m)} />
    </mesh>
  );
export const Sph: React.FC<{ p: V3; r: number; sc?: V3; rot?: V3 } & Mat> = ({ p, r, sc, rot, ...m }) => (
  <mesh position={p} rotation={rot} scale={sc} castShadow receiveShadow>
    <sphereGeometry args={[r, 24, 18]} />
    <meshStandardMaterial {...matProps(m)} />
  </mesh>
);

/* ---------- logo Gen asli (piksel foto-gen-bundar.png, idiom Longyearbyen) ---------- */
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
const genPlaqueTex = () => ctex("mg-gen-plaque", 512, 512, (g) => {
  g.fillStyle = "#5E4630"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 86) {
    g.fillStyle = y % 172 ? "#664E36" : "#553F2C"; g.fillRect(0, y, 512, 82);
    g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(0, y + 80, 512, 6);
  }
  g.strokeStyle = "#3E2C14"; g.lineWidth = 12; g.strokeRect(12, 12, 488, 488);
  g.drawImage(genLogoCanvas(), 76, 76, 360, 360);
});
export const GenPlaque: React.FC<{ p: V3; s?: number }> = ({ p, s = 0.58 }) => (
  <group position={p}>
    <B p={[0, 0, -0.03]} s={[s + 0.07, s + 0.07, 0.05]} c="#4A3520" rough={0.9} />
    <mesh position={[0, 0, 0.001]}>
      <planeGeometry args={[s, s]} />
      <meshStandardMaterial map={genPlaqueTex()} roughness={0.85} />
    </mesh>
  </group>
);

/* ---------- tekstur kanvas dunia ---------- */
export const glowTex = () => ctex("mg-glow", 256, 256, (g) => {
  const gr = g.createRadialGradient(128, 128, 2, 128, 128, 128);
  gr.addColorStop(0, "rgba(255,244,205,1)");
  gr.addColorStop(0.3, "rgba(255,180,90,.45)");
  gr.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
});
export const Glow: React.FC<{ p: V3; s: number; opacity?: number; color?: string }> =
  ({ p, s, opacity = 0.8, color }) => (
    <sprite position={p} scale={[s, s, 1]}>
      <spriteMaterial map={glowTex()} color={color} transparent opacity={opacity} depthWrite={false} blending={THREE.AdditiveBlending} />
    </sprite>
  );

const rugTex = () => ctex("mg-rug", 768, 768, (g) => {
  g.fillStyle = "#8E3B2F"; g.fillRect(0, 0, 768, 768);
  const rings: [number, string][] = [[360, "#A84A38"], [318, "#E8D9B8"], [292, "#7A4A6E"], [238, "#C97B4A"], [196, "#E8D9B8"], [150, "#8E3B2F"]];
  for (const [r, c] of rings) {
    g.fillStyle = c; g.beginPath(); g.arc(384, 384, r, 0, Math.PI * 2); g.fill();
  }
  g.fillStyle = "#E8D9B8";
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    g.save(); g.translate(384 + Math.cos(a) * 265, 384 + Math.sin(a) * 265); g.rotate(a);
    g.fillRect(-7, -7, 14, 14); g.restore();
  }
  const rnd = lcg(9);
  g.fillStyle = "rgba(0,0,0,0.10)";
  for (let i = 0; i < 2600; i++) g.fillRect(rnd() * 768, rnd() * 768, 2, 2);
});
const fabricTex = (key: string, base: string, weave: string) => {
  const t = ctex(key, 256, 256, (g) => {
    g.fillStyle = base; g.fillRect(0, 0, 256, 256);
    g.fillStyle = weave;
    for (let y = 0; y < 256; y += 4) g.fillRect(0, y, 256, 1.6);
    for (let x = 0; x < 256; x += 4) g.fillRect(x, 0, 1.6, 256);
    const rnd = lcg(31);
    g.fillStyle = "rgba(255,255,255,0.05)";
    for (let i = 0; i < 500; i++) g.fillRect(rnd() * 256, rnd() * 256, 2, 2);
  });
  t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 2);
  return t;
};
const windowViewTex = () => ctex("mg-window-view", 640, 760, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 760);
  gr.addColorStop(0, "#7FB2E5"); gr.addColorStop(0.55, "#BCD8F2"); gr.addColorStop(1, "#F6D9A8");
  g.fillStyle = gr; g.fillRect(0, 0, 640, 760);
  const sun = g.createRadialGradient(470, 150, 8, 470, 150, 150);
  sun.addColorStop(0, "rgba(255,246,200,1)"); sun.addColorStop(1, "rgba(255,246,200,0)");
  g.fillStyle = sun; g.fillRect(300, 0, 340, 320);
  g.fillStyle = "#FFF6C8"; g.beginPath(); g.arc(470, 150, 44, 0, Math.PI * 2); g.fill();
  g.fillStyle = "rgba(255,255,255,0.85)";
  for (const [x, y, r] of [[150, 140, 52], [215, 128, 40], [380, 240, 44], [90, 280, 36]] as const) {
    g.beginPath(); g.ellipse(x, y, r * 1.7, r * 0.62, 0, 0, Math.PI * 2); g.fill();
  }
  // deret rumah + pohon di luar (latar tidak kosong)
  const houses: [number, number, number, string][] = [
    [-20, 470, 190, "#C96F4A"], [150, 500, 170, "#E0A458"], [305, 460, 200, "#B85C48"], [490, 505, 180, "#D98E5F"],
  ];
  for (const [x, y, w, c] of houses) {
    g.fillStyle = c; g.fillRect(x, y, w, 760 - y);
    g.fillStyle = "#6E3B2A";
    g.beginPath(); g.moveTo(x - 14, y); g.lineTo(x + w / 2, y - 86); g.lineTo(x + w + 14, y); g.closePath(); g.fill();
    g.fillStyle = "#FFF3C8";
    for (let r = 0; r < 2; r++) for (let col = 0; col < 3; col++)
      g.fillRect(x + 22 + col * (w / 3), y + 36 + r * 92, 34, 46);
  }
  g.fillStyle = "#4A7A3E";
  for (const [x, y, r] of [[70, 470, 78], [580, 450, 88], [330, 420, 60]] as const) {
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    g.fillRect(x - 9, y + r * 0.6, 18, 130);
  }
});
const artTex = (key: string, kind: number) => ctex(key, 384, 480, (g) => {
  g.fillStyle = "#F4EFE2"; g.fillRect(0, 0, 384, 480);
  if (kind === 0) { // gunung + matahari
    g.fillStyle = "#F2A541"; g.beginPath(); g.arc(268, 128, 56, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#3E6E8E";
    g.beginPath(); g.moveTo(0, 480); g.lineTo(150, 190); g.lineTo(300, 480); g.closePath(); g.fill();
    g.fillStyle = "#2A4E68";
    g.beginPath(); g.moveTo(130, 480); g.lineTo(290, 250); g.lineTo(384, 480); g.closePath(); g.fill();
    g.fillStyle = "#FFFFFF";
    g.beginPath(); g.moveTo(118, 252); g.lineTo(150, 190); g.lineTo(182, 252); g.lineTo(160, 238); g.lineTo(140, 256); g.closePath(); g.fill();
  } else { // gelombang
    const cols = ["#2A7A9E", "#3E9EBE", "#7AC4DC", "#BCDFF0"];
    cols.forEach((c, i) => {
      g.fillStyle = c; g.beginPath(); g.moveTo(0, 150 + i * 82);
      for (let x = 0; x <= 384; x += 8) g.lineTo(x, 150 + i * 82 + Math.sin(x / 46 + i) * 26);
      g.lineTo(384, 480); g.lineTo(0, 480); g.closePath(); g.fill();
    });
    g.fillStyle = "#F2A541"; g.beginPath(); g.arc(92, 92, 42, 0, Math.PI * 2); g.fill();
  }
});
const clockTex = () => ctex("mg-clock", 384, 384, (g) => {
  g.fillStyle = "#FFFDF4"; g.beginPath(); g.arc(192, 192, 186, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "#4A3520"; g.lineWidth = 14; g.beginPath(); g.arc(192, 192, 178, 0, Math.PI * 2); g.stroke();
  g.fillStyle = "#26304A"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = "900 52px Arial";
  for (let i = 1; i <= 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    g.fillText(`${i}`, 192 + Math.cos(a) * 138, 192 + Math.sin(a) * 138);
  }
});
const whiteboardTex = () => ctex("mg-whiteboard", 1024, 640, (g) => {
  g.fillStyle = "#F7FAFC"; g.fillRect(0, 0, 1024, 640);
  g.strokeStyle = "#B9C6D4"; g.lineWidth = 8; g.strokeRect(10, 10, 1004, 620);
  g.fillStyle = "#1D3A5F"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = "900 92px Arial"; g.fillText("LAB LONDON", 512, 86);
  g.font = "700 44px Arial"; g.fillStyle = "#3E6E8E";
  g.fillText("uji gelitik: prediksi otak", 512, 168);
  // sketsa otak + jalur bercabang + robot (diagram progresif ala Mind Sebentar)
  g.strokeStyle = "#D96A8A"; g.lineWidth = 10;
  g.beginPath(); g.ellipse(300, 360, 130, 96, 0, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.ellipse(212, 428, 58, 42, -0.4, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = "#F2A541"; g.lineWidth = 9; g.lineCap = "round";
  g.beginPath(); g.moveTo(360, 430); g.quadraticCurveTo(520, 500, 660, 452); g.stroke();
  g.strokeStyle = "#3E9EBE";
  g.beginPath(); g.moveTo(300, 452); g.quadraticCurveTo(250, 470, 224, 448); g.stroke();
  g.fillStyle = "#26304A"; g.font = "900 40px Arial";
  g.fillText("OTAK", 300, 360); g.fillText("SEREBELUM", 212, 530);
  g.fillText("TANGAN", 690, 520);
  // robot lengan sketsa
  g.strokeStyle = "#5A6E84"; g.lineWidth = 16;
  g.beginPath(); g.moveTo(860, 540); g.lineTo(860, 400); g.lineTo(740, 330); g.stroke();
  g.fillStyle = "#5A6E84";
  g.beginPath(); g.arc(860, 400, 22, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(740, 330, 18, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "#E8B4C8"; g.lineWidth = 7;
  for (let i = -2; i <= 2; i++) {
    g.beginPath(); g.moveTo(740, 330); g.lineTo(700 + i * 12, 392); g.stroke();
  }
  g.fillStyle = "#26304A"; g.fillText("ROBOT", 862, 586);
});
const posterTex = () => ctex("mg-poster", 448, 600, (g) => {
  g.fillStyle = "#1D2A4A"; g.fillRect(0, 0, 448, 600);
  g.strokeStyle = "#F2A541"; g.lineWidth = 7; g.strokeRect(16, 16, 416, 568);
  g.fillStyle = "#FFD9E2"; g.beginPath(); g.ellipse(224, 228, 138, 104, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "#D96A8A"; g.lineWidth = 6;
  for (let i = 0; i < 5; i++) {
    g.beginPath(); g.arc(170 + i * 28, 200 + (i % 2) * 44, 30, 0.2, Math.PI * 1.5); g.stroke();
  }
  g.fillStyle = "#9ED8F2"; g.beginPath(); g.ellipse(140, 322, 62, 44, -0.4, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "#2A7A9E"; g.lineWidth = 5;
  for (let i = -2; i <= 2; i++) {
    g.beginPath(); g.moveTo(96, 322 + i * 15); g.quadraticCurveTo(140, 306 + i * 15, 184, 322 + i * 15); g.stroke();
  }
  g.fillStyle = "#FFF3D8"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = "900 56px Arial"; g.fillText("SEREBELUM", 224, 452);
  g.font = "700 34px Arial"; g.fillStyle = "#BCD8F2";
  g.fillText("otak kecil · penebak", 224, 512);
});
const monitorTex = () => ctex("mg-monitor", 640, 420, (g) => {
  g.fillStyle = "#0C1626"; g.fillRect(0, 0, 640, 420);
  g.strokeStyle = "rgba(120,200,255,0.25)"; g.lineWidth = 2;
  for (let x = 0; x <= 640; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 420); g.stroke(); }
  for (let y = 0; y <= 420; y += 60) { g.beginPath(); g.moveTo(0, y); g.lineTo(640, y); g.stroke(); }
  g.strokeStyle = "#FFD24A"; g.lineWidth = 7; g.lineJoin = "round";
  g.beginPath();
  for (let x = 0; x <= 640; x += 8) {
    const y = 210 + Math.sin(x / 34) * 26 * (x > 300 && x < 470 ? 3.4 : 1);
    x === 0 ? g.moveTo(x, y) : g.lineTo(x, y);
  }
  g.stroke();
  g.fillStyle = "#9ED8F2"; g.font = "900 40px Arial"; g.textAlign = "left";
  g.fillText("SINYAL SENTUH", 28, 56);
});

/* ---------- potongan dunia bersama ---------- */
const BOOK_COLS = ["#C0392B", "#2A7A9E", "#E0A458", "#4A7A3E", "#7A4A6E", "#D96A8A", "#3E6E8E", "#C97B4A"];
const Books: React.FC<{ p: V3; n: number; seed: number }> = ({ p, n, seed }) => {
  const rnd = lcg(seed);
  let x = p[0];
  return (
    <group>
      {Array.from({ length: n }).map((_, i) => {
        const w = 0.055 + rnd() * 0.035, h = 0.30 + rnd() * 0.13;
        const bx = x + w / 2; x += w + 0.012;
        return <B key={i} p={[bx, p[1] + h / 2, p[2]]} s={[w, h, 0.24]} c={BOOK_COLS[i % BOOK_COLS.length]} rough={0.85} />;
      })}
    </group>
  );
};
const Plant: React.FC<{ p: V3; s?: number; f: number }> = ({ p, s = 1, f }) => {
  const leaves = photoSet("leaves", 2, 2);
  const sway = Math.sin(f * 0.02) * 0.02;
  return (
    <group position={p} scale={s}>
      <Cyl p={[0, 0.26, 0]} rt={0.30} rb={0.22} h={0.52} c="#B85C48" rough={0.9} />
      <Cyl p={[0, 0.54, 0]} rt={0.32} rb={0.32} h={0.08} c="#9E4A38" rough={0.9} />
      <Cyl p={[0, 0.85, 0]} rt={0.035} rb={0.05} h={0.62} c="#5A4632" rough={1} />
      <group rotation={[sway, 0, sway * 1.4]}>
        {([[0, 1.42, 0, 0.52], [-0.34, 1.18, 0.10, 0.38], [0.34, 1.22, -0.08, 0.40], [0.05, 1.72, -0.12, 0.36]] as const).map(
          ([x, y, z, r], i) => (
            <mesh key={i} position={[x, y, z]} castShadow>
              <sphereGeometry args={[r, 18, 14]} />
              <meshStandardMaterial map={leaves.diff} normalMap={leaves.nor} roughnessMap={leaves.rough}
                color="#9FC48A" roughness={0.95} flatShading />
            </mesh>
          ))}
      </group>
    </group>
  );
};
const Clock: React.FC<{ p: V3; f: number }> = ({ p, f }) => (
  <group position={p}>
    <Cyl p={[0, 0, -0.03]} rt={0.34} rb={0.34} h={0.06} r={[Math.PI / 2, 0, 0]} c="#4A3520" rough={0.8} />
    <mesh position={[0, 0, 0.005]}>
      <circleGeometry args={[0.325, 32]} />
      <meshStandardMaterial map={clockTex()} roughness={0.7} />
    </mesh>
    {/* jarum bergerak hidup (Mind Sebentar: alat ukur hidup) */}
    <group position={[0, 0, 0.02]} rotation={[0, 0, -f * 0.0105]}>
      <B p={[0, 0.11, 0]} s={[0.028, 0.24, 0.01]} c="#26304A" />
    </group>
    <group position={[0, 0, 0.025]} rotation={[0, 0, -2.1 - f * 0.0009]}>
      <B p={[0, 0.075, 0]} s={[0.04, 0.17, 0.01]} c="#26304A" />
    </group>
    <Sph p={[0, 0, 0.03]} r={0.028} c="#C62F2F" />
  </group>
);
const Dust: React.FC<{ f: number }> = ({ f }) => (
  <group>
    {Array.from({ length: 26 }).map((_, i) => {
      const x = Math.sin(i * 12.9898) * 3.1 + Math.sin(f * 0.008 + i) * 0.22;
      const y = 0.7 + ((i * 37) % 30) / 10 + Math.sin(f * 0.011 + i * 2) * 0.10;
      const z = -2.8 + ((i * 53) % 34) / 10;
      return <Glow key={i} p={[x, y, z]} s={0.055} opacity={0.30} />;
    })}
  </group>
);

/* ---------- RUANG KELUARGA ---------- */
export const HomeWorld: React.FC<{ f: number }> = ({ f }) => {
  const plaster = photoSet("plaster", 3.2, 1.8);
  const plasterSide = photoSet("plaster", 2.6, 1.8);
  const woodFloor = photoSet("wood", 4.5, 3.6);
  const wood = photoSet("wood", 1, 1);
  const sofaTex = fabricTex("mg-sofa", "#2E7A7E", "rgba(0,0,0,0.13)");
  const cushionTex = fabricTex("mg-cushion", "#3E8E92", "rgba(0,0,0,0.11)");
  const curtainTex = fabricTex("mg-curtain", "#C97B4A", "rgba(0,0,0,0.16)");
  const flicker = 0.92 + Math.sin(f * 0.35) * 0.03 + Math.sin(f * 1.7) * 0.02;
  const catBreath = 1 + Math.sin(f * 0.045) * 0.025;
  return (
    <group>
      <ambientLight intensity={0.55} color="#FFE8CC" />
      <hemisphereLight args={["#FFF1DC", "#5A4632", 0.55]} />
      <directionalLight position={[-4.5, 5.2, 2.5]} intensity={1.55} color="#FFE3B8" castShadow
        shadow-mapSize={[1024, 1024]} shadow-camera-left={-6} shadow-camera-right={6}
        shadow-camera-top={7} shadow-camera-bottom={-2} shadow-bias={-0.0004} />
      <pointLight position={[-3.05, 2.05, -2.35]} intensity={14 * flicker} distance={8} color="#FFB060" />
      <pointLight position={[0, 3.85, -0.6]} intensity={10} distance={9} color="#FFD9A0" />

      {/* lantai kayu + karpet */}
      <mesh position={[0, -0.02, 0.4]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[11, 9]} />
        <meshStandardMaterial map={woodFloor.diff} normalMap={woodFloor.nor} roughnessMap={woodFloor.rough}
          color="#C89A6E" roughness={0.82} />
      </mesh>
      <mesh position={[0, 0.012, -0.35]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[2.05, 40]} />
        <meshStandardMaterial map={rugTex()} roughness={1} />
      </mesh>

      {/* dinding plaster bertekstur + lis + panel */}
      <mesh position={[0, 2.3, -3.45]} receiveShadow>
        <planeGeometry args={[11, 4.6]} />
        <meshStandardMaterial map={plaster.diff} normalMap={plaster.nor} roughnessMap={plaster.rough}
          color="#F2DFC2" roughness={0.96} />
      </mesh>
      {([-1, 1] as const).map((sd) => (
        <mesh key={sd} position={[sd * 4.7, 2.3, 0.4]} rotation={[0, -sd * Math.PI / 2, 0]} receiveShadow>
          <planeGeometry args={[9, 4.6]} />
          <meshStandardMaterial map={plasterSide.diff} normalMap={plasterSide.nor} roughnessMap={plasterSide.rough}
            color={sd < 0 ? "#EBD3AE" : "#E4CDA6"} roughness={0.96} />
        </mesh>
      ))}
      <B p={[0, 0.09, -3.40]} s={[11, 0.18, 0.06]} c="#8A6A48" map={wood.diff} rough={0.9} />
      <B p={[0, 3.92, -3.40]} s={[11, 0.10, 0.06]} c="#D9BE92" rough={0.9} />
      {[-3.4, -0.2, 3.0].map((x) => (
        <B key={x} p={[x, 1.95, -3.42]} s={[0.07, 3.9, 0.04]} c="#E2C99E" rough={0.9} />
      ))}
      {/* plafon + balok */}
      <mesh position={[0, 4.62, 0.4]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[11, 9]} />
        <meshStandardMaterial color="#EFE3CC" roughness={1} />
      </mesh>
      {[-2.6, -0.6, 1.4].map((z) => (
        <B key={z} p={[0, 4.48, z]} s={[11, 0.20, 0.24]} c="#7A5A3A" map={wood.diff} rough={0.95} />
      ))}
      {/* lampu gantung */}
      <Cyl p={[0, 4.28, -0.6]} rt={0.016} rb={0.016} h={0.42} c="#2A2D36" />
      <Cyl p={[0, 4.02, -0.6]} rt={0.13} rb={0.34} h={0.30} open c="#C96F4A" rough={0.6} />
      <Sph p={[0, 3.92, -0.6]} r={0.085} c="#FFE2A0" emissive="#FFB060" ei={2.6} rough={0.3} />
      <Glow p={[0, 3.92, -0.6]} s={1.5} opacity={0.5} />

      {/* jendela kiri + pemandangan + tirai bergoyang halus */}
      <group position={[-2.35, 2.55, -3.38]}>
        <mesh position={[0, 0, -0.02]}>
          <planeGeometry args={[1.95, 2.3]} />
          <meshBasicMaterial map={windowViewTex()} toneMapped={false} />
        </mesh>
        <B p={[0, 1.19, 0.03]} s={[2.13, 0.11, 0.09]} c="#7A5A3A" map={wood.diff} />
        <B p={[0, -1.19, 0.05]} s={[2.25, 0.10, 0.16]} c="#7A5A3A" map={wood.diff} />
        {([-1, 1] as const).map((sd) => (
          <B key={sd} p={[sd * 1.02, 0, 0.03]} s={[0.11, 2.42, 0.09]} c="#7A5A3A" map={wood.diff} />
        ))}
        <B p={[0, 0, 0.02]} s={[0.06, 2.3, 0.05]} c="#7A5A3A" />
        <B p={[0, 0.12, 0.02]} s={[1.95, 0.06, 0.05]} c="#7A5A3A" />
        <Cyl p={[0, 1.34, 0.16]} rt={0.028} rb={0.028} h={2.7} r={[0, 0, Math.PI / 2]} c="#8A6A48" metal={0.4} rough={0.45} />
        {([-1, 1] as const).map((sd) => (
          <group key={sd} position={[sd * 1.22, 1.30, 0.16]} rotation={[0, 0, sd * (0.03 + Math.sin(f * 0.018 + sd) * 0.018)]}>
            <mesh position={[0, -1.22, 0]} castShadow>
              <boxGeometry args={[0.42, 2.48, 0.07]} />
              <meshStandardMaterial map={curtainTex} roughness={1} />
            </mesh>
            {[-0.13, 0, 0.13].map((dx) => (
              <B key={dx} p={[dx, -1.22, 0.045]} s={[0.07, 2.48, 0.03]} c="#B56A3E" rough={1} />
            ))}
          </group>
        ))}
        {/* pot kecil di ambang jendela */}
        <Cyl p={[-0.62, -1.06, 0.12]} rt={0.11} rb={0.085} h={0.18} c="#2E7A7E" rough={0.8} />
        <Sph p={[-0.62, -0.86, 0.12]} r={0.15} c="#5E9E4E" flat rough={1} />
      </group>

      {/* sofa tengah-belakang + bantal + kucing tidur bernapas */}
      <group position={[0.15, 0, -2.35]}>
        <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.35, 0.52, 1.05]} />
          <meshStandardMaterial map={sofaTex} roughness={0.98} />
        </mesh>
        <mesh position={[0, 0.98, -0.42]} castShadow receiveShadow>
          <boxGeometry args={[3.35, 0.95, 0.30]} />
          <meshStandardMaterial map={sofaTex} roughness={0.98} />
        </mesh>
        {([-1, 1] as const).map((sd) => (
          <mesh key={sd} position={[sd * 1.62, 0.72, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.34, 0.78, 1.08]} />
            <meshStandardMaterial map={sofaTex} roughness={0.98} />
          </mesh>
        ))}
        {[-1.02, 0, 1.02].map((x) => (
          <mesh key={x} position={[x, 0.72, 0.10]} castShadow receiveShadow>
            <boxGeometry args={[0.94, 0.20, 0.78]} />
            <meshStandardMaterial map={cushionTex} roughness={0.98} />
          </mesh>
        ))}
        {([[-1.15, "#E0A458", 0.16], [-0.55, "#C0392B", -0.10], [1.18, "#E8D9B8", -0.14]] as const).map(([x, c, rz], i) => (
          <mesh key={i} position={[x, 0.98, -0.18]} rotation={[-0.18, 0, rz]} castShadow>
            <boxGeometry args={[0.46, 0.46, 0.15]} />
            <meshStandardMaterial color={c} roughness={1} />
          </mesh>
        ))}
        {([-1.5, 1.5] as const).map((x) => ([-0.42, 0.42] as const).map((z) => (
          <Cyl key={`${x}${z}`} p={[x, 0.08, z]} rt={0.035} rb={0.045} h={0.17} c="#4A3520" />
        )))}
        {/* kucing melingkar tidur di sofa kanan */}
        <group position={[0.72, 0.86, 0.12]} scale={[1, catBreath, 1]}>
          <Sph p={[0, 0, 0]} r={0.21} sc={[1.25, 0.55, 1]} c="#D98E5F" rough={1} />
          <Sph p={[0.20, 0.03, 0.10]} r={0.115} c="#E0A468" rough={1} />
          {([-1, 1] as const).map((sd) => (
            <mesh key={sd} position={[0.20 + sd * 0.07, 0.14, 0.08]} rotation={[0, 0, sd * 0.25]} castShadow>
              <coneGeometry args={[0.045, 0.10, 8]} />
              <meshStandardMaterial color="#D98E5F" roughness={1} />
            </mesh>
          ))}
          <mesh position={[-0.24, 0.02, 0.16]} rotation={[Math.PI / 2, 0, 0.7 + Math.sin(f * 0.03) * 0.12]}>
            <torusGeometry args={[0.17, 0.035, 8, 18, Math.PI * 1.2]} />
            <meshStandardMaterial color="#C97B4A" roughness={1} />
          </mesh>
        </group>
      </group>

      {/* meja kopi kiri (di luar jalur tokoh) + mug + buku */}
      <group position={[-2.05, 0, -0.75]} rotation={[0, 0.12, 0]}>
        <B p={[0, 0.46, 0]} s={[1.15, 0.07, 0.62]} c="#8A6A48" map={wood.diff} rough={0.85} />
        {([-0.5, 0.5] as const).map((x) => ([-0.24, 0.24] as const).map((z) => (
          <Cyl key={`${x}${z}`} p={[x, 0.22, z]} rt={0.03} rb={0.035} h={0.44} c="#5E4630" />
        )))}
        <Cyl p={[-0.32, 0.56, 0.05]} rt={0.065} rb={0.055} h={0.13} c="#C0392B" rough={0.5} />
        <mesh position={[-0.245, 0.56, 0.05]} rotation={[0, 0, Math.PI / 2]}>
          <torusGeometry args={[0.045, 0.013, 8, 16, Math.PI]} />
          <meshStandardMaterial color="#C0392B" roughness={0.5} />
        </mesh>
        <B p={[0.24, 0.525, -0.04]} s={[0.42, 0.05, 0.30]} r={[0, 0.3, 0]} c="#2A7A9E" rough={0.85} />
        <B p={[0.24, 0.565, -0.04]} s={[0.38, 0.035, 0.27]} r={[0, 0.18, 0]} c="#F4EFE2" rough={0.9} />
      </group>

      {/* lampu lantai kiri */}
      <group position={[-3.25, 0, -2.45]}>
        <Cyl p={[0, 0.04, 0]} rt={0.24} rb={0.28} h={0.08} c="#3A3E48" metal={0.5} rough={0.5} />
        <Cyl p={[0, 0.95, 0]} rt={0.028} rb={0.028} h={1.85} c="#3A3E48" metal={0.5} rough={0.5} />
        <Cyl p={[0, 2.02, 0]} rt={0.24} rb={0.34} h={0.44} open c="#F2D8A8" emissive="#FFB060" ei={0.85 * flicker} rough={0.9} />
        <Glow p={[0, 2.02, 0.1]} s={1.7} opacity={0.55 * flicker} />
      </group>

      {/* rak buku kanan-belakang */}
      <group position={[3.15, 0, -3.05]}>
        <B p={[0, 1.35, -0.16]} s={[1.35, 2.7, 0.06]} c="#6E4E30" map={wood.diff} rough={0.92} />
        {([-0.64, 0.64] as const).map((x) => (
          <B key={x} p={[x, 1.35, 0]} s={[0.07, 2.7, 0.38]} c="#7A5A3A" map={wood.diff} rough={0.92} />
        ))}
        {[0.06, 0.72, 1.38, 2.04, 2.68].map((y) => (
          <B key={y} p={[0, y, 0]} s={[1.35, 0.06, 0.38]} c="#7A5A3A" map={wood.diff} rough={0.92} />
        ))}
        <Books p={[-0.58, 0.09, 0]} n={9} seed={11} />
        <Books p={[-0.58, 0.75, 0]} n={7} seed={23} />
        <Books p={[-0.10, 1.41, 0]} n={6} seed={37} />
        <Cyl p={[-0.38, 1.58, 0]} rt={0.11} rb={0.14} h={0.34} c="#2E7A7E" rough={0.55} />
        <Books p={[-0.58, 2.07, 0]} n={8} seed={41} />
        <Plant p={[0.28, 2.71, 0]} s={0.42} f={f} />
      </group>

      {/* tanaman besar kanan + bantal lantai */}
      <Plant p={[3.55, 0, -1.55]} s={1.05} f={f} />
      <mesh position={[-3.15, 0.14, -0.55]} rotation={[0.1, 0.4, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.62, 0.26, 0.62]} />
        <meshStandardMaterial color="#7A4A6E" roughness={1} />
      </mesh>

      {/* dinding: lukisan, jam, plakat Gen kecil */}
      {([[-0.55, 3.05, 0], [0.35, 3.12, 1]] as const).map(([x, y, kind]) => (
        <group key={kind} position={[x, y, -3.40]}>
          <B p={[0, 0, -0.02]} s={[0.72, 0.90, 0.05]} c="#4A3520" rough={0.85} />
          <mesh position={[0, 0, 0.008]}>
            <planeGeometry args={[0.62, 0.80]} />
            <meshStandardMaterial map={artTex(`mg-art-${kind}`, kind)} roughness={0.85} />
          </mesh>
        </group>
      ))}
      <Clock p={[-3.95, 3.25, -3.38]} f={f} />
      <GenPlaque p={[1.72, 3.18, -3.40]} s={0.56} />
      <Dust f={f} />
    </group>
  );
};

/* ---------- SUDUT LAB LONDON (B4 S28–S31) ---------- */
export const LabWorld: React.FC<{ f: number }> = ({ f }) => {
  const plaster = photoSet("plaster", 3.2, 1.8);
  const plasterSide = photoSet("plaster", 2.6, 1.8);
  const concrete = photoSet("concrete", 4.2, 3.4);
  const wood = photoSet("wood", 1, 1);
  return (
    <group>
      <ambientLight intensity={0.85} color="#EAF2FF" />
      <hemisphereLight args={["#EAF2FF", "#4A5568", 0.85]} />
      <directionalLight position={[3.5, 5.4, 3]} intensity={1.35} color="#EAF2FF" castShadow
        shadow-mapSize={[1024, 1024]} shadow-camera-left={-6} shadow-camera-right={6}
        shadow-camera-top={7} shadow-camera-bottom={-2} shadow-bias={-0.0004} />
      <pointLight position={[0, 3.9, -0.4]} intensity={12} distance={10} color="#DCEEFF" />
      <pointLight position={[2.2, 2.2, -1.6]} intensity={8} distance={7} color="#FFE2B0" />

      <mesh position={[0, -0.02, 0.4]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[11, 9]} />
        <meshStandardMaterial map={concrete.diff} normalMap={concrete.nor} roughnessMap={concrete.rough}
          color="#B9C2CC" roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.012, -0.3]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[1.9, 40]} />
        <meshStandardMaterial color="#2A4E68" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.02, -0.3]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.78, 1.9, 40]} />
        <meshBasicMaterial color="#FFD24A" transparent opacity={0.75} />
      </mesh>

      <mesh position={[0, 2.3, -3.45]} receiveShadow>
        <planeGeometry args={[11, 4.6]} />
        <meshStandardMaterial map={plaster.diff} normalMap={plaster.nor} roughnessMap={plaster.rough}
          color="#DCE6EE" roughness={0.96} />
      </mesh>
      {([-1, 1] as const).map((sd) => (
        <mesh key={sd} position={[sd * 4.7, 2.3, 0.4]} rotation={[0, -sd * Math.PI / 2, 0]} receiveShadow>
          <planeGeometry args={[9, 4.6]} />
          <meshStandardMaterial map={plasterSide.diff} normalMap={plasterSide.nor} roughnessMap={plasterSide.rough}
            color="#CFDEEA" roughness={0.96} />
        </mesh>
      ))}
      <B p={[0, 0.09, -3.40]} s={[11, 0.18, 0.06]} c="#5A6E84" rough={0.8} />
      <B p={[0, 1.02, -3.42]} s={[11, 0.07, 0.04]} c="#9ED8F2" rough={0.8} />
      <mesh position={[0, 4.62, 0.4]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[11, 9]} />
        <meshStandardMaterial color="#E8EEF4" roughness={1} />
      </mesh>
      {/* panel lampu plafon */}
      {[-1.8, 1.8].map((x) => (
        <group key={x} position={[x, 4.52, -0.6]}>
          <B p={[0, 0.04, 0]} s={[1.9, 0.08, 0.7]} c="#8A97A8" metal={0.4} rough={0.5} />
          <B p={[0, -0.02, 0]} s={[1.78, 0.04, 0.58]} c="#FFFFFF" emissive="#EAF6FF" ei={2.2} rough={0.4} />
          <Glow p={[0, -0.18, 0]} s={2.2} opacity={0.28} color="#CFEAFF" />
        </group>
      ))}

      {/* papan tulis LAB LONDON + poster serebelum + jam + plakat Gen */}
      <group position={[-0.80, 2.72, -3.38]}>
        <B p={[0, 0, -0.03]} s={[2.36, 1.66, 0.06]} c="#8A97A8" metal={0.4} rough={0.5} />
        <mesh position={[0, 0, 0.005]}>
          <planeGeometry args={[2.26, 1.54]} />
          <meshStandardMaterial map={whiteboardTex()} roughness={0.55} />
        </mesh>
        <B p={[0, -0.95, 0.08]} s={[2.36, 0.05, 0.16]} c="#8A97A8" metal={0.4} rough={0.5} />
        {["#C62F2F", "#26304A", "#2A7A9E"].map((c, i) => (
          <Cyl key={c} p={[-0.8 + i * 0.3, -0.98, 0.10]} rt={0.022} rb={0.022} h={0.17} r={[0, 0, Math.PI / 2]} c={c} rough={0.6} />
        ))}
      </group>
      <group position={[1.52, 2.84, -3.40]}>
        <B p={[0, 0, -0.02]} s={[0.92, 1.24, 0.05]} c="#26304A" rough={0.85} />
        <mesh position={[0, 0, 0.008]}>
          <planeGeometry args={[0.85, 1.15]} />
          <meshStandardMaterial map={posterTex()} roughness={0.85} />
        </mesh>
      </group>
      <Clock p={[3.95, 3.35, -3.38]} f={f} />
      <GenPlaque p={[0.72, 3.68, -3.40]} s={0.46} />

      {/* meja lab belakang-kanan: monitor gelombang, botol, mikroskop sederhana */}
      <group position={[2.15, 0, -2.55]}>
        <B p={[0, 0.98, 0]} s={[2.9, 0.09, 0.95]} c="#E8EEF4" rough={0.45} />
        <B p={[0, 0.50, -0.30]} s={[2.7, 0.88, 0.30]} c="#7A8CA0" rough={0.7} />
        {([-1.25, 1.25] as const).map((x) => (
          <B key={x} p={[x, 0.47, 0.32]} s={[0.09, 0.94, 0.09]} c="#5A6E84" metal={0.5} rough={0.5} />
        ))}
        {/* monitor */}
        <group position={[-0.95, 1.02, -0.18]} rotation={[0, 0.22, 0]}>
          <B p={[0, 0.06, 0]} s={[0.42, 0.05, 0.30]} c="#232833" rough={0.5} />
          <B p={[0, 0.28, -0.06]} s={[0.09, 0.42, 0.06]} c="#232833" rough={0.5} />
          <B p={[0, 0.62, 0]} s={[1.02, 0.66, 0.05]} c="#14161C" rough={0.4} />
          <mesh position={[0, 0.62, 0.028]}>
            <planeGeometry args={[0.94, 0.58]} />
            <meshBasicMaterial map={monitorTex()} toneMapped={false} />
          </mesh>
        </group>
        {/* botol reagen warna */}
        {([["#3E9EBE", 0.25], ["#D96A8A", 0.48], ["#7AC47A", 0.71], ["#F2A541", 0.94]] as const).map(([c, x], i) => (
          <group key={c} position={[x, 1.03, -0.24]}>
            <Cyl p={[0, 0.16, 0]} rt={0.075} rb={0.085} h={0.32} c={c} opacity={0.82} rough={0.25} />
            <Cyl p={[0, 0.38, 0]} rt={0.035} rb={0.05} h={0.13} c={c} opacity={0.82} rough={0.25} />
            <Cyl p={[0, 0.46, 0]} rt={0.04} rb={0.04} h={0.045} c="#26304A" rough={0.6} />
            {i === 1 && <Glow p={[0, 0.2, 0.12]} s={0.5} opacity={0.35} color="#FFB8D0" />}
          </group>
        ))}
        {/* mikroskop */}
        <group position={[1.18, 1.03, 0.08]} rotation={[0, -0.4, 0]}>
          <B p={[0, 0.03, 0]} s={[0.34, 0.06, 0.26]} c="#232833" rough={0.45} />
          <Cyl p={[-0.08, 0.30, 0]} rt={0.035} rb={0.035} h={0.52} c="#3A4454" metal={0.6} rough={0.4} />
          <Cyl p={[0.02, 0.52, 0]} rt={0.045} rb={0.055} h={0.42} r={[0, 0, 0.5]} c="#232833" metal={0.5} rough={0.4} />
          <B p={[0.10, 0.20, 0]} s={[0.30, 0.035, 0.24]} c="#3A4454" metal={0.5} rough={0.45} />
        </group>
      </group>

      {/* meja pedestal robot penggelitik */}
      <group position={[1.05, 0, -1.75]}>
        <B p={[0, 0.99, 0]} s={[1.15, 0.08, 0.95]} c="#E8EEF4" rough={0.45} />
        <B p={[0, 0.48, 0]} s={[0.95, 0.92, 0.75]} c="#7A8CA0" rough={0.7} />
        <B p={[0, 0.62, 0.39]} s={[0.70, 0.34, 0.03]} c="#26304A" rough={0.6} />
        <Sph p={[-0.22, 0.62, 0.42]} r={0.035} c="#3E9E4E" emissive="#2A7A3E" ei={2} rough={0.4} />
        <Sph p={[0.02, 0.62, 0.42]} r={0.035} c="#F2A541" emissive="#B56A1E" ei={2} rough={0.4} />
      </group>

      {/* rak botol kiri + bangku + tanaman kecil */}
      <group position={[-3.55, 0, -2.9]}>
        {([0.55, 1.25, 1.95] as const).map((y) => (
          <B key={y} p={[0, y, 0]} s={[1.5, 0.06, 0.42]} c="#7A5A3A" map={wood.diff} rough={0.9} />
        ))}
        {([-0.7, 0.7] as const).map((x) => (
          <B key={x} p={[x, 1.05, 0]} s={[0.07, 2.15, 0.42]} c="#6E4E30" map={wood.diff} rough={0.9} />
        ))}
        {([0.58, 1.28, 1.98] as const).map((y, r) =>
          [-0.48, -0.16, 0.16, 0.48].map((x, i) => (
            <Cyl key={`${r}${i}`} p={[x, y + 0.17, 0]} rt={0.07} rb={0.08} h={0.30}
              c={BOOK_COLS[(r * 4 + i) % BOOK_COLS.length]} opacity={0.85} rough={0.3} />
          )))}
      </group>
      <group position={[-2.5, 0, -1.35]}>
        <Cyl p={[0, 0.68, 0]} rt={0.34} rb={0.34} h={0.09} c="#C0392B" rough={0.7} />
        <Cyl p={[0, 0.34, 0]} rt={0.04} rb={0.04} h={0.62} c="#8A97A8" metal={0.6} rough={0.4} />
        <Cyl p={[0, 0.04, 0]} rt={0.30} rb={0.34} h={0.07} c="#5A6E84" metal={0.5} rough={0.5} />
      </group>
      <Plant p={[3.85, 0, -1.5]} s={0.85} f={f} />
      <Dust f={f} />
    </group>
  );
};
