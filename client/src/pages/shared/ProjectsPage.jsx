import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Archive, Edit2, Trash2, FolderKanban, ExternalLink } from 'lucide-react';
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

export const ProjectsPage = () => {
  const { user } = useAuth();
  const canManage = ['admin', 'manager'].includes(user?.role);

  const [projects, setProjects] = useState([]);
  const [clients, setClients] = useState([]);
  const [managers, setManagers] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [saving, setSaving] = useState(false);

  const { register, handleSubmit, reset } = useForm();

  const fetchProjects = async () => {
    setLoading(true);
    try {
      const res = await api.get('/projects', {
        params: { page, limit: 10, search, status: statusFilter, isArchived: showArchived },
      });
      setProjects(res.data.data || []);
      setMeta(res.data.meta);
    } catch {
      toast.error('Failed to load projects');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, [page, search, statusFilter, showArchived]);

  useEffect(() => {
    if (canManage) {
      api.get('/clients?limit=100').then((r) => setClients(r.data.data || [])).catch(() => {});
      api.get('/users?role=manager&limit=50').then((r) => setManagers(r.data.data || [])).catch(() => {});
      api.get('/users?role=employee&limit=100').then((r) => setEmployees(r.data.data || [])).catch(() => {});
    }
  }, [canManage]);

  const openModal = (p = null) => {
    setEditing(p);
    reset({
      name: p?.name || '',
      description: p?.description || '',
      client: p?.client?._id || '',
      manager: p?.manager?._id || user?._id || '',
      startDate: p?.startDate ? p.startDate.slice(0, 10) : new Date().toISOString().slice(0, 10),
      expectedCompletionDate: p?.expectedCompletionDate ? p.expectedCompletionDate.slice(0, 10) : '',
      budget: p?.budget || 0,
      priority: p?.priority || 'Medium',
      status: p?.status || 'Planning',
      teamMembers: p?.teamMembers?.map((m) => m._id) || [],
    });
    setModalOpen(true);
  };

  const onSubmit = async (data) => {
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/projects/${editing._id}`, data);
        toast.success('Project updated');
      } else {
        await api.post('/projects', data);
        toast.success('Project created');
      }
      setModalOpen(false);
      fetchProjects();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save project');
    } finally {
      setSaving(false);
    }
  };

  const handleArchive = async (p) => {
    try {
      await api.patch(`/projects/${p._id}/archive`);
      toast.success(p.isArchived ? 'Project restored' : 'Project archived');
      fetchProjects();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed');
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/projects/${deleteTarget._id}`);
      toast.success('Project deleted');
      setDeleteTarget(null);
      fetchProjects();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Breadcrumbs items={[{ label: 'Projects' }]} />
          <h1 className="mt-1 text-xl sm:text-2xl font-bold">Projects</h1>
        </div>
        {canManage && (
          <Button onClick={() => openModal()}>
            <Plus className="w-4 h-4" /> New Project
          </Button>
        )}
      </div>

      <Card>
        <div className="flex flex-col md:flex-row gap-3 mb-5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search projects by name or code..."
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
            <option value="Planning">Planning</option>
            <option value="Active">Active</option>
            <option value="On Hold">On Hold</option>
            <option value="Completed">Completed</option>
          </select>
          <label className="inline-flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300 px-2 cursor-pointer">
            <input
              type="checkbox"
              checked={showArchived}
              onChange={(e) => {
                setShowArchived(e.target.checked);
                setPage(1);
              }}
            />
            Archived
          </label>
        </div>

        {loading ? (
          <TableSkeleton rows={5} cols={6} />
        ) : projects.length === 0 ? (
          <EmptyState icon={FolderKanban} title="No projects found" description="Projects matching your filters will appear here." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500">
                  <th className="py-3 pr-4">Project</th>
                  <th className="py-3 px-4">Client</th>
                  <th className="py-3 px-4">Manager</th>
                  <th className="py-3 px-4">Deadline</th>
                  <th className="py-3 px-4">Progress</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 pl-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {projects.map((p) => (
                  <tr key={p._id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-3 pr-4">
                      <Link to={`/projects/${p._id}`} className="font-medium text-primary-600 hover:underline flex items-center gap-1.5">
                        {p.name}
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                      <p className="text-xs text-slate-500">{p.code}</p>
                    </td>
                    <td className="py-3 px-4">{p.client?.companyName || '—'}</td>
                    <td className="py-3 px-4">{p.manager?.name || '—'}</td>
                    <td className="py-3 px-4 text-xs text-slate-500">{formatDate(p.expectedCompletionDate)}</td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2 min-w-[100px]">
                        <div className="flex-1 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div className="h-full bg-primary-600 rounded-full" style={{ width: `${p.completionPercentage}%` }} />
                        </div>
                        <span className="text-xs font-medium">{p.completionPercentage}%</span>
                      </div>
                    </td>
                    <td className="py-3 px-4"><Badge>{p.priority}</Badge></td>
                    <td className="py-3 px-4"><Badge>{p.status}</Badge></td>
                    <td className="py-3 pl-4 text-right">
                      {canManage && (
                        <div className="flex items-center justify-end gap-1">
                          <button onClick={() => openModal(p)} className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800" title="Edit">
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button onClick={() => handleArchive(p)} className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800" title="Archive">
                            <Archive className="w-4 h-4" />
                          </button>
                          {user?.role === 'admin' && (
                            <button onClick={() => setDeleteTarget(p)} className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40" title="Delete">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination meta={meta} onPageChange={setPage} />
      </Card>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Project' : 'Create New Project'} size="lg">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium mb-1">Project Name *</label>
              <input className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" {...register('name', { required: true })} />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Client *</label>
              <select className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900" {...register('client', { required: true })}>
                <option value="">Select client</option>
                {clients.map((c) => <option key={c._id} value={c._id}>{c.companyName}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Project Manager *</label>
              <select className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900" {...register('manager', { required: true })}>
                <option value="">Select manager</option>
                {managers.map((m) => <option key={m._id} value={m._id}>{m.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Start Date *</label>
              <input type="date" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" {...register('startDate', { required: true })} />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Expected Completion *</label>
              <input type="date" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" {...register('expectedCompletionDate', { required: true })} />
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
              <label className="block text-xs font-medium mb-1">Status</label>
              <select className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900" {...register('status')}>
                <option value="Planning">Planning</option>
                <option value="Active">Active</option>
                <option value="On Hold">On Hold</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Budget ($)</label>
              <input type="number" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" {...register('budget')} />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Team Members (Ctrl/Cmd + Click)</label>
              <select multiple className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 h-24" {...register('teamMembers')}>
                {employees.map((e) => <option key={e._id} value={e._id}>{e.name}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium mb-1">Description</label>
              <textarea rows={3} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" {...register('description')} />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>{editing ? 'Save Changes' : 'Create Project'}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Project"
        message={`Deleting "${deleteTarget?.name}" will also remove its tasks, requirements, and milestones. Continue?`}
      />
    </div>
  );
};
