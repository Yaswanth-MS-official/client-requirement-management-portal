import { useEffect, useState } from 'react';
import { Bell, CheckCheck, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Breadcrumbs } from '../../components/ui/Breadcrumbs';
import { EmptyState } from '../../components/ui/EmptyState';
import { formatDateTime } from '../../utils/formatters';

export const NotificationsPage = () => {
  const { setUnreadNotifications } = useSocket();
  const [notifications, setNotifications] = useState([]);

  const fetchNotifications = async () => {
    try {
      const res = await api.get('/notifications');
      setNotifications(res.data.data.notifications || []);
      setUnreadNotifications(res.data.data.unreadCount || 0);
    } catch {
      toast.error('Failed to load notifications');
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const markRead = async (id, isRead) => {
    await api.patch(`/notifications/${id}/read`, { isRead });
    fetchNotifications();
  };

  const markAllRead = async () => {
    await api.patch('/notifications/read-all');
    toast.success('All marked as read');
    fetchNotifications();
  };

  const remove = async (id) => {
    await api.delete(`/notifications/${id}`);
    fetchNotifications();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Breadcrumbs items={[{ label: 'Notifications' }]} />
          <h1 className="mt-1 text-xl sm:text-2xl font-bold">Notification Center</h1>
        </div>
        <Button variant="outline" onClick={markAllRead}>
          <CheckCheck className="w-4 h-4" /> Mark All Read
        </Button>
      </div>

      <Card>
        {notifications.length === 0 ? (
          <EmptyState icon={Bell} title="You're all caught up" description="No notifications yet." />
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {notifications.map((n) => (
              <div
                key={n._id}
                className={`py-3.5 px-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg ${
                  !n.isRead ? 'bg-primary-50/40 dark:bg-primary-950/20' : ''
                }`}
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    {!n.isRead && <span className="w-2 h-2 rounded-full bg-primary-600 shrink-0" />}
                    <p className="text-sm font-semibold">{n.title}</p>
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-300">{n.message}</p>
                  <p className="text-xs text-slate-400">{formatDateTime(n.createdAt)}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button size="sm" variant="ghost" onClick={() => markRead(n._id, !n.isRead)}>
                    {n.isRead ? 'Mark Unread' : 'Mark Read'}
                  </Button>
                  <button onClick={() => remove(n._id)} className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};
