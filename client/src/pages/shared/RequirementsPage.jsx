import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, FileText, ExternalLink, Trash2 } from 'lucide-react';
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
import { formatDate } from '../../utils/formatters';

export const RequirementsPage = () => {
  const { user } = useAuth();
  const canCreate = ['admin', 'manager', 'client'].includes(user?.role);

  const [requirements, setRequirements] = useState([]);
  const [projects, setProjects] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [files, setFiles] = useState([]);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [saving, setSaving] = useState(false);

  const { register, handleSubmit, reset } = useForm();

  const fetchRequirements = async () => {
    setLoading(true);
    try {
      const res = await api.get('/requirements', {
        params: { page, limit: 10, search, status: statusFilter, priority: priorityFilter },
      });
      setRequirements(res.data.data || []);
      setMeta(res.data.meta);
    } catch {
      toast.error('Failed to load requirements');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequirements();
  }, [page, search, statusFilter, priorityFilter]);

  useEffect(() => {
    api.get('/projects?limit=100').then((r) => setProjects(r.data.data || [])).catch(() => {});
  }, []);

  const onSubmit = async (data) => {
    setSaving(true);
    try {
      const formData = new FormData();
      Object.entries(data).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') formData.append(k, v);
      });
      for (const f of files) {
        formData.append('attachments', f);
      }
      await api.post('/requirements', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success('Requirement submitted successfully');
      setModalOpen(false);
      reset();
      setFiles([]);
      fetchRequirements();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create requirement');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/requirements/${deleteTarget._id}`);
      toast.success('Requirement deleted');
      setDeleteTarget(null);
      fetchRequirements();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Breadcrumbs items={[{ label: 'Requirements' }]} />
          <h1 className="mt-1 text-xl sm:text-2xl font-bold">Requirement Management</h1>
        </div>
        {canCreate && (
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="w-4 h-4" /> New Requirement
          </Button>
        )}
      </div>

      <Card>
        <div className="flex flex-col md:flex-row gap-3 mb-5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search requirements by title or code..."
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
            {['Draft', 'Submitted', 'Under Review', 'Approved', 'Changes Requested', 'In Progress', 'Completed'].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select
            value={priorityFilter}
            onChange={(e) => {
              setPriorityFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          >
            <option value="">All Priorities</option>
            {['Low', 'Medium', 'High', 'Critical'].map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>

        {loading ? (
          <TableSkeleton rows={5} cols={6} />
        ) : requirements.length === 0 ? (
          <EmptyState icon={FileText} title="No requirements found" description="Create or submit a requirement to start the review workflow." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500">
                  <th className="py-3 pr-4">Requirement</th>
                  <th className="py-3 px-4">Project</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Delivery</th>
                  <th className="py-3 pl-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {requirements.map((r) => (
                  <tr key={r._id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-3 pr-4">
                      <Link to={`/requirements/${r._id}`} className="font-medium text-primary-600 hover:underline flex items-center gap-1.5">
                        {r.title}
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                      </Link>
                      <p className="text-xs text-slate-500">{r.reqCode} • v{r.currentVersion}</p>
                    </td>
                    <td className="py-3 px-4">{r.project?.name || '—'}</td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300">{r.category}</td>
                    <td className="py-3 px-4"><Badge>{r.priority}</Badge></td>
                    <td className="py-3 px-4"><Badge>{r.status}</Badge></td>
                    <td className="py-3 px-4 text-xs text-slate-500">{formatDate(r.expectedDeliveryDate)}</td>
                    <td className="py-3 pl-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Link to={`/requirements/${r._id}`} className="text-xs font-medium text-primary-600 hover:underline">
                          Review
                        </Link>
                        {['admin', 'manager'].includes(user?.role) && (
                          <button onClick={() => setDeleteTarget(r)} className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40">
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

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Submit New Requirement" size="lg">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium mb-1">Requirement Title *</label>
              <input className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" {...register('title', { required: true })} />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Project *</label>
              <select className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900" {...register('project', { required: true })}>
                <option value="">Select project</option>
                {projects.map((p) => <option key={p._id} value={p._id}>{p.name} ({p.code})</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Category</label>
              <select className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900" {...register('category')}>
                {['Feature', 'Enhancement', 'Bug Fix', 'UI/UX', 'Integration', 'Security', 'Performance', 'Other'].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Priority</label>
              <select className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900" {...register('priority')}>
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Critical">Critical</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Expected Delivery Date</label>
              <input type="date" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" {...register('expectedDeliveryDate')} />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium mb-1">Description *</label>
              <textarea rows={3} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" {...register('description', { required: true })} />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium mb-1">Business Objectives</label>
              <textarea rows={2} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" {...register('businessObjectives')} />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Functional Requirements</label>
              <textarea rows={2} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" {...register('functionalRequirements')} />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Non-Functional Requirements</label>
              <textarea rows={2} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" {...register('nonFunctionalRequirements')} />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium mb-1">Attach Reference Documents / Screenshots</label>
              <input type="file" multiple onChange={(e) => setFiles(Array.from(e.target.files))} className="text-sm" />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Submit Requirement</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Requirement"
        message={`Delete requirement "${deleteTarget?.title}"?`}
      />
    </div>
  );
};
