// Renderer side of the save: sends the serialized save to the main process (atomic file write)
// and reads it back. Two slots: 'manual' (SAUVER) and 'auto' (automatic save on map change).
// Without the Electron bridge (tests in a browser), uses localStorage.
import { getOptions } from '../state/options.js';
import { chooseSave, serializeSave } from './save-format.js';

/**
 * Browser storage keys. The manual one is also the interim save (before prompt 12), still
 * imported once as a version 1 save.
 */
const STORAGE_KEYS = { manual: 'bestiora-save', auto: 'bestiora-autosave' };

function readStoredSave(slot) {
  try {
    return localStorage.getItem(STORAGE_KEYS[slot]);
  } catch {
    return null;
  }
}

/** Writes the game in `slot` ('manual' or 'auto'). Resolves true on success. */
export async function writeGameSave(state, { slot = 'manual' } = {}) {
  const json = serializeSave(state, { options: getOptions() });
  try {
    if (window.bestiora?.save) return (await window.bestiora.save(json, slot)).ok === true;
    localStorage.setItem(STORAGE_KEYS[slot], json);
    return true;
  } catch {
    return false;
  }
}

/**
 * TOUT EFFACER: save, options, activation key and caches, on disk (Electron) and in the browser.
 * The caller reloads the game afterwards.
 */
export async function clearAllData() {
  try {
    await window.bestiora?.clearAllData?.();
  } catch {
    // The browser storage below is still cleared.
  }
  try {
    localStorage.clear();
    sessionStorage.clear();
  } catch {
    // Storage blocked: nothing stored there.
  }
  try {
    if (window.caches) for (const name of await caches.keys()) await caches.delete(name);
    const workers = (await navigator.serviceWorker?.getRegistrations()) ?? [];
    for (const worker of workers) await worker.unregister();
  } catch {
    // No cache storage nor service worker on plain HTTP pages.
  }
}

/** Reads a slot: { status: 'none' | 'ok' | 'backup' | 'corrupt', save?, error? } (see chooseSave). */
export async function readGameSave(slot = 'manual') {
  let files = { main: null, backup: null };
  try {
    if (window.bestiora?.load) files = (await window.bestiora.load(slot)) ?? files;
  } catch {
    // Treated as no save file; the browser save may still exist.
  }
  if (files.main === null && files.backup === null) files = { main: readStoredSave(slot), backup: null };
  return chooseSave(files);
}
