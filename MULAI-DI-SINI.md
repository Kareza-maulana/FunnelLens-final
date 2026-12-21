# FunnelLens | Simulasi Langkah Grosir

Paket ini berisi aplikasi, kode sumber, tes, dan data fiktif sampai 25 November 2026 pukul 21.00 WIB. Gunakan akun **Simulasi · Langkah Grosir** untuk melihat contoh yang paling beragam. Akun **Demo Ad Account** menyediakan contoh kecil untuk menguji tampilan saat sampel terbatas.

## Menjalankan dengan Docker Compose

Clone repository atau ekstrak ZIP project. Buka terminal di folder yang berisi berkas ini. Jalankan Docker Desktop dengan mode Linux containers, lalu jalankan perintah berikut. Pembuatan pertama memerlukan internet untuk mengunduh image dan dependensi.

```sh
docker compose -f compose.demo.yml up --build -d
```

Buka [landing page FunnelLens](http://127.0.0.1:3181/) lalu klik **Jelajahi demo**. Dashboard [Ringkasan simulasi](http://127.0.0.1:3181/app?demo=grosir#ringkasan) juga dapat diakses langsung. Aplikasi berjalan di port **3181** agar bisa berdampingan dengan instalasi lokal lama di 3180. Jika diperlukan, gunakan email `demo@funnellens.test` dan sandi `demo123456`, lalu pilih akun Langkah Grosir.

Gunakan `compose.demo.yml` untuk demo ini. File tersebut membangun aplikasi dari source code dan mengimpor SQL saat volume PostgreSQL pertama kali dibuat. File `docker-compose.yml` menyediakan konfigurasi layanan pengembangan biasa. Perubahan tersimpan dalam volume demo. Setiap kali container aplikasi dimulai, kunci sesi baru dibuat sehingga kamu mungkin perlu masuk lagi.

```sh
docker compose -f compose.demo.yml logs --tail=60 app
docker compose -f compose.demo.yml down
```

## Menjalankan langsung dengan Bun

Gunakan Bun 1.4.5, PostgreSQL 18 dengan pg_trgm, klien psql 18, dan Redis 7 atau lebih baru. Siapkan database lokal baru yang kosong. Jalankan perintah berikut dengan akun PostgreSQL yang diizinkan membuat database serta ekstensi. Sesuaikan nama pengguna jika perlu.

```sh
createdb -h 127.0.0.1 -U postgres funnellens_demo
psql -X -h 127.0.0.1 -U postgres -d funnellens_demo -v ON_ERROR_STOP=1 -f data-dummy/funnellens-demo.sql
bun install --frozen-lockfile
```

Salin `.env.example` menjadi `.env`. Isi DATABASE_PASSWORD sesuai PostgreSQL, REDIS_PASSWORD jika diperlukan, dan SECRET dengan nilai acak lokal. Sesuaikan host serta port bila berbeda. Pastikan Redis dan PostgreSQL berjalan. Jalankan `bun run src/index.ts` lalu buka [demo server](http://127.0.0.1:3181/?demo=grosir#ringkasan). SQL sudah memuat skema dan data sehingga tidak perlu menjalankan seed ulang.

## Isi data dan contoh pemeriksaan

- `data-dummy/funnellens-demo.sql` memuat skema PostgreSQL dan dua akun contoh. Seluruh isi dibuat ulang di database kosong khusus untuk paket ini.
- `data-dummy/leads.csv`, `percakapan.csv`, dan `iklan-harian.csv` hanya berisi simulasi Langkah Grosir. Kolom kode menghubungkan lead dengan percakapan. Nominal di CSV memakai rupiah.
- `scripts/scenario-data.ts` dan `scripts/seed-scenario.ts` membangkitkan riwayat 120 hari, 5 campaign, 15 materi, 3.864 lead, 18.687 pesan, dan 772 closing.
- Pada 19–25 November, cek [kebocoran](http://127.0.0.1:3181/?demo=grosir#kebocoran) untuk melihat penurunan balasan CS dan pembelian website. Buka [kejenuhan](http://127.0.0.1:3181/?demo=grosir#kejenuhan) untuk melihat tiga iklan jenuh. Di [prioritas](http://127.0.0.1:3181/?demo=grosir#prioritas) periksa permintaan invoice Nadya dan reservasi Wulan.
- `docs/FunnelLens-lokal.md` menjelaskan cara membaca metrik dan memeriksa tampilan.

Paket ditujukan untuk demo lokal. Akun contoh dan basis data demo menggunakan sandi uji. Jangan membuka layanan ini ke internet atau memasukkan data pelanggan asli. Integrasi Meta, WhatsApp, dan Gemini tidak dibutuhkan untuk meninjau simulasi. Endpoint `/api/healthz` memeriksa proses aplikasi. Endpoint `/api/readyz` dapat mengembalikan 503 karena tidak ada sinkronisasi Meta produksi.
