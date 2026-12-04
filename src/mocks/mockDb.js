import { createInitialSeedData } from './seedData';

const DB_STORAGE_KEY = 'bm_marketplace_db_v5';
let memoryCache = null;

const ensureHeroSlides = (db) => {
  const seeded = createInitialSeedData();
  if (!db?.heroSlides?.length) {
    return {
      ...db,
      heroSlides: seeded.heroSlides,
    };
  }
  const seededMap = Object.fromEntries(seeded.heroSlides.map((s) => [s.id, s.imageUrl]));
  const upgradedSlides = db.heroSlides.map((s) =>
    typeof s.imageUrl === 'string' &&
    (s.imageUrl.startsWith('/hero/slide-') ||
      s.imageUrl.includes('photo-1483985988635-f9b9358e0c93') ||
      s.imageUrl.includes('photo-1445205170230-053b83016050')) &&
    seededMap[s.id]
      ? { ...s, imageUrl: seededMap[s.id] }
      : s
  );
  return {
    ...db,
    heroSlides: upgradedSlides,
  };
};

export const getDb = () => {
  if (memoryCache) return memoryCache;
  try {
    const raw = localStorage.getItem(DB_STORAGE_KEY);
    if (raw) {
      memoryCache = ensureHeroSlides(JSON.parse(raw));
      saveDb(memoryCache);
      return memoryCache;
    }
  } catch {
    // Fallback to seed data
  }
  const seeded = createInitialSeedData();
  saveDb(seeded);
  return seeded;
};

export const saveDb = (nextDb) => {
  memoryCache = nextDb;
  try {
    localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(nextDb));
  } catch {
    // Ignore storage quota errors
  }
  return memoryCache;
};

export const updateDb = (updater) => {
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
  return new Promise((resolve) => setTimeout(resolve, ms));
};
