import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { AdmissionNotification, CollegeSummary, Examination } from '../../types';
import { Badge, Modal } from '../../components/ui';
import { formatDate } from '../../lib/format';
import { useToast } from '../../context/ToastContext';

export const AdminAdmissionsPage: React.FC = () => {
  const { showToast } = useToast();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    title: '', collegeId: '', examinationId: '', stream: 'Engineering', summary: '',
    eligibility: '', officialUrl: '', openDate: '', closeDate: '', status: 'OPEN', isUrgent: false,
  });

  const { data } = useQuery({ queryKey: ['admin-admissions'], queryFn: () => apiFetch<{ items: AdmissionNotification[] }>('/admin/admissions') });
  const { data: colleges } = useQuery({ queryKey: ['admin-colleges-all'], queryFn: () => apiFetch<{ items: CollegeSummary[] }>('/admin/colleges') });
  const { data: exams } = useQuery({ queryKey: ['admin-exams'], queryFn: () => apiFetch<{ items: Examination[] }>('/admin/exams') });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/admin/admissions', { method: 'POST', body: JSON.stringify(form) });
      showToast('Admission notification published!', 'success');
      setOpen(false);
      qc.invalidateQueries({ queryKey: ['admin-admissions'] });
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#111827]">Admission Notifications</h1>
          <p className="text-sm text-[#6B7280]">Publish opening/closing dates, counselling notes, and official URLs.</p>
        </div>
        <button onClick={() => setOpen(true)} className="btn-primary"><Plus className="w-4 h-4" /> New Notice</button>
      </div>

      <div className="card-surface overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#F1F5F9] text-xs uppercase text-[#374151]">
            <tr>
              <th className="px-4 py-3">Title</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Open / Close</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {(data?.items || []).map((a) => (
              <tr key={a.id}>
                <td className="px-4 py-3">
                  <p className="font-bold text-[#111827]">{a.title}</p>
                  <p className="text-xs text-[#6B7280]">{a.college?.name || a.examination?.name || a.stream}</p>
                </td>
                <td className="px-4 py-3">
                  <Badge variant={a.status === 'OPEN' ? 'green' : a.status === 'CLOSING_SOON' ? 'red' : 'amber'}>{a.status}</Badge>
                  {a.isUrgent && <Badge variant="navy" className="ml-1">Urgent</Badge>}
                </td>
                <td className="px-4 py-3 text-xs text-[#4B5563]">{formatDate(a.openDate)} → {formatDate(a.closeDate)}</td>
                <td className="px-4 py-3 text-right">
                  <button onClick={async () => {
                    await apiFetch(`/admin/admissions/${a.id}`, { method: 'DELETE' });
                    showToast('Notice deleted.', 'info');
                    qc.invalidateQueries({ queryKey: ['admin-admissions'] });
                  }} className="p-1.5 rounded-lg hover:bg-red-50 text-[#EF4444]"><Trash2 className="w-4 h-4" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Create Admission Notice" maxWidth="max-w-xl">
        <form onSubmit={handleSave} className="space-y-3">
          <div><label className="label-field">Title *</label><input required className="input-field" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label-field">College (optional)</label><select className="input-field" value={form.collegeId} onChange={(e) => setForm({ ...form, collegeId: e.target.value })}><option value="">None</option>{(colleges?.items || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
            <div><label className="label-field">Exam (optional)</label><select className="input-field" value={form.examinationId} onChange={(e) => setForm({ ...form, examinationId: e.target.value })}><option value="">None</option>{(exams?.items || []).map((ex) => <option key={ex.id} value={ex.id}>{ex.name}</option>)}</select></div>
            <div><label className="label-field">Open Date</label><input type="date" className="input-field" value={form.openDate} onChange={(e) => setForm({ ...form, openDate: e.target.value })} /></div>
            <div><label className="label-field">Close Date</label><input type="date" className="input-field" value={form.closeDate} onChange={(e) => setForm({ ...form, closeDate: e.target.value })} /></div>
            <div><label className="label-field">Status</label><select className="input-field" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}><option>UPCOMING</option><option>OPEN</option><option>CLOSING_SOON</option><option>CLOSED</option></select></div>
            <div><label className="label-field">Official URL</label><input className="input-field" placeholder="https://..." value={form.officialUrl} onChange={(e) => setForm({ ...form, officialUrl: e.target.value })} /></div>
          </div>
          <div><label className="label-field">Summary *</label><textarea required rows={3} className="input-field" value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} /></div>
          <label className="inline-flex items-center gap-2 text-sm"><input type="checkbox" checked={form.isUrgent} onChange={(e) => setForm({ ...form, isUrgent: e.target.checked })} /> Mark as Urgent Update</label>
          <div className="flex justify-end gap-2 pt-2"><button type="submit" className="btn-primary">Publish Notice</button></div>
        </form>
      </Modal>
    </div>
  );
};
