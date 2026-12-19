import React, { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../../lib/api';
import { Badge } from '../../components/ui';
import { formatDate } from '../../lib/format';
import { useToast } from '../../context/ToastContext';

interface SettingsPayload {
  settings: Array<{ key: string; value: string; group: string }>;
  roles: Array<{ id: string; name: string; description?: string; _count: { users: number } }>;
  auditLogs: Array<{ id: string; actorEmail?: string; action: string; entityType: string; summary: string; createdAt: string }>;
}

export const AdminSettingsPage: React.FC = () => {
  const { showToast } = useToast();
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ['admin-settings'], queryFn: () => apiFetch<SettingsPayload>('/admin/settings') });
  const [values, setValues] = useState<Record<string, string>>({});
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });

  useEffect(() => {
    if (data?.settings) {
      const map: Record<string, string> = {};
      for (const s of data.settings) map[s.key] = s.value;
      setValues(map);
    }
  }, [data]);

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const items = Object.entries(values).map(([key, value]) => ({ key, value }));
    await apiFetch('/admin/settings', { method: 'PUT', body: JSON.stringify({ items }) });
    showToast('Platform settings saved!', 'success');
    qc.invalidateQueries({ queryKey: ['admin-settings'] });
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch<{ message: string }>('/admin/profile/password', { method: 'PATCH', body: JSON.stringify(pw) });
      showToast(res.message, 'success');
      setPw({ currentPassword: '', newPassword: '' });
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#111827]">Settings, Roles & Audit Logs</h1>
        <p className="text-sm text-[#6B7280]">Configure site metadata, SEO settings, administrator password, and review audit activity.</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <form onSubmit={saveSettings} className="xl:col-span-7 card-surface p-6 space-y-4">
          <h2 className="font-display font-bold text-lg text-[#0D2B5A]">Website & SEO Configuration</h2>
          {(data?.settings || []).map((s) => (
            <div key={s.key}>
              <label className="label-field capitalize">{s.key.replace(/_/g, ' ')} <span className="text-[#6B7280] font-normal">({s.group})</span></label>
              <input
                className="input-field"
                value={values[s.key] ?? ''}
                onChange={(e) => setValues({ ...values, [s.key]: e.target.value })}
              />
            </div>
          ))}
          <button type="submit" className="btn-primary">Save Configuration</button>
        </form>

        <div className="xl:col-span-5 space-y-6">
          <form onSubmit={changePassword} className="card-surface p-6 space-y-3">
            <h2 className="font-display font-bold text-lg text-[#0D2B5A]">Update Admin Password</h2>
            <div><label className="label-field">Current Password</label><input required type="password" className="input-field" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} /></div>
            <div><label className="label-field">New Password (min 8 chars)</label><input required minLength={8} type="password" className="input-field" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} /></div>
            <button type="submit" className="btn-navy">Update Password</button>
          </form>

          <div className="card-surface p-6 space-y-3">
            <h2 className="font-display font-bold text-lg text-[#0D2B5A]">Configured Admin Roles</h2>
            {(data?.roles || []).map((r) => (
              <div key={r.id} className="rounded-lg border border-slate-200 p-3 flex items-center justify-between">
                <div>
                  <p className="font-bold text-sm text-[#111827]">{r.name}</p>
                  <p className="text-xs text-[#6B7280]">{r.description}</p>
                </div>
                <Badge variant="blue">{r._count.users} users</Badge>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card-surface p-6">
        <h2 className="font-display font-bold text-lg text-[#0D2B5A] mb-3">Recent Audit Logs</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#F1F5F9] uppercase text-[#4B5563]">
              <tr><th className="px-3 py-2">Action</th><th className="px-3 py-2">Entity</th><th className="px-3 py-2">Summary</th><th className="px-3 py-2">Actor</th><th className="px-3 py-2">Time</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(data?.auditLogs || []).map((l) => (
                <tr key={l.id}>
                  <td className="px-3 py-2.5"><Badge variant="navy">{l.action}</Badge></td>
                  <td className="px-3 py-2.5 text-[#4B5563]">{l.entityType}</td>
                  <td className="px-3 py-2.5 font-medium text-[#111827]">{l.summary}</td>
                  <td className="px-3 py-2.5 text-[#6B7280]">{l.actorEmail || 'system'}</td>
                  <td className="px-3 py-2.5 text-[#6B7280]">{formatDate(l.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
