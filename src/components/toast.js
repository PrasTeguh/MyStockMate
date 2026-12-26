// Notifikasi sederhana untuk memberi umpan balik setelah aksi pengguna.
export function createToast() {
  const element = document.createElement('p');
  element.className = 'toast';
  element.setAttribute('role', 'status');
  return {
    element,
    show(message) { element.textContent = message; }
  };
}
