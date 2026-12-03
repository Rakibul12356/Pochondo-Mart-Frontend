import axiosInstance, { USE_MOCK_API } from '@/api/axiosInstance';
import { getDb, simulateDelay, updateDb } from '@/mocks/mockDb';
import { slugify } from '@/utils/formatters';

export const categoryApi = {
  async getAll() {
    if (!USE_MOCK_API) {
      return axiosInstance.get('/categories');
    }
    await simulateDelay(70);
    const db = getDb();
    return db.categories.map((cat) => {
      const productCount = db.products.filter((p) => p.categoryId === cat.id).length;
      return { ...cat, productCount };
    });
  },

  async create(payload) {
    if (!USE_MOCK_API) {
      return axiosInstance.post('/categories', payload);
    }
    await simulateDelay(130);
    const newCat = {
      id: `cat-${Date.now()}`,
      name: payload.name,
      slug: slugify(payload.name),
      description: payload.description,
      commissionRate: Number(payload.commissionRate) || 0,
      isCommissionActive: payload.isCommissionActive ?? true,
      isFeatured: payload.isFeatured ?? true,
      color: '#4f46e5',
      bg: '#eef2ff',
      createdAt: new Date().toISOString(),
    };
    updateDb((draft) => {
      draft.categories.push(newCat);
      return draft;
    });
    return newCat;
  },

  async update(id, updates) {
    if (!USE_MOCK_API) {
      return axiosInstance.patch(`/categories/${id}`, updates);
    }
    await simulateDelay(130);
    let updated = null;
    updateDb((draft) => {
      const idx = draft.categories.findIndex((c) => c.id === id);
      if (idx === -1) throw new Error('Category not found');
      draft.categories[idx] = {
        ...draft.categories[idx],
        ...updates,
        commissionRate:
          updates.commissionRate !== undefined
            ? Number(updates.commissionRate)
            : draft.categories[idx].commissionRate,
      };
      updated = draft.categories[idx];
      return draft;
    });
    return updated;
  },

  async remove(id) {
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
    return { success: true };
  },
};
