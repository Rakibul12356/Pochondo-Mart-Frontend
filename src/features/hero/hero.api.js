import axiosInstance, { USE_MOCK_API } from '@/api/axiosInstance';
import { getDb, simulateDelay, updateDb } from '@/mocks/mockDb';

const sortSlides = (slides = []) =>
  [...slides].sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));

export const heroApi = {
  getActive: async () => {
    if (!USE_MOCK_API) {
      return axiosInstance.get('/hero-slides', { params: { active: true } });
    }
    await simulateDelay(60);
    const db = getDb();
    return sortSlides((db.heroSlides || []).filter((s) => s.isActive !== false));
  },

  getAll: async () => {
    if (!USE_MOCK_API) {
      return axiosInstance.get('/hero-slides');
    }
    await simulateDelay(70);
    const db = getDb();
    return sortSlides(db.heroSlides || []);
  },

  create: async (payload) => {
    if (!USE_MOCK_API) {
      return axiosInstance.post('/hero-slides', payload);
    }
    await simulateDelay(120);
    if (!payload.imageUrl) {
      throw new Error('Please upload or provide a slide image.');
    }
    const db = getDb();
    const nextOrder =
      payload.sortOrder !== undefined && payload.sortOrder !== ''
        ? Number(payload.sortOrder)
        : (db.heroSlides || []).reduce((max, s) => Math.max(max, s.sortOrder || 0), 0) + 1;

    const slide = {
      id: `hero-${Date.now()}`,
      badge: payload.badge?.trim() || 'Offer',
      title: payload.title.trim(),
      subtitle: payload.subtitle?.trim() || '',
      ctaLabel: payload.ctaLabel?.trim() || 'Shop Now',
      ctaLink: payload.ctaLink?.trim() || '/products',
      imageUrl: payload.imageUrl,
      sortOrder: nextOrder,
      isActive: payload.isActive !== false,
      createdAt: new Date().toISOString(),
    };

    updateDb((draft) => {
      draft.heroSlides = draft.heroSlides || [];
      draft.heroSlides.push(slide);
      return draft;
    });
    return slide;
  },

  update: async (id, updates) => {
    if (!USE_MOCK_API) {
      return axiosInstance.patch(`/hero-slides/${id}`, updates);
    }
    await simulateDelay(120);
    let updated = null;
    updateDb((draft) => {
      draft.heroSlides = draft.heroSlides || [];
      const idx = draft.heroSlides.findIndex((s) => s.id === id);
      if (idx === -1) throw new Error('Hero slide not found');
      draft.heroSlides[idx] = {
        ...draft.heroSlides[idx],
        ...updates,
        sortOrder:
          updates.sortOrder !== undefined
            ? Number(updates.sortOrder)
            : draft.heroSlides[idx].sortOrder,
        updatedAt: new Date().toISOString(),
      };
      updated = draft.heroSlides[idx];
      return draft;
    });
    return updated;
  },

  remove: async (id) => {
    if (!USE_MOCK_API) {
      return axiosInstance.delete(`/hero-slides/${id}`);
    }
    await simulateDelay(100);
    updateDb((draft) => {
      draft.heroSlides = (draft.heroSlides || []).filter((s) => s.id !== id);
      return draft;
    });
    return { success: true };
  },

  toggleActive: async (id) => {
    if (!USE_MOCK_API) {
      return axiosInstance.patch(`/hero-slides/${id}/toggle`);
    }
    await simulateDelay(80);
    let updated = null;
    updateDb((draft) => {
      const slide = (draft.heroSlides || []).find((s) => s.id === id);
      if (!slide) throw new Error('Hero slide not found');
      slide.isActive = !slide.isActive;
      slide.updatedAt = new Date().toISOString();
      updated = slide;
      return draft;
    });
    return updated;
  },
};
