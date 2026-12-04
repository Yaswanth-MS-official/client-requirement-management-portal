import { useEffect, useState } from 'react';
import { Plus, Search, LayoutGrid, Table as TableIcon, CheckSquare, Trash2, Send } from 'lucide-react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Avatar } from '../../components/ui/Avatar';
import { Breadcrumbs } from '../../components/ui/Breadcrumbs';
import { EmptyState } from '../../components/ui/EmptyState';
import { formatDate, formatDateTime } from '../../utils/formatters';

const STATUSES = ['To Do', 'In Progress', 'In Review', 'Completed'];

export const TasksPage = () => {
  const { user } = useAuth();
  const canCreate = ['admin', 'manager'].includes(user?.role);

  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [viewMode, setViewMode] = useState('kanban');
  const [search, setSearch] = useState('');
  const [projectFilter, setProjectFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [taskComments, setTaskComments] = useState([]);
  const [commentText, setCommentText] = useState('');
  const [newSubtask, setNewSubtask] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [saving, setSaving] = useState(false);

  const { register, handleSubmit, reset } = useForm();

  const fetchTasks = async () => {
    setLoading(true);
    try {
      const res = await api.get('/tasks', {
        params: { search, project: projectFilter, limit: 100 },
      });
      setTasks(res.data.data || []);
    } catch {
      toast.error('Failed to load tasks');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, [search, projectFilter]);

  useEffect(() => {
    api.get('/projects?limit=100').then((r) => setProjects(r.data.data || [])).catch(() => {});
    if (canCreate) {
      api.get('/users?role=employee&limit=100').then((r) => setEmployees(r.data.data || [])).catch(() => {});
    }
  }, [canCreate]);

  const onSubmitCreate = async (data) => {
    setSaving(true);
    try {
      const payload = {
        ...data,
        subtasks: data.subtasksText ? data.subtasksText.split('\n').filter(Boolean) : [],
      };
      await api.post('/tasks', payload);
      toast.success('Task created');
      setCreateOpen(false);
      reset();
      fetchTasks();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create task');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (taskId, newStatus) => {
    try {
      await api.put(`/tasks/${taskId}`, { status: newStatus });
      toast.success(`Task moved to ${newStatus}`);
      fetchTasks();
      if (selectedTask?._id === taskId) {
        setSelectedTask((prev) => ({ ...prev, status: newStatus }));
      }
    } catch {
      toast.error('Failed to update status');
    }
  };

  const openTaskDetail = async (task) => {
    setSelectedTask(task);
    try {
      const res = await api.get('/comments', { params: { entityType: 'Task', entityId: task._id } });
      setTaskComments(res.data.data || []);
    } catch {
      setTaskComments([]);
    }
  };

  const handleToggleSubtask = async (subtaskId) => {
    try {
      const res = await api.patch(`/tasks/subtasks/${subtaskId}/toggle`);
      const updated = res.data.data;
      setSelectedTask((prev) => ({
        ...prev,
        subtasks: prev.subtasks.map((s) => (s._id === subtaskId ? updated : s)),
      }));
      fetchTasks();
    } catch {
      toast.error('Failed to update subtask');
    }
  };

  const handleAddSubtask = async (e) => {
    e.preventDefault();
    if (!newSubtask.trim() || !selectedTask) return;
    try {
      const res = await api.post(`/tasks/${selectedTask._id}/subtasks`, { title: newSubtask });
      setSelectedTask((prev) => ({ ...prev, subtasks: [...(prev.subtasks || []), res.data.data] }));
      setNewSubtask('');
      fetchTasks();
    } catch {
      toast.error('Failed to add subtask');
    }
  };

  const handlePostComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim() || !selectedTask) return;
    try {
      const res = await api.post('/comments', { entityType: 'Task', entityId: selectedTask._id, content: commentText });
      setTaskComments((prev) => [...prev, res.data.data]);
      setCommentText('');
    } catch {
      toast.error('Failed to post comment');
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/tasks/${deleteTarget._id}`);
      toast.success('Task deleted');
      setDeleteTarget(null);
      setSelectedTask(null);
      fetchTasks();
    } catch {
      toast.error('Failed to delete task');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Breadcrumbs items={[{ label: 'Tasks' }]} />
          <h1 className="mt-1 text-xl sm:text-2xl font-bold">Task Management</h1>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 bg-white dark:bg-slate-900">
            <button
              onClick={() => setViewMode('kanban')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 ${viewMode === 'kanban' ? 'bg-primary-600 text-white' : 'text-slate-600 dark:text-slate-300'}`}
            >
              <LayoutGrid className="w-3.5 h-3.5" /> Kanban
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 ${viewMode === 'table' ? 'bg-primary-600 text-white' : 'text-slate-600 dark:text-slate-300'}`}
            >
              <TableIcon className="w-3.5 h-3.5" /> Table
            </button>
          </div>
          {canCreate && (
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="w-4 h-4" /> New Task
            </Button>
          )}
        </div>
      </div>

      <Card padding="p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search tasks..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent outline-none"
            />
          </div>
          <select
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          >
            <option value="">All Projects</option>
            {projects.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
          </select>
        </div>
      </Card>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {STATUSES.map((s) => <Card key={s} className="h-64 animate-pulse" />)}
        </div>
      ) : viewMode === 'kanban' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
          {STATUSES.map((colStatus) => {
            const colTasks = tasks.filter((t) => t.status === colStatus);
            return (
              <div key={colStatus} className="bg-slate-100/70 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 rounded-xl p-3 space-y-3">
                <div className="flex items-center justify-between px-1">
                  <h3 className="text-sm font-semibold">{colStatus}</h3>
                  <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                    {colTasks.length}
                  </span>
                </div>
                <div className="space-y-2.5">
                  {colTasks.map((t) => (
                    <div
                      key={t._id}
                      onClick={() => openTaskDetail(t)}
                      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-3.5 shadow-xs hover:border-primary-400 cursor-pointer transition-colors space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-mono text-slate-400">{t.taskCode}</span>
                        <Badge>{t.priority}</Badge>
                      </div>
                      <p className="text-sm font-medium text-slate-900 dark:text-white leading-snug">{t.title}</p>
                      <p className="text-xs text-slate-500 truncate">{t.project?.name}</p>
                      <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                        <div className="flex items-center gap-1.5">
                          {t.assignedTo && <Avatar src={t.assignedTo.avatar} name={t.assignedTo.name} size="xs" />}
                          <span className="text-xs text-slate-500 truncate max-w-[100px]">{t.assignedTo?.name || 'Unassigned'}</span>
                        </div>
                        <span className="text-[11px] text-slate-400">{formatDate(t.dueDate)}</span>
                      </div>
                    </div>
                  ))}
                  {colTasks.length === 0 && (
                    <p className="text-xs text-center text-slate-400 py-6">No tasks</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <Card>
          {tasks.length === 0 ? (
            <EmptyState icon={CheckSquare} title="No tasks found" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500">
                    <th className="py-3 pr-4">Task</th>
                    <th className="py-3 px-4">Project</th>
                    <th className="py-3 px-4">Assignee</th>
                    <th className="py-3 px-4">Priority</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Due Date</th>
                    <th className="py-3 pl-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {tasks.map((t) => (
                    <tr key={t._id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="py-3 pr-4">
                        <button onClick={() => openTaskDetail(t)} className="font-medium text-primary-600 hover:underline text-left">
                          {t.title}
                        </button>
                        <p className="text-xs text-slate-500">{t.taskCode}</p>
                      </td>
                      <td className="py-3 px-4">{t.project?.name}</td>
                      <td className="py-3 px-4">{t.assignedTo?.name || 'Unassigned'}</td>
                      <td className="py-3 px-4"><Badge>{t.priority}</Badge></td>
                      <td className="py-3 px-4">
                        <select
                          value={t.status}
                          onChange={(e) => handleStatusChange(t._id, e.target.value)}
                          className="text-xs px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                        >
                          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                        </select>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-500">{formatDate(t.dueDate)}</td>
                      <td className="py-3 pl-4 text-right">
                        {canCreate && (
                          <button onClick={() => setDeleteTarget(t)} className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* Create Task Modal */}
      <Modal isOpen={createOpen} onClose={() => setCreateOpen(false)} title="Create New Task" size="lg">
        <form onSubmit={handleSubmit(onSubmitCreate)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium mb-1">Task Title *</label>
              <input className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" {...register('title', { required: true })} />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Project *</label>
              <select className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900" {...register('project', { required: true })}>
                <option value="">Select project</option>
                {projects.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Assign To</label>
              <select className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900" {...register('assignedTo')}>
                <option value="">Unassigned</option>
                {employees.map((e) => <option key={e._id} value={e._id}>{e.name}</option>)}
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
              <label className="block text-xs font-medium mb-1">Due Date</label>
              <input type="date" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" {...register('dueDate')} />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium mb-1">Description</label>
              <textarea rows={3} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" {...register('description')} />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium mb-1">Subtasks (one per line)</label>
              <textarea rows={2} placeholder="Setup API&#10;Write unit tests" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" {...register('subtasksText')} />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Create Task</Button>
          </div>
        </form>
      </Modal>

      {/* Task Detail Modal */}
      <Modal isOpen={Boolean(selectedTask)} onClose={() => setSelectedTask(null)} title={selectedTask ? `${selectedTask.taskCode}: ${selectedTask.title}` : ''} size="lg">
        {selectedTask && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Badge>{selectedTask.priority}</Badge>
                <span className="text-xs text-slate-500">Due {formatDate(selectedTask.dueDate)}</span>
              </div>
              <select
                value={selectedTask.status}
                onChange={(e) => handleStatusChange(selectedTask._id, e.target.value)}
                className="px-3 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-medium"
              >
                {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>

            <p className="text-sm text-slate-600 dark:text-slate-300">{selectedTask.description || 'No description.'}</p>

            <div>
              <h4 className="text-xs font-semibold uppercase text-slate-500 mb-2">Subtasks</h4>
              <div className="space-y-1.5 mb-2">
                {(selectedTask.subtasks || []).map((st) => (
                  <label key={st._id} className="flex items-center gap-2 text-sm cursor-pointer p-1.5 rounded hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <input type="checkbox" checked={st.isCompleted} onChange={() => handleToggleSubtask(st._id)} />
                    <span className={st.isCompleted ? 'line-through text-slate-400' : ''}>{st.title}</span>
                  </label>
                ))}
              </div>
              <form onSubmit={handleAddSubtask} className="flex gap-2">
                <input
                  type="text"
                  placeholder="Add subtask..."
                  value={newSubtask}
                  onChange={(e) => setNewSubtask(e.target.value)}
                  className="flex-1 px-3 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent"
                />
                <Button type="submit" size="sm" variant="secondary">Add</Button>
              </form>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase text-slate-500 mb-2">Comments</h4>
              <div className="space-y-2 max-h-44 overflow-y-auto mb-3">
                {taskComments.map((c) => (
                  <div key={c._id} className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 text-sm">
                    <div className="flex justify-between text-xs text-slate-500 mb-0.5">
                      <span className="font-medium text-slate-800 dark:text-slate-200">{c.author?.name}</span>
                      <span>{formatDateTime(c.createdAt)}</span>
                    </div>
                    <p>{c.content}</p>
                  </div>
                ))}
              </div>
              <form onSubmit={handlePostComment} className="flex gap-2">
                <input
                  type="text"
                  placeholder="Add a task update or comment..."
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  className="flex-1 px-3 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent"
                />
                <Button type="submit" size="sm"><Send className="w-3.5 h-3.5" /></Button>
              </form>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Task"
        message={`Delete task "${deleteTarget?.title}"?`}
      />
    </div>
  );
};
