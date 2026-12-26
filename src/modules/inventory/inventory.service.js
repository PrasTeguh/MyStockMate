import { readJson, writeJson } from '../../services/storage.js';

const STORAGE_KEY = 'mystockmate.inventory';

// Service persediaan: semua operasi data barang dikumpulkan di file ini.
export function getItems() {
  return readJson(STORAGE_KEY, []);
}

export function saveItems(items) {
  writeJson(STORAGE_KEY, items);
}
