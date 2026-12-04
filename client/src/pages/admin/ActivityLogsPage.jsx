import { useEffect, useState } from 'react';
import { Search, ShieldCheck } from 'lucide-react';
import api from '../../services/api';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Pagination } from '../../components/ui/Pagination';
import { Breadcrumbs } from '../../components/ui/Breadcrumbs';
import { formatDateTime } from '../../utils/formatters';

export const ActivityLogsPage = () => {
  const [logs, setLogs] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [entityType, setEntityType] = useState('');

  useEffect(() => {
    api
      .get('/activity-logs', { params: { page, limit: 20, search, entityType } })
      .then((res) => {
        setLogs(res.data.data || []);
        setMeta(res.data.meta);
      })
      .catch(() => {});
  }, [page, search, entityType]);

  return (
    <div className="space-y-6">
      <div>
        <Breadcrumbs items={[{ label: 'Activity Logs' }]} />
        <h1 className="mt-1 text-xl sm:text-2xl font-bold flex items-center gap-2">
          <ShieldCheck className="w-6 h-6 text-primary-600" /> Audit Trail & Activity Logs
        </h1>
      </div>

      <Card>
        <div className="flex flex-col sm:flex-row gap-3 mb-5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search actions or details..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent outline-none"
            />
          </div>
          <select
            value={entityType}
            onChange={(e) => {
              setEntityType(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          >
            <option value="">All Entities</option>
            {['Auth', 'User', 'Client', 'Department', 'Project', 'Requirement', 'Task', 'Team', 'Document', 'Settings'].map((e) => (
              <option key={e} value={e}>{e}</option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500">
                <th className="py-3 pr-4">User</th>
                <th className="py-3 px-4">Module</th>
                <th className="py-3 px-4">Action</th>
                <th className="py-3 px-4">Details</th>
                <th className="py-3 pl-4 text-right">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {logs.map((l) => (
                <tr key={l._id}>
                  <td className="py-3 pr-4 font-medium">{l.user?.name || 'System'}</td>
                  <td className="py-3 px-4"><Badge>{l.entityType}</Badge></td>
                  <td className="py-3 px-4 font-medium">{l.action}</td>
                  <td className="py-3 px-4 text-slate-600 dark:text-slate-400">{l.details}</td>
                  <td className="py-3 pl-4 text-right text-xs text-slate-400 whitespace-nowrap">{formatDateTime(l.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination meta={meta} onPageChange={setPage} />
      </Card>
    </div>
  );
};
