// Modul ringkasan hanya mengatur tampilan dan navigasi.
export function renderDashboard(onOpenInventory) {
  const section = document.createElement('section');
  section.className = 'panel';
  section.innerHTML = `
    <p class="muted">RUANG KERJA</p>
    <h1>Ringkasan persediaan</h1>
    <p class="muted">Selamat datang di MyStockMate. Mulai dengan mengelola daftar barang.</p>
    <div class="stats">
      <div class="stat"><span class="muted">Modul</span><strong>01</strong><span>Persediaan</span></div>
      <div class="stat"><span class="muted">Mode</span><strong>PWA</strong><span>Siap dikembangkan</span></div>
    </div>
    <p><button class="button" type="button">Buka persediaan</button></p>`;
  section.querySelector('button').addEventListener('click', onOpenInventory);
  return section;
}
