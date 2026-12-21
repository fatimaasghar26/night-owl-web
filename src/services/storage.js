// storage.js — tiny helpers around the browser's localStorage.
// All real data now lives in MongoDB; localStorage only keeps small things for
// this browser: the login token and one-time messages ("account deleted").
// localStorage only stores text, so we convert to/from JSON here.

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

// Save a value (any JSON-friendly value)
export function saveData(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value))
  } catch {
    // storage full or blocked — ignore, the site still works for this visit
  }
}
