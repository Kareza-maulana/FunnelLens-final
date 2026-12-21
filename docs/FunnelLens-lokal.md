# Panduan FunnelLens lokal

[Buka demo yang terhubung ke server](http://127.0.0.1:3181/?demo=server) di komputer ini. Pada ringkasan, pastikan tertulis **Data contoh dari server · 25 Nov 2026**. Jika tab masih memakai workspace lain, keluar dulu atau buka tautan di tab privat.

## Coba dalam lima menit

1. Buka **Ringkasan** dengan semua campaign selama 7 hari. Dataset awal berisi 112 chat yang dilaporkan Meta, 63 pembelian website, 8 lead yang tercatat dan 1 closing terkonfirmasi. Selisih chat dan lead menunjukkan perbedaan cakupan pencatatan. Angka tersebut tidak membuktikan 104 calon pembeli hilang.
2. Pilih **Deteksi kebocoran**. Bandingkan konversi setiap tahap dengan periode sebelumnya, lalu buka tahap di **Ikhtisar funnel** untuk melihat riwayatnya. Periksa tracking ketika event hilang. Angka per tahap berasal dari beberapa sumber dengan satuan berbeda.
3. Di **Prioritas tindak lanjut**, buka lead yang meminta invoice. Cocokkan saran tindakan dengan percakapan. Urgensi mempertimbangkan pesan terakhir yang menunggu jawaban, minat, keberatan dan tahap penjualan. Antrean juga mencakup lead lama yang aktif dan, untuk akun berjalan, lead hari ini.
4. Di **Papan pipeline**, buka kartu lead, pilih **Closing terkonfirmasi**, isi nilai transaksi dalam satuan mata uang akun dan catat bukti pesanan. Simpan dan muat ulang halaman. Periksa jumlah dan nilai pada kolom closing. Jika keputusan berubah, pindahkan lead kembali ke tahap aktif dan tambahkan alasannya. Riwayat tetap tersimpan. Gunakan **Tidak jadi** untuk peluang yang berakhir tanpa penjualan.
5. Buka **Kejenuhan**. Contoh materi `cr_price_c` memperlihatkan penurunan CTR. Bandingkan frekuensi rata-rata harian serta biaya per hasil selama tujuh hari pertama dan tiga hari terakhir yang terpisah. Uji satu perubahan pada materi agar dampaknya bisa dibandingkan.
6. Buka **Penempatan iklan**. Bandingkan biaya per chat di WhatsApp dan biaya per pembelian di website secara terpisah. Pilih satu campaign untuk mempersempit perbandingan. Di **Laporan**, unduh CSV untuk memeriksa angka per campaign.

## Cara membaca hasil

- Papan dan ringkasan menghitung lead berdasarkan tanggal pertama masuk dengan status penjualan terkini. Nilai closing berasal dari konfirmasi tim. Untuk audit pembayaran, cocokkan dengan buku transaksi.
- Hot, Warm, dan Cold menggambarkan sinyal minat. Di bawah antrean prioritas, rasio historis mengelompokkan lead berdasarkan penilaian pertama yang diterapkan dalam 24 jam sebelum hasil penjualan diketahui. Jendela masuk mencakup 90 hari dan berakhir 14 hari sebelum batas pengamatan. Pembilangnya adalah lead yang closing dalam 14 hari sejak masuk dan masih berstatus closing. Kelompok dengan kurang dari 30 lead hanya menampilkan jumlah. Demo awal belum memiliki riwayat sepanjang ini.
- Perbandingan biaya menurut Meta memakai minimal 100 tayangan dan 10 hasil per posisi per kanal. Angka Hot memakai penilaian yang valid selama 24 jam pertama, dengan waktu pengamatan penuh. Biaya per Hot memerlukan minimal 10 lead yang dinilai dan 100 tayangan. Ini ambang awal produk yang perlu dievaluasi dengan data bisnis.
- Closing WhatsApp per posisi hanya muncul jika data tiap iklan dalam kelompok cocok dengan total belanja dan tayangan serta posisinya tunggal selama periode itu. Ini atribusi dari data penayangan. Akurasi per orang tetap perlu diperiksa. Tanda **—** menandai metrik yang tidak tersedia atau belum memenuhi syarat.
- Rekomendasi materi memakai metrik penayangan dan hasil. Aplikasi tidak menilai isi visual video secara langsung. Uji saran dengan audiens, tujuan, dan periode yang sebanding. Aplikasi tidak mengubah anggaran atau mematikan iklan otomatis.

## Menjalankan demo lokal

Ikuti [panduan instalasi](../MULAI-DI-SINI.md) untuk menjalankan PostgreSQL, Redis, dan aplikasi dengan dataset sintetis. Demo server memakai PostgreSQL dan menyimpan perubahan dalam akun contoh. Perintah `bun run db:seed` mengganti isi akun contoh kecil. Jalankan hanya bila memang ingin mengatur ulang demo. Gunakan `bun run db:scenario` untuk membangkitkan akun Langkah Grosir jika belum tersedia.

## Sebelum menggunakan data bisnis

Buat workspace sendiri melalui pemilih akun, **Masuk ke workspace** lalu **Buat workspace**. Konfigurasikan aplikasi Meta, OAuth, webhook HTTPS WhatsApp, izin akun dan layanan klasifikasi sesuai lingkungan. Verifikasi sumber lewat **Pengaturan** dan cocokkan satu rangkaian nyata dari klik sampai penjualan dengan Ads Manager, pesan WhatsApp, dan catatan transaksi. Periksa juga kampanye dengan beberapa posisi serta transaksi batal. Uji ulang ambang prioritas dan kejenuhan setelah riwayat hasil mencukupi.

[Health](http://127.0.0.1:3181/api/healthz) memeriksa proses server. [Readiness](http://127.0.0.1:3181/api/readyz) juga memeriksa PostgreSQL, Redis, dan kesegaran sinkronisasi. Demo tanpa sinkronisasi Meta yang berhasil dalam 36 jam akan mengembalikan 503 untuk readiness. Pengujian lokal memakai data contoh dan basis data tes terpisah. Koneksi eksternal dan akurasi terhadap hasil bisnis nyata belum divalidasi.

## Menjelajahi insight interaktif

- **Ringkasan** menampilkan hasil dan perubahan dibanding periode lalu. Di demo server, pilih kartu angka untuk membuka halaman terkait. Ganti metrik pada grafik tren dan arahkan penunjuk, ketuk, atau fokuskan titik dengan keyboard. Pilih nama campaign untuk menyaring halaman. Pilih lagi untuk kembali ke semua campaign.
- **Ikhtisar funnel** menampilkan persentase dari tahap sebelumnya. Pilih tahap untuk melihat pemeriksaan yang disarankan. **Deteksi kebocoran** menambahkan grafik riwayat. Saat cakupan tracking terbatas, baca keterangannya sebelum mengambil keputusan.
- **Penempatan iklan** memisahkan WhatsApp dan website. Ganti metrik untuk mengurutkan posisi, lalu pilih satu posisi untuk memeriksa hasilnya. Pada metrik biaya, angka yang lebih kecil berarti lebih hemat.
- **Daftar lead**, **Prioritas tindak lanjut**, **Kecepatan & umur lead** dan **Insight percakapan** menyediakan filter kategori di samping diagram lingkaran. Pilih kategori yang sama sekali lagi atau tekan bagian tengah diagram untuk menghapus filter. Kartu lead membuka bukti percakapan dan formulir hasil penjualan.
- **Kejenuhan** menampilkan perbandingan awal dan terbaru untuk setiap metrik. Pada **Kualitas lead**, diagram sampel menghitung progres menuju 10 lead matang. Setelah data mencukupi, diagram menampilkan rasio Hot. Di **Perbandingan kreatif**, pilih dua materi atau lebih dari jalur yang sama untuk membandingkan biaya dan hasil.
- **Peringatan** dapat disaring berdasarkan urgensi. **Laporan** memberikan pratinjau sebelum ekspor CSV.

Saat berpindah halaman, data analitik yang sama dapat digunakan kembali selama 20 detik di memori tab. Menyimpan perubahan, mengganti akun, atau memuat ulang halaman mengosongkan memori tersebut. Perubahan yang dilakukan anggota tim lain dapat terlihat setelah tab dimuat ulang.

### Memeriksa tampilan

Skrip `bun scripts/check-visual.cjs` memakai Playwright dan Chrome atau Chromium pada server demo lokal. Tetapkan `FUNNELLENS_DEMO_URL=http://127.0.0.1:3181` untuk demo Docker. Tetapkan `PLAYWRIGHT_MODULE` ke folder paket Playwright dan `CHROME_BIN` ke executable Chrome bila keduanya berada di luar lokasi bawaan. Opsional, tetapkan `FUNNELLENS_SCREENSHOTS` ke direktori tangkapan layar. Skrip membuka 17 halaman pada lebar 1440, 390, 768, dan 360 piksel dalam mode server dan simulasi. Beberapa interaksi diuji pada 1440 dan 390 piksel. Skrip ini tidak menyimpan perubahan lead atau menandai peringatan selesai.


## Simulasi bisnis Langkah Grosir

[Buka ringkasan simulasi](http://127.0.0.1:3181/?demo=grosir#ringkasan) atau pilih **Simulasi bisnis** di halaman demo. Akun **Simulasi · Langkah Grosir** terpisah dari Demo Ad Account. Semua nama, toko, chat, iklan, dan transaksi dibuat untuk simulasi lokal. Waktu acuan adalah 25 November 2026 pukul 21.00 WIB agar antrean tidak bertambah tua setiap hari. Perubahan manual disimpan saat pengguna melakukan tindakan. Data simulasi tidak mengubah status sinkronisasi Meta untuk pemeriksaan kesiapan server.

Riwayat 120 hari memuat 5 campaign, 15 materi iklan, 3.864 lead, 18.687 pesan dan 772 closing. Hasil awal berikut berlaku pada filter semua campaign, 19–25 November dibanding 12–18 November 2026. Angka dapat berubah jika pengguna mengubah status lead.

1. **Deteksi kebocoran** pada WhatsApp menunjukkan 201 dari 292 lead dibalas, dibanding 240 dari 277 pada minggu sebelumnya. Buka perbandingan campaign. Penurunan di Grosir sekolah · Jawa mencapai 34,85 poin persentase. Pilih Website untuk melihat 431 keranjang pada masing-masing minggu, dengan pembelian turun dari 158 ke 88.
2. **Prioritas tindak lanjut** menampilkan empat lead yang harus segera direspons. Buka Nadya dari Koperasi Tunas untuk membaca permintaan invoice 50 lusin. Fikri menanyakan total pembayaran dengan ongkir. Wulan ingin menahan stok. Arya meminta nota. Hanya tiga lead yang telah menunggu lebih dari 30 menit dan memenuhi ambang peringatan. Panel minat awal memakai periode historis terpisah supaya masa pengamatan cukup.
3. **Papan pipeline** menunjukkan 20 closing senilai Rp22.262.000 dari lead yang masuk selama tujuh hari tersebut. Gunakan pencarian atau tombol lihat lagi pada tiap tahap. Chat yang dimulai di Meta berjumlah 300. Jumlah kontak unik WhatsApp adalah 292.
4. **Kejenuhan** menunjukkan tiga materi jenuh, satu waspada, dan satu materi baru dengan riwayat terbatas. Pilih Diskon lusinan • 3 warna. CTR turun dari 3,37% menjadi 1,72% dengan frekuensi rata-rata harian naik dari 1,17 ke 2,60.
5. **Penempatan iklan** pada WhatsApp memperlihatkan mengapa metrik perlu dibedakan. Instagram Reels menghasilkan 82 chat, 14 lead Hot dan 9 closing. Instagram Feed menghasilkan 74 chat, 23 lead Hot dan 3 closing. Pilih metrik berbeda untuk melihat urutan posisi berubah.

### Reproduksi lokal

Setelah workspace contoh dan skema tersedia di PostgreSQL lokal, jalankan `bun run db:scenario` dengan konfigurasi lingkungan lokal. Generator di `scripts/scenario-data.ts` memakai angka acak dengan benih tetap. Skrip `scripts/seed-scenario.ts` memasukkan data baru secara transaksional. Jika akun sudah ada, skrip mempertahankan riwayat dan mengevaluasi ulang peringatan. Untuk pengujian visual, setel `FUNNELLENS_DEMO=grosir` sebelum menjalankan skrip pemeriksaan tampilan.
