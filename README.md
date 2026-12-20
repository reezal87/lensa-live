# LENSA Live

PWA Bahasa Malaysia, pemprosesan pada peranti. Tiada backend analisis, telemetri, muat naik media, pangkalan data sesi atau storan media secara lalai. Hanya fail aplikasi dan model dicache oleh service worker. Statistik dan rakaman pilihan berada dalam memori; eksport memerlukan tindakan pengguna.

## Ciri versi awal
- Kamera belakang/hadapan atau mikrofon sahaja.
- MediaPipe Face Landmarker (478 titik jika model mengeluarkannya): EAR, calon kelipan, bukaan bibir, condong 2D. Pilih sasaran dengan mengetik wajah; tiada pengecaman identiti.
- Pose Landmarker Lite pilihan: rangka badan dan condong bahu, hanya jika kedudukan hidung sepadan dengan sasaran wajah.
- Audio RMS dBFS dan nada autokorelasi bersaringan 65–450 Hz. Tiada pengasingan penutur.
- Empat indeks heuristik, rujukan 15 saat awal dan baseline kumulatif sesi. Tiada pengesahan psikologi atau penentuan menipu/niat.
- Tangkap layar PNG dengan video dan ukuran semasa; rakaman graf+audio jika canvas capture disokong, jika tidak rakaman asal. Format berdasarkan MediaRecorder.isTypeSupported, MP4 atau WebM.
- Eksport CSV/JSON dan laporan boleh cetak/simpan PDF melalui pelayar.
- Jeda/latar menghentikan input. Tamat mengosongkan data sementara. Rakaman pilihan terhad kira-kira 3 minit/64 MB; masa aktif sesi 30 minit.

## Belum tersedia
Transkripsi, kadar perkataan seminit dan pengasingan penutur. Semua ukuran yang tidak tersedia dilabel T/D.

## Jalankan dan semak
Buildless. `dist` ialah direktori statik. Gunakan HTTPS atau localhost untuk kamera dan service worker.

```
node checks/metrics.test.mjs
node --check dist/app.mjs
node --check dist/sw.js
```

Versi MediaPipe Web dipinkan kepada `0.10.22-rc.20250304`; sumber npm disimpan sendiri dalam `dist/assets`. Model diperoleh dari Google:
- https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/latest/face_landmarker.task
- https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task

Ketepatan bukan dijamin. Autokorelasi bukan kebarangkalian yang ditentukur; aktiviti audio berasaskan tenaga boleh dipengaruhi hingar dan bukan VAD pertuturan terlatih. Perbandingan visual ialah terhadap sasaran semasa, audio terhadap campuran dalam sesi. Sampel nominal 0.5 s, bergantung pada prestasi peranti. Skor memanaskan sekurang-kurangnya 15 s dan memerlukan sampel mencukupi; jurang tidak diisi.

## Pengesahan dan had
Ujian unit meliputi sinus 85/132/220/350 Hz pada 16/44.1/48 kHz, RMS, data tiada, skor dan CSV. UI tab, panduan dan keadaan awal disemak pada pelayar awan. Pelayar tersebut tidak menyediakan WebGL untuk menjalankan model wajah/badan; keadaan gagal dikenali dan tiada data palsu dijana. MediaPipe perlu diuji pada iPhone/Android sebenar, termasuk prestasi, rakaman, eksport dan penamatan semua trek. Pemasangan dan penggunaan tanpa talian pada telefon belum disahkan.

Aplikasi tidak menggunakan rahsia, API key atau pengesahan luaran untuk analisis. Hosting private mengawal siapa boleh membuka laman; ia tidak menerima media analisis.

## GitHub Pages

PWA ini menyokong akar domain dan subfolder projek seperti `/lensa-live/`. Cache hanya dibersihkan dalam skop aplikasi ini; PWA lain pada domain GitHub pengguna tidak terjejas.

Workflow `.github/workflows/pages.yml` menjalankan ujian dan menyediakan aset rasmi yang disahkan SHA-256. Fail model dan runtime besar dimuat turun semasa build, kemudian dilayan daripada laman aplikasi. Tiada media sesi dihantar kepada GitHub atau Google untuk analisis. Permintaan fail aplikasi/model biasa tetap diperlukan, terutama pada pembukaan pertama.

Aktifkan **Settings → Pages → Source: GitHub Actions**. Build boleh dijalankan pada repositori peribadi; job penerbitan sengaja dilangkau selagi repositori peribadi. Pada pelan semasa, penerbitan GitHub Pages memerlukan repositori awam. Keterlihatan mesti ditukar hanya dengan persetujuan pemilik. Selepas Pages dikonfigurasi, jalankan workflow melalui **Actions → Deploy LENSA Live → Run workflow**. Push seterusnya ke `main` menerbitkan kemas kini secara automatik.

Untuk pratonton tempatan, jalankan `python3 scripts/prepare-assets.py`. CSP disediakan dalam HTML kerana GitHub Pages tidak menyokong fail `_headers`. Tiada rakaman pengguna, data sesi, token, atau identiti projek Sites diperlukan dalam repositori.


## Pembaikan kamera v0.2

Pratonton video tidak lagi menunggu model analisis atau AudioContext. Video dipaparkan dengan atribut muted/autoplay/playsinline yang ditetapkan pada elemen. Main balik yang disekat mempunyai butang manual; audio yang belum aktif boleh diaktifkan melalui sentuhan pengguna. Mod Kamera sahaja boleh dipilih apabila akses mikrofon menghalang permintaan gabungan. Izin yang ditolak tidak dicuba semula secara automatik.

Panel diagnostik membezakan HTTPS, API media, polisi halaman dan nama ralat tangkapan. Kamera/mikrofon masih memerlukan izin pengguna. Pautan penuh dalam Safari/Chrome disyorkan jika paparan dalam aplikasi menyekat akses. Ujian simulasi meliputi model/autoplay yang belum selesai, penolakan izin, polisi disekat, dan penamatan trek; ujian kamera fizikal iPhone/Android masih diperlukan.
