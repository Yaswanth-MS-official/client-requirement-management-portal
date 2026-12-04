import { useEffect, useState } from 'react';
import { Download, FileSpreadsheet } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, PieChart, Pie, Cell } from 'recharts';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Breadcrumbs } from '../../components/ui/Breadcrumbs';
import { formatDate } from '../../utils/formatters';

const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#0ea5e9', '#8b5cf6'];

export const ReportsPage = () => {
  const [report, setReport] = useState(null);

  useEffect(() => {
    api.get('/reports/overview').then((res) => setReport(res.data.data)).catch(() => toast.error('Failed to load reports'));
  }, []);

  const downloadExport = async (type) => {
    try {
      const res = await api.get(`/reports/export/${type}`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `crmp-report.${type === 'pdf' ? 'pdf' : 'xlsx'}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch {
      toast.error(`Failed to export ${type.toUpperCase()}`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Breadcrumbs items={[{ label: 'Reports & Analytics' }]} />
          <h1 className="mt-1 text-xl sm:text-2xl font-bold">Reports & Analytics</h1>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => downloadExport('pdf')}>
            <Download className="w-4 h-4" /> Export PDF
          </Button>
          <Button onClick={() => downloadExport('excel')}>
            <FileSpreadsheet className="w-4 h-4" /> Export Excel
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <h2 className="text-base font-semibold mb-4">Requirements by Status</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={report?.requirementsByStatus || []} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={85} label>
                  {(report?.requirementsByStatus || []).map((_, idx) => (
                    <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <h2 className="text-base font-semibold mb-4">Tasks by Status</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={report?.tasksByStatus || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="value" name="Tasks" fill="#6366f1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <Card>
        <h2 className="text-base font-semibold mb-4">Employee Task Performance</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500">
                <th className="py-2.5 pr-4">Employee</th>
                <th className="py-2.5 px-4">Total Tasks</th>
                <th className="py-2.5 px-4">Completed</th>
                <th className="py-2.5 px-4">In Progress</th>
                <th className="py-2.5 pl-4">Completion Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {(report?.employeePerformance || []).map((emp) => (
                <tr key={emp._id}>
                  <td className="py-2.5 pr-4 font-medium">{emp.name}</td>
                  <td className="py-2.5 px-4">{emp.totalTasks}</td>
                  <td className="py-2.5 px-4 text-emerald-600 font-medium">{emp.completedTasks}</td>
                  <td className="py-2.5 px-4">{emp.inProgressTasks}</td>
                  <td className="py-2.5 pl-4 font-semibold">{emp.completionRate}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card>
        <h2 className="text-base font-semibold mb-4">Overdue Tasks</h2>
        {(report?.overdueTasks || []).length === 0 ? (
          <p className="text-sm text-slate-500">No overdue tasks.</p>
        ) : (
          <div className="space-y-2">
            {report.overdueTasks.map((t) => (
              <div key={t._id} className="flex items-center justify-between p-3 rounded-lg bg-rose-50/50 dark:bg-rose-950/20 text-sm">
                <div>
                  <p className="font-medium">{t.title}</p>
                  <p className="text-xs text-slate-500">{t.project?.name} • {t.assignedTo?.name || 'Unassigned'}</p>
                </div>
                <Badge variant="Critical">Due {formatDate(t.dueDate)}</Badge>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};
