/**
 * LocalStorage persistence helpers with safe JSON parsing.
 */

const STORAGE_KEY = 'biteflow_rms_state_v2';
const LEGACY_STORAGE_KEY = 'biteflow_rms_state_v1';

export function loadState() {
  try {
    if (window.localStorage.getItem(LEGACY_STORAGE_KEY)) {
      window.localStorage.removeItem(LEGACY_STORAGE_KEY);
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed;
  } catch (err) {
    console.warn('Failed to load BiteFlow state from localStorage:', err);
    return null;
  }
}

export function saveState(state) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('Failed to save BiteFlow state to localStorage:', err);
  }
}

export function clearState() {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
    window.localStorage.removeItem(LEGACY_STORAGE_KEY);
  } catch (err) {
    console.warn('Failed to clear BiteFlow state from localStorage:', err);
  }
}
