import React from "react";
import * as THREE from "three";
import { staticFile, delayRender, continueRender } from "remotion";

/* ============================================================
   TEKSTUR FOTO CC0 (v3) — Poly Haven 2K (Diffuse + Normal GL +
   Roughness), lihat public/tex/TEXTURES.md.
   PhotoLoader dipasang di SISI DOM komposisi (di luar canvas
   R3F) memakai delayRender klasik Remotion: seluruh komposisi
   baru dipasang setelah semua tekstur selesai diunduh &
   didekode, jadi photoSet() di dalam scene selalu sinkron.
   (Gerbang di dalam canvas R3F terbukti tidak menahan
   delayRender pada render still — frame tertangkap kosong.)
   ============================================================ */

export type PhotoSet = { diff: THREE.Texture; nor: THREE.Texture; rough: THREE.Texture; ao?: THREE.Texture };

const DEFS: Record<string, { diff: string; nor: string; rough: string; ao?: string }> = {
  wood: { diff: "tex/wood/diff.jpg", nor: "tex/wood/nor.jpg", rough: "tex/wood/rough.jpg" },
  snow: { diff: "tex/snow/diff.jpg", nor: "tex/snow/nor.jpg", rough: "tex/snow/rough.jpg", ao: "tex/snow/ao.jpg" },
  roadsnow: { diff: "tex/roadsnow/diff.jpg", nor: "tex/roadsnow/nor.jpg", rough: "tex/roadsnow/rough.jpg", ao: "tex/roadsnow/ao.jpg" },
  rock: { diff: "tex/rock/diff.jpg", nor: "tex/rock/nor.jpg", rough: "tex/rock/rough.jpg", ao: "tex/rock/ao.jpg" },
  rust: { diff: "tex/rust/diff.jpg", nor: "tex/rust/nor.jpg", rough: "tex/rust/rough.jpg", ao: "tex/rust/ao.jpg" },
  sidingwood: { diff: "tex/sidingwood/diff.jpg", nor: "tex/sidingwood/nor.jpg", rough: "tex/sidingwood/rough.jpg", ao: "tex/sidingwood/ao.jpg" },
  vaultconcrete: { diff: "tex/vaultconcrete/diff.jpg", nor: "tex/vaultconcrete/nor.jpg", rough: "tex/vaultconcrete/rough.jpg", ao: "tex/vaultconcrete/ao.jpg" },
  roofmetal: { diff: "tex/roofmetal/diff.jpg", nor: "tex/roofmetal/nor.jpg", rough: "tex/roofmetal/rough.jpg", ao: "tex/roofmetal/ao.jpg" },
};
export type PhotoName = keyof typeof DEFS;
const NSETS = Object.keys(DEFS).length;

const masters = new Map<string, PhotoSet>();
let loadPromise: Promise<void> | null = null;
/* three.js menjepit anisotropi ke kemampuan GPU saat upload,
   jadi meminta 16 aman di semua perangkat. */
const ANISO = 16;

const loadAll = (): Promise<void> => {
  if (loadPromise) return loadPromise;
  const loader = new THREE.TextureLoader();
  loadPromise = Promise.all(
    Object.entries(DEFS).map(([name, files]) =>
      Promise.all([
        loader.loadAsync(staticFile(files.diff)),
        loader.loadAsync(staticFile(files.nor)),
        loader.loadAsync(staticFile(files.rough)),
        files.ao ? loader.loadAsync(staticFile(files.ao)) : Promise.resolve(undefined),
      ]).then(([diff, nor, rough, ao]) => {
        diff.colorSpace = THREE.SRGBColorSpace;
        for (const t of [diff, nor, rough, ...(ao ? [ao] : [])]) {
          t.wrapS = THREE.RepeatWrapping;
          t.wrapT = THREE.RepeatWrapping;
          t.anisotropy = ANISO;
        }
        masters.set(name, { diff, nor, rough, ao });
      })
    )
  ).then(() => undefined);
  return loadPromise;
};

/* Gerbang DOM: anak-anak komposisi hanya dipasang setelah
   semua tekstur foto siap di cache modul. */
export const PhotoLoader: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [ready, setReady] = React.useState(masters.size === NSETS);
  const [handle] = React.useState(() => (masters.size === NSETS ? null : delayRender("photo-textures-cc0")));
  React.useEffect(() => {
    if (ready) return;
    let live = true;
    loadAll()
      .then(() => {
        if (!live) return;
        setReady(true);
        if (handle !== null) continueRender(handle);
      })
      .catch((err) => {
        // eslint-disable-next-line no-console
        console.error("PhotoLoader gagal memuat tekstur:", err);
        if (handle !== null) continueRender(handle);
      });
    return () => { live = false; };
  }, [ready, handle]);
  return ready ? <>{children}</> : null;
};

/* Klon terkonfigurasi untuk satu permukaan (ter-cache per kombinasi). */
const cloneCache = new Map<string, PhotoSet>();
export const photoSet = (
  name: PhotoName, rx: number, ry: number,
  opts?: { rot?: number; norScale?: number }
): PhotoSet & { normalScale: THREE.Vector2 } => {
  const rot = opts?.rot ?? 0;
  const key = `${name}|${rx}|${ry}|${rot}`;
  let hit = cloneCache.get(key);
  if (!hit) {
    const m = masters.get(name);
    if (!m) throw new Error(`photoSet("${name}") dipanggil sebelum PhotoLoader siap`);
    const mk = (src: THREE.Texture) => {
      const t = src.clone();
      t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(rx, ry);
      t.anisotropy = ANISO;
      if (rot) { t.center.set(0.5, 0.5); t.rotation = rot; }
      t.needsUpdate = true;
      return t;
    };
    hit = { diff: mk(m.diff), nor: mk(m.nor), rough: mk(m.rough), ao: m.ao ? mk(m.ao) : undefined };
    cloneCache.set(key, hit);
  }
  return { ...hit, normalScale: new THREE.Vector2(opts?.norScale ?? 0.85, opts?.norScale ?? 0.85) };
};
