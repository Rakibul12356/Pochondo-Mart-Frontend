import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ban, CheckCircle, Eye } from 'lucide-react';
import toast from 'react-hot-toast';
import { PageHeader } from '@/components/common/PaginationAndHeader';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Select } from '@/components/common/Inputs';
import { Modal } from '@/components/common/Modal';
import { customerApi } from '@/features/customers/customer.api';
import { orderApi } from '@/features/orders/order.api';
import { queryKeys } from '@/api/queryKeys';
import { formatBDT, formatDate } from '@/utils/formatters';
import { confirmAction, showSuccessAlert } from '@/utils/swal';

export function AdminCustomersPage() {
  const [statusFilter, setStatusFilter] = useState('');
  const [cityFilter, setCityFilter] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const qc = useQueryClient();

  const { data: customers = [], isLoading } = useQuery({
    queryKey: queryKeys.customers.all,
    queryFn: () => customerApi.getAll(),
  });

  const { data: customerOrders = [] } = useQuery({
    queryKey: queryKeys.orders.list({ customerId: selectedCustomer?.id }),
    queryFn: () => orderApi.getAllOrders({ customerId: selectedCustomer.id }),
    enabled: Boolean(selectedCustomer?.id),
  });

  const blockMutation = useMutation({
    mutationFn: ({ customerId, isBlocked }) => customerApi.toggleBlock(customerId, isBlocked),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: queryKeys.customers.all });
      showSuccessAlert(
        vars.isBlocked ? 'Customer Blocked' : 'Customer Unblocked',
        vars.isBlocked
          ? 'The customer account can no longer sign in.'
          : 'The customer account has been restored.'
      );
    },
    onError: (err) => toast.error(err.message),
  });

  const filtered = customers.filter((c) => {
    if (statusFilter === 'ACTIVE' && c.isBlocked) return false;
    if (statusFilter === 'BLOCKED' && !c.isBlocked) return false;
    if (cityFilter && c.city !== cityFilter) return false;
    return true;
  });

  const handleToggleBlock = async (cust) => {
    const nextBlocked = !cust.isBlocked;
    const ok = await confirmAction({
      title: nextBlocked ? `Block ${cust.name}?` : `Unblock ${cust.name}?`,
      text: nextBlocked
        ? 'Blocked customers cannot log in or place new orders.'
        : 'Restore active marketplace access for this customer.',
      confirmText: nextBlocked ? 'Block Customer' : 'Unblock Customer',
      danger: nextBlocked,
    });
    if (ok) {
      blockMutation.mutate({ customerId: cust.id, isBlocked: nextBlocked });
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Customer',
      sortable: true,
      render: (r) => (
        <div>
          <p className="font-semibold text-slate-900">{r.name}</p>
          <p className="text-[11px] text-slate-500">{r.email}</p>
        </div>
      ),
    },
    { key: 'phone', label: 'Phone' },
    { key: 'city', label: 'City', sortable: true },
    { key: 'orderCount', label: 'Orders', sortable: true },
    {
      key: 'totalSpent',
      label: 'Total Spent',
      sortable: true,
      render: (r) => formatBDT(r.totalSpent),
    },
    {
      key: 'isBlocked',
      label: 'Status',
      render: (r) => <StatusBadge status={r.isBlocked ? 'BLOCKED' : 'ACTIVE'} />,
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (r) => (
        <div className="inline-flex items-center gap-1.5">
          <Button size="xs" variant="outline" leftIcon={Eye} onClick={() => setSelectedCustomer(r)}>
            Details
          </Button>
          <Button
            size="xs"
            variant={r.isBlocked ? 'success' : 'danger'}
            leftIcon={r.isBlocked ? CheckCircle : Ban}
            onClick={() => handleToggleBlock(r)}
          >
            {r.isBlocked ? 'Unblock' : 'Block'}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Customer Management"
        subtitle="Inspect customer profiles, view order history, or block/unblock accounts."
      />

      <DataTable
        columns={columns}
        data={filtered}
        loading={isLoading}
        searchPlaceholder="Search name, email, phone, city..."
        searchKeys={['name', 'email', 'phone', 'city']}
        filters={
          <div className="flex flex-wrap gap-2">
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-36 text-xs"
            >
              <option value="">All Status</option>
              <option value="ACTIVE">Active</option>
              <option value="BLOCKED">Blocked</option>
            </Select>
            <Select
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              className="w-36 text-xs"
            >
              <option value="">All Cities</option>
              <option value="Dhaka">Dhaka</option>
              <option value="Chattogram">Chattogram</option>
              <option value="Tangail">Tangail</option>
              <option value="Rajshahi">Rajshahi</option>
              <option value="Sylhet">Sylhet</option>
            </Select>
          </div>
        }
      />

      <Modal
        open={Boolean(selectedCustomer)}
        onClose={() => setSelectedCustomer(null)}
        title={selectedCustomer?.name}
        subtitle={`${selectedCustomer?.email} • ${selectedCustomer?.phone}`}
        size="lg"
      >
        {selectedCustomer ? (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3 text-xs rounded-xl bg-slate-50 p-4 border border-slate-100">
              <div>
                <p className="text-slate-500">City</p>
                <p className="font-semibold text-slate-900">{selectedCustomer.city}</p>
              </div>
              <div>
                <p className="text-slate-500">Joined</p>
                <p className="font-semibold text-slate-900">{formatDate(selectedCustomer.createdAt)}</p>
              </div>
              <div>
                <p className="text-slate-500">Total Spent</p>
                <p className="font-semibold text-slate-900">{formatBDT(selectedCustomer.totalSpent)}</p>
              </div>
            </div>
            <p className="text-xs text-slate-600">
              <strong>Address:</strong> {selectedCustomer.address}
            </p>
            <div>
              <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Order History ({customerOrders.length})
              </h4>
              {customerOrders.length === 0 ? (
                <p className="text-xs text-slate-500">No orders placed yet.</p>
              ) : (
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                  {customerOrders.map((o) => (
                    <div key={o.id} className="flex items-center justify-between px-3.5 py-2.5 text-xs">
                      <div>
                        <span className="font-semibold text-slate-900">{o.id}</span>
                        <span className="ml-2 text-slate-500">{formatDate(o.createdAt)}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={o.status} />
                        <span className="font-bold">{formatBDT(o.totalAmount)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
