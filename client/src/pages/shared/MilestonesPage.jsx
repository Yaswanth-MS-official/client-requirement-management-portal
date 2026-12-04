import { useEffect, useState } from 'react';
import { Flag } from 'lucide-react';
import api from '../../services/api';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Breadcrumbs } from '../../components/ui/Breadcrumbs';
import { EmptyState } from '../../components/ui/EmptyState';
import { formatDate } from '../../utils/formatters';

export const MilestonesPage = () => {
  const [milestones, setMilestones] = useState([]);

  useEffect(() => {
    api.get('/milestones').then((r) => setMilestones(r.data.data || [])).catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <Breadcrumbs items={[{ label: 'Milestones' }]} />
        <h1 className="mt-1 text-xl sm:text-2xl font-bold">Project Milestones</h1>
      </div>

      <Card>
        {milestones.length === 0 ? (
          <EmptyState icon={Flag} title="No milestones scheduled" />
        ) : (
          <div className="space-y-3">
            {milestones.map((m) => (
              <div key={m._id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-sm">{m.title}</p>
                  <p className="text-xs text-slate-500">{m.project?.name} ({m.project?.code}) • Target: {formatDate(m.dueDate)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-semibold">{m.completionPercentage}%</span>
                  <Badge>{m.status}</Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};
