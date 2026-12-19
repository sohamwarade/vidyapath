import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, MessageSquare } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { CollegeSummary, EnquiryItem } from '../../types';
import { Badge, EmptyState, Modal } from '../../components/ui';
import { formatDate } from '../../lib/format';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export const StudentEnquiriesPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ collegeId: '', courseText: '', phone: user?.phone || '', message: '' });

  const { data, isLoading } = useQuery({
    queryKey: ['student-enquiries'],
    queryFn: () => apiFetch<{ items: EnquiryItem[] }>('/student/enquiries'),
  });

  const { data: collegesData } = useQuery({
    queryKey: ['colleges-select'],
    queryFn: () => apiFetch<{ items: CollegeSummary[] }>('/colleges?limit=36'),
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/student/enquiries', { method: 'POST', body: JSON.stringify(form) });
      showToast('Enquiry submitted successfully!', 'success');
      setOpen(false);
      setForm({ collegeId: '', courseText: '', phone: user?.phone || '', message: '' });
      qc.invalidateQueries({ queryKey: ['student-enquiries'] });
      qc.invalidateQueries({ queryKey: ['student-dashboard'] });
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#111827]">My Enquiries</h1>
          <p className="text-sm text-[#6B7280] mt-1">Submit questions about colleges and track live response status.</p>
        </div>
        <button onClick={() => setOpen(true)} className="btn-primary">
          <Plus className="w-4 h-4" /> New Enquiry
        </button>
      </div>

      {isLoading ? (
        <div className="h-48 card-surface animate-pulse" />
      ) : data && data.items.length > 0 ? (
        <div className="card-surface overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F1F5F9] text-xs uppercase text-[#374151]">
              <tr>
                <th className="px-4 py-3">College</th>
                <th className="px-4 py-3">Course</th>
                <th className="px-4 py-3">Question</th>
                <th className="px-4 py-3">Submitted</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.items.map((e) => (
                <tr key={e.id}>
                  <td className="px-4 py-3 font-semibold text-[#111827]">{e.college?.name || 'General'}</td>
                  <td className="px-4 py-3 text-[#4B5563]">{e.course?.name || e.courseText || '—'}</td>
                  <td className="px-4 py-3 text-[#4B5563] max-w-xs truncate">{e.message}</td>
                  <td className="px-4 py-3 text-xs text-[#6B7280] whitespace-nowrap">{formatDate(e.createdAt)}</td>
                  <td className="px-4 py-3">
                    <Badge
                      variant={
                        e.status === 'RESOLVED' || e.status === 'CLOSED'
                          ? 'green'
                          : e.status === 'NEW'
                          ? 'blue'
                          : 'amber'
                      }
                    >
                      {e.status.replace('_', ' ')}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState
          icon={<MessageSquare className="w-6 h-6" />}
          title="No enquiries yet"
          description="Submit an enquiry from any college page or right here."
          action={<button onClick={() => setOpen(true)} className="btn-primary">Submit Enquiry</button>}
        />
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Submit New College Enquiry">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label-field">College</label>
            <select className="input-field" value={form.collegeId} onChange={(e) => setForm({ ...form, collegeId: e.target.value })}>
              <option value="">General Admission Query</option>
              {(collegesData?.items || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="label-field">Course of Interest</label>
              <input className="input-field" placeholder="e.g. MBA, B.Tech CSE" value={form.courseText} onChange={(e) => setForm({ ...form, courseText: e.target.value })} />
            </div>
            <div>
              <label className="label-field">Phone Number *</label>
              <input required className="input-field" placeholder="+91 98765 43210" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="label-field">Your Question *</label>
            <textarea required rows={4} className="input-field" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Submit Enquiry</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
