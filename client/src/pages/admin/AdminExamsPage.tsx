import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Edit2, Trash2, Calendar } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { Examination } from '../../types';
import { Badge, ConfirmDialog, Modal } from '../../components/ui';
import { useToast } from '../../context/ToastContext';

const emptyExam = {
  name: '', shortName: '', conductingBody: '', level: 'National', stream: 'Engineering',
  mode: 'Computer Based Test (CBT)', overview: '', eligibility: '', examPattern: '',
  syllabus: '', officialWebsite: '', isPopular: true,
};

export const AdminExamsPage: React.FC = () => {
  const { showToast } = useToast();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Examination | null>(null);
  const [form, setForm] = useState(emptyExam);
  const [dateModalExam, setDateModalExam] = useState<Examination | null>(null);
  const [dateForm, setDateForm] = useState({ eventName: '', dateLabel: '', status: 'UPCOMING' });

  const { data } = useQuery({
    queryKey: ['admin-exams'],
    queryFn: () => apiFetch<{ items: Examination[] }>('/admin/exams'),
  });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        await apiFetch(`/admin/exams/${editingId}`, { method: 'PUT', body: JSON.stringify(form) });
        showToast('Examination updated.', 'success');
      } else {
        await apiFetch('/admin/exams', { method: 'POST', body: JSON.stringify(form) });
        showToast('Examination created.', 'success');
      }
      setOpen(false);
      qc.invalidateQueries({ queryKey: ['admin-exams'] });
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const handleAddDate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dateModalExam) return;
    await apiFetch(`/admin/exams/${dateModalExam.id}/dates`, { method: 'POST', body: JSON.stringify(dateForm) });
    showToast('Important date added.', 'success');
    setDateForm({ eventName: '', dateLabel: '', status: 'UPCOMING' });
    setDateModalExam(null);
    qc.invalidateQueries({ queryKey: ['admin-exams'] });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#111827]">Examination Management</h1>
          <p className="text-sm text-[#6B7280]">Manage entrance exams, conducting bodies, syllabi, and date timelines.</p>
        </div>
        <button onClick={() => { setEditingId(null); setForm(emptyExam); setOpen(true); }} className="btn-primary">
          <Plus className="w-4 h-4" /> Add Examination
        </button>
      </div>

      <div className="card-surface overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#F1F5F9] text-xs uppercase text-[#374151]">
            <tr>
              <th className="px-4 py-3">Exam</th>
              <th className="px-4 py-3">Stream / Level</th>
              <th className="px-4 py-3">Dates</th>
              <th className="px-4 py-3">Cutoffs</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {(data?.items || []).map((ex) => (
              <tr key={ex.id}>
                <td className="px-4 py-3">
                  <p className="font-bold text-[#111827]">{ex.name}</p>
                  <p className="text-xs text-[#6B7280]">{ex.conductingBody}</p>
                </td>
                <td className="px-4 py-3"><Badge variant="blue">{ex.stream}</Badge> <span className="text-xs text-[#6B7280] ml-1">{ex.level}</span></td>
                <td className="px-4 py-3 text-xs">{ex.dates?.length ?? 0} events</td>
                <td className="px-4 py-3 text-xs">{ex._count?.cutoffs ?? 0} rows</td>
                <td className="px-4 py-3 text-right whitespace-nowrap">
                  <button onClick={() => setDateModalExam(ex)} title="Add Exam Date" className="p-1.5 rounded-lg hover:bg-[#FEF8EB] text-[#D97706]"><Calendar className="w-4 h-4" /></button>
                  <button onClick={() => {
                    setEditingId(ex.id);
                    setForm({
                      name: ex.name, shortName: ex.shortName || '', conductingBody: ex.conductingBody,
                      level: ex.level, stream: ex.stream, mode: ex.mode || '', overview: ex.overview,
                      eligibility: ex.eligibility, examPattern: ex.examPattern || '', syllabus: ex.syllabus || '',
                      officialWebsite: ex.officialWebsite || '', isPopular: ex.isPopular,
                    });
                    setOpen(true);
                  }} className="p-1.5 rounded-lg hover:bg-[#EFF6FF] text-[#0D2B5A]"><Edit2 className="w-4 h-4" /></button>
                  <button onClick={() => setDeleteTarget(ex)} className="p-1.5 rounded-lg hover:bg-red-50 text-[#EF4444]"><Trash2 className="w-4 h-4" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={editingId ? 'Edit Examination' : 'Add Examination'} maxWidth="max-w-2xl">
        <form onSubmit={handleSave} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label-field">Exam Name *</label><input required className="input-field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div><label className="label-field">Conducting Body *</label><input required className="input-field" value={form.conductingBody} onChange={(e) => setForm({ ...form, conductingBody: e.target.value })} /></div>
            <div><label className="label-field">Stream</label><select className="input-field" value={form.stream} onChange={(e) => setForm({ ...form, stream: e.target.value })}>{['Engineering', 'Management', 'Medical', 'Law', 'Commerce', 'Design', 'Science'].map((s) => <option key={s}>{s}</option>)}</select></div>
            <div><label className="label-field">Level</label><select className="input-field" value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })}><option>National</option><option>State</option><option>University</option></select></div>
          </div>
          <div><label className="label-field">Overview *</label><textarea required rows={2} className="input-field" value={form.overview} onChange={(e) => setForm({ ...form, overview: e.target.value })} /></div>
          <div><label className="label-field">Eligibility *</label><textarea required rows={2} className="input-field" value={form.eligibility} onChange={(e) => setForm({ ...form, eligibility: e.target.value })} /></div>
          <div><label className="label-field">Syllabus</label><textarea rows={2} className="input-field" value={form.syllabus} onChange={(e) => setForm({ ...form, syllabus: e.target.value })} /></div>
          <div><label className="label-field">Official Website</label><input className="input-field" value={form.officialWebsite} onChange={(e) => setForm({ ...form, officialWebsite: e.target.value })} /></div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Save</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(dateModalExam)} onClose={() => setDateModalExam(null)} title={`Add Date for ${dateModalExam?.name}`}>
        <form onSubmit={handleAddDate} className="space-y-4">
          <div><label className="label-field">Event Name *</label><input required className="input-field" placeholder="e.g. Registration Deadline" value={dateForm.eventName} onChange={(e) => setDateForm({ ...dateForm, eventName: e.target.value })} /></div>
          <div><label className="label-field">Date Label *</label><input required className="input-field" placeholder="e.g. Tentative: March 2027" value={dateForm.dateLabel} onChange={(e) => setDateForm({ ...dateForm, dateLabel: e.target.value })} /></div>
          <div><label className="label-field">Status</label><select className="input-field" value={dateForm.status} onChange={(e) => setDateForm({ ...dateForm, status: e.target.value })}><option>UPCOMING</option><option>ONGOING</option><option>TENTATIVE</option><option>COMPLETED</option></select></div>
          <div className="flex justify-end gap-2"><button type="submit" className="btn-primary">Add Date</button></div>
        </form>
      </Modal>

      <ConfirmDialog open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} onConfirm={async () => {
        if (!deleteTarget) return;
        await apiFetch(`/admin/exams/${deleteTarget.id}`, { method: 'DELETE' });
        showToast('Examination deleted.', 'info');
        qc.invalidateQueries({ queryKey: ['admin-exams'] });
      }} title="Delete Examination" message={`Delete "${deleteTarget?.name}"?`} />
    </div>
  );
};
