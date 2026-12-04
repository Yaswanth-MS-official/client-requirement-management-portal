import { useEffect, useState } from 'react';
import { Plus, Building2, Edit2, Trash2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Breadcrumbs } from '../../components/ui/Breadcrumbs';
import { EmptyState } from '../../components/ui/EmptyState';

export const DepartmentsPage = () => {
  const [departments, setDepartments] = useState([]);
  const [users, setUsers] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [saving, setSaving] = useState(false);

  const { register, handleSubmit, reset } = useForm();

  const fetchAll = async () => {
    try {
      const [dRes, uRes] = await Promise.all([api.get('/departments'), api.get('/users?limit=100')]);
      setDepartments(dRes.data.data || []);
      setUsers(uRes.data.data || []);
    } catch {
      toast.error('Failed to load departments');
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const openModal = (dept = null) => {
    setEditing(dept);
    reset({ name: dept?.name || '', description: dept?.description || '', head: dept?.head?._id || '' });
    setModalOpen(true);
  };

  const onSubmit = async (data) => {
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/departments/${editing._id}`, data);
        toast.success('Department updated');
      } else {
        await api.post('/departments', data);
        toast.success('Department created');
      }
      setModalOpen(false);
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/departments/${deleteTarget._id}`);
      toast.success('Department deleted');
      setDeleteTarget(null);
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Breadcrumbs items={[{ label: 'Departments' }]} />
          <h1 className="mt-1 text-xl sm:text-2xl font-bold">Departments</h1>
        </div>
        <Button onClick={() => openModal()}>
          <Plus className="w-4 h-4" /> New Department
        </Button>
      </div>

      {departments.length === 0 ? (
        <Card><EmptyState icon={Building2} title="No departments yet" /></Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {departments.map((d) => (
            <Card key={d._id} className="flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-lg bg-primary-50 dark:bg-primary-950/60 text-primary-600">
                      <Building2 className="w-4 h-4" />
                    </div>
                    <h3 className="font-semibold text-base">{d.name}</h3>
                  </div>
                  <div className="flex items-center gap-1">
                    <button onClick={() => openModal(d)} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button onClick={() => setDeleteTarget(d)} className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{d.description || 'No description'}</p>
              </div>
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
                <span>Head: <strong className="text-slate-800 dark:text-slate-200">{d.head?.name || 'Unassigned'}</strong></span>
                <span>{d.memberCount || 0} members</span>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Department' : 'New Department'}>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1">Department Name *</label>
            <input
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
              {...register('name', { required: true })}
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Description</label>
            <textarea
              rows={3}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
              {...register('description')}
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Department Head</label>
            <select
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              {...register('head')}
            >
              <option value="">Unassigned</option>
              {users.map((u) => (
                <option key={u._id} value={u._id}>{u.name} ({u.role})</option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Save</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Department"
        message={`Delete department "${deleteTarget?.name}"?`}
      />
    </div>
  );
};
