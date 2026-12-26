import { renderDashboard } from '../modules/dashboard/dashboard.js';
import { renderInventory } from '../modules/inventory/inventory.js';
import { createHeader } from '../components/header.js';
import { createToast } from '../components/toast.js';

// Kerangka aplikasi dan navigasi antarhalaman.
export function createApp(root) {
  if (!root) throw new Error('Elemen #app tidak ditemukan.');
  const shell = document.createElement('div');
  shell.className = 'app-shell';
  const content = document.createElement('main');
  const toast = createToast();

  shell.append(createHeader(showPage), content, toast.element);
  root.replaceChildren(shell);

  function showPage(page = 'dashboard') {
    content.replaceChildren(
      page === 'inventory'
        ? renderInventory(toast.show)
        : renderDashboard(() => showPage('inventory'))
    );
  }
  showPage();
}
