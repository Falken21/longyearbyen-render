import React, { useMemo } from "react";
import * as THREE from "three";
import { useCurrentFrame } from "remotion";
import { Canvas45, CineGrade } from "./shell";
import { RigCam, ctex, clamp01, lerp, lcg, type V3 } from "./rig";
import { PhotoLoader, photoSet } from "./phototex";
import { GEN_PX_W, GEN_PX_H, GEN_RGB_B64 } from "./GenPixels";
import { Fig, type FansFace } from "./figures";

// ============================================================
// UJI GAYA Longyearbyen (perintah Falken 10 Des 21:06 WITA:
// "Coba dulu gaya kit kartun, dengan dunia 3D yg detail").
// Tokoh chibi kita (rambut ungu, mata emas, topi rajut salju)
// dalam bahasa KIT KARTUN: bentuk sederhana tegas, warna blok
// cerah, siluet jelas, tepi gelap bersih — pakaian diganti
// parka kutub merah-oranye berbulu tudung + syal. Dunia 3D
// Longyearbyen detail: rumah tiang warna-warni bertekstur CC0,
// jalan salju + jejak, lampu menyala, papan kota + papan
// beruang, kuburan lama 1950/1918, brankas benih bercahaya,
// gunung berlapis, fjord membeku, mobil salju, aurora, salju
// turun, plakat logo Gen asli tertanam di papan kayu.
// BERHENTI di uji gaya: 4 still + klip gerak ±6 dtk.
// ============================================================

export const CLIP_FRAMES = 180;
export type Shot = "papan" | "kuburan" | "beruang" | "brankas";

/* ---------- logo Gen asli (piksel foto-gen-bundar.png) ---------- */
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

/* ---------- tekstur kanvas ---------- */
const skyDuskTex = () => ctex("lyr-sky-dusk", 1024, 512, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, "#243E6E"); gr.addColorStop(0.30, "#46679C");
  gr.addColorStop(0.52, "#7E97BC"); gr.addColorStop(0.66, "#C99FA6");
  gr.addColorStop(0.78, "#F0A184"); gr.addColorStop(0.90, "#F9C49A");
  gr.addColorStop(1, "#FBD2A8");
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
  const rnd = lcg(314);
  for (let i = 0; i < 90; i++) {
    const x = rnd() * 1024, y = 60 + rnd() * 330, w = 90 + rnd() * 300, h = 5 + rnd() * 16;
    const cg = g.createRadialGradient(x, y, 1, x, y, w);
    const warm = y > 300;
    cg.addColorStop(0, warm ? `rgba(255,190,160,${0.05 + rnd() * 0.13})` : `rgba(210,222,245,${0.04 + rnd() * 0.10})`);
    cg.addColorStop(1, "rgba(0,0,0,0)");
    g.save(); g.translate(x, y); g.scale(1, h / w); g.translate(-x, -y);
    g.fillStyle = cg; g.beginPath(); g.arc(x, y, w, 0, Math.PI * 2); g.fill(); g.restore();
  }
});
const skyNightTex = () => {
  const t = ctex("lyr-sky-night", 1024, 512, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, "#040A1E"); gr.addColorStop(0.45, "#0A1834");
  gr.addColorStop(0.75, "#16305A"); gr.addColorStop(0.92, "#2A4A72");
  gr.addColorStop(1, "#3A5A80");
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
  const rnd = lcg(42);
  for (let i = 0; i < 700; i++) {
    const x = rnd() * 1024, y = rnd() * 400, r = rnd() * 1.7 + 0.4;
    g.fillStyle = `rgba(255,255,255,${0.35 + rnd() * 0.65})`;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  });
  t.wrapS = THREE.RepeatWrapping; t.repeat.set(3, 1);
  return t;
};
const glowTex = (key: string, inner: string, mid: string) => ctex(key, 256, 256, (g) => {
  const gr = g.createRadialGradient(128, 128, 2, 128, 128, 128);
  gr.addColorStop(0, inner); gr.addColorStop(0.25, mid);
  gr.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
});
const puffTex = () => ctex("lyr-puff", 256, 256, (g) => {
  for (let i = 0; i < 22; i++) {
    const x = 128 + Math.sin(i * 12.9898) * 58;
    const y = 140 + Math.cos(i * 7.233) * 32;
    const r = 34 + ((i * 37) % 52);
    const gr = g.createRadialGradient(x, y, 1, x, y, r);
    gr.addColorStop(0, "rgba(255,255,255,0.20)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
});
const snowTex = () => {
  const t = ctex("lyr-snow", 512, 512, (g) => {
    g.fillStyle = "#E9EFF7"; g.fillRect(0, 0, 512, 512);
    const rnd = lcg(7);
    for (let i = 0; i < 260; i++) {
      const x = rnd() * 512, y = rnd() * 512, r = 18 + rnd() * 70;
      const gr = g.createRadialGradient(x, y, 1, x, y, r);
      gr.addColorStop(0, rnd() > 0.5 ? "rgba(255,255,255,0.35)" : "rgba(168,188,220,0.28)");
      gr.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
    for (let i = 0; i < 900; i++) {
      g.fillStyle = `rgba(255,255,255,${0.4 + rnd() * 0.6})`;
      g.fillRect(rnd() * 512, rnd() * 512, 2, 2);
    }
  });
  t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(26, 20);
  return t;
};
const roadTex = () => {
  const t = ctex("lyr-road", 512, 512, (g) => {
    g.fillStyle = "#C7D3E4"; g.fillRect(0, 0, 512, 512);
    const rnd = lcg(11);
    for (let i = 0; i < 200; i++) {
      const x = rnd() * 512, y = rnd() * 512, r = 14 + rnd() * 56;
      const gr = g.createRadialGradient(x, y, 1, x, y, r);
      gr.addColorStop(0, rnd() > 0.5 ? "rgba(235,242,252,0.4)" : "rgba(140,162,196,0.30)");
      gr.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
    // alur roda / rel mobil salju memanjang (sumbu V)
    for (const x of [120, 172, 340, 392]) {
      g.fillStyle = "rgba(105,128,164,0.17)"; g.fillRect(x, 0, 20, 512);
      g.fillStyle = "rgba(230,238,250,0.35)"; g.fillRect(x + 20, 0, 6, 512);
    }
    g.fillStyle = "rgba(255,255,255,0.16)"; g.fillRect(246, 0, 20, 512);
  });
  t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1, 9);
  return t;
};
const iceTex = () => {
  const t = ctex("lyr-ice", 512, 512, (g) => {
    g.fillStyle = "#A9C4DC"; g.fillRect(0, 0, 512, 512);
    const rnd = lcg(23);
    for (let i = 0; i < 160; i++) {
      const x = rnd() * 512, y = rnd() * 512, r = 20 + rnd() * 90;
      const gr = g.createRadialGradient(x, y, 1, x, y, r);
      gr.addColorStop(0, rnd() > 0.45 ? "rgba(238,246,255,0.5)" : "rgba(110,150,190,0.35)");
      gr.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
    g.strokeStyle = "rgba(240,248,255,0.75)"; g.lineWidth = 2;
    for (let i = 0; i < 26; i++) {
      let x = rnd() * 512, y = rnd() * 512;
      g.beginPath(); g.moveTo(x, y);
      for (let j = 0; j < 5; j++) { x += (rnd() - 0.5) * 130; y += (rnd() - 0.5) * 130; g.lineTo(x, y); }
      g.stroke();
    }
  });
  t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(5, 9);
  return t;
};
const rockTex = () => {
  const t = ctex("lyr-rock-strata", 512, 512, (g) => {
    const grad = g.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, "#C3D2E4"); grad.addColorStop(0.45, "#9DB1C9");
    grad.addColorStop(1, "#768CA8");
    g.fillStyle = grad; g.fillRect(0, 0, 512, 512);
    const rnd = lcg(1883);
    for (let y = 0; y < 512; y += 18 + rnd() * 26) {
      g.fillStyle = `rgba(${30 + rnd()*40|0},${45 + rnd()*40|0},${70 + rnd()*45|0},${0.16 + rnd()*0.22})`;
      g.beginPath(); g.moveTo(0, y);
      for (let x = 0; x <= 512; x += 32) g.lineTo(x, y + Math.sin(x * 0.02 + y) * 5 + (rnd()-0.5)*5);
      g.lineTo(512, y + 10 + rnd()*16); g.lineTo(0, y + 12 + rnd()*14); g.closePath(); g.fill();
    }
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = rnd() > 0.55 ? `rgba(235,242,252,${rnd()*0.20})` : `rgba(18,28,44,${rnd()*0.24})`;
      g.fillRect(rnd()*512, rnd()*512, 1 + rnd()*3, 1 + rnd()*2);
    }
    for (let i = 0; i < 90; i++) {
      g.strokeStyle = `rgba(225,238,252,${0.10 + rnd()*0.20})`; g.lineWidth = 1 + rnd()*2;
      const x = rnd()*512, y = rnd()*512;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd()-0.5)*36, y + 24 + rnd()*70); g.stroke();
    }
  });
  t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 1.6);
  return t;
};
const sidingTex = () => {
  const t = ctex("lyr-siding", 512, 512, (g) => {
    g.fillStyle = "#F6F2E9"; g.fillRect(0, 0, 512, 512);
    const rnd = lcg(31);
    for (let y = 0; y < 512; y += 42) {
      g.fillStyle = "rgba(0,0,0,0.20)"; g.fillRect(0, y + 38, 512, 4);
      g.fillStyle = "rgba(255,255,255,0.55)"; g.fillRect(0, y, 512, 3);
      g.fillStyle = "rgba(0,0,0,0.10)";
      g.fillRect(((y / 42) % 2) * 256 + 120, y, 3, 42);
    }
    for (let i = 0; i < 500; i++) {
      g.fillStyle = `rgba(90,80,70,${rnd() * 0.08})`;
      g.fillRect(rnd() * 512, rnd() * 512, 14 + rnd() * 30, 2);
    }
  });
  t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2.2, 1.5);
  return t;
};
const woodBoard = (g: CanvasRenderingContext2D, W: number, H: number, base = "#5E4630") => {
  g.fillStyle = base; g.fillRect(0, 0, W, H);
  const rnd = lcg(17);
  g.strokeStyle = "rgba(30,20,8,0.35)"; g.lineWidth = Math.max(2, H / 90);
  for (let i = 0; i < 14; i++) {
    const y = (i / 14) * H + rnd() * 8;
    g.beginPath(); g.moveTo(0, y);
    g.bezierCurveTo(W * 0.3, y + 4, W * 0.7, y - 4, W, y); g.stroke();
  }
  g.fillStyle = "rgba(240,246,255,0.85)"; g.fillRect(0, 0, W, H * 0.045);
};
const townSignTex = () => ctex("lyr-sign-town", 1024, 300, (g) => {
  woodBoard(g, 1024, 300, "#4A3626");
  g.strokeStyle = "#F5E7C3"; g.lineWidth = 7; g.strokeRect(16, 16, 992, 268);
  g.fillStyle = "#FFF6DE"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = "900 118px Arial, sans-serif";
  g.fillText("LONGYEARBYEN", 512, 128);
  g.fillStyle = "#F2C879"; g.font = "700 52px Arial, sans-serif";
  g.fillText("78°13′ LU  •  SVALBARD", 512, 232);
});
const bearSignTex = () => ctex("lyr-sign-bear", 640, 800, (g) => {
  g.fillStyle = "#F4F1E8"; g.fillRect(0, 0, 640, 800);
  g.strokeStyle = "#1C1C22"; g.lineWidth = 14; g.strokeRect(14, 14, 612, 772);
  g.fillStyle = "rgba(240,246,255,0.9)"; g.fillRect(0, 0, 640, 22);
  // siluet beruang kutub berjalan
  g.fillStyle = "#14141A";
  g.save(); g.translate(320, 300); g.scale(1.68, 1.68);
  // kaki jauh
  g.fillRect(14, 26, 22, 58); g.fillRect(-106, 24, 22, 60);
  g.beginPath();
  g.moveTo(-122, -26);
  g.quadraticCurveTo(-126, -62, -88, -70);          // pantat ke punggung
  g.quadraticCurveTo(-30, -84, 26, -80);            // punggung
  g.quadraticCurveTo(58, -82, 76, -66);             // punuk bahu
  g.quadraticCurveTo(96, -72, 112, -60);            // kepala atas
  g.lineTo(146, -38);                                // moncong atas
  g.quadraticCurveTo(156, -30, 148, -20);           // hidung
  g.lineTo(116, -12);                                // rahang
  g.quadraticCurveTo(94, -2, 84, 16);               // tenggorokan/dada
  g.lineTo(78, 86); g.lineTo(52, 86); g.lineTo(46, 30);   // kaki depan
  g.quadraticCurveTo(0, 40, -42, 34);               // perut
  g.lineTo(-48, 86); g.lineTo(-74, 86); g.lineTo(-82, 26); // kaki belakang
  g.quadraticCurveTo(-116, 16, -122, -26);
  g.closePath(); g.fill();
  g.beginPath(); g.arc(100, -66, 12, 0, Math.PI * 2); g.fill(); // telinga
  g.fillStyle = "#F4F1E8";
  g.beginPath(); g.arc(118, -46, 4.5, 0, Math.PI * 2); g.fill(); // mata
  g.restore();
  g.fillStyle = "#14141A"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = "900 74px Arial, sans-serif";
  g.fillText("Gjelder hele", 320, 560);
  g.fillText("Svalbard", 320, 656);
});
const yearSignTex = (year: string) => ctex(`lyr-sign-${year}`, 512, 256, (g) => {
  woodBoard(g, 512, 256, "#4E3A28");
  g.strokeStyle = "#E8D9B8"; g.lineWidth = 6; g.strokeRect(14, 14, 484, 228);
  g.fillStyle = "#FFF3D8"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = "900 128px Georgia, serif";
  g.fillText(year, 256, 134);
});
const genPlaqueTex = () => ctex("lyr-gen-plaque", 512, 512, (g) => {
  woodBoard(g, 512, 512, "#5E4630");
  g.strokeStyle = "#3E2C14"; g.lineWidth = 12; g.strokeRect(12, 12, 488, 488);
  g.drawImage(genLogoCanvas(), 76, 76, 360, 360);
});
const bubbleTex = () => ctex("lyr-bubble", 640, 380, (g) => {
  g.clearRect(0, 0, 640, 380);
  g.fillStyle = "#FFFFFF"; g.strokeStyle = "#26304A"; g.lineWidth = 7;
  const cloud: [number, number, number][] = [
    [320, 150, 118], [205, 165, 84], [435, 165, 84], [255, 105, 76], [390, 105, 76],
  ];
  for (const [x, y, r] of cloud) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
  g.beginPath(); g.ellipse(320, 155, 215, 108, 0, 0, Math.PI * 2); g.fill(); g.stroke();
  // ekor pikiran
  for (const [x, y, r] of [[215, 292, 26], [168, 332, 16]] as const) {
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); g.stroke();
  }
  g.fillStyle = "#1D2A4A"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = "900 74px Arial, sans-serif";
  g.fillText("Dilarang", 320, 118);
  g.fillText("mati?!", 320, 198);
});
const auroraTex = () => ctex("lyr-aurora2", 1024, 384, (g) => {
  g.clearRect(0, 0, 1024, 384);
  const rnd = lcg(777);
  for (let band = 0; band < 4; band++) {
    for (let x = 0; x < 1024; x += 2) {
      const wave = Math.sin(x * 0.004 + band * 1.7) * 40 + Math.sin(x * 0.0016 + band * 3.1) * 26;
      const top = 54 + band * 40 + wave;
      const len = 190 - band * 30 + Math.sin(x * 0.003 + band * 2) * 40;
      const sway = 0.72 + 0.28 * Math.sin(x * 0.008 + band * 2.3) * Math.sin(x * 0.0021 + band);
      const gr = g.createLinearGradient(0, top, 0, top + len);
      const a = (0.20 - band * 0.035) * sway;
      gr.addColorStop(0, `rgba(110,255,185,${a})`);
      gr.addColorStop(0.35, `rgba(60,235,165,${a * 0.8})`);
      gr.addColorStop(0.75, `rgba(70,200,220,${a * 0.35})`);
      gr.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = gr; g.fillRect(x, top, 2, len);
    }
  }
  void rnd;
});
const moonTex = () => ctex("lyr-moon", 256, 256, (g) => {
  g.fillStyle = "#E9EDF4"; g.fillRect(0, 0, 256, 256);
  const rnd = lcg(1969);
  for (let i = 0; i < 46; i++) {
    const x = rnd() * 256, y = rnd() * 256, r = 8 + rnd() * 42;
    const gr = g.createRadialGradient(x, y, 1, x, y, r);
    gr.addColorStop(0, `rgba(150,160,180,${0.10 + rnd() * 0.22})`);
    gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  for (let i = 0; i < 90; i++) {
    g.fillStyle = `rgba(120,132,155,${0.12 + rnd() * 0.25})`;
    g.beginPath(); g.arc(rnd() * 256, rnd() * 256, 1 + rnd() * 4, 0, Math.PI * 2); g.fill();
  }
});
const frostWinTex = () => ctex("lyr-frostwin", 256, 256, (g) => {
  const gr = g.createRadialGradient(128, 140, 10, 128, 128, 190);
  gr.addColorStop(0, "#FFE9BC"); gr.addColorStop(0.55, "#FFC978"); gr.addColorStop(1, "#E88F3E");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  const rnd = lcg(55);
  // embun beku merambat dari sudut & tepi
  for (let i = 0; i < 240; i++) {
    const edge = rnd();
    const x = edge < 0.5 ? (rnd() < 0.5 ? rnd() * 46 : 210 + rnd() * 46) : rnd() * 256;
    const y = edge < 0.5 ? rnd() * 256 : (rnd() < 0.5 ? rnd() * 40 : 216 + rnd() * 40);
    const r = 6 + rnd() * 26;
    const fg = g.createRadialGradient(x, y, 1, x, y, r);
    fg.addColorStop(0, `rgba(245,250,255,${0.25 + rnd() * 0.5})`);
    fg.addColorStop(1, "rgba(245,250,255,0)");
    g.fillStyle = fg; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  // siluet tirai / tanaman di dalam
  g.fillStyle = "rgba(120,60,20,0.28)"; g.fillRect(0, 0, 34, 256); g.fillRect(222, 0, 34, 256);
  g.fillStyle = "rgba(90,50,16,0.35)";
  g.beginPath(); g.ellipse(128, 246, 44, 26, 0, 0, Math.PI * 2); g.fill();
});
const scarfTex = () => {
  const t = ctex("lyr-scarf", 256, 256, (g) => {
    g.fillStyle = "#0E7C86"; g.fillRect(0, 0, 256, 256);
    g.fillStyle = "#F2B33D"; g.fillRect(0, 34, 256, 26); g.fillRect(0, 196, 256, 26);
    g.fillStyle = "#E8491D"; g.fillRect(0, 68, 256, 12); g.fillRect(0, 176, 256, 12);
    for (let x = 0; x < 256; x += 10) {
      g.fillStyle = "rgba(0,0,0,0.14)"; g.fillRect(x, 0, 3, 256);
    }
  });
  t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping;
  return t;
};
const knitTex = () => {
  const t = ctex("lyr-knit", 256, 256, (g) => {
    g.fillStyle = "#26282F"; g.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 12) {
      g.fillStyle = "rgba(255,255,255,0.06)"; g.fillRect(x, 0, 4, 256);
      g.fillStyle = "rgba(0,0,0,0.30)"; g.fillRect(x + 7, 0, 4, 256);
    }
    for (let y = 0; y < 256; y += 16) { g.fillStyle = "rgba(0,0,0,0.16)"; g.fillRect(0, y, 256, 3); }
  });
  t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(6, 3);
  return t;
};
const snowflake = (g: CanvasRenderingContext2D, cx: number, cy: number, r: number) => {
  g.save(); g.translate(cx, cy);
  g.strokeStyle = "#F2F4F8"; g.lineWidth = 5; g.lineCap = "round";
  for (let i = 0; i < 6; i++) {
    g.save(); g.rotate((i / 6) * Math.PI * 2);
    g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -r); g.stroke();
    for (const s of [-1, 1]) {
      g.beginPath(); g.moveTo(0, -r * 0.55); g.lineTo(s * r * 0.34, -r * 0.55 - r * 0.34); g.stroke();
      g.beginPath(); g.moveTo(0, -r * 0.82); g.lineTo(s * r * 0.24, -r * 0.82 - r * 0.24); g.stroke();
    }
    g.restore();
  }
  g.fillStyle = "#F2F4F8"; g.beginPath(); g.arc(0, 0, 5, 0, Math.PI * 2); g.fill();
  g.restore();
};
const beanieBandTex = () => {
  const t = ctex("lyr-beanie-band", 1024, 256, (g) => {
    g.fillStyle = "#26282F"; g.fillRect(0, 0, 1024, 256);
    for (let x = 0; x < 1024; x += 14) {
      g.fillStyle = "rgba(255,255,255,0.06)"; g.fillRect(x, 0, 5, 256);
      g.fillStyle = "rgba(0,0,0,0.30)"; g.fillRect(x + 8, 0, 5, 256);
    }
    for (let i = 0; i < 6; i++) snowflake(g, 86 + i * 171, 128, 62);
  });
  t.wrapS = THREE.RepeatWrapping; t.repeat.set(2, 1);
  return t;
};

/* ---------- primitif ---------- */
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
const Glow: React.FC<{ p: V3; s: number; warm?: boolean; opacity?: number }> =
  ({ p, s, warm = true, opacity = 0.85 }) => (
    <sprite position={p} scale={[s, s, 1]}>
      <spriteMaterial
        map={warm
          ? glowTex("lyr-glow-warm", "rgba(255,244,205,1)", "rgba(255,180,90,0.45)")
          : glowTex("lyr-glow-green", "rgba(220,255,230,1)", "rgba(80,255,160,0.45)")}
        transparent opacity={opacity} depthWrite={false} />
    </sprite>
  );

/* ============================================================
   TOKOH KIT KARTUN — bentuk tegas, warna blok cerah, tepi
   gelap bersih (cangkang outline BackSide pada kepala/badan).
   ============================================================ */
const OUTLINE = "#2A1E33";
const PARKA = "#E8491D";
const PARKA_D = "#C23A14";
const FUR = "#F6E8D2";

const Eye: React.FC<{ side: 1 | -1; blink: number }> = ({ side, blink }) => (
  <group position={[side * 0.168, 1.355, 0.372]} rotation={[0, side * 0.34, 0]}
    scale={[1, Math.max(0.07, 1 - blink), 1]}>
    <mesh scale={[0.092, 0.124, 0.034]}>
      <sphereGeometry args={[1, 28, 22]} />
      <meshStandardMaterial color="#FFFFFF" roughness={0.25} />
    </mesh>
    <mesh position={[0, -0.008, 0.037]}>
      <circleGeometry args={[0.074, 28]} />
      <meshStandardMaterial color="#E8A51F" roughness={0.3} emissive="#8A5A08" emissiveIntensity={0.4} />
    </mesh>
    <mesh position={[0, -0.008, 0.040]}>
      <circleGeometry args={[0.047, 24]} />
      <meshStandardMaterial color="#B97A14" roughness={0.3} />
    </mesh>
    <mesh position={[0, -0.008, 0.043]}>
      <circleGeometry args={[0.027, 20]} />
      <meshStandardMaterial color="#1A1206" roughness={0.25} />
    </mesh>
    <mesh position={[0.025, 0.034, 0.047]}>
      <circleGeometry args={[0.017, 14]} />
      <meshBasicMaterial color="#FFFFFF" />
    </mesh>
    <mesh position={[-0.027, -0.042, 0.047]}>
      <circleGeometry args={[0.009, 12]} />
      <meshBasicMaterial color="#FFF3D6" transparent opacity={0.9} />
    </mesh>
    <mesh position={[0, 0.012, 0.042]} scale={[1, 1.28, 1]}>
      <torusGeometry args={[0.093, 0.018, 10, 32, Math.PI]} />
      <meshStandardMaterial color="#17110E" roughness={0.5} />
    </mesh>
    <mesh position={[side * 0.096, 0.032, 0.022]} rotation={[0, 0, side * -0.5]}>
      <boxGeometry args={[0.048, 0.016, 0.012]} />
      <meshStandardMaterial color="#17110E" roughness={0.5} />
    </mesh>
  </group>
);

const Face: React.FC<{ blink: number }> = ({ blink }) => (
  <group>
    <Eye side={-1} blink={blink} />
    <Eye side={1} blink={blink} />
    {([-1, 1] as const).map((s) => (
      <mesh key={s} position={[s * 0.175, 1.53, 0.378]} rotation={[0, s * 0.34, s * -0.10]}
        scale={[1, 0.55, 1]}>
        <torusGeometry args={[0.075, 0.012, 8, 24, Math.PI * 0.85]} />
        <meshStandardMaterial color="#3B2350" roughness={0.6} />
      </mesh>
    ))}
    {([-1, 1] as const).map((s) => (
      <mesh key={s} position={[s * 0.288, 1.205, 0.332]} rotation={[0, s * 0.62, 0]}
        scale={[1, 0.62, 1]}>
        <circleGeometry args={[0.088, 24]} />
        <meshBasicMaterial color="#F28B82" transparent opacity={0.5} depthWrite={false} />
      </mesh>
    ))}
    <mesh position={[0, 1.262, 0.41]} scale={[0.016, 0.011, 0.010]}>
      <sphereGeometry args={[1, 14, 10]} />
      <meshStandardMaterial color="#E8B49A" roughness={0.7} />
    </mesh>
    {/* mulut "o" terkejut kecil — terbaca di papan kota */}
    <mesh position={[0, 1.178, 0.405]} scale={[0.75, 1, 0.5]}>
      <torusGeometry args={[0.030, 0.010, 8, 20]} />
      <meshStandardMaterial color="#9A5540" roughness={0.6} />
    </mesh>
  </group>
);

const HairAndBeanie: React.FC = () => {
  const purple = "#5B2596";
  const purpleDark = "#42176E";
  return (
    <group>
      <mesh position={[0, 1.395, -0.02]} scale={[1.02, 0.98, 1.0]} castShadow>
        <sphereGeometry args={[0.455, 36, 26, 0, Math.PI * 2, 0, 1.02]} />
        <meshStandardMaterial color={purpleDark} roughness={0.62} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 1.385, -0.035]} scale={[1.02, 0.98, 1.0]} castShadow>
        <sphereGeometry args={[0.455, 36, 26, Math.PI, Math.PI, 0, 2.15]} />
        <meshStandardMaterial color={purpleDark} roughness={0.62} side={THREE.DoubleSide} />
      </mesh>
      {/* poni ungu tegas (kit: kerucut bersih) */}
      {[-0.30, -0.18, -0.06, 0.06, 0.18, 0.30].map((x, i) => (
        <mesh key={i} position={[x, 1.515, 0.408 - Math.abs(x) * 0.22]}
          rotation={[0.22, x * 1.1, Math.PI + (i % 2 ? 0.10 : -0.10)]}
          scale={[1, 1, 0.55]} castShadow>
          <coneGeometry args={[0.078, 0.32 + (i % 3) * 0.045, 12]} />
          <meshStandardMaterial color={i % 2 ? purple : purpleDark} roughness={0.6} />
        </mesh>
      ))}
      {([-1, 1] as const).map((s) => (
        <mesh key={s} position={[s * 0.428, 1.29, 0.10]} rotation={[0.1, 0, s * 0.10]}
          scale={[0.62, 1, 0.8]} castShadow>
          <coneGeometry args={[0.108, 0.44, 14]} />
          <meshStandardMaterial color={purple} roughness={0.6} />
        </mesh>
      ))}
      <group rotation={[0.03, 0, 0.055]}>
        <mesh position={[0, 1.50, -0.01]} scale={[1, 0.84, 1]} castShadow>
          <sphereGeometry args={[0.495, 40, 28, 0, Math.PI * 2, 0, 1.42]} />
          <meshStandardMaterial map={knitTex()} roughness={0.92} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 1.612, -0.01]} castShadow>
          <cylinderGeometry args={[0.49, 0.503, 0.205, 44, 1, true]} />
          <meshStandardMaterial map={beanieBandTex()} roughness={0.92} side={THREE.DoubleSide} />
        </mesh>
        <group position={[-0.20, 1.91, -0.02]}>
          <mesh castShadow>
            <sphereGeometry args={[0.118, 22, 18]} />
            <meshStandardMaterial color="#F2EDE2" roughness={1} />
          </mesh>
          {Array.from({ length: 14 }).map((_, i) => {
            const a = (i / 14) * Math.PI * 2;
            const b = Math.sin(i * 2.7) * 0.8;
            return (
              <mesh key={i} position={[Math.cos(a) * 0.098, b * 0.088, Math.sin(a) * 0.098]}>
                <sphereGeometry args={[0.047, 12, 10]} />
                <meshStandardMaterial color={i % 2 ? "#FFFFFF" : "#E4DCCB"} roughness={1} />
              </mesh>
            );
          })}
        </group>
      </group>
    </group>
  );
};

export type Pose = "idle" | "lantern" | "wave" | "rifle";

const Lantern: React.FC = () => (
  <group position={[0, -0.52, 0.10]} rotation={[0.55, 0, -0.34]}>
    <mesh position={[0, 0.10, 0]} rotation={[0, 0, 0]}>
      <torusGeometry args={[0.055, 0.010, 8, 20, Math.PI]} />
      <meshStandardMaterial color="#2A2D36" metalness={0.6} roughness={0.4} />
    </mesh>
    <Cyl p={[0, 0.045, 0]} rt={0.055} rb={0.075} h={0.05} c="#2A2D36" metal={0.6} rough={0.4} />
    <Cyl p={[0, -0.06, 0]} rt={0.062} rb={0.062} h={0.17} c="#FFC978" emissive="#FF9A3C" ei={2.4} rough={0.3} />
    <Cyl p={[0, -0.165, 0]} rt={0.075} rb={0.06} h={0.05} c="#2A2D36" metal={0.6} rough={0.4} />
    {([0, 1, 2, 3] as const).map((i) => (
      <B key={i} p={[Math.cos(i * Math.PI / 2 + 0.78) * 0.068, -0.06, Math.sin(i * Math.PI / 2 + 0.78) * 0.068]}
        s={[0.014, 0.19, 0.014]} c="#2A2D36" metal={0.6} rough={0.4} />
    ))}
    <Glow p={[0, -0.06, 0]} s={0.85} opacity={0.75} />
    <pointLight position={[0, -0.02, 0.15]} intensity={6} distance={6} color="#FFB060" />
  </group>
);

const Arm: React.FC<{ side: 1 | -1; swing: number; pose: Pose; phase: number }> =
  ({ side, swing, pose, phase }) => {
    let rot: V3 = [swing, 0, side * 0.22];
    if (pose === "lantern" && side === 1) rot = [-0.62, 0, 0.38];
    if (pose === "wave" && side === 1) rot = [0, 0, 2.32 + Math.sin(phase * 2.2) * 0.30];
    if (pose === "wave" && side === -1) rot = [0.15, 0, -0.30];
    if (pose === "rifle") rot = [side === 1 ? -0.25 : 0.2, 0, side * 0.30];
    return (
      <group position={[side * 0.315, 1.02, 0]} rotation={rot}>
        {/* lengan parka gemuk (kit) */}
        <mesh position={[0, -0.16, 0]} castShadow>
          <cylinderGeometry args={[0.105, 0.092, 0.35, 18]} />
          <meshStandardMaterial color={PARKA} roughness={0.85} />
        </mesh>
        <mesh position={[0, -0.16, 0]} scale={[1.06, 1.02, 1.06]}>
          <cylinderGeometry args={[0.105, 0.092, 0.35, 18]} />
          <meshBasicMaterial color={OUTLINE} side={THREE.BackSide} />
        </mesh>
        {/* manset bulu */}
        <mesh position={[0, -0.345, 0]} castShadow>
          <cylinderGeometry args={[0.098, 0.098, 0.075, 18]} />
          <meshStandardMaterial color={FUR} roughness={1} />
        </mesh>
        {/* sarung tangan */}
        <mesh position={[0, -0.445, 0.008]} scale={[0.95, 1.08, 0.95]} castShadow>
          <sphereGeometry args={[0.082, 20, 16]} />
          <meshStandardMaterial color="#0E7C86" roughness={0.9} />
        </mesh>
        {pose === "lantern" && side === 1 && <Lantern />}
      </group>
    );
  };

const Leg: React.FC<{ side: 1 | -1; swing: number }> = ({ side, swing }) => (
  <group position={[side * 0.14, 0.55, 0]} rotation={[swing, 0, side * 0.03]}>
    <mesh position={[0, -0.17, 0]} castShadow>
      <cylinderGeometry args={[0.105, 0.092, 0.36, 18]} />
      <meshStandardMaterial color="#27355E" roughness={0.88} />
    </mesh>
    <mesh position={[0, -0.335, 0]} castShadow>
      <cylinderGeometry args={[0.098, 0.098, 0.07, 18]} />
      <meshStandardMaterial color={FUR} roughness={1} />
    </mesh>
    <mesh position={[0, -0.405, 0.05]} scale={[0.11, 0.07, 0.185]} castShadow>
      <sphereGeometry args={[1, 22, 16]} />
      <meshStandardMaterial color="#1E2430" roughness={0.55} />
    </mesh>
    <mesh position={[0, -0.458, 0.05]} scale={[0.117, 0.023, 0.195]}>
      <sphereGeometry args={[1, 22, 12]} />
      <meshStandardMaterial color="#E8491D" roughness={0.8} />
    </mesh>
  </group>
);

const Rifle: React.FC = () => (
  <group position={[-0.05, 1.08, -0.24]} rotation={[0, 0, -0.82]}>
    {/* laras */}
    <Cyl p={[0, 0.50, 0]} rt={0.020} rb={0.024} h={0.95} c="#2A2D36" metal={0.7} rough={0.35} />
    <Cyl p={[0, 1.00, 0]} rt={0.027} rb={0.027} h={0.07} c="#171A21" metal={0.7} rough={0.35} />
    {/* badan + popor kayu */}
    <B p={[0, -0.02, 0]} s={[0.055, 0.30, 0.075]} c="#4A4238" metal={0.4} rough={0.5} />
    <B p={[0.015, -0.34, 0]} s={[0.065, 0.42, 0.09]} r={[0, 0, 0.16]} c="#7A4E2A" rough={0.85} />
    {/* tali sandang melintang dada */}
    <mesh position={[0.02, -0.02, 0.43]} rotation={[0.10, 0, 1.70]}>
      <boxGeometry args={[0.08, 0.82, 0.025]} />
      <meshStandardMaterial color="#3E2C14" roughness={0.9} />
    </mesh>
  </group>
);

export const KitChar: React.FC<{
  pos?: V3; rotY?: number; phase?: number; blink?: number;
  walking?: boolean; pose?: Pose; bubble?: boolean; scale?: number;
}> = ({ pos = [0, 0, 0], rotY = 0, phase = 0, blink = 0, walking = false,
        pose = "idle", bubble = false, scale = 1 }) => {
  const sw = walking ? Math.sin(phase) : 0;
  const bob = walking ? Math.abs(Math.cos(phase)) * 0.04 : Math.sin(phase * 0.5) * 0.007;
  const sway = walking ? Math.sin(phase) * 0.05 : 0;
  return (
    <group position={[pos[0], pos[1] + bob, pos[2]]} rotation={[0, rotY, sway]} scale={scale}>
      <Leg side={-1} swing={-sw * 0.60} />
      <Leg side={1} swing={sw * 0.60} />
      {pose === "rifle" && <Rifle />}
      {/* badan parka merah-oranye gemuk */}
      <mesh position={[0, 0.83, 0]} scale={[1, 1, 0.88]} castShadow>
        <cylinderGeometry args={[0.285, 0.365, 0.60, 32]} />
        <meshStandardMaterial color={PARKA} roughness={0.82} />
      </mesh>
      <mesh position={[0, 0.83, 0]} scale={[1.045, 1.02, 0.92]}>
        <cylinderGeometry args={[0.285, 0.365, 0.60, 32]} />
        <meshBasicMaterial color={OUTLINE} side={THREE.BackSide} />
      </mesh>
      {/* kelim bulu bawah + sabuk */}
      <mesh position={[0, 0.545, 0]} scale={[1, 1, 0.88]} castShadow>
        <cylinderGeometry args={[0.372, 0.385, 0.10, 32]} />
        <meshStandardMaterial color={FUR} roughness={1} />
      </mesh>
      <mesh position={[0, 0.72, 0]} scale={[1, 1, 0.885]}>
        <cylinderGeometry args={[0.345, 0.360, 0.055, 32]} />
        <meshStandardMaterial color={PARKA_D} roughness={0.85} />
      </mesh>
      {/* ritsleting + kantong */}
      <B p={[0, 0.86, 0.295]} s={[0.035, 0.50, 0.025]} c="#7A2A10" rough={0.7} />
      {([-1, 1] as const).map((s) => (
        <B key={s} p={[s * 0.19, 0.66, 0.265]} s={[0.15, 0.12, 0.04]} r={[0, s * 0.35, 0]}
          c={PARKA_D} rough={0.85} />
      ))}
      <Arm side={-1} swing={sw * 0.45} pose={pose} phase={phase} />
      <Arm side={1} swing={-sw * 0.45} pose={pose} phase={phase} />
      {/* tudung bulu terkulai di belakang bahu (lingkar bulu) */}
      {Array.from({ length: 13 }).map((_, i) => {
        const a = (i / 12) * Math.PI * 1.25 + Math.PI * 0.875;
        return (
          <Sph key={i}
            p={[Math.cos(a) * 0.40, 1.13 + Math.sin(a) * 0.30, -0.20 - Math.abs(Math.cos(a)) * 0.05]}
            r={0.115} c={i % 2 ? FUR : "#EBD9BE"} rough={1} />
        );
      })}
      {/* syal teal bergaris */}
      <mesh position={[0, 1.115, 0.01]} rotation={[Math.PI / 2 - 0.18, 0, 0]} castShadow>
        <torusGeometry args={[0.205, 0.085, 14, 32]} />
        <meshStandardMaterial map={scarfTex()} roughness={0.95} />
      </mesh>
      <group position={[0.13, 0.94, 0.30]} rotation={[0.10, -0.15, 0.08]}>
        <B p={[0, 0, 0]} s={[0.16, 0.34, 0.035]} map={scarfTex()} rough={0.95} />
        {[-0.06, -0.02, 0.02, 0.06].map((x, i) => (
          <B key={i} p={[x, -0.20, 0]} s={[0.018, 0.07, 0.018]} c="#0E7C86" rough={1} />
        ))}
      </group>
      {/* kepala */}
      <group rotation={[walking ? Math.sin(phase * 2) * 0.02 : 0, 0,
                        walking ? Math.sin(phase) * 0.03 : Math.sin(phase * 0.5) * 0.015]}>
        <mesh position={[0, 1.385, 0]} scale={[1, 0.94, 0.92]} castShadow>
          <sphereGeometry args={[0.44, 44, 34]} />
          <meshStandardMaterial color="#FFF3EA" roughness={0.58} />
        </mesh>
        <mesh position={[0, 1.385, 0]} scale={[1.035, 0.975, 0.955]}>
          <sphereGeometry args={[0.44, 44, 34]} />
          <meshBasicMaterial color={OUTLINE} side={THREE.BackSide} />
        </mesh>
        {([-1, 1] as const).map((s) => (
          <mesh key={s} position={[s * 0.435, 1.325, 0.01]} scale={[0.35, 0.75, 0.6]} castShadow>
            <sphereGeometry args={[0.085, 18, 14]} />
            <meshStandardMaterial color="#FFE9DA" roughness={0.65} />
          </mesh>
        ))}
        <Face blink={blink} />
        <HairAndBeanie />
      </group>
      {bubble && (
        <sprite position={[0.92, 2.44, 0.25]} scale={[1.62, 0.96, 1]}>
          <spriteMaterial map={bubbleTex()} transparent depthWrite={false} />
        </sprite>
      )}
    </group>
  );
};


/* ============================================================
   TOKOH STICKMAN KANON V3 (keputusan Falken 10 Des 22:16:
   chibi dibatalkan, pakai gaya 3D biasa) — Fig body C model
   v4 terkunci (armLen 0,60, tangan bola r0,052, celah tipis
   kepala-badan), kostum musim dingin sederhana: topi salju
   rajut + pompom, syal teal, jaket oranye, kabut napas dingin.
   ============================================================ */
const Breath: React.FC<{ phase: number }> = ({ phase }) => (
  <group>
    {[0, 1, 2].map((i) => {
      const k = ((phase * 0.035 + i / 3) % 1 + 1) % 1;
      return (
        <sprite key={i} position={[0.05 + k * 0.20, 1.76 + k * 0.10, 0.36 + k * 0.34]}
          scale={[0.20 + k * 0.34, 0.13 + k * 0.22, 1]}>
          <spriteMaterial map={puffTex()} color="#EAF4FF" transparent
            opacity={0.58 * (1 - k)} depthWrite={false} />
        </sprite>
      );
    })}
  </group>
);

export const StickChar: React.FC<{
  pos?: V3; rotY?: number; phase?: number; pose?: Pose; bubble?: boolean;
  walk?: number; shirt?: string; face?: FansFace;
}> = ({ pos = [0, 0, 0], rotY = 0, phase = 0, pose = "idle", bubble = false, walk = 0, shirt = "#D9481F", face: faceProp }) => {
  const face: FansFace = faceProp ?? (pose === "wave" ? "smile" : pose === "lantern" ? "calm" : "shock");
  const sw = Math.sin(phase) * 0.55 * walk;
  const armR = pose === "lantern" ? -0.98 : pose === "wave" ? -0.28 : pose === "rifle" ? -0.18 : 0;
  const armL = pose === "wave" ? 0.12 : pose === "rifle" ? 0.16 : 0;
  const armRz = pose === "wave" ? 2.30 + Math.sin(phase * 0.22) * 0.20 : 0;
  return (
    <group position={pos} rotation={[0, rotY, 0]} scale={0.94}>
      {pose === "rifle" && <Rifle />}
      <Fig p={[0, 0, 0]} face={face} body="C" shirt={shirt}
        lowerColor="#26355E" armR={armR - sw * 0.8} armL={armL + sw * 0.8} armRz={armRz}
        legRfwd={sw} legLfwd={-sw} bobY={Math.abs(Math.cos(phase)) * 0.05 * walk}
        headRy={pose === "lantern" ? 0.12 : -0.04} />
      {/* topi salju rajut di atas rambut kanon */}
      <group rotation={[0.02, 0, 0.045]}>
        <mesh position={[0, 1.94, -0.015]} scale={[1, 0.88, 1]} castShadow>
          <sphereGeometry args={[0.365, 36, 24, 0, Math.PI * 2, 0, 1.28]} />
          <meshStandardMaterial map={knitTex()} roughness={0.96} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 2.035, -0.015]} castShadow>
          <cylinderGeometry args={[0.355, 0.365, 0.145, 40, 1, true]} />
          <meshStandardMaterial map={beanieBandTex()} roughness={0.96} side={THREE.DoubleSide} />
        </mesh>
        <Sph p={[-0.13, 2.27, -0.02]} r={0.095} c="#F4EFE2" rough={1} />
      </group>
      {/* jambang rambut khas tetap terbaca di sisi wajah */}
      {([-1, 1] as const).map((sd) => (
        <mesh key={sd} position={[sd * 0.315, 1.78, 0.05]} rotation={[0.08, 0, sd * 0.12]}
          scale={[0.55, 1, 0.72]} castShadow>
          <coneGeometry args={[0.075, 0.34, 12]} />
          <meshStandardMaterial color="#26221F" roughness={0.92} />
        </mesh>
      ))}
      {/* syal teal bergaris + ekor syal */}
      <mesh position={[0, 1.47, 0.015]} rotation={[Math.PI / 2 - 0.16, 0, 0]} castShadow>
        <torusGeometry args={[0.205, 0.072, 14, 36]} />
        <meshStandardMaterial map={scarfTex()} roughness={0.97} />
      </mesh>
      <group position={[0.12, 1.24, 0.205]} rotation={[0.08, -0.12, 0.06]}>
        <B p={[0, 0, 0]} s={[0.145, 0.34, 0.032]} map={scarfTex()} rough={0.97} />
        {[-0.05, -0.017, 0.017, 0.05].map((x, i) => (
          <B key={i} p={[x, -0.205, 0]} s={[0.016, 0.07, 0.016]} c="#0E7C86" rough={1} />
        ))}
      </group>
      <Breath phase={phase} />
      {pose === "lantern" && (
        <group position={[0.38, 1.30, 0.50]} scale={1.08}><Lantern /></group>
      )}
      {bubble && (
        <sprite position={[0.88, 2.72, 0.22]} scale={[1.52, 0.90, 1]}>
          <spriteMaterial map={bubbleTex()} transparent depthWrite={false} />
        </sprite>
      )}
    </group>
  );
};

/* ============================================================
   DUNIA LONGYEARBYEN DETAIL FOTOREAL
   ============================================================ */
const driftGeo = (seed: number) => {
  const geo = new THREE.SphereGeometry(1, 28, 18);
  const pos = geo.getAttribute("position") as THREE.BufferAttribute;
  const rnd = lcg(seed);
  const ph = [rnd() * 9, rnd() * 9, rnd() * 9];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const n = 1 + 0.10 * Math.sin(x * 4.1 + ph[0]) * Math.sin(z * 3.3 + ph[1])
      + 0.06 * Math.sin((x + z) * 7.7 + ph[2]);
    pos.setXYZ(i, x * n, y * (0.92 + 0.14 * Math.sin(x * 3 + ph[1])), z * n);
  }
  geo.computeVertexNormals();
  return geo;
};
const Drift: React.FC<{ p: V3; sc: V3; seed?: number; night?: boolean }> =
  ({ p, sc, seed = 1, night = false }) => {
    const snow = photoSet("snow", 3, 2);
    return (
      <mesh position={p} scale={sc} geometry={driftGeo(seed)} receiveShadow castShadow>
        <meshStandardMaterial map={snow.diff} normalMap={snow.nor}
          normalScale={new THREE.Vector2(0.55, 0.55)} roughnessMap={snow.rough}
          aoMap={snow.ao} aoMapIntensity={0.45} color={night ? "#C7D5EC" : "#FFFFFF"} roughness={0.97} />
      </mesh>
    );
  };
const triShape = (w: number, h: number) => {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath();
  return s;
};

const House: React.FC<{
  p: V3; rotY?: number; wall: string; s?: number; night?: boolean; seed?: number;
}> = ({ p, rotY = 0, wall, s = 1, night = false, seed = 0 }) => {
  const plaster = photoSet("sidingwood", 2.4, 1.6);
  const wood = photoSet("wood", 1, 1);
  const roof = photoSet("roofmetal", 3, 3);
  const concrete = photoSet("vaultconcrete", 1.2, 1.2);
  const snowP = photoSet("snow", 3, 2);
  const W = 3.3, D = 2.9, H = 2.05, RH = 1.15, STILT = 0.72;
  const slope = Math.atan2(RH, W / 2 + 0.28);
  const slopeLen = Math.hypot(RH, W / 2 + 0.28) + 0.12;
  const winEI = night ? 2.6 : 1.5;
  return (
    <group position={p} rotation={[0, rotY, 0]} scale={s}>
      {/* tiang pancang (permafrost) */}
      {([-1.35, 0, 1.35] as const).map((x) =>
        ([-1.15, 1.15] as const).map((z) => (
          <Cyl key={`${x}${z}`} p={[x, STILT / 2, z]} rt={0.09} rb={0.11} h={STILT + 0.25}
            c="#4E3A28" map={wood.diff} rough={1} />
        )))}
      <B p={[0, STILT - 0.06, 0]} s={[W + 0.25, 0.14, D + 0.25]} c="#5E4630" map={wood.diff} rough={1} />
      {/* badan bertekstur plaster CC0 ditint warna blok */}
      <mesh position={[0, STILT + H / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[W, H, D]} />
        <meshStandardMaterial map={plaster.diff} normalMap={plaster.nor}
          normalScale={new THREE.Vector2(0.85, 0.85)} roughnessMap={plaster.rough}
          aoMap={plaster.ao} aoMapIntensity={0.55} color={wall} emissive={wall} emissiveIntensity={0.20} roughness={0.94} />
      </mesh>
      {/* lis papan sudut + alas */}
      {([-1, 1] as const).map((sx) => ([-1, 1] as const).map((sz) => (
        <B key={`${sx}${sz}`} p={[sx * (W / 2 - 0.02), STILT + H / 2, sz * (D / 2 - 0.02)]}
          s={[0.13, H, 0.13]} c="#F2EEE2" rough={0.9} />
      )))}
      {/* atap pelana + salju di lereng */}
      <mesh position={[0, STILT + H, -(D + 0.55) / 2]} castShadow receiveShadow>
        <extrudeGeometry args={[triShape(W + 0.55, RH), { depth: D + 0.55, bevelEnabled: false }]} />
        <meshStandardMaterial map={roof.diff} normalMap={roof.nor} normalScale={new THREE.Vector2(0.7,0.7)} roughnessMap={roof.rough} aoMap={roof.ao} color="#8B98A8" roughness={0.72} metalness={0.35} flatShading />
      </mesh>
      {([-1, 1] as const).map((sd) => (
        <mesh key={sd} castShadow receiveShadow
          position={[sd * (W / 4 + 0.13), STILT + H + RH / 2 + 0.055, 0]}
          rotation={[0, 0, -sd * slope]}>
          <boxGeometry args={[slopeLen, 0.11, D + 0.62]} />
          <meshStandardMaterial map={snowP.diff} normalMap={snowP.nor}
            normalScale={new THREE.Vector2(0.6, 0.6)} roughnessMap={snowP.rough}
            color="#FFFFFF" roughness={0.97} />
        </mesh>
      ))}
      {/* es menggantung (icicles) di lisplang depan */}
      {Array.from({ length: 13 }).map((_, i) => {
        const x = -1.75 + i * 0.29;
        const len = 0.14 + ((i * 37 + seed * 13) % 10) / 10 * 0.30;
        return (
          <mesh key={`ic${i}`} position={[x, STILT + H - 0.02 - len / 2, D / 2 + 0.30]}
            rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[0.028, len, 7]} />
            <meshStandardMaterial color="#DFF0FF" roughness={0.18} metalness={0.05}
              transparent opacity={0.88} emissive="#9FC4E8" emissiveIntensity={0.12} />
          </mesh>
        );
      })}
      <B p={[0, STILT + H + RH + 0.03, 0]} s={[0.34, 0.10, D + 0.62]} c="#F7FAFF" rough={1} />
      {/* cerobong + asap */}
      <B p={[0.85, STILT + H + RH - 0.12, -0.5]} s={[0.34, 0.85, 0.34]} c="#8A6A5E" map={concrete.diff} rough={0.96} />
      <B p={[0.85, STILT + H + RH + 0.33, -0.5]} s={[0.44, 0.09, 0.44]} c="#F7FAFF" rough={1} />
      {[0, 1, 2].map((i) => (
        <sprite key={i}
          position={[0.85 + i * 0.28 + Math.sin(seed + i) * 0.08,
                     STILT + H + RH + 0.75 + i * 0.42, -0.5 - i * 0.1]}
          scale={[0.85 + i * 0.55, 0.5 + i * 0.3, 1]}>
          <spriteMaterial map={puffTex()} color={night ? "#8FA3C4" : "#DCE6F2"} transparent
            opacity={(0.5 - i * 0.13) * (night ? 0.05 : 1)} depthWrite={false} />
        </sprite>
      ))}
      {/* pintu + tangga + jendela hangat depan */}
      <B p={[-0.92, STILT + 0.78, D / 2 + 0.035]} s={[0.74, 1.56, 0.07]}
        c="#7A4E2A" map={wood.diff} rough={0.9} />
      <Sph p={[-0.64, STILT + 0.78, D / 2 + 0.10]} r={0.045} c="#C9A227" metal={0.7} rough={0.35} />
      {[0, 1, 2].map((i) => (
        <B key={i} p={[-0.92, STILT - 0.14 - i * 0.22, D / 2 + 0.30 + i * 0.24]}
          s={[0.95, 0.09, 0.34]} c="#6E5133" map={wood.diff} rough={1} />
      ))}
      {([[-0.05, 1.38], [1.02, 1.38], [1.02, 0.48]] as const).map(([x, y], i) => (
        <group key={i} position={[x, STILT + y, D / 2 + 0.035]}>
          <B p={[0, 0, -0.01]} s={[0.80, 0.88, 0.05]} c="#F2EEE2" rough={0.9} />
          <mesh position={[0, 0, 0.02]}>
            <boxGeometry args={[0.66, 0.74, 0.05]} />
            <meshStandardMaterial map={frostWinTex()} emissiveMap={frostWinTex()}
              emissive="#FFB060" emissiveIntensity={winEI * 0.62} roughness={0.32} />
          </mesh>
          <B p={[0, 0, 0.055]} s={[0.055, 0.74, 0.03]} c="#5A4030" rough={0.9} />
          <B p={[0, 0, 0.055]} s={[0.66, 0.055, 0.03]} c="#5A4030" rough={0.9} />
          <B p={[0, 0.50, 0.06]} s={[0.92, 0.09, 0.16]} c="#F7FAFF" rough={1} />
        </group>
      ))}
      {/* jendela samping */}
      {([-0.75, 0.75] as const).map((z, i) => (
        <group key={i} position={[W / 2 + 0.035, STILT + 1.30, z]} rotation={[0, Math.PI / 2, 0]}>
          <B p={[0, 0, -0.01]} s={[0.72, 0.80, 0.05]} c="#F2EEE2" rough={0.9} />
          <mesh position={[0, 0, 0.02]}>
            <boxGeometry args={[0.58, 0.66, 0.05]} />
            <meshStandardMaterial map={frostWinTex()} emissiveMap={frostWinTex()}
              emissive="#FFB060" emissiveIntensity={winEI * 0.62} roughness={0.32} />
          </mesh>
          <B p={[0, 0, 0.055]} s={[0.05, 0.66, 0.03]} c="#5A4030" rough={0.9} />
        </group>
      ))}
      {/* gundukan salju di kaki rumah */}
      <Drift p={[-1.5, -0.34, D / 2 + 0.5]} sc={[1.35, 0.42, 0.95]} seed={seed + 3} night={night} />
      <Drift p={[1.6, -0.36, D / 2 + 0.3]} sc={[1.15, 0.38, 0.9]} seed={seed + 8} night={night} />
    </group>
  );
};

const Lamp: React.FC<{ p: V3; flip?: boolean; light?: boolean; night?: boolean }> =
  ({ p, flip = false, light = false, night = false }) => {
    const rust = photoSet("rust", 1, 2);
    return (
    <group position={p} rotation={[0, flip ? Math.PI : 0, 0]}>
      <mesh position={[0, 1.7, 0]} castShadow>
        <cylinderGeometry args={[0.045, 0.065, 3.4, 14]} />
        <meshStandardMaterial map={rust.diff} normalMap={rust.nor}
          normalScale={new THREE.Vector2(0.6, 0.6)} roughnessMap={rust.rough}
          color="#9AA4B4" metalness={0.55} roughness={0.6} />
      </mesh>
      <Cyl p={[0, 0.16, 0]} rt={0.16} rb={0.22} h={0.32} c="#2E3542" metal={0.4} rough={0.6} />
      <B p={[0.42, 3.38, 0]} s={[0.9, 0.07, 0.07]} c="#232833" metal={0.55} rough={0.45} />
      <B p={[0.82, 3.30, 0]} s={[0.34, 0.09, 0.22]} c="#232833" metal={0.55} rough={0.45} />
      <Sph p={[0.82, 3.20, 0]} r={0.105} sc={[1.25, 0.8, 1]} c="#FFE2B0"
        emissive="#FFAA44" ei={night ? 3.4 : 2.4} rough={0.3} />
      <Glow p={[0.82, 3.20, 0]} s={night ? 2.5 : 1.9} opacity={0.8} />
      {light && <pointLight position={[0.82, 3.1, 0]} intensity={night ? 26 : 16}
        distance={11} color="#FFB060" />}
      {/* salju di kepala lampu */}
      <Drift p={[0.82, 3.36, 0]} sc={[0.24, 0.07, 0.16]} seed={5} night={night} />
    </group>
    );
  };

const Crate: React.FC<{ p: V3; s?: number; rotY?: number }> = ({ p, s = 0.62, rotY = 0 }) => {
  const wood = photoSet("wood", 1, 1);
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <B p={[0, s / 2, 0]} s={[s, s, s]} c="#A97E52" map={wood.diff} rough={1} />
      {([-1, 1] as const).map((sd) => (
        <B key={sd} p={[0, s / 2, sd * (s / 2 + 0.012)]} s={[s * 1.04, 0.09, 0.03]} c="#7A5A38" rough={1} />
      ))}
      <B p={[0, s + 0.035, 0]} s={[s * 1.06, 0.07, s * 1.06]} c="#F2F6FC" rough={1} />
    </group>
  );
};
const Barrel: React.FC<{ p: V3; c?: string }> = ({ p, c = "#31517E" }) => {
  const rust = photoSet("rust", 2, 1);
  return (
  <group position={p}>
    <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[0.30, 0.30, 0.84, 22]} />
      <meshStandardMaterial map={rust.diff} normalMap={rust.nor}
        normalScale={new THREE.Vector2(0.7, 0.7)} roughnessMap={rust.rough}
        aoMap={rust.ao} color={c} metalness={0.4} roughness={0.62} />
    </mesh>
    {[0.18, 0.66].map((y) => (
      <Cyl key={y} p={[0, y, 0]} rt={0.315} rb={0.315} h={0.06} c="#232833" metal={0.5} rough={0.5} />
    ))}
    <Drift p={[0, 0.86, 0]} sc={[0.31, 0.09, 0.31]} seed={9} />
  </group>
  );
};
const Firewood: React.FC<{ p: V3; rotY?: number }> = ({ p, rotY = 0 }) => (
  <group position={p} rotation={[0, rotY, 0]}>
    {[0, 1, 2].map((row) =>
      Array.from({ length: 4 - (row === 2 ? 1 : 0) }).map((_, i) => (
        <Cyl key={`${row}-${i}`}
          p={[(i - 1.5) * 0.24 + row * 0.10, 0.13 + row * 0.21, 0]}
          rt={0.105} rb={0.105} h={0.95} r={[Math.PI / 2, 0, 0]}
          c={row % 2 ? "#8A6238" : "#77522E"} rough={1} />
      )))}
    <B p={[0, 0.72, 0]} s={[1.05, 0.08, 1.0]} c="#F2F6FC" rough={1} />
  </group>
);

const Snowmobile: React.FC<{ p: V3; rotY?: number; c?: string }> = ({ p, rotY = 0, c = "#C93A22" }) => (
  <group position={p} rotation={[0, rotY, 0]}>
    {/* ski depan */}
    {([-0.34, 0.34] as const).map((x) => (
      <group key={x}>
        <B p={[x, 0.07, 0.95]} s={[0.13, 0.05, 1.05]} c="#1E2430" rough={0.5} />
        <B p={[x, 0.15, 1.48]} s={[0.13, 0.05, 0.34]} r={[-0.55, 0, 0]} c="#1E2430" rough={0.5} />
        <Cyl p={[x, 0.30, 0.72]} rt={0.035} rb={0.035} h={0.5} r={[0.35, 0, 0]} c="#3A4152" metal={0.6} rough={0.4} />
      </group>
    ))}
    {/* badan + hidung */}
    <B p={[0, 0.52, 0.28]} s={[0.78, 0.42, 1.55]} c={c} rough={0.45} />
    <B p={[0, 0.44, 1.12]} s={[0.66, 0.30, 0.55]} r={[0.28, 0, 0]} c={c} rough={0.45} />
    <B p={[0, 0.66, 1.18]} s={[0.44, 0.13, 0.30]} c="#FFE2B0" emissive="#FFAA44" ei={1.8} rough={0.3} />
    {/* kaca depan */}
    <mesh position={[0, 0.98, 0.72]} rotation={[-0.42, 0, 0]}>
      <boxGeometry args={[0.68, 0.52, 0.035]} />
      <meshStandardMaterial color="#BFE0F2" transparent opacity={0.45} roughness={0.15} metalness={0.1} />
    </mesh>
    {/* jok panjang + sandaran */}
    <B p={[0, 0.80, -0.28]} s={[0.56, 0.20, 1.25]} c="#1E2430" rough={0.85} />
    <B p={[0, 0.98, -0.92]} s={[0.56, 0.42, 0.14]} c="#1E2430" rough={0.85} />
    {/* rel belakang */}
    <B p={[0, 0.26, -0.55]} s={[0.52, 0.42, 1.35]} c="#14181F" rough={0.9} />
    {Array.from({ length: 7 }).map((_, i) => (
      <B key={i} p={[0, 0.10, -1.12 + i * 0.19]} s={[0.56, 0.07, 0.09]} c="#2E3542" rough={0.8} />
    ))}
    {/* setang */}
    <Cyl p={[0, 1.02, 0.52]} rt={0.028} rb={0.028} h={0.62} r={[0, 0, Math.PI / 2]} c="#232833" metal={0.6} rough={0.4} />
    <B p={[0, 0.92, 0.55]} s={[0.30, 0.16, 0.10]} c="#232833" rough={0.6} />
    {/* salju menempel */}
    <B p={[0, 0.92, -0.28]} s={[0.58, 0.05, 0.7]} c="#F2F6FC" rough={1} />
  </group>
);

const SignPost: React.FC<{
  p: V3; rotY?: number; board: V3; tex: THREE.Texture; postH?: number; posts?: number;
}> = ({ p, rotY = 0, board, tex, postH = 1.5, posts = 2 }) => {
  const wood = photoSet("wood", 1, 1);
  const xs = posts === 2 ? [-board[0] * 0.36, board[0] * 0.36] : [0];
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      {xs.map((x, i) => (
        <Cyl key={i} p={[x, postH / 2, -0.05]} rt={0.055} rb={0.07} h={postH + 0.3}
          c="#5E4630" map={wood.diff} rough={1} />
      ))}
      <B p={[0, postH + board[1] / 2, 0]} s={board} c="#4A3626" map={wood.diff} rough={1} />
      <mesh position={[0, postH + board[1] / 2, board[2] / 2 + 0.012]}>
        <planeGeometry args={[board[0] * 0.985, board[1] * 0.97]} />
        <meshStandardMaterial map={tex} roughness={0.9} />
      </mesh>
      <B p={[0, postH + board[1] + 0.035, 0]} s={[board[0] * 1.02, 0.07, board[2] * 1.7]}
        c="#F2F6FC" rough={1} />
      <Drift p={[0, -0.20, 0.25]} sc={[0.85, 0.22, 0.55]} seed={17} />
    </group>
  );
};

const Cemetery: React.FC<{ p: V3; rotY?: number; show1918?: boolean }> = ({ p, rotY = 0, show1918 = true }) => {
  const wood = photoSet("wood", 1, 1);
  const crosses: [number, number, number][] = [
    [-1.9, -1.2, 0.06], [-0.7, -1.5, -0.09], [0.6, -1.3, 0.12], [1.8, -1.5, -0.05],
    [-1.4, 0.1, -0.13], [-0.1, -0.2, 0.05], [1.2, 0.0, -0.08],
    [-0.8, 1.2, 0.10], [0.9, 1.25, -0.11],
  ];
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <Drift p={[0, -0.62, 0]} sc={[3.9, 1.0, 3.2]} seed={31} />
      {/* pagar kayu keliling + gerbang depan */}
      {Array.from({ length: 11 }).map((_, i) => {
        const x = -2.75 + i * 0.55;
        return (
          <group key={i}>
            {Math.abs(x) > 0.45 && (
              <B p={[x, 0.42, 2.15]} s={[0.09, 0.95, 0.09]} c="#6E5133" map={wood.diff} rough={1} />
            )}
            <B p={[x, 0.42, -2.15]} s={[0.09, 0.95, 0.09]} c="#6E5133" map={wood.diff} rough={1} />
          </group>
        );
      })}
      {Array.from({ length: 9 }).map((_, i) => {
        const z = -2.15 + i * 0.54;
        return (
          <group key={i}>
            <B p={[-2.75, 0.42, z]} s={[0.09, 0.95, 0.09]} c="#6E5133" map={wood.diff} rough={1} />
            <B p={[2.75, 0.42, z]} s={[0.09, 0.95, 0.09]} c="#6E5133" map={wood.diff} rough={1} />
          </group>
        );
      })}
      {[0.68, 0.34].map((y) => (
        <group key={y}>
          <B p={[-1.62, y, 2.15]} s={[2.3, 0.07, 0.05]} c="#7A5C36" rough={1} />
          <B p={[1.62, y, 2.15]} s={[2.3, 0.07, 0.05]} c="#7A5C36" rough={1} />
          <B p={[0, y, -2.15]} s={[5.6, 0.07, 0.05]} c="#7A5C36" rough={1} />
          <B p={[-2.75, y, 0]} s={[0.05, 0.07, 4.4]} c="#7A5C36" rough={1} />
          <B p={[2.75, y, 0]} s={[0.05, 0.07, 4.4]} c="#7A5C36" rough={1} />
        </group>
      ))}
      {/* salib kayu miring + gundukan makam */}
      {crosses.map(([x, z, tilt], i) => (
        <group key={i} position={[x, 0.18, z]} rotation={[tilt * 0.6, (i % 3 - 1) * 0.14, tilt]}>
          <B p={[0, 0.42, 0]} s={[0.085, 0.95, 0.06]} c={i % 2 ? "#E8E2D2" : "#8A6A46"}
            map={wood.diff} rough={1} />
          <B p={[0, 0.62, 0]} s={[0.46, 0.085, 0.06]} c={i % 2 ? "#E8E2D2" : "#8A6A46"}
            map={wood.diff} rough={1} />
          <Drift p={[0, -0.14, 0.42]} sc={[0.34, 0.16, 0.66]} seed={i + 40} />
        </group>
      ))}
      {/* papan tahun di gerbang */}
      <SignPost p={[-1.55, 0, 2.85]} rotY={0.1} board={[1.05, 0.52, 0.07]}
        tex={yearSignTex("1950")} postH={0.72} />
      {show1918 && (
        <SignPost p={[1.55, 0, 2.85]} rotY={-0.08} board={[1.05, 0.52, 0.07]}
          tex={yearSignTex("1918")} postH={0.72} />
      )}
    </group>
  );
};

const SeedVault: React.FC<{ p: V3; rotY?: number; glow?: number }> = ({ p, rotY = 0, glow = 1 }) => {
  const concrete = photoSet("vaultconcrete", 2, 2);
  const rockP = photoSet("rock", 1, 1);
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      {/* lereng gunung */}
      <mesh position={[0, -1.2, -4.2]} geometry={mountainGeo2(10.5, 9.5, 63)}>
        <meshStandardMaterial map={rockP.diff} normalMap={rockP.nor}
          normalScale={new THREE.Vector2(0.9, 0.9)} roughnessMap={rockP.rough}
          vertexColors roughness={0.97} />
      </mesh>
      {/* prisma segitiga beton ikonik */}
      <mesh position={[0, 0, -2.6]} castShadow receiveShadow>
        <extrudeGeometry args={[triShape(3.4, 4.6), { depth: 5.2, bevelEnabled: false }]} />
        <meshStandardMaterial map={concrete.diff} normalMap={concrete.nor}
          normalScale={new THREE.Vector2(0.8, 0.8)} roughnessMap={concrete.rough}
          aoMap={concrete.ao} color="#C6CDD6" roughness={0.92} flatShading />
      </mesh>
      {/* muka kaca bercahaya hijau */}
      <mesh position={[0, 0.12, 2.62]}>
        <shapeGeometry args={[triShape(2.7, 3.9)]} />
        <meshStandardMaterial color={new THREE.Color("#5E7F6E").lerp(new THREE.Color("#BFFFD8"), glow).getStyle()} emissive="#2FE89A" emissiveIntensity={2.8 * glow} roughness={0.25} />
      </mesh>
      {([-0.62, 0, 0.62] as const).map((x) => (
        <B key={x} p={[x, 1.55, 2.66]} s={[0.09, 3.1 - Math.abs(x) * 1.7, 0.05]} c="#3A4552" rough={0.6} />
      ))}
      <Drift p={[-1.55, 0.55, 1.2]} sc={[0.9, 0.34, 2.2]} seed={21} night />
      <Drift p={[1.6, 0.5, 0.6]} sc={[0.85, 0.3, 2.0]} seed={22} night />
      <Glow p={[0, 1.9, 3.1]} s={6.5} warm={false} opacity={0.55 * glow} />
      <pointLight position={[0, 2.0, 3.6]} intensity={9 * glow} distance={10} color="#4DFFA8" />
      {/* jalan setapak + lampu penuntun menuruni lereng */}
      {Array.from({ length: 6 }).map((_, i) => (
        <group key={i}>
          <B p={[Math.sin(i * 0.7) * 0.5, -0.35 - i * 0.42, 3.4 + i * 1.15]}
            s={[1.7, 0.14, 1.25]} c="#C9D5E6" rough={1} />
          <Sph p={[1.05 + Math.sin(i * 0.7) * 0.5, -0.12 - i * 0.42, 3.4 + i * 1.15]}
            r={0.09} c="#D8FFE8" emissive="#2FE89A" ei={2.6 * (0.35 + 0.65 * glow)} rough={0.3} />
        </group>
      ))}
    </group>
  );
};

const fbm = (x: number, y: number, seed: number) => {
  let v = 0, amp = 0.55, f = 1;
  for (let o = 0; o < 4; o++) {
    v += amp * Math.sin(x * f * 2.1 + seed * (o + 1) * 1.7) *
      Math.cos(y * f * 1.9 - seed * (o + 2) * 1.3);
    amp *= 0.52; f *= 2.13;
  }
  return v;
};
const mountainGeo2 = (r: number, h: number, seed: number) => {
  const SEG = 110, RING = 26;
  const posArr: number[] = [], colArr: number[] = [], uvArr: number[] = [], idx: number[] = [];
  const snowC = new THREE.Color("#FFFFFF"), rockC = new THREE.Color("#5D564E"),
    rock2 = new THREE.Color("#85776A"), tmp = new THREE.Color();
  const heightAt = (ang: number, t: number) => {
    // t: 0 kaki -> 1 puncak; profil cekung + punggungan tak beraturan
    const prof = Math.pow(t, 1.35);
    const crease = Math.abs(Math.sin(ang * 5 + seed * 2.1 + fbm(ang * 1.8, t * 2.2, seed + 3) * 2.4));
    const ridge = 1 + 0.46 * fbm(Math.cos(ang) * 1.6, Math.sin(ang) * 1.6 + t * 1.2, seed)
      + 0.26 * fbm(ang * 2.4, t * 3.1, seed + 5)
      + 0.16 * fbm(ang * 7.0, t * 9.0, seed + 11)
      - 0.20 * Math.pow(crease, 3) * (1 - t * 0.55);
    return { y: prof * h, rad: r * (1 - t) * ridge + 0.001 };
  };
  for (let j = 0; j <= RING; j++) {
    const t = j / RING;
    for (let i = 0; i <= SEG; i++) {
      const ang = (i / SEG) * Math.PI * 2;
      const { y, rad } = heightAt(ang, t);
      const yJ = y + fbm(ang * 3.2, t * 4.5, seed + 9) * h * 0.075 * (1 - t);
      posArr.push(Math.cos(ang) * rad + t * t * r * 0.10 * Math.sin(seed * 3.7), yJ, Math.sin(ang) * rad * 0.84);
      uvArr.push(i / SEG * 6, t * 2.2);
      // salju menempel di lereng landai & ketinggian; batu terekspos di curam
      const slope = Math.abs(heightAt(ang, Math.min(1, t + 0.04)).y - y) / Math.max(0.4, rad * 0.04 + 0.4);
      const n = fbm(ang * 4.5, t * 6, seed + 14) * 0.5 + 0.5;
      let snowAmt = THREE.MathUtils.clamp(
        (t + 0.10) * 2.1 + (1.35 - slope) * 1.15 + (n - 0.5) * 0.9, 0, 1);
      snowAmt = snowAmt * snowAmt * (3 - 2 * snowAmt);
      tmp.copy(rockC).lerp(rock2, n).lerp(snowC, snowAmt);
      colArr.push(tmp.r, tmp.g, tmp.b);
    }
  }
  for (let j = 0; j < RING; j++) for (let i = 0; i < SEG; i++) {
    const a = j * (SEG + 1) + i, b = a + 1, c = a + SEG + 1, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(posArr, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colArr, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvArr, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
};
const Mountain: React.FC<{ p: V3; r: number; h: number; c?: string; seed?: number }> =
  ({ p, r, h, seed = 0 }) => {
    const rock = photoSet("rock", 1, 1);
    const mat = (
      <meshStandardMaterial map={rock.diff} normalMap={rock.nor}
        normalScale={new THREE.Vector2(0.9, 0.9)} roughnessMap={rock.rough}
        vertexColors color="#D8E4F4" roughness={0.97} flatShading />
    );
    return (
      <group position={p} rotation={[0, seed * 1.31, 0]}>
        <mesh position={[0, -0.6, 0]} geometry={mountainGeo2(r, h, seed + 1)}>{mat}</mesh>
        <mesh position={[r * 0.46, -0.6, r * 0.18]} geometry={mountainGeo2(r * 0.55, h * 0.6, seed + 21)}>{mat}</mesh>
        <mesh position={[-r * 0.5, -0.6, r * 0.1]} geometry={mountainGeo2(r * 0.44, h * 0.48, seed + 37)}>{mat}</mesh>
      </group>
    );
  };

const Snowfall: React.FC<{ f: number }> = ({ f }) => {
  const N = 650;
  const { points, base } = useMemo(() => {
    const rnd = lcg(99);
    const base = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      base[i * 3] = (rnd() - 0.5) * 34;
      base[i * 3 + 1] = rnd() * 15;
      base[i * 3 + 2] = 8 - rnd() * 44;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(base), 3));
    const mat = new THREE.PointsMaterial({
      map: glowTex("lyr-flake", "rgba(255,255,255,1)", "rgba(255,255,255,0.4)"),
      color: "#FFFFFF", size: 0.13, transparent: true, opacity: 0.85,
      depthWrite: false, sizeAttenuation: true,
    });
    return { points: new THREE.Points(geo, mat), base };
  }, []);
  const attr = points.geometry.getAttribute("position") as THREE.BufferAttribute;
  for (let i = 0; i < N; i++) {
    const fall = (base[i * 3 + 1] - f * (0.028 + (i % 5) * 0.006)) % 15;
    attr.setXYZ(
      i,
      base[i * 3] + Math.sin(f * 0.03 + i * 1.7) * 0.35,
      fall < 0 ? fall + 15 : fall,
      base[i * 3 + 2],
    );
  }
  attr.needsUpdate = true;
  return <primitive object={points} />;
};

const HOUSE_COLORS = ["#D9532B", "#E8A33D", "#3E7CB1", "#C94F6D", "#4E9B6A",
                      "#E4DCC8", "#7A5FA8", "#D97B36", "#4FA3A5", "#B83A3A"];

const SnowSparkle: React.FC<{ f: number }> = ({ f }) => {
  const points = useMemo(() => {
    const rnd = lcg(20261210); const N = 900; const arr = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      arr[i*3] = (rnd() - 0.5) * 34; arr[i*3+1] = 0.035 + rnd() * 0.025;
      arr[i*3+2] = 6 - rnd() * 42;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(arr, 3));
    return new THREE.Points(geo, new THREE.PointsMaterial({
      map: glowTex("lyr-spark", "rgba(255,255,255,1)", "rgba(190,220,255,0.35)"),
      color: "#FFFFFF", size: 0.055, transparent: true, opacity: 0.72,
      depthWrite: false, sizeAttenuation: true,
    }));
  }, []);
  (points.material as THREE.PointsMaterial).opacity = 0.52 + Math.sin(f * 0.35) * 0.20;
  return <primitive object={points} />;
};

export const World: React.FC<{ f: number; night?: boolean; cemetery1918?: boolean; vaultGlow?: number }> = ({ f, night = false, cemetery1918 = true, vaultGlow = 1 }) => {
  const groundC = night ? "#AFC2DE" : "#FFFFFF";
  const snowPhoto = photoSet("snow", 30, 24);
  const asphalt = photoSet("roadsnow", 2.6, 28);
  const icePhoto = photoSet("snow", 12, 18);
  return (
    <group>
      <fog attach="fog" args={[night ? "#1A2C4E" : "#A8BCD4", 27, 108]} />
      {/* langit */}
      <mesh position={[0, 58, -10]}>
        <cylinderGeometry args={[150, 150, 170, 48, 1, true]} />
        <meshBasicMaterial map={night ? skyNightTex() : skyDuskTex()}
          side={THREE.BackSide} fog={false} />
      </mesh>
      <mesh position={[0, 108, -10]} rotation={[Math.PI / 2, 0, 0]}>
        <circleGeometry args={[118, 48]} />
        <meshBasicMaterial color={night ? "#040A1E" : "#1D3560"} fog={false} />
      </mesh>
      {!night && (
        <group>
          <Glow p={[-52, 10, -78]} s={72} opacity={0.75} />
          <mesh position={[-10, 27, -88]} rotation={[0.08, 0.05, 0.04]}>
            <planeGeometry args={[170, 42]} />
            <meshBasicMaterial map={auroraTex()} transparent opacity={0.22}
              blending={THREE.AdditiveBlending} depthWrite={false} fog={false}
              side={THREE.DoubleSide} />
          </mesh>
          <Glow p={[44, 40, -84]} s={11} opacity={0.55} />
          <mesh position={[44, 40, -86]}>
            <sphereGeometry args={[1.9, 32, 24]} />
            <meshStandardMaterial map={moonTex()} emissiveMap={moonTex()}
              emissive="#DCE8FF" emissiveIntensity={0.7} roughness={0.9} />
          </mesh>
        </group>
      )}
      {night && (
        <group>
          {/* aurora hijau berlapis */}
          {[0, 1].map((i) => (
            <mesh key={i} position={[i * 14 - 7, 24 + i * 5, -82 - i * 8]}
              rotation={[0.10, i * 0.14 - 0.07, 0.05 - i * 0.08]}>
              <planeGeometry args={[150, 36]} />
              <meshBasicMaterial map={auroraTex()} transparent opacity={0.58 - i * 0.18}
                blending={THREE.AdditiveBlending} depthWrite={false} fog={false}
                side={THREE.DoubleSide} />
            </mesh>
          ))}
          <Glow p={[38, 44, -80]} s={13} opacity={0.8} />
          <mesh position={[38, 44, -82]}>
            <sphereGeometry args={[2.1, 32, 24]} />
            <meshStandardMaterial map={moonTex()} emissiveMap={moonTex()}
              emissive="#DCE8FF" emissiveIntensity={0.85} roughness={0.9} />
          </mesh>
        </group>
      )}
      {/* cahaya sinematik biru senja Arktik / malam kutub */}
      <directionalLight position={night ? [24, 30, -30] : [-26, 13, -30]}
        intensity={night ? 1.05 : 2.55} color={night ? "#9FB8E8" : "#FFB088"}
        castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-36}
        shadow-camera-right={36} shadow-camera-top={36} shadow-camera-bottom={-36}
        shadow-camera-near={1} shadow-camera-far={110} shadow-bias={-0.00015}
        shadow-normalBias={0.025} />
      <hemisphereLight args={night ? ["#35507E", "#1A2438", 0.82] : ["#B7D2F2", "#7A8EAC", 1.18]} />
      <ambientLight intensity={night ? 0.13 : 0.14} color={night ? "#8FA8D8" : "#FFE0C4"} />
      <directionalLight position={[8, 5, 10]} intensity={night ? 0.35 : 0.85}
        color={night ? "#A8C0E8" : "#FFD2A0"} />
      <directionalLight position={[-6, 2, 12]} intensity={0.4} color="#BFD2EE" />
      {night && <pointLight position={[0, 16, -30]} intensity={110} distance={95}
        color="#3FE8A0" />}

      {/* tanah salju + jalan + jejak */}
      <mesh position={[0, -0.02, -16]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[190, 150]} />
        <meshStandardMaterial map={snowPhoto.diff} normalMap={snowPhoto.nor} normalScale={new THREE.Vector2(0.85,0.85)} roughnessMap={snowPhoto.rough} aoMap={snowPhoto.ao} aoMapIntensity={0.4} color={groundC} roughness={0.97} />
      </mesh>
      <mesh position={[0, 0.015, -12]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[4.7, 52]} />
        <meshStandardMaterial map={asphalt.diff} normalMap={asphalt.nor} normalScale={new THREE.Vector2(0.9,0.9)} roughnessMap={asphalt.rough} aoMap={asphalt.ao} color={night ? "#AFC4E2" : "#C3D2E6"} roughness={0.94} aoMapIntensity={0.5} metalness={0} />
      </mesh>
      {/* tanggul salju tepi jalan */}
      {([-1, 1] as const).map((sd) =>
        Array.from({ length: 9 }).map((_, i) => (
          <Drift key={`${sd}-${i}`} p={[sd * 2.95, -0.52, 5 - i * 4.6]}
            sc={[0.95, 0.42, 2.3]} seed={i * 3 + (sd > 0 ? 50 : 60)} night={night} />
        )))}
      {/* jejak kaki di salju */}
      {Array.from({ length: 26 }).map((_, i) => (
        <mesh key={i} position={[-1.55 + (i % 2) * 0.34, 0.03, 3.4 - i * 0.62]}
          rotation={[-Math.PI / 2, 0, (i % 2 ? -1 : 1) * 0.16]} scale={[0.62, 1.25, 1]}>
          <circleGeometry args={[0.115, 16]} />
          <meshBasicMaterial color="#8FA6C6" transparent opacity={0.55} depthWrite={false} />
        </mesh>
      ))}
      {/* gundukan salju tersebar */}
      {Array.from({ length: 22 }).map((_, i) => {
        const x = (i % 2 ? 1 : -1) * (3.8 + ((i * 53) % 70) / 9);
        const z = 4 - i * 1.65;
        return (
          <Drift key={i} p={[x, -0.46, z]}
            sc={[1.3 + (i % 3) * 0.4, 0.4, 1.0]} seed={i + 80} night={night} />
        );
      })}

      {/* fjord membeku di kiri */}
      <mesh position={[-34, 0.03, -22]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[42, 86]} />
        <meshStandardMaterial map={iceTex()} normalMap={icePhoto.nor} normalScale={new THREE.Vector2(0.5,0.5)} roughnessMap={icePhoto.rough} color={night ? "#8FA9CC" : "#DCE9F6"} roughness={0.30} metalness={0.05} />
      </mesh>
      {Array.from({ length: 14 }).map((_, i) => (
        <mesh key={i}
          position={[-17 - ((i * 37) % 26), 0.22, 2 - i * 3.4]}
          rotation={[0.2, i * 1.13, 0.12]} castShadow>
          <coneGeometry args={[0.55 + (i % 3) * 0.3, 0.8 + (i % 4) * 0.3, 6]} />
          <meshStandardMaterial color="#DCEBF8" roughness={0.6} flatShading />
        </mesh>
      ))}

      {/* baris depan rumah tiang warna-warni */}
      {([-1, 1] as const).map((sd) =>
        [1.5, -5.5, -12.5, -19.5].map((z, i) => (
          <House key={`${sd}-${i}`}
            p={[sd * (6.1 + (i % 2) * 0.7), 0, z]}
            rotY={sd < 0 ? Math.PI / 2 - 0.30 : -Math.PI / 2 + 0.30}
            wall={HOUSE_COLORS[(i * 2 + (sd > 0 ? 1 : 0)) % HOUSE_COLORS.length]}
            s={1 + (i % 3) * 0.07} night={night} seed={i * 3 + (sd > 0 ? 1 : 0)} />
        )))}
      {/* baris belakang — latar tidak pernah kosong */}
      {([-1, 1] as const).map((sd) =>
        [-2, -9.5, -17, -24.5].map((z, i) => (
          <House key={`b${sd}-${i}`}
            p={[sd * (11.6 + (i % 2) * 1.4), 0.3 + i * 0.18, z]}
            rotY={sd < 0 ? Math.PI / 2 - 0.42 : -Math.PI / 2 + 0.42}
            wall={HOUSE_COLORS[(i * 3 + (sd > 0 ? 4 : 2)) % HOUSE_COLORS.length]}
            s={1.12} night={night} seed={i * 5 + 2} />
        )))}
      {/* rumah ujung jalan menghadap kamera */}
      {([-7.5, -2.5, 3.5] as const).map((x, i) => (
        <House key={`e${i}`} p={[x, 0.25, -33 - i * 1.5]} rotY={0.16 - i * 0.14}
          wall={HOUSE_COLORS[(i * 4 + 1) % HOUSE_COLORS.length]} s={1.18}
          night={night} seed={i * 7} />
      ))}

      {/* lampu jalan menyala */}
      <Lamp p={[-2.75, 0, 2.2]} light night={night} />
      <Lamp p={[2.75, 0, -3.8]} flip light night={night} />
      <Lamp p={[-2.75, 0, -9.8]} light night={night} />
      <Lamp p={[2.75, 0, -15.8]} flip light night={night} />
      <Lamp p={[-2.75, 0, -21.8]} night={night} />
      <Lamp p={[2.75, 0, -27.5]} flip night={night} />

      {/* papan kota + plakat Gen + papan beruang */}
      <SignPost p={[1.65, 0, -3.6]} rotY={-0.14} board={[2.55, 0.78, 0.09]}
        tex={townSignTex()} postH={1.55} />
      <SignPost p={[0.58, 0, -3.45]} rotY={-0.10} board={[0.70, 0.70, 0.07]}
        tex={genPlaqueTex()} postH={0.52} posts={1} />
      <SignPost p={[2.85, 0, -19.6]} rotY={-0.14} board={[1.15, 1.44, 0.08]}
        tex={bearSignTex()} postH={1.05} />

      {/* kuburan lama + brankas benih */}
      <group position={[-5.6, 0.45, -29.5]} scale={1.25}><Cemetery p={[0, 0, 0]} rotY={0.22} show1918={cemetery1918} /></group>
      <group position={[9.6, 3.0, -34.5]} scale={0.88}><SeedVault p={[0, 0, 0]} rotY={-0.38} glow={vaultGlow} /></group>

      {/* mobil salju + properti kota */}
      <Snowmobile p={[3.3, 0, -7.6]} rotY={0.55} c="#C93A22" />
      <Snowmobile p={[4.7, 0, -27.5]} rotY={2.6} c="#2E6E9E" />
      <Crate p={[-3.6, 0, -3.2]} rotY={0.3} />
      <Crate p={[-3.55, 0.62, -3.25]} s={0.5} rotY={-0.15} />
      <Barrel p={[-4.35, 0, -2.6]} c="#B83A3A" />
      <Barrel p={[4.1, 0, -11.6]} />
      <Barrel p={[4.75, 0, -11.1]} c="#C9762B" />
      <Crate p={[4.35, 0, -12.5]} s={0.7} rotY={0.5} />
      <Firewood p={[-4.2, 0, -8.6]} rotY={0.35} />
      <Firewood p={[4.5, 0, -22.8]} rotY={-0.3} />
      <Crate p={[-4.6, 0, -23.4]} s={0.66} rotY={0.2} />
      <Barrel p={[3.9, 0, -5.9]} c="#4E7A4E" />
      {/* tiang listrik + kabel */}
      {([-5.6, 5.6] as const).map((x) =>
        [0, -10, -20, -30].map((z) => (
          <group key={`${x}${z}`} position={[x, 0, z]}>
            <Cyl p={[0, 2.6, 0]} rt={0.06} rb={0.085} h={5.2} c="#4E3A28" rough={1} />
            <B p={[0, 4.85, 0]} s={[1.15, 0.08, 0.08]} c="#4E3A28" rough={1} />
          </group>
        )))}

      {/* kabel listrik melorot berembun beku antar tiang */}
      {([-5.6, 5.6] as const).map((x) =>
        [0, -10, -20].map((z) => (
          <group key={`cb${x}${z}`}>
            {([-0.5, 0.5] as const).map((dx) => {
              const curve = new THREE.QuadraticBezierCurve3(
                new THREE.Vector3(x + dx, 4.85, z),
                new THREE.Vector3(x + dx, 4.28, z - 5),
                new THREE.Vector3(x + dx, 4.85, z - 10));
              return (
                <mesh key={dx} geometry={new THREE.TubeGeometry(curve, 20, 0.022, 5)}>
                  <meshStandardMaterial color="#14181F" roughness={0.7} />
                </mesh>
              );
            })}
          </group>
        )))}
      {/* kabut lembah berlapis di kaki gunung */}
      {[-46, -58].map((z, i) => (
        <sprite key={`vf${i}`} position={[i * 16 - 8, 3.2 + i * 1.6, z]}
          scale={[95, 7 + i * 2, 1]}>
          <spriteMaterial map={puffTex()} color={night ? "#5E76A4" : "#C9D9EE"}
            transparent opacity={night ? 0.16 : 0.22} depthWrite={false} />
        </sprite>
      ))}
      {/* pegunungan berlapis mengelilingi — tanpa strip kosong */}
      <Mountain p={[-34, 0, -62]} r={23} h={17} seed={1} />
      <Mountain p={[-8, 0, -74]} r={27} h={20} c="#54698C" seed={2} />
      <Mountain p={[22, 0, -66]} r={24} h={18} seed={3} />
      <Mountain p={[58, 0, -58]} r={22} h={16} c="#4E6488" seed={4} />
      <Mountain p={[-66, 0, -46]} r={24} h={17} c="#4E6488" seed={5} />
      <Mountain p={[-78, 0, -14]} r={22} h={15} seed={6} />
      <Mountain p={[72, 0, -20]} r={23} h={16} seed={7} />
      <Mountain p={[38, 0, -84]} r={29} h={23} c="#46597C" seed={8} />
      <Mountain p={[-42, 0, -86]} r={28} h={22} c="#46597C" seed={9} />
      <SnowSparkle f={f} />
      {/* kabut dingin rendah melayang di antara rumah */}
      {[-18, -9, 0, 9].map((x, i) => (
        <sprite key={i} position={[x + Math.sin(f * 0.012 + i * 1.7) * 1.4, 1.05 + i * 0.22, -13 - i * 5]}
          scale={[15 + i * 2, 2.4 + i * 0.35, 1]}>
          <spriteMaterial map={puffTex()} color={night ? "#7E96BE" : "#DCE9F6"}
            transparent opacity={night ? 0.10 : 0.16} depthWrite={false} />
        </sprite>
      ))}
      <Snowfall f={f} />
    </group>
  );
};

/* ---------- komposisi ---------- */
const blinkAt = (f: number) => {
  const pulse = (c: number) => {
    const d = Math.abs(f - c);
    return d < 4 ? Math.sin((1 - d / 4) * Math.PI) : 0;
  };
  return Math.max(pulse(58), pulse(124));
};

const SHOTS: Record<Shot, {
  cam: V3; look: V3; fov: number; char: V3; rotY: number;
  pose: Pose; bubble?: boolean; night?: boolean; phase: number;
}> = {
  papan: {
    cam: [0.7, 2.1, 8.7], look: [0.05, 1.45, -2.0], fov: 50,
    char: [-0.8, 0, 1.9], rotY: 0.22, pose: "idle", bubble: true, phase: 40,
  },
  kuburan: {
    cam: [0.85, 2.45, -15.9], look: [-3.3, 1.05, -27.2], fov: 52,
    char: [-0.85, 0, -23.5], rotY: 0.48, pose: "lantern", phase: 70,
  },
  beruang: {
    cam: [-1.15, 2.0, -11.6], look: [1.0, 1.5, -19.4], fov: 50,
    char: [0.4, 0, -17.6], rotY: 0.15, pose: "rifle", phase: 25,
  },
  brankas: {
    cam: [-2.2, 1.8, -12.4], look: [2.3, 3.5, -24.5], fov: 50,
    char: [0.0, 0, -19.7], rotY: 0.30, pose: "wave", night: true, phase: 90,
  },
};

export const LongyearStill: React.FC<{ shot?: Shot }> = ({ shot = "papan" }) => {
  const v = SHOTS[shot];
  return (
    <PhotoLoader>
      <Canvas45 camPos={v.cam} fov={v.fov} bg={v.night ? "#0A1834" : "#33507E"} exposure={1.20}>
        <World f={v.phase} night={v.night} />
        <StickChar pos={v.char} rotY={v.rotY} phase={v.phase} pose={v.pose} bubble={v.bubble} />
        <RigCam pos={v.cam} look={v.look} fov={v.fov} />
      </Canvas45>
      <CineGrade />
    </PhotoLoader>
  );
};

export const LongyearClip: React.FC = () => {
  const f = useCurrentFrame();
  const t = clamp01(f / (CLIP_FRAMES - 1));
  const e = t * t * (3 - 2 * t);
  // tokoh berjalan berpindah tempat menyusuri jalan kota
  const charPos: V3 = [lerp(-0.9, 0.2, e), 0, lerp(-17.0, -12.2, e)];
  const phase = f * 0.32;
  // kamera mengikuti + sedikit melebar (mundur & fov naik)
  const camPos: V3 = [
    charPos[0] + lerp(1.7, 2.4, e),
    lerp(1.85, 2.45, e),
    charPos[2] + lerp(6.0, 7.2, e),
  ];
  const camLook: V3 = [charPos[0] - 0.2, 1.25, charPos[2] - 1.2];
  const fov = lerp(42, 48, e);
  return (
    <PhotoLoader>
      <Canvas45 camPos={camPos} fov={fov} bg="#33507E" exposure={1.12}>
        <World f={f} />
        <KitChar pos={charPos} rotY={0.38} phase={phase}
          blink={blinkAt(f)} walking />
        <RigCam pos={camPos} look={camLook} fov={fov} />
      </Canvas45>
      <CineGrade />
    </PhotoLoader>
  );
};
