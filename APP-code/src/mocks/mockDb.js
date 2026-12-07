import AsyncStorage from '@react-native-async-storage/async-storage';
import { createInitialSeedData } from './seedData';

const DB_STORAGE_KEY = 'bm_marketplace_db_rn_v1';
let memoryCache = null;
let readyPromise = null;

const ensureCollections = (db) => {
  const seeded = createInitialSeedData();
  return {
    ...db,
    returnRequests: Array.isArray(db?.returnRequests) ? db.returnRequests : [],
    disputes: Array.isArray(db?.disputes) ? db.disputes : [],
    heroSlides: db?.heroSlides?.length ? db.heroSlides : seeded.heroSlides,
    settings: { ...seeded.settings, ...(db?.settings || {}) },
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
  };
};

export const initDb = async () => {
  if (memoryCache) return memoryCache;
  if (readyPromise) return readyPromise;
  readyPromise = (async () => {
    try {
      const raw = await AsyncStorage.getItem(DB_STORAGE_KEY);
      if (raw) {
        memoryCache = ensureCollections(JSON.parse(raw));
        await AsyncStorage.setItem(DB_STORAGE_KEY, JSON.stringify(memoryCache));
        return memoryCache;
      }
    } catch {
      // fall through to seed
    }
    memoryCache = createInitialSeedData();
    await AsyncStorage.setItem(DB_STORAGE_KEY, JSON.stringify(memoryCache));
    return memoryCache;
  })();
  return readyPromise;
};

export const getDb = () => {
  if (!memoryCache) {
    memoryCache = createInitialSeedData();
  }
  return memoryCache;
};

export const saveDb = (nextDb) => {
  memoryCache = nextDb;
  AsyncStorage.setItem(DB_STORAGE_KEY, JSON.stringify(nextDb)).catch(() => {});
  return memoryCache;
};

export const updateDb = (updater) => {
  const current = getDb();
  const next = updater(structuredClone(current));
  return saveDb(next);
};

export const resetDemoDatabase = async () => {
  const fresh = createInitialSeedData();
  saveDb(fresh);
  return fresh;
};

export const simulateDelay = (ms = 120) =>
  new Promise((resolve) => setTimeout(resolve, ms));
