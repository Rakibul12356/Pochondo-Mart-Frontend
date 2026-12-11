import axiosInstance, { USE_MOCK_API } from '@/api/axiosInstance';
import { getDb, simulateDelay, updateDb } from '@/mocks/mockDb';
import { slugify } from '@/utils/formatters';

const normalizeSubcategories = (subs = []) =>
  (subs || [])
    .filter((s) => s?.name?.trim())
    .map((s, idx) => ({
      id: s.id || `sub-${Date.now()}-${idx}`,
      name: s.name.trim(),
      otherName: (s.otherName || '').trim(),
      description: (s.description || '').trim(),
      isActive: s.isActive !== false,
    }));

export const categoryApi = {
  getAll: async () => {
    if (!USE_MOCK_API) {
      return axiosInstance.get('/categories');
    }
    await simulateDelay(70);
    const db = getDb();
    return db.categories.map((cat) => {
      const productCount = db.products.filter((p) => p.categoryId === cat.id).length;
      const subcategories = (cat.subcategories || []).map((sub) => ({
        ...sub,
        productCount: db.products.filter((p) => p.subcategoryId === sub.id).length,
      }));
      return {
        ...cat,
        otherName: cat.otherName || '',
        subcategories,
        productCount,
      };
    });
  },
  create: async (payload) => {
    if (!USE_MOCK_API) {
      return axiosInstance.post('/categories', payload);
    }
    await simulateDelay(130);
    const newCat = {
      id: `cat-${Date.now()}`,
      name: payload.name,
      otherName: payload.otherName || '',
      slug: slugify(payload.name),
      description: payload.description,
      commissionRate: Number(payload.commissionRate) || 0,
      isCommissionActive: payload.isCommissionActive ?? true,
      isFeatured: payload.isFeatured ?? true,
      color: '#4f46e5',
      bg: '#eef2ff',
      subcategories: normalizeSubcategories(payload.subcategories),
      createdAt: new Date().toISOString(),
    };
    updateDb((draft) => {
      draft.categories.push(newCat);
      return draft;
    });
    return newCat;
  },
  update: async (id, updates) => {
    if (!USE_MOCK_API) {
      return axiosInstance.patch(`/categories/${id}`, updates);
    }
    await simulateDelay(130);
    let updated = null;
    updateDb((draft) => {
      const idx = draft.categories.findIndex((c) => c.id === id);
      if (idx === -1) throw new Error('Category not found');
      const next = {
        ...draft.categories[idx],
        ...updates,
        commissionRate:
          updates.commissionRate !== undefined
            ? Number(updates.commissionRate)
            : draft.categories[idx].commissionRate,
      };
      if (updates.subcategories) {
        next.subcategories = normalizeSubcategories(updates.subcategories);
      }
      if (updates.name) {
        next.slug = slugify(updates.name);
      }
      draft.categories[idx] = next;
      updated = draft.categories[idx];
      return draft;
    });
    return updated;
  },
  remove: async (id) => {
    if (!USE_MOCK_API) {
      return axiosInstance.delete(`/categories/${id}`);
    }
    await simulateDelay(120);
    const db = getDb();
    const inUse = db.products.some((p) => p.categoryId === id);
    if (inUse) {
      throw new Error('Cannot delete category with existing products.');
    }
    updateDb((draft) => {
      draft.categories = draft.categories.filter((c) => c.id !== id);
      return draft;
    });
    return {
      success: true,
    };
  },
};
