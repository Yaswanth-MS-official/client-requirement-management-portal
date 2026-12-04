import { useEffect, useState } from 'react';
import { Plus, UsersRound } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { Avatar } from '../../components/ui/Avatar';
import { Breadcrumbs } from '../../components/ui/Breadcrumbs';

export const TeamsPage = () => {
  const [members, setMembers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [assignModal, setAssignModal] = useState(false);
  const [form, setForm] = useState({ projectId: '', userId: '', roleInProject: 'Developer', allocationPercentage: 50 });

  const fetchData = async () => {
    try {
      const [tRes, pRes] = await Promise.all([api.get('/teams'), api.get('/projects?limit=100')]);
      setMembers(tRes.data.data || []);
      setProjects(pRes.data.data || []);
    } catch {
      toast.error('Failed to load team data');
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleAssign = async (e) => {
    e.preventDefault();
    try {
      await api.post('/teams/assign', form);
      toast.success('Member assigned to project');
      setAssignModal(false);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Assignment failed');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Breadcrumbs items={[{ label: 'Teams' }]} />
          <h1 className="mt-1 text-xl sm:text-2xl font-bold">Team Workload & Assignments</h1>
        </div>
        <Button onClick={() => setAssignModal(true)}>
          <Plus className="w-4 h-4" /> Assign to Project
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {members.map((m) => (
          <Card key={m._id} className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <Avatar src={m.avatar} name={m.name} />
                <div>
                  <h3 className="font-semibold text-sm">{m.name}</h3>
                  <p className="text-xs text-slate-500">{m.jobTitle || m.role} • {m.department?.name || 'General'}</p>
                </div>
              </div>
              <Badge>{m.availability}</Badge>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 text-xs">
              <div>
                <p className="text-slate-500">Tasks</p>
                <p className="font-bold text-sm">{m.workload?.totalTasks || 0}</p>
              </div>
              <div>
                <p className="text-slate-500">Completed</p>
                <p className="font-bold text-sm text-emerald-600">{m.workload?.completedTasks || 0}</p>
              </div>
              <div>
                <p className="text-slate-500">Allocation</p>
                <p className="font-bold text-sm text-primary-600">{m.totalAllocation || 0}%</p>
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-slate-500 mb-1.5">Active Projects</p>
              {m.assignments?.length > 0 ? (
                <div className="space-y-1">
                  {m.assignments.map((a) => (
                    <div key={a.assignmentId} className="flex items-center justify-between text-xs">
                      <span className="truncate">{a.project?.name}</span>
                      <span className="text-slate-400 shrink-0">{a.roleInProject} ({a.allocationPercentage}%)</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400">No project assignments</p>
              )}
            </div>
          </Card>
        ))}
      </div>

      <Modal isOpen={assignModal} onClose={() => setAssignModal(false)} title="Assign Team Member to Project" size="sm">
        <form onSubmit={handleAssign} className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1">Project *</label>
            <select required value={form.projectId} onChange={(e) => setForm({ ...form, projectId: e.target.value })} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900">
              <option value="">Select project</option>
              {projects.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Team Member *</label>
            <select required value={form.userId} onChange={(e) => setForm({ ...form, userId: e.target.value })} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900">
              <option value="">Select member</option>
              {members.map((m) => <option key={m._id} value={m._id}>{m.name} ({m.role})</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Role in Project</label>
            <select value={form.roleInProject} onChange={(e) => setForm({ ...form, roleInProject: e.target.value })} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900">
              {['Tech Lead', 'Developer', 'Designer', 'QA Engineer', 'Business Analyst'].map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Allocation %</label>
            <input type="number" min="10" max="100" value={form.allocationPercentage} onChange={(e) => setForm({ ...form, allocationPercentage: Number(e.target.value) })} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setAssignModal(false)}>Cancel</Button>
            <Button type="submit">Assign</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
