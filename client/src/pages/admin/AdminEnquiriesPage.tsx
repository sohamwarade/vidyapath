import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { MessageSquare, Search } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { EnquiryItem } from '../../types';
import { Badge, Modal } from '../../components/ui';
import { formatDate } from '../../lib/format';
import { useToast } from '../../context/ToastContext';

const STATUSES: EnquiryItem['status'][] = ['NEW', 'CONTACTED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'];

export const AdminEnquiriesPage: React.FC = () => {
  const { showToast } = useToast();
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('');
  const [q, setQ] = useState('');
  const [selected, setSelected] = useState<EnquiryItem | null>(null);
  const [noteText, setNoteText] = useState('');

  const { data } = useQuery({
    queryKey: ['admin-enquiries', statusFilter, q],
    queryFn: () =>
      apiFetch<{ items: EnquiryItem[] }>(
        `/admin/enquiries?status=${encodeURIComponent(statusFilter)}&q=${encodeURIComponent(q)}`
      ),
  });

  const updateStatus = async (id: string, status: string) => {
    await apiFetch(`/admin/enquiries/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
    showToast(`Status updated to ${status.replace('_', ' ')}`, 'success');
    qc.invalidateQueries({ queryKey: ['admin-enquiries'] });
    qc.invalidateQueries({ queryKey: ['admin-dashboard'] });
    if (selected?.id === id) setSelected({ ...selected, status: status as EnquiryItem['status'] });
  };

  const addNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !noteText.trim()) return;
    const res = await apiFetch<{ note: { id: string; note: string; createdAt: string; author: { fullName: string; email: string } } }>(
      `/admin/enquiries/${selected.id}/notes`,
      { method: 'POST', body: JSON.stringify({ note: noteText }) }
    );
    showToast('Internal note saved.', 'success');
    setNoteText('');
    setSelected({ ...selected, notes: [res.note, ...(selected.notes || [])] });
    qc.invalidateQueries({ queryKey: ['admin-enquiries'] });
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#111827]">Enquiry Management</h1>
        <p className="text-sm text-[#6B7280]">Track student enquiries, update workflow status, and record internal counsellor notes.</p>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="card-surface px-3 py-2 flex items-center gap-2 min-w-[260px]">
          <Search className="w-4 h-4 text-[#6B7280]" />
          <input className="text-sm w-full focus:outline-none" placeholder="Search student name, email, phone..." value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select className="input-field w-auto" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All Statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>

      <div className="card-surface overflow-x-auto">
        <table className="w-full min-w-[900px] text-sm text-left">
          <thead className="bg-[#F1F5F9] text-xs uppercase text-[#374151]">
            <tr>
              <th className="px-4 py-3">Student</th>
              <th className="px-4 py-3">Phone / Email</th>
              <th className="px-4 py-3">College</th>
              <th className="px-4 py-3">Course</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Notes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {(data?.items || []).map((e) => (
              <tr key={e.id} className="hover:bg-[#F9FAFB]">
                <td className="px-4 py-3 font-bold text-[#111827]">{e.studentName}</td>
                <td className="px-4 py-3 text-xs text-[#4B5563]"><div>{e.email}</div><div>{e.phone}</div></td>
                <td className="px-4 py-3 text-xs">{e.college?.shortName || e.college?.name || 'General'}</td>
                <td className="px-4 py-3 text-xs">{e.course?.shortName || e.courseText || '—'}</td>
                <td className="px-4 py-3 text-xs text-[#6B7280]">{formatDate(e.createdAt)}</td>
                <td className="px-4 py-3">
                  <select
                    value={e.status}
                    onChange={(ev) => updateStatus(e.id, ev.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-[#111827]"
                  >
                    {STATUSES.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => setSelected(e)} className="inline-flex items-center gap-1 rounded-lg bg-[#EFF6FF] px-3 py-1.5 text-xs font-semibold text-[#1D4ED8] hover:bg-[#DBEAFE]">
                    <MessageSquare className="w-3.5 h-3.5" /> {e.notes?.length || 0}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title={`Enquiry: ${selected?.studentName}`} subtitle={selected?.college?.name || 'General Enquiry'} maxWidth="max-w-lg">
        {selected && (
          <div className="space-y-4">
            <div className="rounded-lg bg-[#F9FAFB] border border-slate-200 p-4 text-sm text-[#374151]">
              <p className="text-xs font-bold text-[#6B7280] mb-1">Student Message</p>
              <p>{selected.message}</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-[#4B5563]">Status:</span>
              <Badge variant={selected.status === 'RESOLVED' ? 'green' : 'blue'}>{selected.status}</Badge>
            </div>
            <form onSubmit={addNote} className="space-y-2">
              <label className="label-field">Add Internal Note</label>
              <textarea required rows={2} className="input-field" placeholder="e.g. Called student, shared counselling brochure link..." value={noteText} onChange={(e) => setNoteText(e.target.value)} />
              <button type="submit" className="btn-primary text-xs">Save Note</button>
            </form>
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <p className="text-xs font-bold text-[#0D2B5A]">Internal Notes History</p>
              {(selected.notes || []).length === 0 ? (
                <p className="text-xs text-[#6B7280]">No internal notes yet.</p>
              ) : (
                (selected.notes || []).map((n) => (
                  <div key={n.id} className="rounded-lg bg-[#FEF8EB] border border-[#FDE047] p-3 text-xs">
                    <p className="text-[#111827]">{n.note}</p>
                    <p className="text-[#6B7280] mt-1">{n.author.fullName} · {formatDate(n.createdAt)}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
