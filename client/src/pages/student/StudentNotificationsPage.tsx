import React from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { Badge, EmptyState } from '../../components/ui';
import { formatDate } from '../../lib/format';
import { useToast } from '../../context/ToastContext';

interface NotificationItem {
  id: string;
  userId?: string | null;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string;
}

export const StudentNotificationsPage: React.FC = () => {
  const { showToast } = useToast();
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['student-notifications'],
    queryFn: () => apiFetch<{ items: NotificationItem[] }>('/student/notifications'),
  });

  const markAllRead = async () => {
    await apiFetch('/student/notifications/read-all', { method: 'PATCH' });
    showToast('All notifications marked read.', 'success');
    qc.invalidateQueries({ queryKey: ['student-notifications'] });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#111827]">Notifications</h1>
          <p className="text-sm text-[#6B7280] mt-1">Updates on enquiries, deadlines, and platform announcements.</p>
        </div>
        <button onClick={markAllRead} className="btn-secondary text-xs">
          <CheckCheck className="w-4 h-4" /> Mark All Read
        </button>
      </div>

      {isLoading ? (
        <div className="h-48 card-surface animate-pulse" />
      ) : data && data.items.length > 0 ? (
        <div className="space-y-3">
          {data.items.map((n) => (
            <div key={n.id} className={`card-surface p-4 border-l-4 ${n.isRead ? 'border-l-slate-200' : 'border-l-[#2563EB]'}`}>
              <div className="flex items-center justify-between gap-2 mb-1">
                <Badge variant={n.type === 'DEADLINE' ? 'amber' : n.type === 'ENQUIRY' ? 'green' : 'blue'}>{n.type}</Badge>
                <span className="text-xs text-[#6B7280]">{formatDate(n.createdAt)}</span>
              </div>
              <p className="font-bold text-sm text-[#111827]">{n.title}</p>
              <p className="text-xs text-[#4B5563] mt-1">{n.message}</p>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState icon={<Bell className="w-6 h-6" />} title="No notifications yet" description="You are all caught up!" />
      )}
    </div>
  );
};
