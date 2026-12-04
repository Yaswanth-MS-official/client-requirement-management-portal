import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Breadcrumbs } from '../../components/ui/Breadcrumbs';

export const SettingsPage = () => {
  const [settings, setSettings] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/settings').then((r) => setSettings(r.data.data)).catch(() => {});
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.put('/settings', settings);
      setSettings(res.data.data);
      toast.success('System settings saved');
    } catch {
      toast.error('Failed to update settings');
    } finally {
      setSaving(false);
    }
  };

  if (!settings) return null;

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <Breadcrumbs items={[{ label: 'Settings' }]} />
        <h1 className="mt-1 text-xl sm:text-2xl font-bold">System Settings</h1>
      </div>

      <Card>
        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Company Name</label>
              <input
                value={settings.companyName || ''}
                onChange={(e) => setSettings({ ...settings, companyName: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Support Email</label>
              <input
                type="email"
                value={settings.companyEmail || ''}
                onChange={(e) => setSettings({ ...settings, companyEmail: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Default Task Priority</label>
              <select
                value={settings.defaultTaskPriority || 'Medium'}
                onChange={(e) => setSettings({ ...settings, defaultTaskPriority: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                {['Low', 'Medium', 'High', 'Critical'].map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Max Upload Size (MB)</label>
              <input
                type="number"
                min="1"
                max="50"
                value={settings.maxUploadSizeMB || 10}
                onChange={(e) => setSettings({ ...settings, maxUploadSizeMB: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
              />
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-sm">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(settings.allowClientSelfSubmit)}
                onChange={(e) => setSettings({ ...settings, allowClientSelfSubmit: e.target.checked })}
              />
              Allow clients to submit requirements directly
            </label>
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(settings.requireApprovalBeforeDev)}
                onChange={(e) => setSettings({ ...settings, requireApprovalBeforeDev: e.target.checked })}
              />
              Require manager/client approval before development starts
            </label>
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(settings.emailNotificationsEnabled)}
                onChange={(e) => setSettings({ ...settings, emailNotificationsEnabled: e.target.checked })}
              />
              Enable Nodemailer email notifications
            </label>
          </div>

          <div className="flex justify-end">
            <Button type="submit" loading={saving}>Save Settings</Button>
          </div>
        </form>
      </Card>
    </div>
  );
};
