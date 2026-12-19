import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Upload, Trash2, Download } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { CollegeSummary, CourseSummary, ExamCutoff, Examination } from '../../types';
import { Badge, DataStatusBadge, Modal } from '../../components/ui';
import { useToast } from '../../context/ToastContext';

const CSV_TEMPLATE = `exam_slug,college_slug,course_slug,year,round,category,quota,metric_type,opening_value,closing_value,specialization,data_status,data_source
jee-main,nitk-surathkal,btech-computer-science,2025,Round 1,General,All India,RANK,500,1900,CSE,SAMPLE,CSV Template Sample`;

export const AdminCutoffsPage: React.FC = () => {
  const { showToast } = useToast();
  const qc = useQueryClient();
  const [addOpen, setAddOpen] = useState(false);
  const [csvOpen, setCsvOpen] = useState(false);
  const [csvText, setCsvText] = useState(CSV_TEMPLATE);
  const [form, setForm] = useState({
    examinationId: '', collegeId: '', courseId: '', year: '2025', round: 'Round 1',
    category: 'General', quota: 'All India', metricType: 'RANK', openingValue: '', closingValue: '',
    specialization: '', dataStatus: 'SAMPLE', dataSource: 'Entered by Administrator',
  });

  const { data } = useQuery({
    queryKey: ['admin-cutoffs'],
    queryFn: () => apiFetch<{ items: ExamCutoff[] }>('/admin/cutoffs'),
  });
  const { data: exams } = useQuery({ queryKey: ['admin-exams'], queryFn: () => apiFetch<{ items: Examination[] }>('/admin/exams') });
  const { data: colleges } = useQuery({ queryKey: ['admin-colleges-all'], queryFn: () => apiFetch<{ items: CollegeSummary[] }>('/admin/colleges') });
  const { data: courses } = useQuery({ queryKey: ['admin-courses'], queryFn: () => apiFetch<{ items: CourseSummary[] }>('/admin/courses') });

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/admin/cutoffs', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          year: Number(form.year),
          openingValue: form.openingValue ? Number(form.openingValue) : null,
          closingValue: Number(form.closingValue),
          courseId: form.courseId || null,
        }),
      });
      showToast('Cutoff record added!', 'success');
      setAddOpen(false);
      qc.invalidateQueries({ queryKey: ['admin-cutoffs'] });
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const handleCsvImport = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch<{ imported: number; errors: string[] }>('/admin/cutoffs/import-csv', {
        method: 'POST',
        body: JSON.stringify({ csvText }),
      });
      showToast(`Imported ${res.imported} cutoff rows${res.errors.length ? ` (${res.errors.length} skipped)` : ''}`, res.imported ? 'success' : 'error');
      setCsvOpen(false);
      qc.invalidateQueries({ queryKey: ['admin-cutoffs'] });
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const downloadTemplate = () => {
    const blob = new Blob([CSV_TEMPLATE], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'vidyapath-cutoffs-template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#111827]">Cutoff Management & CSV Import</h1>
          <p className="text-sm text-[#6B7280]">Add year-wise and round-wise cutoffs powering the live College Predictor.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={downloadTemplate} className="btn-secondary text-xs"><Download className="w-4 h-4" /> Template CSV</button>
          <button onClick={() => setCsvOpen(true)} className="btn-amber text-xs"><Upload className="w-4 h-4" /> Import CSV</button>
          <button onClick={() => setAddOpen(true)} className="btn-primary text-xs"><Plus className="w-4 h-4" /> Add Cutoff</button>
        </div>
      </div>

      <div className="card-surface overflow-x-auto">
        <table className="w-full min-w-[850px] text-sm text-left">
          <thead className="bg-[#F1F5F9] text-xs uppercase text-[#374151]">
            <tr>
              <th className="px-4 py-3">Exam</th>
              <th className="px-4 py-3">College</th>
              <th className="px-4 py-3">Year / Round</th>
              <th className="px-4 py-3">Category / Quota</th>
              <th className="px-4 py-3">Closing</th>
              <th className="px-4 py-3">Source Status</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {(data?.items || []).map((c) => (
              <tr key={c.id}>
                <td className="px-4 py-3 font-semibold">{c.examination?.shortName || c.examination?.name}</td>
                <td className="px-4 py-3">{c.college?.shortName || c.college?.name} <span className="text-xs text-[#6B7280]">· {c.specialization || c.course?.shortName || ''}</span></td>
                <td className="px-4 py-3 text-xs text-[#4B5563]">{c.year} · {c.round}</td>
                <td className="px-4 py-3"><Badge variant="blue">{c.category}</Badge> <span className="text-xs text-[#6B7280] ml-1">{c.quota}</span></td>
                <td className="px-4 py-3 font-bold text-[#0D2B5A]">{c.closingValue} {c.metricType}</td>
                <td className="px-4 py-3"><DataStatusBadge status={c.dataStatus} year={c.year} /></td>
                <td className="px-4 py-3 text-right">
                  <button onClick={async () => {
                    await apiFetch(`/admin/cutoffs/${c.id}`, { method: 'DELETE' });
                    showToast('Cutoff deleted.', 'info');
                    qc.invalidateQueries({ queryKey: ['admin-cutoffs'] });
                  }} className="p-1.5 rounded-lg hover:bg-red-50 text-[#EF4444]"><Trash2 className="w-4 h-4" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add Cutoff Record" maxWidth="max-w-xl">
        <form onSubmit={handleAdd} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label-field">Exam *</label><select required className="input-field" value={form.examinationId} onChange={(e) => setForm({ ...form, examinationId: e.target.value })}><option value="">Select</option>{(exams?.items || []).map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</select></div>
            <div><label className="label-field">College *</label><select required className="input-field" value={form.collegeId} onChange={(e) => setForm({ ...form, collegeId: e.target.value })}><option value="">Select</option>{(colleges?.items || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
            <div><label className="label-field">Course</label><select className="input-field" value={form.courseId} onChange={(e) => setForm({ ...form, courseId: e.target.value })}><option value="">Optional</option>{(courses?.items || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
            <div><label className="label-field">Specialization</label><input className="input-field" placeholder="e.g. CSE" value={form.specialization} onChange={(e) => setForm({ ...form, specialization: e.target.value })} /></div>
            <div><label className="label-field">Year *</label><input required type="number" className="input-field" value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} /></div>
            <div><label className="label-field">Round *</label><input required className="input-field" value={form.round} onChange={(e) => setForm({ ...form, round: e.target.value })} /></div>
            <div><label className="label-field">Category</label><select className="input-field" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}><option>General</option><option>OBC-NCL</option><option>EWS</option><option>SC</option><option>ST</option></select></div>
            <div><label className="label-field">Quota</label><select className="input-field" value={form.quota} onChange={(e) => setForm({ ...form, quota: e.target.value })}><option>All India</option><option>Home State</option><option>Other State</option></select></div>
            <div><label className="label-field">Metric Type</label><select className="input-field" value={form.metricType} onChange={(e) => setForm({ ...form, metricType: e.target.value })}><option>RANK</option><option>PERCENTILE</option><option>SCORE</option></select></div>
            <div><label className="label-field">Closing Value *</label><input required type="number" step="any" className="input-field" value={form.closingValue} onChange={(e) => setForm({ ...form, closingValue: e.target.value })} /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setAddOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Save Cutoff</button>
          </div>
        </form>
      </Modal>

      <Modal open={csvOpen} onClose={() => setCsvOpen(false)} title="Bulk Import Cutoffs (CSV)" maxWidth="max-w-2xl">
        <form onSubmit={handleCsvImport} className="space-y-4">
          <p className="text-xs text-[#4B5563]">
            Paste CSV data with columns: <code>exam_slug,college_slug,course_slug,year,round,category,quota,metric_type,opening_value,closing_value,specialization,data_status,data_source</code>
          </p>
          <textarea rows={8} className="input-field font-mono text-xs" value={csvText} onChange={(e) => setCsvText(e.target.value)} />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCsvOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-amber">Import CSV Rows</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
