import axiosInstance, { USE_MOCK_API } from '@/api/axiosInstance';
import { ORDER_STATUS, PAYMENT_METHODS, PRODUCT_OWNER_TYPE, WITHDRAWAL_STATUS } from '@/constants/orderStatus';
import { getDb, simulateDelay } from '@/mocks/mockDb';
import { computeVendorWalletSummary, roundMoney } from '@/utils/businessLogic';
import { format, subDays } from 'date-fns';

function filterByDatePreset(items, preset, customStart, customEnd) {
  if (!preset || preset === 'all' || preset === 'this_year') {
    if (preset === 'this_year') {
      const yr = new Date().getFullYear();
      return items.filter((i) => new Date(i.createdAt).getFullYear() === yr);
    }
    return items;
  }

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const dayMs = 86400000;

  return items.filter((item) => {
    const t = new Date(item.createdAt).getTime();
    switch (preset) {
      case 'today':
        return t >= startOfToday;
      case 'yesterday':
        return t >= startOfToday - dayMs && t < startOfToday;
      case '7d':
      case 'weekly':
        return t >= now.getTime() - 7 * dayMs;
      case '30d':
      case 'monthly':
        return t >= now.getTime() - 30 * dayMs;
      case 'this_month':
        return (
          new Date(t).getMonth() === now.getMonth() &&
          new Date(t).getFullYear() === now.getFullYear()
        );
      case 'last_month': {
        const lm = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        return (
          new Date(t).getMonth() === lm.getMonth() &&
          new Date(t).getFullYear() === lm.getFullYear()
        );
      }
      case 'custom': {
        const s = customStart ? new Date(customStart).getTime() : 0;
        const e = customEnd ? new Date(customEnd).getTime() + dayMs : Infinity;
        return t >= s && t <= e;
      }
      default:
        return true;
    }
  });
}

export const analyticsApi = {
  async getPlatformAnalytics(filters = {}) {
    if (!USE_MOCK_API) {
      return axiosInstance.get('/analytics/platform', { params: filters });
    }
    await simulateDelay(100);
    const db = getDb();
    const { preset = 'all', startDate, endDate } = filters;

    const orders = filterByDatePreset(db.orders, preset, startDate, endDate);
    const orderIds = new Set(orders.map((o) => o.id));
    const suborders = db.suborders.filter((s) => orderIds.has(s.parentOrderId));

    const validSuborders = suborders.filter((s) => s.status !== ORDER_STATUS.CANCELLED);

    const grossMarketplaceSales = roundMoney(
      validSuborders.reduce((s, o) => s + (Number(o.subtotal) || 0), 0)
    );
    const platformProductRevenue = roundMoney(
      validSuborders
        .filter((o) => o.ownerType === PRODUCT_OWNER_TYPE.PLATFORM)
        .reduce((s, o) => s + (Number(o.subtotal) || 0), 0)
    );
    const vendorProductSales = roundMoney(
      validSuborders
        .filter((o) => o.ownerType === PRODUCT_OWNER_TYPE.VENDOR)
        .reduce((s, o) => s + (Number(o.subtotal) || 0), 0)
    );
    const platformCommissionRevenue = roundMoney(
      validSuborders
        .filter((o) => o.ownerType === PRODUCT_OWNER_TYPE.VENDOR)
        .reduce((s, o) => s + (Number(o.commissionAmount) || 0), 0)
    );
    const totalVendorEarnings = roundMoney(
      validSuborders
        .filter((o) => o.ownerType === PRODUCT_OWNER_TYPE.VENDOR)
        .reduce((s, o) => s + (Number(o.vendorEarnings) || 0), 0)
    );
    const refundsTotal = roundMoney(
      orders
        .filter((o) => o.status === ORDER_STATUS.CANCELLED && o.refundStatus !== 'NONE')
        .reduce((s, o) => s + (Number(o.totalAmount) || 0), 0)
    );
    const platformExpenses = Number(db.settings.platformExpensesMonthly) || 0;
    const totalPlatformRevenue = roundMoney(platformProductRevenue + platformCommissionRevenue);
    const netPlatformIncome = roundMoney(totalPlatformRevenue - platformExpenses);

    // Aggregate vendor wallets across all vendors
    let totalHoldBalance = 0;
    let totalAvailableVendorBalance = 0;
    db.vendors.forEach((v) => {
      const w = computeVendorWalletSummary({
        vendorId: v.id,
        suborders: db.suborders,
        withdrawals: db.withdrawals,
      });
      totalHoldBalance = roundMoney(totalHoldBalance + w.holdBalance);
      totalAvailableVendorBalance = roundMoney(totalAvailableVendorBalance + w.availableBalance);
    });

    const totalWithdrawals = roundMoney(
      db.withdrawals
        .filter((w) => w.status === WITHDRAWAL_STATUS.COMPLETED)
        .reduce((s, w) => s + w.amount, 0)
    );
    const pendingWithdrawals = roundMoney(
      db.withdrawals
        .filter((w) => [WITHDRAWAL_STATUS.PENDING, WITHDRAWAL_STATUS.APPROVED, WITHDRAWAL_STATUS.PROCESSING].includes(w.status))
        .reduce((s, w) => s + w.amount, 0)
    );

    // Order status breakdown
    const statusCounts = Object.values(ORDER_STATUS).map((status) => ({
      name: status,
      value: orders.filter((o) => o.status === status).length,
    }));

    // Payment method breakdown
    const paymentDistribution = [
      {
        name: 'Online Payment',
        value: orders.filter((o) => o.paymentMethod === PAYMENT_METHODS.ONLINE).length,
        amount: roundMoney(
          orders
            .filter((o) => o.paymentMethod === PAYMENT_METHODS.ONLINE)
            .reduce((s, o) => s + o.totalAmount, 0)
        ),
      },
      {
        name: 'Cash on Delivery',
        value: orders.filter((o) => o.paymentMethod === PAYMENT_METHODS.COD).length,
        amount: roundMoney(
          orders
            .filter((o) => o.paymentMethod === PAYMENT_METHODS.COD)
            .reduce((s, o) => s + o.totalAmount, 0)
        ),
      },
    ];

    // Category sales & commission breakdown
    const catStats = {};
    db.categories.forEach((c) => {
      catStats[c.id] = {
        id: c.id,
        name: c.name,
        commissionRate: c.commissionRate,
        sales: 0,
        commission: 0,
        units: 0,
      };
    });
    validSuborders.forEach((sub) => {
      sub.items.forEach((item) => {
        if (catStats[item.categoryId]) {
          catStats[item.categoryId].sales = roundMoney(catStats[item.categoryId].sales + item.lineTotal);
          catStats[item.categoryId].commission = roundMoney(
            catStats[item.categoryId].commission + item.commissionAmount
          );
          catStats[item.categoryId].units += item.quantity;
        }
      });
    });
    const categorySales = Object.values(catStats).sort((a, b) => b.sales - a.sales);

    // Vendor performance
    const topVendors = db.vendors
      .map((v) => {
        const vSubs = validSuborders.filter((s) => s.vendorId === v.id);
        const sales = roundMoney(vSubs.reduce((s, o) => s + o.subtotal, 0));
        const commission = roundMoney(vSubs.reduce((s, o) => s + o.commissionAmount, 0));
        const earnings = roundMoney(vSubs.reduce((s, o) => s + o.vendorEarnings, 0));
        return {
          id: v.id,
          name: v.storeName,
          city: v.city,
          orders: vSubs.length,
          sales,
          commission,
          earnings,
        };
      })
      .sort((a, b) => b.sales - a.sales);

    // Top selling products
    const prodSales = {};
    validSuborders.forEach((sub) => {
      sub.items.forEach((item) => {
        if (!prodSales[item.productId]) {
          prodSales[item.productId] = {
            id: item.productId,
            name: item.productName,
            categoryName: item.categoryName,
            ownerType: item.ownerType,
            units: 0,
            revenue: 0,
          };
        }
        prodSales[item.productId].units += item.quantity;
        prodSales[item.productId].revenue = roundMoney(
          prodSales[item.productId].revenue + item.lineTotal
        );
      });
    });
    const topProducts = Object.values(prodSales)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 8);

    // Time-series trend over last 6 buckets (5-day buckets for 30 days)
    const now = new Date('2026-12-03T15:00:00+06:00');
    const revenueTrend = [];
    for (let i = 5; i >= 0; i--) {
      const bucketEnd = subDays(now, i * 5);
      const bucketStart = subDays(now, (i + 1) * 5);
      const bucketSubs = validSuborders.filter((s) => {
        const t = new Date(s.createdAt).getTime();
        return t > bucketStart.getTime() && t <= bucketEnd.getTime();
      });
      const gmv = roundMoney(bucketSubs.reduce((s, o) => s + o.subtotal, 0));
      const commission = roundMoney(bucketSubs.reduce((s, o) => s + o.commissionAmount, 0));
      const platformDirect = roundMoney(
        bucketSubs
          .filter((o) => o.ownerType === PRODUCT_OWNER_TYPE.PLATFORM)
          .reduce((s, o) => s + o.subtotal, 0)
      );
      revenueTrend.push({
        label: format(bucketEnd, 'dd MMM'),
        gmv,
        platformRevenue: roundMoney(commission + platformDirect),
        commission,
        vendorSales: roundMoney(gmv - platformDirect),
        orders: new Set(bucketSubs.map((s) => s.parentOrderId)).size,
      });
    }

    // Monthly comparison series (Aug - Dec)
    const monthlySeries = [
      { month: 'Aug', sales: 142000, platformIncome: 16400, orders: 44, vendors: 3 },
      { month: 'Sep', sales: 168500, platformIncome: 19200, orders: 52, vendors: 3 },
      { month: 'Oct', sales: 195000, platformIncome: 22800, orders: 61, vendors: 4 },
      { month: 'Nov', sales: 248000, platformIncome: 29400, orders: 78, vendors: 4 },
      {
        month: 'Dec',
        sales: grossMarketplaceSales,
        platformIncome: totalPlatformRevenue,
        orders: orders.length,
        vendors: db.vendors.length,
      },
    ];

    return {
      kpis: {
        grossMarketplaceSales,
        platformProductRevenue,
        vendorProductSales,
        platformCommissionRevenue,
        totalPlatformRevenue,
        platformExpenses,
        netPlatformIncome,
        refundsTotal,
        totalVendorEarnings,
        totalHoldBalance,
        totalAvailableVendorBalance,
        totalWithdrawals,
        pendingWithdrawals,
        totalCustomers: db.customers.length,
        totalVendors: db.vendors.length,
        totalProducts: db.products.length,
        totalOrders: orders.length,
        deliveredOrders: orders.filter((o) => o.status === ORDER_STATUS.DELIVERED).length,
        cancelledOrders: orders.filter((o) => o.status === ORDER_STATUS.CANCELLED).length,
        pendingWithdrawalCount: db.withdrawals.filter((w) => w.status === WITHDRAWAL_STATUS.PENDING).length,
      },
      statusCounts,
      paymentDistribution,
      categorySales,
      topVendors,
      topProducts,
      revenueTrend,
      monthlySeries,
    };
  },

  async getVendorAnalytics(vendorId) {
    if (!USE_MOCK_API) {
      return axiosInstance.get(`/analytics/vendor/${vendorId}`);
    }
    await simulateDelay(90);
    const db = getDb();
    const subs = db.suborders.filter((s) => s.vendorId === vendorId);
    const validSubs = subs.filter((s) => s.status !== ORDER_STATUS.CANCELLED);
    const vendorProducts = db.products.filter((p) => p.vendorId === vendorId);
    const wallet = computeVendorWalletSummary({
      vendorId,
      suborders: db.suborders,
      withdrawals: db.withdrawals,
    });

    const totalSales = roundMoney(validSubs.reduce((s, o) => s + o.subtotal, 0));
    const statusCounts = Object.values(ORDER_STATUS).map((status) => ({
      name: status,
      value: subs.filter((o) => o.status === status).length,
    }));

    const prodMap = {};
    validSubs.forEach((s) => {
      s.items.forEach((i) => {
        if (!prodMap[i.productId]) {
          prodMap[i.productId] = { id: i.productId, name: i.productName, units: 0, revenue: 0 };
        }
        prodMap[i.productId].units += i.quantity;
        prodMap[i.productId].revenue = roundMoney(prodMap[i.productId].revenue + i.lineTotal);
      });
    });
    const topProducts = Object.values(prodMap).sort((a, b) => b.revenue - a.revenue).slice(0, 5);

    const now = new Date('2026-12-03T15:00:00+06:00');
    const salesTrend = [];
    for (let i = 5; i >= 0; i--) {
      const bucketEnd = subDays(now, i * 5);
      const bucketStart = subDays(now, (i + 1) * 5);
      const bucketSubs = validSubs.filter((s) => {
        const t = new Date(s.createdAt).getTime();
        return t > bucketStart.getTime() && t <= bucketEnd.getTime();
      });
      salesTrend.push({
        label: format(bucketEnd, 'dd MMM'),
        sales: roundMoney(bucketSubs.reduce((s, o) => s + o.subtotal, 0)),
        earnings: roundMoney(bucketSubs.reduce((s, o) => s + o.vendorEarnings, 0)),
        commission: roundMoney(bucketSubs.reduce((s, o) => s + o.commissionAmount, 0)),
      });
    }

    return {
      kpis: {
        totalSales,
        totalOrders: subs.length,
        totalProducts: vendorProducts.length,
        deliveredOrders: subs.filter((s) => s.status === ORDER_STATUS.DELIVERED).length,
        cancelledOrders: subs.filter((s) => s.status === ORDER_STATUS.CANCELLED).length,
        ...wallet,
      },
      statusCounts,
      topProducts,
      salesTrend,
    };
  },
};
