import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Edit2, Trash2 } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { CourseSummary } from '../../types';
import { Badge, ConfirmDialog, Modal } from '../../components/ui';
import { formatINR } from '../../lib/format';
import { useToast } from '../../context/ToastContext';

const emptyCourse = {
  name: '',
  shortName: '',
  stream: 'Engineering',
  level: 'Undergraduate',
  duration: '4 Years',
  mode: 'Full-time',
  description: '',
  eligibility: '',
  avgFeeMin: '',
  avgFeeMax: '',
  isPopular: false,
  isPublished: true,
};

export const AdminCoursesPage: React.FC = () => {
  const { showToast } = useToast();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CourseSummary | null>(null);
  const [form, setForm] = useState(emptyCourse);

  const { data } = useQuery({
    queryKey: ['admin-courses'],
    queryFn: () => apiFetch<{ items: CourseSummary[] }>('/admin/courses'),
  });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...form,
      avgFeeMin: form.avgFeeMin ? Number(form.avgFeeMin) : null,
      avgFeeMax: form.avgFeeMax ? Number(form.avgFeeMax) : null,
    };
    try {
      if (editingId) {
        await apiFetch(`/admin/courses/${editingId}`, { method: 'PUT', body: JSON.stringify(payload) });
        showToast('Course updated.', 'success');
      } else {
        await apiFetch('/admin/courses', { method: 'POST', body: JSON.stringify(payload) });
        showToast('Course created.', 'success');
      }
      setOpen(false);
      qc.invalidateQueries({ queryKey: ['admin-courses'] });
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#111827]">Course Management</h1>
          <p className="text-sm text-[#6B7280]">Manage degree listings, eligibility, duration, and typical fees.</p>
        </div>
        <button onClick={() => { setEditingId(null); setForm(emptyCourse); setOpen(true); }} className="btn-primary">
          <Plus className="w-4 h-4" /> Add Course
        </button>
      </div>

      <div className="card-surface overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#F1F5F9] text-xs uppercase text-[#374151]">
            <tr>
              <th className="px-4 py-3">Course</th>
              <th className="px-4 py-3">Stream / Level</th>
              <th className="px-4 py-3">Duration</th>
              <th className="px-4 py-3">Avg. Fee Range</th>
              <th className="px-4 py-3">Colleges</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {(data?.items || []).map((c) => (
              <tr key={c.id}>
                <td className="px-4 py-3 font-bold text-[#111827]">{c.name}</td>
                <td className="px-4 py-3"><Badge variant="blue">{c.stream}</Badge> <span className="text-xs text-[#6B7280] ml-1">{c.level}</span></td>
                <td className="px-4 py-3 text-[#4B5563]">{c.duration}</td>
                <td className="px-4 py-3 text-xs font-semibold text-[#0D2B5A]">{formatINR(c.avgFeeMin)} – {formatINR(c.avgFeeMax)}</td>
                <td className="px-4 py-3 text-[#4B5563]">{c._count?.collegeCourses ?? 0}</td>
                <td className="px-4 py-3 text-right whitespace-nowrap">
                  <button onClick={() => {
                    setEditingId(c.id);
                    setForm({
                      name: c.name, shortName: c.shortName || '', stream: c.stream || 'Engineering',
                      level: c.level || 'Undergraduate', duration: c.duration || '4 Years', mode: 'Full-time',
                      description: c.description || '', eligibility: c.eligibility || '',
                      avgFeeMin: c.avgFeeMin ? String(c.avgFeeMin) : '', avgFeeMax: c.avgFeeMax ? String(c.avgFeeMax) : '',
                      isPopular: Boolean(c.isPopular), isPublished: true,
                    });
                    setOpen(true);
                  }} className="p-1.5 rounded-lg hover:bg-[#EFF6FF] text-[#0D2B5A]"><Edit2 className="w-4 h-4" /></button>
                  <button onClick={() => setDeleteTarget(c)} className="p-1.5 rounded-lg hover:bg-red-50 text-[#EF4444]"><Trash2 className="w-4 h-4" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={editingId ? 'Edit Course' : 'Create Course'} maxWidth="max-w-xl">
        <form onSubmit={handleSave} className="space-y-4">
          <div><label className="label-field">Course Name *</label><input required className="input-field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label-field">Short Name</label><input className="input-field" value={form.shortName} onChange={(e) => setForm({ ...form, shortName: e.target.value })} /></div>
            <div><label className="label-field">Duration *</label><input required className="input-field" value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })} /></div>
            <div>
              <label className="label-field">Stream</label>
              <select className="input-field" value={form.stream} onChange={(e) => setForm({ ...form, stream: e.target.value })}>
                {['Engineering', 'Management', 'Medical', 'Law', 'Design', 'Science', 'Commerce', 'Arts and Humanities'].map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="label-field">Level</label>
              <select className="input-field" value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })}>
                <option>Undergraduate</option><option>Postgraduate</option><option>Diploma</option><option>Doctorate</option>
              </select>
            </div>
            <div><label className="label-field">Min Fee (INR)</label><input type="number" className="input-field" value={form.avgFeeMin} onChange={(e) => setForm({ ...form, avgFeeMin: e.target.value })} /></div>
            <div><label className="label-field">Max Fee (INR)</label><input type="number" className="input-field" value={form.avgFeeMax} onChange={(e) => setForm({ ...form, avgFeeMax: e.target.value })} /></div>
          </div>
          <div><label className="label-field">Description *</label><textarea required rows={3} className="input-field" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
          <div><label className="label-field">Eligibility *</label><textarea required rows={2} className="input-field" value={form.eligibility} onChange={(e) => setForm({ ...form, eligibility: e.target.value })} /></div>
          <label className="inline-flex items-center gap-2 text-sm"><input type="checkbox" checked={form.isPopular} onChange={(e) => setForm({ ...form, isPopular: e.target.checked })} /> Popular Course</label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Save Course</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await apiFetch(`/admin/courses/${deleteTarget.id}`, { method: 'DELETE' });
          showToast('Course deleted.', 'info');
          qc.invalidateQueries({ queryKey: ['admin-courses'] });
        }}
        title="Delete Course"
        message={`Delete "${deleteTarget?.name}"?`}
      />
    </div>
  );
};
