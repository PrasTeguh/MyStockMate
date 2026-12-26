// Utilitas format angka agar konsisten di seluruh antarmuka.
export function formatQuantity(value) {
  return new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(value);
}
