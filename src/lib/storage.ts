import { createJSONStorage, type StateStorage } from 'zustand/middleware';

/**
 * Persistence layer. Version 1 stores progress in the browser's localStorage.
 *
 * To add accounts / cloud sync later, implement StateStorage (getItem / setItem /
 * removeItem, sync or async) against your API and swap it in here — the store
 * and UI do not need to change. The persisted payload is a plain JSON
 * ProgressSnapshot (see store/useStore.ts) keyed by STORAGE_KEY.
 */
export const STORAGE_KEY = 'ailg-mcq-progress';
export const SCHEMA_VERSION = 1;

const memory = new Map<string, string>();
const safeLocal: StateStorage = {
  getItem: (k) => {
    try { return localStorage.getItem(k); } catch { return memory.get(k) ?? null; }
  },
  setItem: (k, v) => {
    try { localStorage.setItem(k, v); } catch { memory.set(k, v); }
  },
  removeItem: (k) => {
    try { localStorage.removeItem(k); } catch { memory.delete(k); }
  },
};

export const progressStorage = createJSONStorage(() => safeLocal);
