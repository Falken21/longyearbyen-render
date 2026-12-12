// ============================================================
// KURSI NOMOR 13 — Video 1: peta waktu 30 kalimat.
// Peta kalimat TERUKUR dari pekerja audio (cut = batas adegan).
// Bicara selesai 82,86 dtk, ekor film sampai 85,426 dtk
// ≈ 2563 frame @30fps. film.tsx + Root.tsx membaca dari sini,
// tidak ada angka waktu kalimat yang tertanam di tempat lain.
// ============================================================

export const FPS = 30;
export const AUDIO_END = 82.86; // detik, bicara selesai (terukur)
export const TAIL = 2.566; // detik ekor gelap/BERSAMBUNG/CTA
export const FILM_END = AUDIO_END + TAIL; // 85.426
export const FILM_FRAMES = 2563; // round(85.426 * 30)

export const SENTENCES: string[] = [
  "Bus ini berangkat dengan dua belas penumpang.",
  "Tapi yang duduk di dalam ada tiga belas.",
  "Namaku Dedi. Ini malam pertamaku.",
  "Sopir baru bus malam Gorontalo–Manado.",
  "Sebelum berangkat, aku memeriksa manifes.",
  "Dua belas nama. Dua belas kursi terisi.",
  "Kecuali satu kursi yang sengaja dikosongkan.",
  "Kursi nomor tiga belas.",
  "\"Jangan dijual,\" kata Pak Udin, kernetku.",
  "\"Itu saja. Jangan tanya kenapa.\"",
  "Aku tertawa. Kupikir itu cuma takhayul.",
  "Jam sebelas malam, bus keluar terminal.",
  "Jalanan sepi. Kabut turun pelan-pelan.",
  "Penumpang tidur satu per satu.",
  "Iseng, aku menghitung lewat spion.",
  "Satu, dua, tiga… sampai dua belas.",
  "Lalu satu lagi. Di kursi tiga belas.",
  "Rambut panjang. Gaun putih. Diam saja.",
  "Aku menoleh cepat ke belakang.",
  "Kursinya kosong. Tidak ada siapa-siapa.",
  "Tapi sandarannya masih bergerak pelan.",
  "Seperti baru saja ditinggalkan seseorang.",
  "Kuambil manifes. Kuhitung lagi.",
  "Tetap dua belas nama. Baris tiga belas kosong.",
  "Tanganku mulai dingin.",
  "Pelan-pelan, kulirik spion lagi.",
  "Dia masih di sana. Di kursi tiga belas.",
  "Kali ini, dia menatap lurus ke mataku.",
  "Lalu dia tersenyum.",
  "Besok malam, dia mulai menyebut nama.",
];

// Awal tiap kalimat (detik) — terukur, cut = batas adegan.
export const SENT_STARTS: number[] = [
  0.0, 2.47, 5.18, 8.41, 11.48, 14.05, 17.0, 19.76, 21.54, 24.54,
  26.79, 30.42, 33.13, 36.27, 38.46, 40.93, 45.25, 48.65, 52.36,
  54.6, 57.44, 59.68, 62.15, 64.62, 68.05, 69.59, 72.02, 74.88,
  78.02, 79.82,
];

// Akhir kalimat i (kalimat terakhir berakhir di AUDIO_END;
// ekor sesudahnya milik adegan 30).
export const sentEnd = (i: number): number =>
  i + 1 < SENT_STARTS.length ? SENT_STARTS[i + 1] : AUDIO_END;

// Pembagian render 4 bagian (batas terukur):
// B1 k1–8: 0–21,54 (646f) · B2: 21,54–40,93 (582f) ·
// B3: 40,93–62,15 (637f) · B4: 62,15–85,426 (698f).
// Jumlah = 2563 frame.
export const PARTS: Record<number, { from: number; to: number; frames: number }> = {
  1: { from: 0, to: 8, frames: Math.round(SENT_STARTS[8] * FPS) },
  2: { from: 8, to: 15, frames: Math.round((SENT_STARTS[15] - SENT_STARTS[8]) * FPS) },
  3: { from: 15, to: 22, frames: Math.round((SENT_STARTS[22] - SENT_STARTS[15]) * FPS) },
  4: { from: 22, to: 30, frames: FILM_FRAMES - Math.round(SENT_STARTS[22] * FPS) },
};
