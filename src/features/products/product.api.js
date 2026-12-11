import axiosInstance, { USE_MOCK_API } from '@/api/axiosInstance';
import { PRODUCT_OWNER_TYPE, PRODUCT_STATUS, VENDOR_STATUS } from '@/constants/orderStatus';
import { getDb, simulateDelay, updateDb } from '@/mocks/mockDb';
import { calculateDiscountPercentage, getEffectivePrice, slugify } from '@/utils/formatters';
import { createPlaceholderArt } from '@/utils/imageArt';
export const productApi = {
  getAll: async (filters = {}) => {
    if (!USE_MOCK_API) {
      return axiosInstance.get('/products', {
        params: filters
      });
    }
    await simulateDelay(100);
    const db = getDb();
    const catMap = Object.fromEntries(db.categories.map(c => [c.id, c]));
    const vndMap = Object.fromEntries(db.vendors.map(v => [v.id, v]));
    let list = db.products.map(p => {
      const category = catMap[p.categoryId] || null;
      const subcategory = (category?.subcategories || []).find(s => s.id === p.subcategoryId) || null;
      const vendor = p.vendorId ? vndMap[p.vendorId] || null : null;
      return {
        ...p,
        categoryName: category?.name || 'Uncategorized',
        categoryOtherName: category?.otherName || '',
        subcategoryName: subcategory?.name || '',
        subcategoryOtherName: subcategory?.otherName || '',
        commissionRate: category?.commissionRate || 0,
        vendorName: p.ownerType === PRODUCT_OWNER_TYPE.PLATFORM ? 'Pochondo Official' : vendor?.storeName || 'Vendor Store',
        effectivePrice: getEffectivePrice(p),
        discountPercentage: calculateDiscountPercentage(p.regularPrice, p.discountPrice)
      };
    });
    if (filters.onlyActive) {
      list = list.filter((p) => {
        if (p.status !== PRODUCT_STATUS.ACTIVE) return false;
        if (p.ownerType === PRODUCT_OWNER_TYPE.VENDOR && p.vendorId) {
          const vendor = vndMap[p.vendorId];
          if (vendor && [VENDOR_STATUS.SUSPENDED, VENDOR_STATUS.REJECTED].includes(vendor.status)) {
            return false;
          }
        }
        return true;
      });
    }
    if (filters.categoryId) {
      list = list.filter(p => p.categoryId === filters.categoryId);
    }
    if (filters.subcategoryId) {
      list = list.filter(p => p.subcategoryId === filters.subcategoryId);
    }
    if (filters.vendorId) {
      list = list.filter(p => p.vendorId === filters.vendorId);
    }
    if (filters.ownerType) {
      list = list.filter(p => p.ownerType === filters.ownerType);
    }
    if (filters.status) {
      list = list.filter(p => p.status === filters.status);
    }
    if (filters.inStockOnly) {
      list = list.filter(p => p.stock > 0);
    }
    if (filters.discountedOnly) {
      list = list.filter(p => p.discountPercentage > 0);
    }
    if (filters.search) {
      const q = filters.search.trim().toLowerCase();
      list = list.filter(p =>
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q) ||
        (p.categoryOtherName || '').toLowerCase().includes(q) ||
        (p.subcategoryName || '').toLowerCase().includes(q) ||
        (p.subcategoryOtherName || '').toLowerCase().includes(q) ||
        p.vendorName.toLowerCase().includes(q)
      );
    }
    if (filters.minPrice !== undefined && filters.minPrice !== '') {
      list = list.filter(p => p.effectivePrice >= Number(filters.minPrice));
    }
    if (filters.maxPrice !== undefined && filters.maxPrice !== '') {
      list = list.filter(p => p.effectivePrice <= Number(filters.maxPrice));
    }
    if (filters.sort === 'price_asc') {
      list.sort((a, b) => a.effectivePrice - b.effectivePrice);
    } else if (filters.sort === 'price_desc') {
      list.sort((a, b) => b.effectivePrice - a.effectivePrice);
    } else if (filters.sort === 'bestselling') {
      list.sort((a, b) => (b.soldCount || 0) - (a.soldCount || 0));
    } else if (filters.sort === 'rating') {
      list.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    } else if (filters.sort === 'newest') {
      list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }
    return list;
  },
  async getById(id) {
    if (!USE_MOCK_API) {
      return axiosInstance.get(`/products/${id}`);
    }
    await simulateDelay(80);
    const all = await this.getAll();
    const product = all.find(p => p.id === id);
    if (!product) throw new Error('Product not found');
    return product;
  },
  create: async payload => {
    if (!USE_MOCK_API) {
      return axiosInstance.post('/products', payload);
    }
    await simulateDelay(150);
    const db = getDb();
    const cat = db.categories.find(c => c.id === payload.categoryId);
    const regularPrice = Number(payload.regularPrice);
    const discountPrice = payload.discountPrice && Number(payload.discountPrice) > 0 ? Number(payload.discountPrice) : null;
    if (discountPrice !== null && discountPrice >= regularPrice) {
      throw new Error('Discount price must be strictly lower than regular price.');
    }
    const images = payload.images && payload.images.length > 0 ? payload.images : [createPlaceholderArt(payload.name, cat?.bg || '#eef2ff', cat?.color || '#4f46e5')];
    const newProduct = {
      id: `prd-${Date.now()}`,
      name: payload.name,
      slug: `${slugify(payload.sku)}-${slugify(payload.name)}`,
      sku: payload.sku,
      categoryId: payload.categoryId,
      subcategoryId: payload.subcategoryId || null,
      brand: payload.brand,
      regularPrice,
      discountPrice,
      stock: Number(payload.stock) || 0,
      vendorId: payload.ownerType === PRODUCT_OWNER_TYPE.PLATFORM ? null : payload.vendorId,
      ownerType: payload.ownerType || PRODUCT_OWNER_TYPE.VENDOR,
      status: PRODUCT_STATUS.ACTIVE,
      // Auto-published per business rules
      variants: payload.variants || ['Standard'],
      isFeatured: Boolean(payload.isFeatured),
      isTrending: false,
      rating: 5.0,
      reviewCount: 0,
      soldCount: 0,
      description: payload.description,
      images,
      discountSchedule: discountPrice && (payload.discountStart || payload.discountEnd) ? {
        startDate: payload.discountStart || null,
        endDate: payload.discountEnd || null
      } : null,
      createdAt: new Date().toISOString()
    };
    updateDb(draft => {
      draft.products.unshift(newProduct);
      return draft;
    });
    return newProduct;
  },
  update: async (id, updates) => {
    if (!USE_MOCK_API) {
      return axiosInstance.patch(`/products/${id}`, updates);
    }
    await simulateDelay(140);
    let updatedProduct = null;
    updateDb(draft => {
      const idx = draft.products.findIndex(p => p.id === id);
      if (idx === -1) throw new Error('Product not found');
      const existing = draft.products[idx];
      const nextRegular = updates.regularPrice !== undefined ? Number(updates.regularPrice) : existing.regularPrice;
      const nextDiscount = updates.discountPrice !== undefined ? updates.discountPrice && Number(updates.discountPrice) > 0 ? Number(updates.discountPrice) : null : existing.discountPrice;
      if (nextDiscount !== null && nextDiscount >= nextRegular) {
        throw new Error('Discount price must be lower than regular price.');
      }
      const wasOutOfStock = existing.stock <= 0;
      const nextStock = updates.stock !== undefined ? Number(updates.stock) : existing.stock;
      draft.products[idx] = {
        ...existing,
        ...updates,
        regularPrice: nextRegular,
        discountPrice: nextDiscount,
        stock: nextStock
      };
      updatedProduct = draft.products[idx];

      // Trigger stock alert notifications if restocked!
      if (wasOutOfStock && nextStock > 0) {
        draft.stockAlerts.forEach(alert => {
          if (alert.productId === id && !alert.notified) {
            alert.notified = true;
            alert.notifiedAt = new Date().toISOString();
            draft.notifications.unshift({
              id: `ntf-restock-${Date.now()}-${alert.customerId}`,
              userId: alert.customerId,
              title: 'Back in Stock!',
              message: `${updatedProduct.name} is back in stock (${nextStock} available).`,
              type: 'STOCK',
              isRead: false,
              createdAt: new Date().toISOString()
            });
          }
        });
      }
      return draft;
    });
    return updatedProduct;
  },
  remove: async id => {
    if (!USE_MOCK_API) {
      return axiosInstance.delete(`/products/${id}`);
    }
    await simulateDelay(120);
    updateDb(draft => {
      draft.products = draft.products.filter(p => p.id !== id);
      return draft;
    });
    return {
      success: true
    };
  }
};
