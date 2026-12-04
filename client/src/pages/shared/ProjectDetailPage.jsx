import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Plus, Flag, Send } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Avatar } from '../../components/ui/Avatar';
import { Breadcrumbs } from '../../components/ui/Breadcrumbs';
import { Skeleton } from '../../components/ui/Skeleton';
import { formatCurrency, formatDate, formatDateTime } from '../../utils/formatters';

export const ProjectDetailPage = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const canManage = ['admin', 'manager'].includes(user?.role);

  const [details, setDetails] = useState(null);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(true);
  const [milestoneModal, setMilestoneModal] = useState(false);
  const [mTitle, setMTitle] = useState('');
  const [mDue, setMDue] = useState('');

  const fetchDetails = async () => {
    try {
      const [pRes, cRes] = await Promise.all([
        api.get(`/projects/${id}`),
        api.get('/comments', { params: { entityType: 'Project', entityId: id } }),
      ]);
      setDetails(pRes.data.data);
      setComments(cRes.data.data || []);
    } catch {
      toast.error('Failed to load project details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetails();
  }, [id]);

  const handleAddMilestone = async (e) => {
    e.preventDefault();
    try {
      await api.post('/milestones', { project: id, title: mTitle, dueDate: mDue });
      toast.success('Milestone added');
      setMilestoneModal(false);
      setMTitle('');
      setMDue('');
      fetchDetails();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add milestone');
    }
  };

  const handleCompleteMilestone = async (m) => {
    try {
      await api.put(`/milestones/${m._id}`, {
        status: m.status === 'Completed' ? 'In Progress' : 'Completed',
        completionPercentage: m.status === 'Completed' ? 50 : 100,
      });
      fetchDetails();
    } catch {
      toast.error('Failed to update milestone');
    }
  };

  const handlePostComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    try {
      const res = await api.post('/comments', { entityType: 'Project', entityId: id, content: newComment });
      setComments((prev) => [...prev, res.data.data]);
      setNewComment('');
    } catch {
      toast.error('Failed to post comment');
    }
  };

  if (loading) return <Skeleton className="h-96 rounded-xl" />;
  if (!details?.project) return null;

  const { project, milestones, requirementsCount, recentActivity } = details;

  return (
    <div className="space-y-6">
      <div>
        <Breadcrumbs items={[{ label: 'Projects', to: '/projects' }, { label: project.code || project.name }]} />
        <div className="mt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold">{project.name}</h1>
            <p className="text-sm text-slate-500">{project.client?.companyName} • Manager: {project.manager?.name}</p>
          </div>
          <div className="flex items-center gap-2">
            <Badge>{project.priority}</Badge>
            <Badge>{project.status}</Badge>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 space-y-5">
          <div>
            <h2 className="text-base font-semibold mb-2">Project Overview</h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{project.description || 'No description provided.'}</p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-sm">
            <div>
              <p className="text-xs text-slate-500">Start Date</p>
              <p className="font-medium mt-0.5">{formatDate(project.startDate)}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Target Completion</p>
              <p className="font-medium mt-0.5">{formatDate(project.expectedCompletionDate)}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Budget</p>
              <p className="font-medium mt-0.5">{formatCurrency(project.budget)}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Requirements</p>
              <p className="font-medium mt-0.5">{requirementsCount}</p>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-sm mb-1.5">
              <span className="font-medium">Overall Completion</span>
              <span className="font-semibold text-primary-600">{project.completionPercentage}%</span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div className="h-full bg-primary-600 rounded-full" style={{ width: `${project.completionPercentage}%` }} />
            </div>
          </div>
        </Card>

        <Card>
          <h2 className="text-base font-semibold mb-4">Assigned Team ({project.teamMembers?.length || 0})</h2>
          <div className="space-y-3">
            {(project.teamMembers || []).map((m) => (
              <div key={m._id} className="flex items-center gap-3">
                <Avatar src={m.avatar} name={m.name} size="sm" />
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{m.name}</p>
                  <p className="text-xs text-slate-500 truncate">{m.jobTitle || m.role}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold">Project Milestones</h2>
            {canManage && (
              <Button size="sm" onClick={() => setMilestoneModal(true)}>
                <Plus className="w-3.5 h-3.5" /> Add Milestone
              </Button>
            )}
          </div>
          <div className="space-y-3">
            {(milestones || []).length === 0 ? (
              <p className="text-sm text-slate-500">No milestones defined yet.</p>
            ) : (
              milestones.map((m) => (
                <div key={m._id} className="flex items-center justify-between gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Flag className="w-4 h-4 text-primary-600 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{m.title}</p>
                      <p className="text-xs text-slate-500">Due {formatDate(m.dueDate)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge>{m.status}</Badge>
                    {canManage && (
                      <Button size="sm" variant="outline" onClick={() => handleCompleteMilestone(m)}>
                        {m.status === 'Completed' ? 'Reopen' : 'Complete'}
                      </Button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card className="flex flex-col">
          <h2 className="text-base font-semibold mb-4">Project Discussion</h2>
          <div className="flex-1 space-y-3 max-h-64 overflow-y-auto mb-4">
            {comments.map((c) => (
              <div key={c._id} className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 text-sm">
                <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">{c.author?.name}</span>
                  <span>{formatDateTime(c.createdAt)}</span>
                </div>
                <p>{c.content}</p>
              </div>
            ))}
          </div>
          <form onSubmit={handlePostComment} className="flex gap-2">
            <input
              type="text"
              placeholder="Write a project update or comment..."
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              className="flex-1 px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent outline-none"
            />
            <Button type="submit" size="sm">
              <Send className="w-4 h-4" />
            </Button>
          </form>
        </Card>
      </div>

      {recentActivity?.length > 0 && (
        <Card>
          <h2 className="text-base font-semibold mb-3">Project Activity History</h2>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
            {recentActivity.map((a) => (
              <div key={a._id} className="py-2.5 flex justify-between gap-2">
                <span><strong>{a.user?.name}</strong> — {a.details}</span>
                <span className="text-xs text-slate-400">{formatDateTime(a.createdAt)}</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Modal isOpen={milestoneModal} onClose={() => setMilestoneModal(false)} title="Add Milestone" size="sm">
        <form onSubmit={handleAddMilestone} className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1">Title *</label>
            <input required value={mTitle} onChange={(e) => setMTitle(e.target.value)} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Due Date *</label>
            <input required type="date" value={mDue} onChange={(e) => setMDue(e.target.value)} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setMilestoneModal(false)}>Cancel</Button>
            <Button type="submit">Add Milestone</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
