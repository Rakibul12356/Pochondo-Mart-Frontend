import axiosInstance, { USE_MOCK_API } from '@/api/axiosInstance';
import { getDb, simulateDelay, updateDb } from '@/mocks/mockDb';
export const reviewApi = {
  getAll: async (filters = {}) => {
    if (!USE_MOCK_API) {
      return axiosInstance.get('/reviews', {
        params: filters
      });
    }
    await simulateDelay(80);
    const db = getDb();
    const prodMap = Object.fromEntries(db.products.map(p => [p.id, p]));
    let list = db.reviews.map(r => ({
      ...r,
      productName: prodMap[r.productId]?.name || 'Product',
      productImage: prodMap[r.productId]?.images?.[0] || ''
    }));
    if (filters.productId) list = list.filter(r => r.productId === filters.productId);
    if (filters.vendorId) list = list.filter(r => r.vendorId === filters.vendorId);
    if (filters.customerId) list = list.filter(r => r.customerId === filters.customerId);
    return list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },
  create: async payload => {
    if (!USE_MOCK_API) {
      return axiosInstance.post('/reviews', payload);
    }
    await simulateDelay(140);
    const db = getDb();
    const product = db.products.find(p => p.id === payload.productId);
    if (!product) throw new Error('Product not found');
    const newReview = {
      id: `rev-${Date.now()}`,
      productId: payload.productId,
      vendorId: product.vendorId,
      customerId: payload.customerId,
      customerName: payload.customerName,
      rating: Number(payload.rating),
      title: payload.title,
      comment: payload.comment,
      images: payload.images || [],
      createdAt: new Date().toISOString()
    };
    updateDb(draft => {
      draft.reviews.unshift(newReview);
      const pIdx = draft.products.findIndex(p => p.id === payload.productId);
      if (pIdx !== -1) {
        const prodReviews = draft.reviews.filter(r => r.productId === payload.productId);
        const avg = prodReviews.reduce((s, r) => s + r.rating, 0) / prodReviews.length;
        draft.products[pIdx].rating = Math.round(avg * 10) / 10;
        draft.products[pIdx].reviewCount = prodReviews.length;
      }
      return draft;
    });
    return newReview;
  }
};
