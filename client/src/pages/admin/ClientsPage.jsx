import { useEffect, useState } from 'react';
import { Plus, Search, Edit2, Trash2, Briefcase } from 'lucide-react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Pagination } from '../../components/ui/Pagination';
import { Breadcrumbs } from '../../components/ui/Breadcrumbs';
import { TableSkeleton } from '../../components/ui/Skeleton';
import { EmptyState } from '../../components/ui/EmptyState';

export const ClientsPage = () => {
  const { user } = useAuth();
  const [clients, setClients] = useState([]);
  const [managers, setManagers] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [saving, setSaving] = useState(false);

  const { register, handleSubmit, reset, watch } = useForm();
  const createPortalAccount = watch('createPortalAccount');

  const fetchClients = async () => {
    setLoading(true);
    try {
      const res = await api.get('/clients', { params: { page, limit: 10, search, status: statusFilter } });
      setClients(res.data.data || []);
      setMeta(res.data.meta);
    } catch {
      toast.error('Failed to load clients');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClients();
  }, [page, search, statusFilter]);

  useEffect(() => {
    api.get('/users?role=manager&limit=50').then((res) => setManagers(res.data.data || [])).catch(() => {});
  }, []);

  const openModal = (client = null) => {
    setEditing(client);
    reset({
      companyName: client?.companyName || '',
      contactPerson: client?.contactPerson || '',
      email: client?.email || '',
      phone: client?.phone || '',
      address: client?.address || '',
      industryType: client?.industryType || 'Technology',
      status: client?.status || 'Active',
      assignedManager: client?.assignedManager?._id || '',
      createPortalAccount: false,
      portalPassword: '',
    });
    setModalOpen(true);
  };

  const onSubmit = async (data) => {
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/clients/${editing._id}`, data);
        toast.success('Client updated');
      } else {
        await api.post('/clients', data);
        toast.success('Client created');
      }
      setModalOpen(false);
      fetchClients();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save client');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/clients/${deleteTarget._id}`);
      toast.success('Client deleted');
      setDeleteTarget(null);
      fetchClients();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Breadcrumbs items={[{ label: 'Clients' }]} />
          <h1 className="mt-1 text-xl sm:text-2xl font-bold">Client Management</h1>
        </div>
        <Button onClick={() => openModal()}>
          <Plus className="w-4 h-4" /> Add Client
        </Button>
      </div>

      <Card>
        <div className="flex flex-col sm:flex-row gap-3 mb-5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search company, contact person, or email..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent outline-none"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          >
            <option value="">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Onboarding">Onboarding</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>

        {loading ? (
          <TableSkeleton rows={5} cols={6} />
        ) : clients.length === 0 ? (
          <EmptyState icon={Briefcase} title="No clients found" description="Add your first enterprise client." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500">
                  <th className="py-3 pr-4">Company</th>
                  <th className="py-3 px-4">Contact</th>
                  <th className="py-3 px-4">Industry</th>
                  <th className="py-3 px-4">Manager</th>
                  <th className="py-3 px-4">Projects</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 pl-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {clients.map((c) => (
                  <tr key={c._id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-3 pr-4 font-medium">{c.companyName}</td>
                    <td className="py-3 px-4">
                      <p>{c.contactPerson}</p>
                      <p className="text-xs text-slate-500">{c.email}</p>
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300">{c.industryType}</td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300">{c.assignedManager?.name || 'Unassigned'}</td>
                    <td className="py-3 px-4 font-medium">{c.projectCount || 0}</td>
                    <td className="py-3 px-4"><Badge>{c.status}</Badge></td>
                    <td className="py-3 pl-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={() => openModal(c)} className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">
                          <Edit2 className="w-4 h-4" />
                        </button>
                        {user?.role === 'admin' && (
                          <button onClick={() => setDeleteTarget(c)} className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination meta={meta} onPageChange={setPage} />
      </Card>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Client' : 'Add New Client'} size="lg">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Company Name *</label>
              <input className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" {...register('companyName', { required: true })} />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Contact Person *</label>
              <input className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" {...register('contactPerson', { required: true })} />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Email Address *</label>
              <input type="email" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" {...register('email', { required: true })} />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Phone Number</label>
              <input className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" {...register('phone')} />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Industry Type</label>
              <input className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" {...register('industryType')} />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Status</label>
              <select className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900" {...register('status')}>
                <option value="Active">Active</option>
                <option value="Onboarding">Onboarding</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Assigned Project Manager</label>
              <select className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900" {...register('assignedManager')}>
                <option value="">Unassigned</option>
                {managers.map((m) => (
                  <option key={m._id} value={m._id}>{m.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Company Address</label>
              <input className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" {...register('address')} />
            </div>
          </div>

          {!editing && (
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 space-y-2">
              <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
                <input type="checkbox" {...register('createPortalAccount')} className="rounded" />
                Also create Client Portal login account
              </label>
              {createPortalAccount && (
                <input
                  type="password"
                  placeholder="Portal password (defaults to Client@123)"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  {...register('portalPassword')}
                />
              )}
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>{editing ? 'Update Client' : 'Create Client'}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Client"
        message={`Are you sure you want to delete ${deleteTarget?.companyName}?`}
      />
    </div>
  );
};
