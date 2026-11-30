# SILAT DUEL — Pencak Silat Fight

Two-player fighting game dengan tema pencak silat Indonesia. Dua pendekar —
**RANGGA** (Tapak Rimba) dan **KIRANA** (Bayang Senja) — bertarung di pendopo
saat senja emas di atas sawah berundak, diiringi kendang dan kunang-kunang.

## Yang membuatnya beda

Bukan arena gelap generik. Setiap pemain memilih **gaya hewan pencak silat**
sebelum bertarung, dan gaya itu mengubah statistik, jurus spesial, dan warna
aura petarung:

| Gaya | Sifat | Jurus spesial (meter Tenaga Dalam penuh) |
| --- | --- | --- |
| **Harimau** | Lambat, tenaga sangat besar, jarak dekat | **Cakaran Harimau** — terjangan 3x cakaran |
| **Elang** | Sangat cepat, jarak menengah | **Terjangan Elang** — lompat tinggi lalu tendangan menyelam lintas arena |
| **Ular** | Sedang, jarak terjauh | **Lidah Ular** — sambaran lurus jarak jauh |

## Cara main

Buka `game/index.html` di browser desktop (file:// bisa, atau server statis).
Tidak ada network request, tidak ada aset luar — semua gambar prosedural,
semua suara sintesis WebAudio.

- **Menu** → pilih gaya hewan masing-masing pemain → **BERTARUNG!**
- Best-of-3 ronde, timer 60 detik per ronde. Menang 2 ronde = juara.
- Meter **Tenaga Dalam** di bawah bar HP terisi saat memukul / kena pukul.
  Saat penuh, jurus spesial bisa dipakai (tombol H untuk P1, `;` untuk P2).
- Blok mengurangi damage jadi 20%. K.O. memicu slow-mo + banner K.O.

## Kontrol

| Aksi | Pemain 1 (RANGGA) | Pemain 2 (KIRANA) |
| --- | --- | --- |
| Gerak kiri / kanan | A / D | ← / → |
| Lompat | W | ↑ |
| Tahan (blok) | S | ↓ |
| Pukulan ringan | F | K |
| Tendangan berat | G | L |
| Jurus spesial | H | ; |
| Jeda | P atau Esc | P atau Esc |
| Ulang (layar menang) | R | R |

Tombol di layar (menu, kartu gaya, mulai, main lagi) bisa diklik mouse.

## Gerakan & jangkauan

| Gerakan | Damage | Jangkauan | Keterangan |
| --- | --- | --- | --- |
| Pukulan ringan | 6 | pendek (~78px) | cepat, isi meter +11 |
| Tendangan berat | 11 | menengah (~102px) | knockback besar, isi meter +16 |
| Cakaran Harimau | 22 (3x sapuan) | dekat (~120px) | butuh meter penuh |
| Terjangan Elang | 18 | jauh (~170px, menyelam) | butuh meter penuh |
| Lidah Ular | 14 | terjauh (~210px) | butuh meter penuh |

Jangkauan dikali pengali gaya (Ular 1,6x, Elang 1,15x, Harimau 1,0x);
damage dikali pengali tenaga (Harimau 1,45x).

## Tangkapan layar

| File | Isi |
| --- | --- |
| `screenshots/1-menu.jpg` | Menu utama + kedua petarung di pendopo |
| `screenshots/2-select.jpg` | Layar pilih gaya hewan |
| `screenshots/3-special.jpg` | Jurus Terjangan Elang di udara + blok |
| `screenshots/4-ko.jpg` | Momen K.O. + pemenang ronde |

Tangkapan layar diambil dari kode game sendiri di browser, deterministik
(`?shot=<nama>&seed=1` membekukan adegan).

## Struktur kode

- `game/index.html` — kanvas + pemuatan skrip
- `game/src/config.js` — data gaya, petarung, gerakan, palet arena
- `game/src/rng.js` — RNG ber-seed (kunang-kunang deterministik)
- `game/src/audio.js` — efek suara sintesis (pukulan, gong, whoosh)
- `game/src/input.js` — keyboard + mouse
- `game/src/arena.js` — gambar pendopo, sawah, gunung, kendang
- `game/src/fighter.js` — fisika, serangan, jurus, gambar petarung
- `game/src/game.js` — state machine, HUD, partikel, ronde, KO
- `game/src/main.js` — boot + loop
- `main.ts` — entrypoint: menyalin game/ + screenshots/ dan menulis dossier.json
- `vendor/makefun-game.ts` — pustaka dossier dari kit make.fun
- `serve.ts` — server lokal untuk main (`node serve.ts`, lalu buka http://localhost:8080)
