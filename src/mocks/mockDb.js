import { createInitialSeedData } from './seedData';
const DB_STORAGE_KEY = 'bm_marketplace_db_v1';
let memoryCache = null;
export const getDb = () => {
  if (memoryCache) return memoryCache;
  try {
    const raw = localStorage.getItem(DB_STORAGE_KEY);
    if (raw) {
      memoryCache = JSON.parse(raw);
      return memoryCache;
    }
  } catch {
    // Fallback to seed data
  }
  const seeded = createInitialSeedData();
  saveDb(seeded);
  return seeded;
};
export const saveDb = nextDb => {
  memoryCache = nextDb;
  try {
    localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(nextDb));
  } catch {
    // Ignore storage quota errors
  }
  return memoryCache;
};
export const updateDb = updater => {
  const current = getDb();
  const next = updater(structuredClone(current));
  return saveDb(next);
};
export const resetDemoDatabase = () => {
  const fresh = createInitialSeedData();
  saveDb(fresh);
  return fresh;
};
export const simulateDelay = (ms = 120) => {
  return new Promise(resolve => setTimeout(resolve, ms));
};
