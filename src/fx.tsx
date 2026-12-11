import React, { useMemo } from "react";
import * as THREE from "three";
import { ctex, clamp01, lerp, type V3 } from "./rig";
import { B, Cyl, Sph, Glow } from "./world";

// ============================================================
// ANIMASI PENDUKUNG DALAM DUNIA (aturan paten visual: proses
// terlihat langkah demi langkah di dalam adegan, bukan panel
// melayang). Kode warna konsisten sepanjang film:
//   kuning  = sinyal sentuh / gelombang geli
//   oranye  = salinan perintah ke otot tangan
//   biru    = salinan perintah ke serebelum / tebakan
//   merah muda = otak, biru muda bergaris = serebelum
// ============================================================

/* ---------- label teks dalam dunia (sprite terbaca) ---------- */
/* label satu/dua baris: teks panjang dipecah "\n" agar font tetap
   besar dan sprite muat utuh di bingkai potret (margin aman) */
const labelTex = (text: string, bg: string, fg: string) => {
  const lines = text.split("\n");
  const H = lines.length > 1 ? 400 : 256;
  return ctex(`mg-label-${text}-${bg}`, 1024, H, (g) => {
    g.clearRect(0, 0, 1024, H);
    g.fillStyle = bg;
    (g as any).roundRect(10, 24, 1004, H - 48, 52); g.fill();
    g.strokeStyle = "rgba(20,16,8,0.55)"; g.lineWidth = 8;
    (g as any).roundRect(10, 24, 1004, H - 48, 52); g.stroke();
    g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle";
    let fs = lines.length > 1 ? 118 : 104;
    g.font = `900 ${fs}px Arial, sans-serif`;
    const w = Math.max(...lines.map((l) => g.measureText(l).width));
    if (w > 920) { fs = Math.floor(fs * 920 / w); g.font = `900 ${fs}px Arial, sans-serif`; }
    lines.forEach((ln, i) =>
      g.fillText(ln, 512, H / 2 + (i - (lines.length - 1) / 2) * (fs + 22)));
  });
};

export const LabelTag: React.FC<{
  text: string; p: V3; w?: number; bg?: string; fg?: string; pop?: number;
}> = ({ text, p, w = 1.7, bg = "#FFF3D8", fg = "#26304A", pop = 1 }) => {
  const s = Math.max(0.001, pop) * (pop < 1 ? 0.7 + 0.3 * pop : 1);
  const hRatio = text.includes("\n") ? 400 / 1024 : 1 / 4;
  return (
    <sprite position={p} scale={[w * s, w * hRatio * s, 1]}>
      <spriteMaterial map={labelTex(text, bg, fg)} transparent toneMapped={false} depthWrite={false} />
    </sprite>
  );
};

/* ---------- balon pikiran singkat ---------- */
const bubbleTex = (lines: string[]) =>
  ctex(`mg-bubble-${lines.join("|")}`, 720, 440, (g) => {
    g.clearRect(0, 0, 720, 440);
    g.fillStyle = "#FFFFFF"; g.strokeStyle = "#26304A"; g.lineWidth = 8;
    const cloud: [number, number, number][] = [
      [360, 168, 132], [228, 186, 94], [492, 186, 94], [288, 112, 86], [432, 112, 86],
    ];
    for (const [x, y, r] of cloud) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
    g.beginPath(); g.ellipse(360, 176, 244, 122, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    for (const [x, y, r] of [[238, 332, 28], [188, 378, 17]] as const) {
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); g.stroke();
    }
    g.fillStyle = "#1D2A4A"; g.textAlign = "center"; g.textBaseline = "middle";
    const fs = lines.some((l) => l.length > 12) ? 62 : 80;
    g.font = `900 ${fs}px Arial, sans-serif`;
    lines.forEach((ln, i) =>
      g.fillText(ln, 360, 176 + (i - (lines.length - 1) / 2) * (fs + 14)));
  });

export const ThoughtBubble: React.FC<{ lines: string[]; p: V3; pop?: number; w?: number }> =
  ({ lines, p, pop = 1, w = 1.55 }) => {
    const s = Math.max(0.001, pop);
    return (
      <sprite position={p} scale={[w * s, (w * 440 / 720) * s, 1]}>
        <spriteMaterial map={bubbleTex(lines)} transparent toneMapped={false} depthWrite={false} />
      </sprite>
    );
  };

/* ---------- cap stempel "ULAH SENDIRI" ---------- */
const stampTex = (text: string) =>
  ctex(`mg-stamp-${text}`, 1024, 320, (g) => {
    g.clearRect(0, 0, 1024, 320);
    g.translate(512, 160); g.rotate(-0.06);
    g.strokeStyle = "#C62F2F"; g.lineWidth = 16;
    (g as any).roundRect(-470, -118, 940, 236, 36); g.stroke();
    g.lineWidth = 5; (g as any).roundRect(-438, -88, 876, 176, 26); g.stroke();
    g.fillStyle = "#C62F2F"; g.textAlign = "center"; g.textBaseline = "middle";
    let fs = 128; g.font = `900 ${fs}px Arial, sans-serif`;
    const w = g.measureText(text).width;
    if (w > 830) { fs = Math.floor(fs * 830 / w); g.font = `900 ${fs}px Arial, sans-serif`; }
    g.fillText(text, 0, 6);
  });
export const Stamp: React.FC<{ text: string; p: V3; pop: number; w?: number }> =
  ({ text, p, pop, w = 1.9 }) => {
    if (pop <= 0) return null;
    const s = pop < 0.25 ? 1.7 - 0.7 * (pop / 0.25) : 1; // menghentak masuk
    return (
      <sprite position={p} scale={[w * s, (w * 320 / 1024) * s, 1]}>
        <spriteMaterial map={stampTex(text)} transparent toneMapped={false} depthWrite={false}
          opacity={Math.min(1, pop * 3)} />
      </sprite>
    );
  };

/* ---------- otak x-ray + serebelum bergaris ---------- */
const brainTex = () => ctex("mg-brain", 512, 384, (g) => {
  g.fillStyle = "#F2A8BC"; g.fillRect(0, 0, 512, 384);
  g.strokeStyle = "rgba(190,80,110,0.75)"; g.lineWidth = 7; g.lineCap = "round";
  const rnd = (() => { let s = 7; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })();
  for (let i = 0; i < 34; i++) {
    const x = rnd() * 512, y = rnd() * 384, r = 22 + rnd() * 42;
    g.beginPath(); g.arc(x, y, r, rnd() * 3, rnd() * 3 + 2.4); g.stroke();
  }
});
const cerebellumTex = () => ctex("mg-cerebellum", 384, 256, (g) => {
  g.fillStyle = "#9ED8F2"; g.fillRect(0, 0, 384, 256);
  g.strokeStyle = "rgba(42,122,158,0.85)"; g.lineWidth = 6;
  for (let y = 14; y < 256; y += 22) {
    g.beginPath();
    for (let x = 0; x <= 384; x += 10) g.lineTo(x, y + Math.sin(x / 30) * 5);
    g.stroke();
  }
});

/** Otak tembus pandang di atas kepala tokoh (posisi = asal tokoh).
 *  highlight: "brain" | "cerebellum" | "dim" */
export const BrainCap: React.FC<{
  p: V3; f: number; highlight?: "brain" | "cerebellum" | "dim"; scale?: number;
}> = ({ p, f, highlight = "brain", scale = 1 }) => {
  const pulse = 1 + Math.sin(f * 0.14) * 0.022;
  const brainEI = highlight === "brain" ? 0.55 : highlight === "dim" ? 0.05 : 0.22;
  const cereEI = highlight === "cerebellum" ? 0.9 : highlight === "dim" ? 0.05 : 0.3;
  return (
    <group position={p} scale={scale}>
      {/* otak besar: ellipsoid merah muda x-ray menaungi kepala */}
      <mesh position={[0, 1.99, -0.03]} scale={[1.06 * pulse, 0.82 * pulse, 0.98]} castShadow>
        <sphereGeometry args={[0.34, 28, 22]} />
        <meshStandardMaterial map={brainTex()} color="#FFC4D2" transparent opacity={0.92}
          emissive="#E86A92" emissiveIntensity={brainEI} roughness={0.55} />
      </mesh>
      <mesh position={[0, 1.99, -0.03]} scale={[1.10, 0.86, 1.02]}>
        <sphereGeometry args={[0.34, 28, 22]} />
        <meshBasicMaterial color="#B84A6E" transparent opacity={0.20} side={THREE.BackSide} depthWrite={false} />
      </mesh>
      {/* belahan otak */}
      <B p={[0, 2.13, -0.03]} s={[0.022, 0.20, 0.52]} c="#D96A8A" opacity={0.65} rough={0.6} />
      {/* serebelum: bola kecil bergaris di belakang-bawah kiri, terbaca kamera */}
      <mesh position={[-0.31, 1.70, -0.10]} scale={[1.15 * pulse, 0.82, 0.95]} castShadow>
        <sphereGeometry args={[0.155, 24, 18]} />
        <meshStandardMaterial map={cerebellumTex()} color="#CFEFFC"
          emissive="#3E9EBE" emissiveIntensity={cereEI} roughness={0.55} />
      </mesh>
      {highlight === "cerebellum" && <Glow p={[-0.31, 1.70, 0.08]} s={0.95} opacity={0.55} color="#9ED8F2" />}
      {highlight === "brain" && <Glow p={[0, 2.05, 0.22]} s={1.25} opacity={0.42} color="#FFB8D0" />}
    </group>
  );
};

/* ---------- jalur cahaya perintah (tabung + denyut berjalan) ---------- */
export const LightPath: React.FC<{
  pts: V3[]; color: string; f: number; opacity?: number; radius?: number; speed?: number;
}> = ({ pts, color, f, opacity = 1, radius = 0.026, speed = 0.012 }) => {
  const key = pts.flat().map((v) => v.toFixed(2)).join(",");
  const curve = useMemo(
    () => new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key]
  );
  const geo = useMemo(() => new THREE.TubeGeometry(curve, 36, radius, 8, false), [curve, radius]);
  if (opacity <= 0.01) return null;
  return (
    <group>
      <mesh geometry={geo}>
        <meshBasicMaterial color={color} transparent opacity={0.38 * opacity} depthWrite={false} />
      </mesh>
      {[0, 0.33, 0.66].map((off, i) => {
        const u = ((f * speed + off) % 1 + 1) % 1;
        const pt = curve.getPoint(u);
        const s = 0.040 + Math.sin(u * Math.PI) * 0.026;
        return (
          <group key={i} position={[pt.x, pt.y, pt.z]}>
            <mesh>
              <sphereGeometry args={[s, 14, 10]} />
              <meshBasicMaterial color={color} transparent opacity={0.95 * opacity} toneMapped={false} depthWrite={false} />
            </mesh>
            <Glow p={[0, 0, 0.02]} s={s * 5.2} opacity={0.65 * opacity} color={color} />
          </group>
        );
      })}
    </group>
  );
};

/* ---------- gelombang sinyal sentuh (cincin mengembang) ---------- */
export const WaveRings: React.FC<{
  p: V3; f: number; strength?: number; color?: string; shrink?: number;
}> = ({ p, f, strength = 1, color = "#FFD24A", shrink = 0 }) => {
  if (strength <= 0.01) return null;
  const base = lerp(1, 0.22, clamp01(shrink));
  return (
    <group position={p}>
      {[0, 0.33, 0.66].map((off, i) => {
        const u = ((f * 0.016 + off) % 1 + 1) % 1;
        const r = (0.14 + u * 0.85 * strength) * base;
        return (
          <mesh key={i} scale={[r, r, 1]}>
            <ringGeometry args={[0.86, 1, 40]} />
            <meshBasicMaterial color={color} transparent
              opacity={(1 - u) * 0.85 * Math.min(1, strength)} toneMapped={false}
              depthWrite={false} side={THREE.DoubleSide} />
          </mesh>
        );
      })}
      <Glow p={[0, 0, 0.03]} s={0.75 * strength * base} opacity={0.6} color={color} />
    </group>
  );
};

/* ---------- bayangan/ghost sentuhan tebakan (datang duluan) ---------- */
export const GhostTouch: React.FC<{ p: V3; f: number; opacity?: number; check?: boolean }> =
  ({ p, f, opacity = 0.85, check = false }) => {
    const bob = Math.sin(f * 0.16) * 0.02;
    return (
      <group position={[p[0], p[1] + bob, p[2]]}>
        {/* tangan bayangan biru tembus pandang */}
        <mesh scale={[1, 1.18, 0.62]}>
          <sphereGeometry args={[0.105, 18, 14]} />
          <meshBasicMaterial color="#7AC4F2" transparent opacity={0.42 * opacity} depthWrite={false} />
        </mesh>
        {[-0.055, -0.018, 0.018, 0.055].map((dx, i) => (
          <Cyl key={i} p={[dx, -0.15, 0.01]} rt={0.016} rb={0.019} h={0.15}
            r={[0.25, 0, dx * 2.2]} c="#7AC4F2" opacity={0.45 * opacity} rough={0.4} />
        ))}
        <mesh scale={[0.30, 0.30, 1]}>
          <ringGeometry args={[0.82, 1, 36]} />
          <meshBasicMaterial color="#3E9EBE" transparent opacity={0.8 * opacity}
            toneMapped={false} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
        <Glow p={[0, 0, 0.04]} s={0.85} opacity={0.45 * opacity} color="#9ED8F2" />
        {check && <LabelTag text="✓" p={[0.30, 0.30, 0.06]} w={0.42} bg="#3E9E4E" fg="#FFFFFF" />}
      </group>
    );
  };

/* ---------- tanda silang (jalur/sinyal dibatalkan) ---------- */
export const CrossMark: React.FC<{ p: V3; s?: number; color?: string }> =
  ({ p, s = 0.34, color = "#E5484D" }) => (
    <group position={p}>
      {[Math.PI / 4, -Math.PI / 4].map((rz, i) => (
        <B key={i} p={[0, 0, 0]} s={[s * 1.7, s * 0.30, 0.03]} r={[0, 0, rz]} c={color} rough={0.5} />
      ))}
    </group>
  );

/* ---------- lengan robot penggelitik (lab London) ---------- */
/** reach 0..1: 0 = terlipat di meja, 1 = ujung bulu menyentuh pinggang tokoh.
 *  wiggle: ayunan gelitik ujung bulu. */
export const RobotArm: React.FC<{
  base: V3; target: V3; reach: number; f: number; wiggle?: number;
}> = ({ base, target, reach, f, wiggle = 1 }) => {
  const r = clamp01(reach);
  const ease = r * r * (3 - 2 * r);
  // sendi siku melengkung ke atas; ujung bergerak base->target
  const tip: V3 = [
    lerp(base[0] + 0.1, target[0], ease) + Math.sin(f * 0.85) * 0.045 * ease * wiggle,
    lerp(base[1] + 0.95, target[1], ease) + Math.cos(f * 1.05) * 0.04 * ease * wiggle,
    lerp(base[2], target[2], ease),
  ];
  const elbow: V3 = [
    lerp(base[0], (base[0] + tip[0]) / 2 - 0.15, ease),
    base[1] + 1.05 + Math.sin(ease * Math.PI) * 0.28,
    lerp(base[2], tip[2], ease * 0.5),
  ];
  const seg = (a: V3, b: V3, rad: number, c: string) => {
    const mid: V3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const len = d.length();
    const quat = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0), d.clone().normalize());
    const e = new THREE.Euler().setFromQuaternion(quat);
    return (
      <mesh position={mid} rotation={[e.x, e.y, e.z]} castShadow>
        <cylinderGeometry args={[rad, rad * 1.12, len, 14]} />
        <meshStandardMaterial color={c} metalness={0.55} roughness={0.38} />
      </mesh>
    );
  };
  return (
    <group>
      {/* alas + tiang di meja lab */}
      <Cyl p={[base[0], base[1] + 0.07, base[2]]} rt={0.30} rb={0.36} h={0.14} c="#3A4454" metal={0.6} rough={0.4} />
      <Cyl p={[base[0], base[1] + 0.30, base[2]]} rt={0.16} rb={0.20} h={0.34} c="#E8EEF4" metal={0.4} rough={0.45} />
      <Sph p={[base[0], base[1] + 0.52, base[2]]} r={0.17} c="#F2A541" metal={0.4} rough={0.45} />
      {seg([base[0], base[1] + 0.52, base[2]], elbow, 0.085, "#E8EEF4")}
      <Sph p={elbow} r={0.135} c="#F2A541" metal={0.4} rough={0.45} />
      {seg(elbow, tip, 0.065, "#DCE6EE")}
      <Sph p={tip} r={0.095} c="#3A4454" metal={0.6} rough={0.4} />
      {/* bulu penggelitik di ujung */}
      <group position={tip} rotation={[0.4, 0, 0.9 + Math.sin(f * 0.85) * 0.16 * ease * wiggle]}>
        <Cyl p={[0, -0.13, 0]} rt={0.012} rb={0.02} h={0.26} c="#E8D9B8" rough={0.8} />
        {[-0.05, -0.025, 0, 0.025, 0.05].map((dx, i) => (
          <mesh key={i} position={[dx, -0.30, 0]} rotation={[0, 0, dx * 5]} castShadow>
            <coneGeometry args={[0.032, 0.24, 8]} />
            <meshStandardMaterial color="#F6C8DC" roughness={0.95} />
          </mesh>
        ))}
      </group>
      {/* lampu indikator robot */}
      <Sph p={[base[0] + 0.20, base[1] + 0.34, base[2] + 0.10]} r={0.035}
        c={ease > 0.5 ? "#3E9E4E" : "#F2A541"} emissive={ease > 0.5 ? "#2A7A3E" : "#B56A1E"} ei={2.2} rough={0.4} />
    </group>
  );
};

/** Papan jeda waktu robot: 0 ms -> 200 ms mengikuti progres. */
export const DelayBoard: React.FC<{ p: V3; k: number }> = ({ p, k }) => {
  const ms = Math.round(lerp(0, 200, clamp01(k)) / 10) * 10;
  return (
    <group position={p}>
      <B p={[0, 0, -0.04]} s={[1.14, 0.56, 0.07]} c="#232833" rough={0.5} />
      <LabelTag text={`JEDA ${ms} ms`} p={[0, 0.02, 0.06]} w={1.02}
        bg={ms > 60 ? "#F2A541" : "#2A4E68"} fg="#FFFFFF" />
      {/* batang pengukur */}
      <B p={[0, -0.40, 0]} s={[1.08, 0.07, 0.05]} c="#3A4454" rough={0.6} />
      <B p={[-0.54 + 0.54 * clamp01(k), -0.40, 0.035]} s={[1.08 * Math.max(0.02, clamp01(k)), 0.09, 0.03]}
        c="#FFD24A" emissive="#B58A1E" ei={0.7} rough={0.5} />
    </group>
  );
};
