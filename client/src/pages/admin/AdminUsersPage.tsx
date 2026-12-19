import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, Shield, Ban, CheckCircle2 } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { User } from '../../types';
import { Badge } from '../../components/ui';
import { formatDate } from '../../lib/format';
import { useToast } from '../../context/ToastContext';

interface AdminUserRow extends User {
  _count: { favourites: number; enquiries: number; applications: number };
}

export const AdminUsersPage: React.FC = () => {
  const { showToast } = useToast();
  const qc = useQueryClient();
  const [q, setQ] = useState('');
  const [roleFilter, setRoleFilter] = useState('');

  const { data } = useQuery({
    queryKey: ['admin-users', q, roleFilter],
    queryFn: () =>
      apiFetch<{ items: AdminUserRow[] }>(`/admin/users?q=${encodeURIComponent(q)}&role=${encodeURIComponent(roleFilter)}`),
  });

  const toggleStatus = async (u: AdminUserRow) => {
    const next = u.status === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED';
    try {
      await apiFetch(`/admin/users/${u.id}/status`, { method: 'PATCH', body: JSON.stringify({ status: next }) });
      showToast(`User ${next === 'SUSPENDED' ? 'suspended' : 'activated'}.`, 'success');
      qc.invalidateQueries({ queryKey: ['admin-users'] });
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const toggleRole = async (u: AdminUserRow) => {
    const next = u.role === 'ADMIN' ? 'STUDENT' : 'ADMIN';
    try {
      await apiFetch(`/admin/users/${u.id}/role`, { method: 'PATCH', body: JSON.stringify({ role: next }) });
      showToast(`Updated role for ${u.fullName} to ${next}`, 'success');
      qc.invalidateQueries({ queryKey: ['admin-users'] });
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#111827]">User Management</h1>
        <p className="text-sm text-[#6B7280]">Search students, inspect engagement, suspend/activate accounts, and manage admin access.</p>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="card-surface px-3 py-2 flex items-center gap-2 min-w-[260px]">
          <Search className="w-4 h-4 text-[#6B7280]" />
          <input className="text-sm w-full focus:outline-none" placeholder="Search name or email..." value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select className="input-field w-auto" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
          <option value="">All Roles</option>
          <option value="STUDENT">Students</option>
          <option value="ADMIN">Administrators</option>
        </select>
      </div>

      <div className="card-surface overflow-x-auto">
        <table className="w-full min-w-[850px] text-sm text-left">
          <thead className="bg-[#F1F5F9] text-xs uppercase text-[#374151]">
            <tr>
              <th className="px-4 py-3">User</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Stream / City</th>
              <th className="px-4 py-3">Activity</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Joined</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {(data?.items || []).map((u) => (
              <tr key={u.id}>
                <td className="px-4 py-3">
                  <p className="font-bold text-[#111827]">{u.fullName}</p>
                  <p className="text-xs text-[#6B7280]">{u.email}</p>
                </td>
                <td className="px-4 py-3"><Badge variant={u.role === 'ADMIN' ? 'navy' : 'blue'}>{u.role}</Badge></td>
                <td className="px-4 py-3 text-xs text-[#4B5563]">
                  {u.studentProfile?.preferredStream || '—'}{u.studentProfile?.city ? ` · ${u.studentProfile.city}` : ''}
                </td>
                <td className="px-4 py-3 text-xs text-[#4B5563]">
                  {u._count.favourites} saved · {u._count.enquiries} enquiries
                </td>
                <td className="px-4 py-3">
                  <Badge variant={u.status === 'ACTIVE' ? 'green' : 'red'}>{u.status}</Badge>
                </td>
                <td className="px-4 py-3 text-xs text-[#6B7280]">{formatDate(u.createdAt)}</td>
                <td className="px-4 py-3 text-right whitespace-nowrap space-x-1">
                  <button onClick={() => toggleRole(u)} title="Toggle Admin Role" className="p-1.5 rounded-lg hover:bg-[#EFF6FF] text-[#0D2B5A]"><Shield className="w-4 h-4" /></button>
                  <button onClick={() => toggleStatus(u)} title={u.status === 'SUSPENDED' ? 'Activate' : 'Suspend'} className={`p-1.5 rounded-lg ${u.status === 'SUSPENDED' ? 'hover:bg-green-50 text-[#15803D]' : 'hover:bg-red-50 text-[#EF4444]'}`}>
                    {u.status === 'SUSPENDED' ? <CheckCircle2 className="w-4 h-4" /> : <Ban className="w-4 h-4" />}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
