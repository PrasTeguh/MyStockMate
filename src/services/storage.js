// Pembungkus localStorage agar detail penyimpanan tersentralisasi.
export function readJson(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value === null ? fallback : JSON.parse(value);
  } catch (error) {
    console.warn('Data lokal tidak dapat dibaca:', error);
    return fallback;
  }
}

export function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error('Data lokal tidak dapat disimpan:', error);
    throw error;
  }
}
