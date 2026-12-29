# Perubahan

Ditampilkan di `/dashboard/changelog`. Versi terbaru di atas, setiap versi mulai dengan `## `.

## 3.0.0

Situs, API, dan basis datanya dibuat ulang dari awal.

- 🔑 Masuk dengan Discord, email dan kata sandi, atau kunci sandi (passkey). Akunmu untuk semua peladen
- 🎬 Tandai posisi dan rilis langsung dari daftar proyek
- 📌 Saring proyek yang masih menunggu tugasmu, atau yang siap rilis
- 📅 Tanggal rilis yang diubah manual tidak tertimpa saat diperbarui dari AniList, TMDb, atau VNDB
- ⏩ Geser tanggal satu episode bersama semua episode setelahnya, atau hapus tanggalnya
- ➕ Tambah proyek dalam satu halaman: cari judulnya, lalu atur jumlah episode, tanggal, dan stafnya sekaligus
- 🔎 Tekan Ctrl+K (atau ⌘K) untuk langsung membuka proyek, halaman, atau peladen mana pun
- 🧑‍🤝‍🧑 Salin staf dari proyek lain
- 🙋 Pilih orang lain untuk mengerjakan satu episode saja
- ✅ Halaman tugas: semua yang masih menunggumu di setiap peladen, yang siap rilis, dan yang macet
- 🗓️ Kalender rilis mingguan dari tahun ke tahun, bisa juga dibuka di aplikasi kalender
- ☑️ Ubah banyak episode atau posisi sekaligus, pengumumannya cukup satu pesan
- 🎮 Gim, novel visual, film, dan buku punya halaman sendiri tanpa episode
- 🎞️ Film berisi beberapa cerita bisa digarap per bagian, semuanya terlihat langsung di daftar proyek
- 🔗 Judul untuk setiap episode dan tautan untuk setiap rilisan
- 👥 Cari orang dari peladen Discord, tidak perlu lagi menyalin ID
- 🤝 Undang peladen lain untuk kolaborasi dengan mencari namanya, tanpa kode
- 📰 Pratinjau umpan RSS sebelum ditambahkan, seperti yang akan tampil di Discord
- 🔐 Hak akses untuk setiap anggota, dan kunci API untuk program lain
- 📢 Berita naoTimes langsung di dasbor
- 📜 Log untuk admin setiap peladen: siapa mengubah apa, dan kapan
- 🌏 Tampilan baru dalam tujuh bahasa, dengan mode terang dan gelap
- 🌸 Logo baru

## 1.4.1

- 🎨 Support custom role (selain TL dsb)
- 🔧 Perbaikan design embed

## 1.4.0

- 🆕🎉 Discord OAuth2 Login
- 🎨 Perbaikan design embed
  - Tambah bagian kolaborasi
  - Perbaikan note/alasan
- 🔧 Bug Fixing
- 🤔 Migrasi ke iron-session untuk session handling
- ⚡ Bumping berbagai macam dependencies

## 1.3.1

- ⚡ Bumping berbagai macam dependencies
- 🔧 Bug Fixing

## 1.3.0

Edisi tugas kuliah.

- ⚡ Bumping berbagai macam dependencies
- 🤖 Perubahan ORM dari Mongoose ke Prisma
- 🔧 API dibuat lebih konsisten

## 1.2.0

- 🤝 Lakukan kolaborasi dengan peladen lain via website

Anda dapat melakukan inisiasi kolaborasi baru, membatalkan kode kolaborasi, dan memputuskan kolaborasi melalui website sekarang!

## 1.1.3

- 🚀 Embed generator sekarang berubah lebih cepat dengan menggunakan `postMessage`
- ✏ Ubah jumlah episode sebuah proyek melalui website langsung!
- ✨ Beberapa penyesuaian backend agar keliatan lebih professional :)

## 1.1.2

- 🎇 Indikator loading ketika loading antar laman
- 🏎 Menggunakan [`Preact`](https://preactjs.com/) di Production build, alternatif lebih cepat dan ringan.
- 🐛 Bugs squashing bonanza.

## 1.1.1

- 📽 Animasi antar Views
- 📽 Animasi beberapa komponen biar lebih menarik :D
- 👓 Dark mode sekarang lebih dark (untuk input dan sebagainya)
- 🐛 Perbaikan bugs dan kebodohan dev.

## 1.1.0

- 📰 Penambahan FansubRSS di Website
- 🔍 Penambahan tooling untuk memeriksa error lebih cepat.
- 🐛 Memperbaiki beberapa bugs

## 1.0.0

Kodenama: [To the Moon](https://en.wikipedia.org/wiki/GameStop_short_squeeze)

- 🚀 Migrasi ke [Next.js](https://nextjs.org/)
- 📰 Penambahan laman FansubRSS **[Akan datang]**
- 🔃 _Loading indicator_ ketika mengsubmit sesuatu
- 🚫 Menulis parafrasa tambahan sebelum menghapus server
- 🕶 Dark mode segalanya, hampir semua komponen memiliki versi "gelap"-nya

## 0.2.0

Kodenama: /shrug

- 👤 Menambah/Menghapus Admin
- 📺 Menambah/Menghapus Alias untuk Proyek
- 💥 Menghapus server dari Database

## 0.1.0

Kodenama: [Inugami Korone](https://www.youtube.com/channel/UChAnqc_AY5_I3Px5dig3X1Q)

- Versi pertama dari website ini
- 📺 Menambah Proyek Baru
- 👀 Melihat Proyek yang masih dikerjakan maupun yang sudah
- 📈 Statistik
- ✏ Merubah status episode dengan mudah
- 👯‍♂️ Merubah staff (masih harus tetap mengambil User Discord ID)
- ✨ Embed untuk Website! (Akses di Pengaturan)
