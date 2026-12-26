// Komponen navigasi utama; aksi halaman diberikan melalui callback.
export function createHeader(onNavigate) {
  const header = document.createElement('header');
  header.className = 'topbar';
  const brand = document.createElement('div');
  brand.className = 'brand';
  brand.textContent = 'MyStockMate';
  const nav = document.createElement('nav');
  nav.append(makeButton('Ringkasan', () => onNavigate('dashboard')), makeButton('Persediaan', () => onNavigate('inventory')));
  header.append(brand, nav);
  return header;
}

function makeButton(label, action) {
  const button = document.createElement('button');
  button.className = 'button secondary';
  button.textContent = label;
  button.style.marginLeft = '6px';
  button.addEventListener('click', action);
  return button;
}
