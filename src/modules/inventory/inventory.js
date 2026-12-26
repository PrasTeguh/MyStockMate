import { getItems, saveItems } from './inventory.service.js';
import { formatQuantity } from '../../utils/format.js';

// Halaman persediaan mengelola input dan daftar barang, bukan detail penyimpanannya.
export function renderInventory(notify) {
  const section = document.createElement('section');
  section.className = 'panel';
  const title = document.createElement('h1');
  title.textContent = 'Persediaan barang';
  const description = document.createElement('p');
  description.className = 'muted';
  description.textContent = 'Data contoh disimpan lokal di perangkat ini.';
  const form = document.createElement('form');
  form.className = 'form-row';
  form.innerHTML = '<input name="name" aria-label="Nama barang" placeholder="Nama barang" required maxlength="60"><input name="quantity" aria-label="Jumlah stok" placeholder="Jumlah" type="number" min="0" required><button class="button" type="submit">Tambah</button>';
  const list = document.createElement('ul');
  list.className = 'inventory-list';

  function refresh() {
    list.replaceChildren();
    getItems().forEach((item) => {
      const row = document.createElement('li');
      const name = document.createElement('span');
      const quantity = document.createElement('strong');
      name.textContent = item.name;
      quantity.textContent = formatQuantity(item.quantity);
      row.append(name, quantity);
      list.append(row);
    });
    if (!list.children.length) {
      const empty = document.createElement('li');
      empty.textContent = 'Belum ada barang. Tambahkan barang pertama Anda.';
      list.append(empty);
    }
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const name = String(data.get('name')).trim();
    const quantity = Number(data.get('quantity'));
    if (!name || !Number.isFinite(quantity) || quantity < 0) return;
    saveItems([...getItems(), { id: crypto.randomUUID(), name, quantity }]);
    form.reset();
    refresh();
    notify('Barang berhasil ditambahkan.');
  });

  section.append(title, description, form, list);
  refresh();
  return section;
}
