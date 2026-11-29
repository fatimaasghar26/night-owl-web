// storage.js — tiny helpers around the browser's localStorage.
// localStorage only stores text, so we convert to/from JSON here.
// Only files in src/services/ should use this; pages call services instead.
// (When we move to Firebase, the services change — the pages don't.)

const PREFIX = 'nightowl_' // keeps our keys separate from other sites' data

// Read a value; return `fallback` if it's missing or broken
export function loadData(key, fallback) {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback // private mode or corrupted data — don't crash the page
  }
}

// Save a value (any array/object)
export function saveData(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value))
  } catch {
    // storage full or blocked — ignore, the site still works for this visit
  }
}

// Make a simple unique id like "fb_lq8x2k_3f9a"
export function makeId(prefix) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`
}
