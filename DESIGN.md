# Design Direction: NdangTangi (WakeForce)

## Soul & Identity
- **Product**: NdangTangi (WakeForce), aplikasi alarm disiplin berbasis tantangan interaktif dan perencana harian mahasiswa.
- **Personality**: Taktikal, tegas, fungsional, dan terukur. Terinspirasi instrumen penunjuk waktu digital presisi yang menuntut komitmen bangun pagi.
- **Dials**: ENERGY 2 / RHYTHM 2 / MOTION 2
- **Identity Motif**: Penunjuk waktu digital dengan angka tabular presisi (`tabular-nums`) dipadukan aksen Solar Blaze (`#FF5500`) bertinta gelap (`#0B0C10`) khusus pada aksi utama dan status aktif.

## Palette (R-29: 2 Core Dark Surfaces + 1 Deliberate Accent, Verified WCAG AA)
- **Canvas Background**: `#0B0C10` (Charcoal Matte, solid gelap tanpa rona ungu generik)
- **Elevated Surface**: `#15171E` (Permukaan kartu dengan garis tepi `#232733`)
- **Recessed Surface**: `#0F1118` (Bilah tab bawah, field input, dan area sekunder)
- **Interactive Border**: `#5E677D` (Rasio 3.16:1 pada `#15171E`, lolos WCAG 1.4.11 non-text contrast)
- **Text Primary**: `#FFFFFF` (19.55:1 pada `#0B0C10`, lolos AAA)
- **Text Secondary**: `#8E97A8` (6.09:1 pada `#15171E`, lolos AA)
- **Text Muted / Placeholder**: `#828C9E` (5.28:1 pada `#15171E` dan 5.77:1 pada `#0B0C10`, lolos AA)
- **Primary Accent (Surface)**: `#FF5500` dengan teks `#0B0C10` (6.10:1, lolos AA)
- **Primary Accent (Text on Dark)**: `#FF6A1A` (6.25:1 pada `#15171E`, lolos AA)
- **Status Semantic**:
  - Selesai / Sukses: `#10B981` dengan teks `#0B0C10` (7.71:1)
  - Peringatan / Sedang: `#F59E0B` dengan teks `#0B0C10` (9.10:1)
  - Bahaya / Hapus / Keluar: `#DC2626` dengan teks `#FFFFFF` (4.83:1) atau `#F87171` pada latar gelap (6.47:1)
  - Istirahat Panjang (Pomodoro): `#60A5FA` dengan teks `#0B0C10` (7.69:1)

## Radius & Tap Target Scale (R-03, R-11)
- **Radius**: `6` (chip status), `10` (tombol sekunder & filter), `12` (input & aksi utama), `16` (kartu konten), `20` (hero / modal sheet). Tidak menyeragamkan semua komponen menjadi pill.
- **Tap Target**: Minimum `44x44px` pada semua kontrol interaktif (termasuk checkbox, tombol hapus, tab hari, dan tombol tampil/sembunyikan kata sandi).

## Prinsip Interaksi (Anti-Slop)
- Tanpa emoji dekoratif pada label form, heading, maupun kartu statistik. Gunakan ikon vektor (`Ionicons`) yang relevan dengan konten.
- Tanpa pill eyebrow ber-dot dekoratif di atas judul utama. Titik status hanya boleh dipakai untuk menandai status aktif yang nyata.
- Setiap layar memiliki satu fokus utama yang jelas, variasi ritme bagian (RHYTHM 2), serta status kosong, memuat, dan galat yang informatif.
