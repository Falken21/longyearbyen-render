# Menggelitik Diri Sendiri — proyek 3D (Remotion + three.js)

36 kalimat, narasi Alqis 116,69 dtk. Timing TERUKUR di `src/timing.ts`
(dari `../audio/narasi-sentences.json`): B1 S01–S09 841f, B2 S10–S18 936f,
B3 S19–S27 874f, B4 S28–S36 850f — total 3501 frame @30fps, 1080×1920.

## Struktur
- `src/timing.ts` — peta suara terukur + pembagian bagian (satu-satunya sumber timing)
- `src/scenes.tsx` — pementasan 36 kalimat, kamera santai per kalimat,
  transisi dissolve bervariatif, tempelan CTA S36, komponen `Part`
- `src/Bagian1..4.tsx` — pembungkus komposisi per bagian
- `src/world.tsx` — ruang keluarga persisten + sudut lab London, plakat Gen
- `src/fx.tsx` — otak/serebelum x-ray, jalur cahaya bercabang, ghost tebakan,
  gelombang sinyal, label/stempel/balon pikiran, lengan robot + papan jeda
- `src/figures.tsx` — stickman kanon v4 (body C) + wajah laugh/puzzled + rambut sanggul teman
- `src/rig.ts`, `src/shell.tsx`, `src/phototex.tsx`, `src/GenPixels.ts` —
  pola terbukti Longyearbyen (kamera, grade sinematik, tekstur CC0, logo Gen asli)
- `public/tex/` — tekstur foto CC0 Poly Haven 1K (plaster/wood/concrete/leaves)
- `remotion.config.ts` — delayRender timeout 240 dtk (pelajaran Longyearbyen)

Tanpa subtitle narasi bakar; label hanya di dalam dunia.
Render bagian penuh: Bagian 1 Laptop SEKOLAH, Bagian 2–4 GitHub Actions
(menunggu perintah — scaffold ini belum menyentuh laptop/GitHub).
