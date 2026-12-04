import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { CheckCircle2, XCircle, Send, History, Paperclip, Clock } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Breadcrumbs } from '../../components/ui/Breadcrumbs';
import { Skeleton } from '../../components/ui/Skeleton';
import { formatDate, formatDateTime } from '../../utils/formatters';

export const RequirementDetailPage = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const canApprove = ['admin', 'manager', 'client'].includes(user?.role);

  const [data, setData] = useState(null);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [reviewNote, setReviewNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const fetchAll = async () => {
    try {
      const [rRes, cRes] = await Promise.all([
        api.get(`/requirements/${id}`),
        api.get('/comments', { params: { entityType: 'Requirement', entityId: id } }),
      ]);
      setData(rRes.data.data);
      setComments(cRes.data.data || []);
    } catch {
      toast.error('Failed to load requirement');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, [id]);

  const handleStatusChange = async (status) => {
    setUpdatingStatus(true);
    try {
      await api.patch(`/requirements/${id}/status`, { status, comment: reviewNote });
      toast.success(`Requirement marked as ${status}`);
      setReviewNote('');
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Status update failed');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handlePostComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    try {
      const res = await api.post('/comments', { entityType: 'Requirement', entityId: id, content: newComment });
      setComments((prev) => [...prev, res.data.data]);
      setNewComment('');
    } catch {
      toast.error('Failed to post comment');
    }
  };

  if (loading) return <Skeleton className="h-96 rounded-xl" />;
  if (!data?.requirement) return null;

  const { requirement: req, versions } = data;

  return (
    <div className="space-y-6">
      <div>
        <Breadcrumbs items={[{ label: 'Requirements', to: '/requirements' }, { label: req.reqCode }]} />
        <div className="mt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold">{req.title}</h1>
            <p className="text-sm text-slate-500">
              {req.reqCode} • Project: {req.project?.name} • Version {req.currentVersion}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge>{req.priority}</Badge>
            <Badge>{req.status}</Badge>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 space-y-5">
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Description</h2>
            <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-line">{req.description}</p>
          </div>

          {req.businessObjectives && (
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Business Objectives</h2>
              <p className="text-sm text-slate-700 dark:text-slate-300">{req.businessObjectives}</p>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="text-xs font-semibold uppercase text-slate-500 mb-1">Functional Requirements</h3>
              <p className="text-sm text-slate-700 dark:text-slate-300">{req.functionalRequirements || '—'}</p>
            </div>
            <div>
              <h3 className="text-xs font-semibold uppercase text-slate-500 mb-1">Non-Functional Requirements</h3>
              <p className="text-sm text-slate-700 dark:text-slate-300">{req.nonFunctionalRequirements || '—'}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-sm">
            <div>
              <p className="text-xs text-slate-500">Category</p>
              <p className="font-medium">{req.category}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Submitted By</p>
              <p className="font-medium">{req.submittedBy?.name}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Expected Delivery</p>
              <p className="font-medium">{formatDate(req.expectedDeliveryDate)}</p>
            </div>
          </div>

          {req.attachments?.length > 0 && (
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
              <h3 className="text-xs font-semibold uppercase text-slate-500 mb-2">Attachments</h3>
              <div className="flex flex-wrap gap-2">
                {req.attachments.map((att, idx) => (
                  <a
                    key={idx}
                    href={att.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <Paperclip className="w-3.5 h-3.5" /> {att.originalName}
                  </a>
                ))}
              </div>
            </div>
          )}
        </Card>

        <div className="space-y-6">
          {canApprove && (
            <Card className="space-y-4">
              <h2 className="text-base font-semibold">Approval Workflow</h2>
              <textarea
                rows={2}
                placeholder="Optional review comment or reason..."
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent outline-none"
              />
              <div className="grid grid-cols-1 gap-2">
                <Button onClick={() => handleStatusChange('Approved')} loading={updatingStatus} className="bg-emerald-600 hover:bg-emerald-700">
                  <CheckCircle2 className="w-4 h-4" /> Approve Requirement
                </Button>
                <Button variant="danger" onClick={() => handleStatusChange('Changes Requested')} loading={updatingStatus}>
                  <XCircle className="w-4 h-4" /> Request Changes
                </Button>
                <div className="grid grid-cols-2 gap-2">
                  <Button size="sm" variant="outline" onClick={() => handleStatusChange('Under Review')} disabled={updatingStatus}>
                    Under Review
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => handleStatusChange('In Progress')} disabled={updatingStatus}>
                    In Progress
                  </Button>
                </div>
                <Button size="sm" variant="secondary" onClick={() => handleStatusChange('Completed')} disabled={updatingStatus}>
                  Mark Completed
                </Button>
              </div>
            </Card>
          )}

          <Card>
            <h2 className="text-base font-semibold mb-3 flex items-center gap-2">
              <Clock className="w-4 h-4 text-primary-600" /> Approval History
            </h2>
            <div className="space-y-3 max-h-64 overflow-y-auto">
              {(req.approvalHistory || []).slice().reverse().map((h, i) => (
                <div key={i} className="text-xs border-l-2 border-primary-500 pl-3 py-1">
                  <p className="font-semibold text-slate-800 dark:text-slate-200">
                    {h.action} — {h.performedBy?.name || 'User'}
                  </p>
                  {h.comment && <p className="text-slate-600 dark:text-slate-400 mt-0.5">{h.comment}</p>}
                  <p className="text-slate-400 mt-0.5">{formatDateTime(h.timestamp)}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <h2 className="text-base font-semibold mb-3 flex items-center gap-2">
            <History className="w-4 h-4 text-primary-600" /> Version History ({versions?.length || 0})
          </h2>
          <div className="space-y-2.5">
            {(versions || []).map((v) => (
              <div key={v._id} className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 text-sm flex items-center justify-between">
                <div>
                  <p className="font-medium">Version {v.versionNumber} — {v.changeSummary}</p>
                  <p className="text-xs text-slate-500">By {v.editedBy?.name} on {formatDateTime(v.createdAt)}</p>
                </div>
                <Badge>{v.status}</Badge>
              </div>
            ))}
          </div>
        </Card>

        <Card className="flex flex-col">
          <h2 className="text-base font-semibold mb-3">Requirement Discussion</h2>
          <div className="flex-1 space-y-3 max-h-60 overflow-y-auto mb-4">
            {comments.map((c) => (
              <div key={c._id} className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 text-sm">
                <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">{c.author?.name} ({c.author?.role})</span>
                  <span>{formatDateTime(c.createdAt)}</span>
                </div>
                <p>{c.content}</p>
              </div>
            ))}
          </div>
          <form onSubmit={handlePostComment} className="flex gap-2">
            <input
              type="text"
              placeholder="Add a comment on this requirement..."
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              className="flex-1 px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent outline-none"
            />
            <Button type="submit" size="sm"><Send className="w-4 h-4" /></Button>
          </form>
        </Card>
      </div>
    </div>
  );
};
