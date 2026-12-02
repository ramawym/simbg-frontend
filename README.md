# SIMBG Frontend A02

Satu proyek Vue 3, TypeScript, Vite, dan Tailwind CSS untuk Profile dan MBG1 sampai MBG5. Setiap modul punya rute dan halaman awal sendiri.

## Menjalankan frontend

Gunakan Node.js 22.18+ dalam seri 22 atau Node.js 24.12+.

```sh
npm ci
npm run dev
```

Buka http://localhost:5173. Jalankan `npm run build` untuk memeriksa tipe dan menghasilkan build di `dist/`.

Masuk di `/login` dengan akun dari backend Profile (`VITE_PROFILE_URL`, bawaan `http://localhost:8080`).

Modul MBG4 mengakses backend melalui `/mbg4-api`: Vite meneruskannya ke `http://localhost:8084` (dapat diubah dengan `MBG4_PROXY_TARGET`), sedangkan Vercel memakai rewrite di `vercel.json`. Jika tersedia endpoint backend HTTPS langsung, `VITE_MBG4_API_URL` dapat diisi saat build; jangan gunakan URL HTTP langsung pada frontend HTTPS.
Setelah masuk, klik nama modul untuk membuka berandanya dan tombol panah untuk melihat submenu sesuai role akun.
Profil dan menu akun ada di bagian bawah sidebar. Distribusi Porsi memakai `VITE_MBG3_API_URL` (bawaan `http://localhost:8083`).

Modul MBG1 memakai sesi Profile dan tersedia di `/mbg1`. Vite meneruskan `/mbg1-api/api/dapur` ke MBG3 pada port 8083, dan rute API publik home, kelompok, bahan-baku, resep, serta menu ke MBG1 pada port 8081. Untuk mengganti alamat lokal, isi `MBG1_DAPUR_PROXY_TARGET` atau `MBG1_PROXY_TARGET` di `.env.local`. Saat deployment melalui satu domain, teruskan hanya rute publik yang sama di reverse proxy dan hapus prefiks `/mbg1-api` sebelum meneruskan request. Jika deployment sudah memiliki base URL yang bisa dijangkau browser dan CORS yang sesuai, gunakan `VITE_MBG1_API_URL` dan variabel bersama `VITE_MBG3_API_URL` saat build. Nilainya tidak perlu diakhiri `/api`.

## Design system

- Palet BGN dan kelas bersama ada di `src/shared/style.css`. Pakai `simbg-card`, `simbg-button`, `simbg-field`, `simbg-input`, dan `simbg-table` untuk pola yang berulang. Bungkus tabel dengan `simbg-table-wrap` agar bisa digulir.
- Pasang `simbg-scroll` pada elemen dengan `overflow-y-auto` atau `overflow-x-auto` untuk scrollbar bertema BGN. Tambahkan `data-scroll-theme="dark"` di latar gelap seperti sidebar. `simbg-table-wrap` sudah memakai gaya ini.
- Tombol punya varian `secondary`, `ghost`, dan `danger` melalui `data-variant`. Badge dan alert memakai `data-tone` dengan nilai `brand`, `success`, `info`, `warning`, atau `danger`.
- Layout dan navigasi bersama ada di `src/app/App.vue` dan `src/app/AppSidebar.vue`. Label dan ikon modul mengikuti konfigurasi di `src/modules/<modul>/index.ts`.
- `AppIcon.vue` memakai ikon Lucide yang dibundel secara lokal. Daftar ikon ada di `src/shared/icon-names.ts`.
- Dashboard di `src/app/HomeView.vue` memakai data contoh dan memperlihatkan pola kartu ringkasan, pencarian, tabel, dan badge status.

## Pembagian modul

| Modul | Folder | Rute | Port backend lokal |
| --- | --- | --- | --- |
| Profile | `src/modules/profile/` | `/profile` | 8080 |
| MBG1 Dapur dan Menu | `src/modules/mbg1/` | `/mbg1` | 8081 |
| MBG2 Sekolah dan Penerima Manfaat | `src/modules/mbg2/` | `/mbg2` | 8082 |
| MBG3 Distribusi Porsi | `src/modules/mbg3/` | `/mbg3` | 8083 |
| MBG4 Pengadaan dan Persediaan Dapur | `src/modules/mbg4/` | `/mbg4` | 8084 |
| MBG5 Anggaran dan Tagihan | `src/modules/mbg5/` | `/mbg5` | 8085 |

## Cara kerja tim

1. Buat branch fitur dari `main`, misalnya `feat/mbg1-menu`.
2. Taruh halaman, komponen, dan integrasi API yang khusus untuk fitur di folder modul masing-masing.
3. Atur submenu dan role di daftar `menu` pada `src/modules/<modul>/index.ts`. Path relatif `resep` di MBG1 menjadi `/mbg1/resep`. Modul yang memakai `ruteMenu` bisa memasang halaman fitur di argumen kedua dengan path yang sama. Untuk rute aksi yang terdaftar langsung, isi `meta.roles` sesuai izin halaman.
4. Gunakan `<style scoped>` untuk gaya khusus halaman. Koordinasikan perubahan pada `src/app/`, `src/shared/`, dan dependency dengan tim karena berpengaruh ke semua modul.
5. Jalankan `npm run build`, lalu buka merge request ke `main`.

Saat menambahkan integrasi API, simpan alamat backend lokal di `.env.local` jika perlu dikonfigurasi. Atur CORS backend untuk mengizinkan origin `http://localhost:5173`. Aplikasi menggunakan history mode. Jika dihosting, arahkan URL halaman frontend ke `index.html`.
