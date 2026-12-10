// Preferences saved in this browser only.
const KEY = "stylehub-admin-low-stock";

export function getLowStockLimit() {
  const saved = Number(localStorage.getItem(KEY));
  return Number.isInteger(saved) && saved > 0 ? saved : 10;
}

export function setLowStockLimit(value) {
  localStorage.setItem(KEY, String(value));
}
