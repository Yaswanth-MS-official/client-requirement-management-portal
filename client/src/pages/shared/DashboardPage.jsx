import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  Users,
  FolderKanban,
  CheckCircle2,
  FileText,
  AlertCircle,
  Clock,
  Flag,
  ArrowRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
} from 'recharts';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Card, StatCard } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Skeleton } from '../../components/ui/Skeleton';
import { formatDate, formatDateTime } from '../../utils/formatters';

const PIE_COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#64748b'];

export const DashboardPage = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/reports/dashboard')
      .then((res) => setData(res.data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-72 rounded-xl" />
          <Skeleton className="h-72 rounded-xl" />
        </div>
      </div>
    );
  }

  const kpis = data?.kpis || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            Welcome back, {user?.name?.split(' ')[0]}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Here is your real-time {user?.role} overview and workspace metrics.
          </p>
        </div>
        {user?.role === 'client' && (
          <Link
            to="/requirements"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary-600 text-white text-sm font-medium hover:bg-primary-700 self-start sm:self-auto"
          >
            Submit Requirement <ArrowRight className="w-4 h-4" />
          </Link>
        )}
      </div>

      {/* ADMIN DASHBOARD */}
      {user?.role === 'admin' && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            <StatCard title="Total Clients" value={kpis.totalClients ?? 0} icon={Briefcase} color="primary" />
            <StatCard title="Total Employees" value={kpis.totalEmployees ?? 0} icon={Users} color="sky" />
            <StatCard title="Active Projects" value={kpis.activeProjects ?? 0} icon={FolderKanban} color="emerald" />
            <StatCard title="Completed Projects" value={kpis.completedProjects ?? 0} icon={CheckCircle2} color="primary" />
            <StatCard title="Pending Requirements" value={kpis.pendingRequirements ?? 0} icon={FileText} color="amber" />
            <StatCard title="Overdue Tasks" value={kpis.overdueTasks ?? 0} icon={AlertCircle} color="rose" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-2">
              <h2 className="text-base font-semibold mb-4">Monthly Project Analytics</h2>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data?.monthlyAnalytics || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="projects" name="Created" fill="#6366f1" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="completed" name="Completed" fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card>
              <h2 className="text-base font-semibold mb-4">Project Status Overview</h2>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data?.projectStatusDist || []}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={80}
                      paddingAngle={3}
                    >
                      {(data?.projectStatusDist || []).map((_, idx) => (
                        <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold">Recent Company Activity</h2>
              <Link to="/activity-logs" className="text-xs font-medium text-primary-600 hover:underline">
                View all logs
              </Link>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {(data?.recentActivities || []).map((act) => (
                <div key={act._id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-sm">
                  <div>
                    <span className="font-medium">{act.user?.name || 'System'}</span>{' '}
                    <span className="text-slate-600 dark:text-slate-400">— {act.details || act.action}</span>
                  </div>
                  <span className="text-xs text-slate-400 shrink-0">{formatDateTime(act.createdAt)}</span>
                </div>
              ))}
            </div>
          </Card>
        </>
      )}

      {/* PROJECT MANAGER DASHBOARD */}
      {user?.role === 'manager' && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard title="Assigned Projects" value={kpis.assignedProjects ?? 0} icon={FolderKanban} color="primary" />
            <StatCard title="Active Requirements" value={kpis.activeRequirements ?? 0} icon={FileText} color="sky" />
            <StatCard title="Pending Approvals" value={kpis.pendingApprovals ?? 0} icon={Clock} color="amber" />
            <StatCard title="Overdue Tasks" value={kpis.overdueTasks ?? 0} icon={AlertCircle} color="rose" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <h2 className="text-base font-semibold mb-4">Team Workload</h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data?.teamWorkload || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="total" name="Assigned" fill="#6366f1" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="completed" name="Completed" fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card>
              <h2 className="text-base font-semibold mb-4">Upcoming Deadlines (7 Days)</h2>
              <div className="space-y-3">
                {(data?.upcomingDeadlines || []).length === 0 ? (
                  <p className="text-sm text-slate-500">No upcoming deadlines in the next 7 days.</p>
                ) : (
                  data.upcomingDeadlines.map((t) => (
                    <div key={t._id} className="flex items-center justify-between gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{t.title}</p>
                        <p className="text-xs text-slate-500 truncate">
                          {t.project?.name} • {t.assignedTo?.name || 'Unassigned'}
                        </p>
                      </div>
                      <Badge variant={t.priority}>{formatDate(t.dueDate)}</Badge>
                    </div>
                  ))
                )}
              </div>
            </Card>
          </div>
        </>
      )}

      {/* EMPLOYEE DASHBOARD */}
      {user?.role === 'employee' && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard title="Assigned Projects" value={kpis.assignedProjects ?? 0} icon={FolderKanban} color="primary" />
            <StatCard title="My Total Tasks" value={kpis.myTasks ?? 0} icon={FileText} color="sky" />
            <StatCard title="Pending Tasks" value={kpis.pendingTasks ?? 0} icon={Clock} color="amber" />
            <StatCard title="Completed Tasks" value={kpis.completedTasks ?? 0} icon={CheckCircle2} color="emerald" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold">My Upcoming Deadlines</h2>
                <Link to="/tasks" className="text-xs font-medium text-primary-600 hover:underline">
                  Open Kanban
                </Link>
              </div>
              <div className="space-y-3">
                {(data?.upcomingDeadlines || []).map((t) => (
                  <div key={t._id} className="flex items-center justify-between gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{t.title}</p>
                      <p className="text-xs text-slate-500">{t.project?.name}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge>{t.status}</Badge>
                      <span className="text-xs text-slate-500">{formatDate(t.dueDate)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <Card>
              <h2 className="text-base font-semibold mb-4">Recent Notifications</h2>
              <div className="space-y-3">
                {(data?.recentNotifications || []).map((n) => (
                  <div key={n._id} className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 text-sm">
                    <p className="font-medium">{n.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{n.message}</p>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </>
      )}

      {/* CLIENT DASHBOARD */}
      {user?.role === 'client' && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard title="Total Projects" value={kpis.totalProjects ?? 0} icon={FolderKanban} color="primary" />
            <StatCard title="Active Projects" value={kpis.activeProjects ?? 0} icon={Clock} color="sky" />
            <StatCard title="Completed Projects" value={kpis.completedProjects ?? 0} icon={CheckCircle2} color="emerald" />
            <StatCard title="Pending Approvals" value={kpis.pendingApprovals ?? 0} icon={FileText} color="amber" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <h2 className="text-base font-semibold mb-4">Project Progress Overview</h2>
              <div className="space-y-4">
                {(data?.projects || []).map((p) => (
                  <div key={p._id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <Link to={`/projects/${p._id}`} className="font-medium hover:text-primary-600">
                        {p.name}
                      </Link>
                      <span className="text-xs font-semibold">{p.completionPercentage}%</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-primary-600 rounded-full transition-all"
                        style={{ width: `${p.completionPercentage}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <Card>
              <h2 className="text-base font-semibold mb-4">Upcoming Milestones</h2>
              <div className="space-y-3">
                {(data?.recentMilestones || []).map((m) => (
                  <div key={m._id} className="flex items-center justify-between gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Flag className="w-4 h-4 text-primary-600 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{m.title}</p>
                        <p className="text-xs text-slate-500">{m.project?.name}</p>
                      </div>
                    </div>
                    <Badge>{m.status}</Badge>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  );
};
