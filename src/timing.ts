// ============================================================
// TIMING TERUKUR — Menggelitik Diri Sendiri
// Peta suara narasi Alqis: audio/narasi-sentences.json
// (36 kalimat, total 116,69 dtk). Angka di bawah disalin persis
// dari berkas itu. Celah antar-kalimat ditahan visual kalimat
// sebelumnya (sentenceAt memakai awal kalimat berikutnya
// sebagai akhir visual), jadi tidak ada frame kosong.
// Pembagian: B1 S01–S09 0–28,04 (841f) · B2 S10–S18
// 28,04–59,22 (936f) · B3 S19–S27 59,22–88,35 (874f) ·
// B4 S28–S36 88,35–116,69 (850f). Total 3501 frame @30fps.
// Batas frame dihitung kumulatif round(detik*30) agar jumlah
// bagian persis 3501 tanpa celah/tumpang tindih.
// ============================================================

export const FPS = 30;
export const TOTAL_SEC = 116.69;
export const TOTAL_FRAMES = 3501;

export type Sentence = {
  id: number; // 1..36
  text: string;
  start: number; // detik global, awal suara terukur
  end: number; // detik global, akhir suara terukur
};

export const SENTENCES: Sentence[] = [
  { id: 1, text: "Coba gelitik pinggangmu sendiri sekarang juga.", start: 0.08, end: 2.5 },
  { id: 2, text: "Tidak bisa, kan? Hampir tidak terasa.", start: 3.14, end: 5.44 },
  { id: 3, text: "Padahal itu tanganmu sendiri yang bergerak.", start: 5.83, end: 8.24 },
  { id: 4, text: "Sentuhannya sama, kulitnya juga sama persis.", start: 8.52, end: 11.32 },
  { id: 5, text: "Tapi rasanya jauh berbeda, sangat hambar.", start: 11.8, end: 14.7 },
  { id: 6, text: "Kalau orang lain yang menggelitik, kamu tertawa.", start: 15.02, end: 17.58 },
  { id: 7, text: "Kamu meronta, berteriak, minta ampun berhenti.", start: 17.86, end: 21.12 },
  { id: 8, text: "Kalau tanganmu sendiri, hampir tidak ada rasa.", start: 21.74, end: 24.2 },
  { id: 9, text: "Anehnya, ini bukan soal kulitmu yang kebal.", start: 24.97, end: 27.52 },
  { id: 10, text: "Ini soal otakmu yang diam-diam curang.", start: 28.04, end: 30.84 },
  { id: 11, text: "Setiap tanganmu bergerak, otak mengirim perintah gerak.", start: 31.43, end: 34.38 },
  { id: 12, text: "Tapi perintah itu selalu dibuat rangkap dua.", start: 34.63, end: 37.3 },
  { id: 13, text: "Salinan pertama pergi menuju otot tanganmu.", start: 37.76, end: 40.42 },
  { id: 14, text: "Salinan kedua pergi ke bagian prediksi otak.", start: 40.8, end: 43.5 },
  { id: 15, text: "Bagian prediksi itu namanya otak kecil, serebelum.", start: 43.85, end: 47.22 },
  { id: 16, text: "Serebelum menebak rasa sentuhanmu sebelum benar-benar terjadi.", start: 47.82, end: 51.34 },
  { id: 17, text: "Di mana sentuhannya, kapan datangnya, seberapa kuatnya.", start: 51.79, end: 55.26 },
  { id: 18, text: "Dan tebakan serebelum nyaris selalu tepat sasaran.", start: 55.57, end: 58.56 },
  { id: 19, text: "Lalu otak membandingkan tebakan itu dengan rasa aslinya.", start: 59.22, end: 62.58 },
  { id: 20, text: "Kalau keduanya cocok, sinyal sentuhannya dikecilkan.", start: 63.01, end: 65.82 },
  { id: 21, text: "Sentuhanmu dicap jelas: ini ulahmu sendiri.", start: 66.26, end: 68.92 },
  { id: 22, text: "Abaikan saja, tidak ada bahaya dari luar.", start: 69.39, end: 71.68 },
  { id: 23, text: "Makanya gelitikanmu sendiri terasa sangat hambar.", start: 72.24, end: 75.28 },
  { id: 24, text: "Sentuhan orang lain tidak bisa ditebak otakmu.", start: 75.56, end: 78.14 },
  { id: 25, text: "Tidak ada salinan perintahnya di dalam otakmu.", start: 78.52, end: 80.86 },
  { id: 26, text: "Sinyalnya lolos masuk dengan volume penuh sekali.", start: 81.1, end: 84.12 },
  { id: 27, text: "Otakmu kaget, tubuhmu meronta, kamu tertawa.", start: 84.56, end: 87.66 },
  { id: 28, text: "Peneliti di London membuktikannya memakai robot penggelitik.", start: 88.35, end: 91.22 },
  { id: 29, text: "Sentuhan robot terasa jauh lebih geli, menyiksa.", start: 91.85, end: 94.84 },
  { id: 30, text: "Ditunda sepersekian detik saja, rasa gelinya naik.", start: 95.15, end: 98.26 },
  { id: 31, text: "Karena tebakan otakmu jadi meleset dari aslinya.", start: 98.47, end: 101.34 },
  { id: 32, text: "Bahkan ada orang yang bisa menggelitik dirinya.", start: 101.88, end: 104.6 },
  { id: 33, text: "Otak mereka gagal membatalkan sinyal sentuhannya sendiri.", start: 105.17, end: 108.18 },
  { id: 34, text: "Jadi kamu bukannya tidak bisa merasa geli.", start: 108.57, end: 111.16 },
  { id: 35, text: "Otakmu saja yang membatalkan gelinya duluan.", start: 111.57, end: 113.8 },
  { id: 36, text: "Bagian tubuh mana yang paling geli bagimu?", start: 114.48, end: 116.689 },
];

/** Pembagian bagian: B1 S01–S09, B2 S10–S18, B3 S19–S27, B4 S28–S36. */
export const PARTS: { part: number; from: number; to: number }[] = [
  { part: 1, from: 1, to: 9 },
  { part: 2, from: 10, to: 18 },
  { part: 3, from: 19, to: 27 },
  { part: 4, from: 28, to: 36 },
];

/** Batas detik tiap bagian (awal kalimat pertama bagian berikutnya). */
const PART_BOUNDS = [0, 28.04, 59.22, 88.35, 116.69];
export const partStart = (part: number) => PART_BOUNDS[part - 1];
export const partEnd = (part: number) => PART_BOUNDS[part];
export const partFrames = (part: number) =>
  Math.round(partEnd(part) * FPS) - Math.round(partStart(part) * FPS);

/** Akhir visual kalimat = awal kalimat berikutnya (celah ditahan). */
export const visualEnd = (s: Sentence) =>
  s.id < SENTENCES.length ? SENTENCES[s.id].start : TOTAL_SEC;

/** Kalimat aktif pada detik global t + progres lokal 0..1 (visual). */
export const sentenceAt = (t: number): { s: Sentence; k: number } => {
  const tt = Math.max(0, Math.min(TOTAL_SEC - 0.001, t));
  let s = SENTENCES[0];
  for (const x of SENTENCES) if (tt >= x.start) s = x;
  const ve = visualEnd(s);
  return { s, k: Math.max(0, Math.min(1, (tt - s.start) / (ve - s.start))) };
};
