import axiosInstance, { USE_MOCK_API } from '@/api/axiosInstance';
import { getDb, simulateDelay, updateDb } from '@/mocks/mockDb';
export const reportApi = {
  getAll: async (filters = {}) => {
    if (!USE_MOCK_API) {
      return axiosInstance.get('/reports', {
        params: filters
      });
    }
    await simulateDelay(90);
    const db = getDb();
    let list = [...db.reports];
    if (filters.reporterId) list = list.filter(r => r.reporterId === filters.reporterId);
    if (filters.status) list = list.filter(r => r.status === filters.status);
    if (filters.category) list = list.filter(r => r.category === filters.category);
    return list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },
  create: async payload => {
    if (!USE_MOCK_API) {
      return axiosInstance.post('/reports', payload);
    }
    await simulateDelay(140);
    const db = getDb();
    const newReport = {
      id: `REP-${204 + db.reports.length}`,
      reporterId: payload.reporterId,
      reporterRole: payload.reporterRole,
      reporterName: payload.reporterName,
      category: payload.category,
      subject: payload.subject,
      relatedOrderId: payload.relatedOrderId || '',
      description: payload.description,
      status: 'OPEN',
      adminResponse: '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    updateDb(draft => {
      draft.reports.unshift(newReport);
      draft.notifications.unshift({
        id: `ntf-rep-${Date.now()}`,
        userId: 'usr-admin-1',
        title: `New Report ${newReport.id}`,
        message: `${payload.reporterName} submitted a ${payload.category} report.`,
        type: 'REPORT',
        isRead: false,
        createdAt: new Date().toISOString()
      });
      return draft;
    });
    return newReport;
  },
  respond: async (reportId, {
    status,
    adminResponse
  }) => {
    if (!USE_MOCK_API) {
      return axiosInstance.patch(`/reports/${reportId}`, {
        status,
        adminResponse
      });
    }
    await simulateDelay(140);
    let updated = null;
    updateDb(draft => {
      const idx = draft.reports.findIndex(r => r.id === reportId);
      if (idx === -1) throw new Error('Report not found');
      draft.reports[idx].status = status;
      draft.reports[idx].adminResponse = adminResponse;
      draft.reports[idx].updatedAt = new Date().toISOString();
      updated = draft.reports[idx];
      draft.notifications.unshift({
        id: `ntf-rep-res-${Date.now()}`,
        userId: updated.reporterId,
        title: `Report ${updated.id} Updated`,
        message: `Admin updated status to ${status}: ${adminResponse.slice(0, 60)}`,
        type: 'REPORT',
        isRead: false,
        createdAt: new Date().toISOString()
      });
      return draft;
    });
    return updated;
  }
};
