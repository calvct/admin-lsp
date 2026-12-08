# LSP POC – Surat Konfirmasi Uji Kompetensi (Tahap 1: kerangka dan login)

Next.js + TypeScript + MySQL (Drizzle). Berjalan di localhost.

## Menjalankan

1. `npm install`
2. Salin `.env.example` menjadi `.env`, lalu ganti `AUTH_SECRET` dengan teks acak minimal 32 karakter.
3. `docker compose up -d` (MySQL di port 3306, phpMyAdmin di http://localhost:8080, user `lsp`, sandi `lsp`)
4. `npm run db:push` (membuat tabel)
5. `npm run db:seed` (mengisi data uji)
6. `npm run dev`, lalu buka http://localhost:3000

Butuh Node.js 20 atau lebih baru.

## Akun uji (kata sandi semua: `Poc12345!`)

| Nama pengguna | Peran |
|---|---|
| admin | Admin |
| ratna, annisa | Verifikator Jogja |
| po001-a, po001-b, po002-a, po003-a, po004-a, po005-a | PO (PO001 sampai PO005) |

## Isi data awal (seed)

- 2 LSP: Edutrain dan Energi Nasional, lengkap dengan kontak, aturan nomor, dan penandatangan. Counter nomor diisi dari nomor di contoh surat (62 dan 171).
- Footer kop Energi Nasional pada contoh tertulis "081946"; di seed dipakai 0819-4608-1946 dan perlu dikonfirmasi.
- Skema contoh per LSP, 5 PO, dan 9 akun.

## Struktur

- `src/db/schema.ts`: tabel `pos`, `users`, `lsps`, `skemas`
- `src/db/seed.ts`: data uji (menghapus dan mengisi ulang tabel, hanya untuk development)
- `src/lib/auth.ts`: sesi login (cookie JWT, kata sandi di-hash bcrypt)
- `src/app/login`: halaman dan aksi login
- `src/app/page.tsx`: beranda sementara

## Berikutnya

Tahap 2: form buat surat, nomor otomatis, dan PDF.
