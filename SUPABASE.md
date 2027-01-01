# Aktivasi login PotaTest

Untuk instalasi di [GitHub Pages](https://syadsyaa.github.io/potatest/), tabel progres, URL tujuan, dan variabel build sudah disiapkan. Pemilik aplikasi perlu membuat dua klien OAuth. Masing-masing bisa diaktifkan terpisah. PotaTest memeriksa penyedia yang aktif setiap kali dialog **Masuk** dibuka.

| Pengaturan | Nilai untuk PotaTest |
| --- | --- |
| Homepage, Site URL dan Redirect URLs di Supabase | `https://syadsyaa.github.io/potatest/` |
| Authorized JavaScript origins di Google | `https://syadsyaa.github.io` |
| Authorized redirect URI di Google dan Authorization callback URL di GitHub | `https://vvocallatajacgcmbipm.supabase.co/auth/v1/callback` |

## Google

1. Di [Google Auth Platform](https://console.cloud.google.com/auth/overview), pilih atau buat proyek PotaTest. Lengkapi **Branding**, alamat dukungan dan **Audience**. Untuk pengguna publik pilih **External**. Jika masih dalam mode **Testing**, tambahkan akun uji.
2. Gunakan cakupan identitas dasar untuk email, profil, dan OpenID. Di [Clients](https://console.cloud.google.com/auth/clients), buat **Web application**. Isi origin dan redirect URI sesuai tabel.
3. Buka [Supabase Auth Providers](https://supabase.com/dashboard/project/vvocallatajacgcmbipm/auth/providers), pilih **Google**, aktifkan, masukkan Client ID dan Client Secret Google, lalu simpan. Uji dengan akun yang diizinkan sebelum menerbitkan aplikasi Google untuk publik.

[Panduan resmi Google di Supabase](https://supabase.com/docs/guides/auth/social-sign-in/auth-google)

## GitHub

1. Masuk dengan akun pemilik aplikasi. Buka [New OAuth App](https://github.com/settings/applications/new). Gunakan nama PotaTest. Isi Homepage URL dan Authorization callback URL sesuai tabel. Pilih **Register application**.
2. Salin Client ID dan buat Client Secret. Masukkan keduanya langsung ke pengaturan **GitHub** di [Supabase Auth Providers](https://supabase.com/dashboard/project/vvocallatajacgcmbipm/auth/providers). Aktifkan dan simpan.

[Panduan resmi GitHub di Supabase](https://supabase.com/docs/guides/auth/social-sign-in/auth-github)

Jangan kirim client secret melalui chat atau menyimpannya di repo, frontend, maupun variabel build. Hanya Supabase Auth yang memerlukan secret tersebut. Mengaktifkan penyedia tidak memerlukan deploy ulang.

## Verifikasi

1. Buka beranda, jawab satu soal sebagai tamu, lalu pilih **Masuk**. Setelah proses login selesai, pilih **Akun → Salin progres tamu ke akun** jika akun masih kosong. Salinan lokal tetap ada.
2. Pilih jawaban dan tunggu **Tersimpan di akun**. Buka situs di browser lain dengan akun yang sama. Periksa urutan soal, jawaban, timer, dan riwayat. Ulangi untuk kedua penyedia.
3. Keluar dan periksa bahwa progres tamu kembali. Uji akun dengan alamat email lain untuk memeriksa pemisahan data.

Progres mencakup riwayat dan satu sesi aktif. Perubahan dikirim setelah setiap aksi. Saat tab aktif, aplikasi memeriksa versi server setiap 30 detik dan ketika tab kembali terlihat. Jika dua perangkat mengubah progres bersamaan, pilih satu versi lengkap. Riwayat tidak digabung otomatis. Saat koneksi putus, jangan tutup tab sebelum sinkronisasi selesai. Draf tertunda memakai penyimpanan sesi tab jika tersedia.

## Instalasi lain

Buat proyek Supabase sendiri, jalankan [migrasi SQL](supabase/migrations/20270101000100_potatest_progress.sql) sekali, dan atur Site URL serta daftar redirect di Supabase Auth sesuai alamat situs. Sesuaikan callback OAuth dengan proyek baru. Pastikan Data API mengizinkan tabel public.potatest_progress dengan RLS aktif.

Atur variabel Actions `SUPABASE_URL` dan `SUPABASE_PUBLISHABLE_KEY` (awalan `sb_publishable_`), lalu jalankan workflow Publish PotaTest. Keduanya menjadi bagian dari berkas publik. Untuk pengembangan lokal, gunakan proyek uji, izinkan `http://127.0.0.1:4173/` di proyek itu dan ekspor kedua variabel di shell sebelum `npm start`. Tanpa keduanya, hanya mode tamu tersedia.

Semua situs dalam origin GitHub Pages yang sama berbagi penyimpanan browser. Gunakan domain khusus jika ada proyek lain yang tidak tepercaya di origin tersebut.
