import React from "react";
import * as THREE from "three";
import { AbsoluteFill } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import type { V3 } from "./rig";

/* GRADE SINEMATIK konsisten untuk SEMUA bagian (revisi Falken
   7 Des 19:24): tint hangat-di-atas / dingin-di-bawah (soft-light)
   + vignette radial lembut — highlight hangat, bayangan dalam
   tapi berdetail. Dipasang sebagai elemen TERAKHIR tiap bagian.
   TANPA film grain (hancur pada encode WA) dan TANPA letterbox
   (bingkai tetap penuh 1080×1920). */
export const CineGrade: React.FC = () => (
  <>
    <AbsoluteFill
      style={{
        pointerEvents: "none",
        background:
          "linear-gradient(180deg, rgba(70,110,200,0.16) 0%, rgba(0,0,0,0) 36%, rgba(255,150,80,0.10) 100%)",
        mixBlendMode: "soft-light",
      }}
    />
    <AbsoluteFill
      style={{
        pointerEvents: "none",
        background:
          "radial-gradient(ellipse 74% 58% at 50% 44%, rgba(0,0,0,0) 58%, rgba(4,3,8,0.42) 100%)",
      }}
    />
  </>
);

// Kerang kanvas baku semua komposisi film ini (1080×1920, 30fps,
// ACES + bayangan lunak — idiom gerbang Harga/Diskon).
export const Canvas45: React.FC<{ children: React.ReactNode; camPos: V3; fov: number; bg?: string; exposure?: number; camFar?: number }> =
  ({ children, camPos, fov, bg = "#14100C", exposure = 1.15, camFar = 130 }) => (
    <AbsoluteFill style={{ backgroundColor: bg }}>
      <ThreeCanvas
        width={1080} height={1920} shadows
        camera={{ fov, position: camPos, near: 0.05, far: camFar }}
        gl={{ antialias: true }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = exposure;
          gl.shadowMap.enabled = true;
          gl.shadowMap.type = THREE.PCFSoftShadowMap;
        }}
      >
        {children}
      </ThreeCanvas>
    </AbsoluteFill>
  );
