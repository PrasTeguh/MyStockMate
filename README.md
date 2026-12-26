# MyStockMate

Aplikasi pencatatan stok berbasis Progressive Web App (PWA), menggunakan Vanilla JavaScript dan native ES Modules tanpa Vite atau proses build.

## Teknologi

- HTML, CSS, dan JavaScript standar.
- Native ES Modules yang dimuat langsung oleh browser.
- PWA: Web App Manifest dan Service Worker.
- GitHub Pages: dapat dipublikasikan langsung dari branch `main` dan folder root.

## Menjalankan proyek

Tidak membutuhkan instalasi dependency atau Node.js. Buka repository melalui GitHub Pages atau jalankan server HTTP statis lokal (contohnya ekstensi Live Server pada editor).

> Jangan membuka `index.html` langsung dengan protokol `file://`, karena browser membatasi ES Modules dan Service Worker. Gunakan server HTTP lokal.

## Deployment GitHub Pages

1. Buka **Settings → Pages**.
2. Pada **Build and deployment**, pilih **Deploy from a branch**.
3. Pilih branch `main` dan folder `/(root)`, lalu klik **Save**.

Lihat `docs/ARCHITECTURE.md` untuk penjelasan struktur dan tanggung jawab setiap modul.
