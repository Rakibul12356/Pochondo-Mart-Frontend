import { createInitialSeedData } from './seedData';

const DB_STORAGE_KEY = 'bm_marketplace_db_v7';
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

const ensureVendorPayoutMethods = (db) => ({
  ...db,
  vendors: (db?.vendors || []).map((v) => {
    if (Array.isArray(v.payoutMethods) && v.payoutMethods.length) return v;
    const info = v.payoutInfo || {};
    return {
      ...v,
      payoutMethods: [
        {
          id: `pm-${v.id}-1`,
          method: info.method || 'bKash',
          accountNumber: info.accountNumber || v.phone || '',
          accountName: info.accountName || v.ownerName || v.storeName || '',
          bankName: info.bankName || '',
          label: info.method || 'Primary',
          isDefault: true,
        },
      ],
    };
  }),
});

const ensureCollections = (db) => {
  const seeded = createInitialSeedData();
  return ensureVendorPayoutMethods({
    ...db,
    returnRequests: Array.isArray(db?.returnRequests) ? db.returnRequests : [],
    disputes: Array.isArray(db?.disputes) ? db.disputes : [],
    settings: {
      ...seeded.settings,
      ...(db?.settings || {}),
    },
  });
};

const migrateDb = (db) => ensureCollections(ensureHeroSlides(db));

const tryParse = (key) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const getDb = () => {
  if (memoryCache) return memoryCache;
  const current = tryParse(DB_STORAGE_KEY);
  if (current) {
    memoryCache = migrateDb(current);
    saveDb(memoryCache);
    return memoryCache;
  }
  const legacy =
    tryParse('bm_marketplace_db_v6') || tryParse('bm_marketplace_db_v5');
  if (legacy) {
    memoryCache = migrateDb(legacy);
    saveDb(memoryCache);
    return memoryCache;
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
