# longyearbyen-render

Jalur render GitHub Actions untuk film **Longyearbyen 3D** ("Kota yang
Melarang Warganya Mati") — Bagian 2–4. Repo publik sementara; dihapus
setelah film selesai dirakit (sumber kanonik tetap di VM).

Dunia fotoreal v2 + stickman kanon (Remotion + three.js). Tekstur foto
CC0 dipangkas ke 1K untuk SwiftShader GitHub Actions.

## Pembagian frame (garis waktu narasi Aoede 95,49 dtk @30fps)

| Bagian | Kalimat | Rentang suara | Frame lokal | Komposisi |
|---|---|---|---|---|
| B1 | S01–S08 | 0,00–26,38 dtk | 791 | Bagian1 (render laptop) |
| B2 | S09–S15 | 26,38–49,52 dtk | 695 | Bagian2 |
| B3 | S16–S24 | 49,52–73,14 dtk | 708 | Bagian3 |
| B4 | S25–S33 | 73,14–95,49 dtk | 671 | Bagian4 |

## Cara render (setelah workflow ditempel manual)

Actions → render-part → Run workflow, tiga kali bersamaan:
- part=b2, frames=0-694, comp=Bagian2
- part=b3, frames=0-707, comp=Bagian3
- part=b4, frames=0-670, comp=Bagian4

Hasil tiap run = artifact `render-b2` / `render-b3` / `render-b4` (mp4 senyap).

CATATAN: Bagian2/3/4 saat ini KERANGKA dunia (lihat src/Bagian234.tsx);
adegan per kalimat dibangun setelah revisi Bagian 1 disetujui Falken.
