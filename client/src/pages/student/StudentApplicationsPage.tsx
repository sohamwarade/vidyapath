import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2, FileText } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { CollegeSummary } from '../../types';
import { Badge, EmptyState, Modal } from '../../components/ui';
import { formatDate } from '../../lib/format';
import { useToast } from '../../context/ToastContext';

interface AppRow {
  id: string;
  courseName: string;
  status: string;
  applicationRef?: string | null;
  submittedAt?: string | null;
  notes?: string | null;
  college: { id: string; name: string; slug: string; city: string };
}

export const StudentApplicationsPage: React.FC = () => {
  const { showToast } = useToast();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ collegeId: '', courseName: '', status: 'SUBMITTED', notes: '' });

  const { data, isLoading } = useQuery({
    queryKey: ['student-applications'],
    queryFn: () => apiFetch<{ items: AppRow[] }>('/student/applications'),
  });

  const { data: collegesData } = useQuery({
    queryKey: ['colleges-select'],
    queryFn: () => apiFetch<{ items: CollegeSummary[] }>('/colleges?limit=36'),
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/student/applications', { method: 'POST', body: JSON.stringify(form) });
      showToast('Application added to tracker!', 'success');
      setOpen(false);
      setForm({ collegeId: '', courseName: '', status: 'SUBMITTED', notes: '' });
      qc.invalidateQueries({ queryKey: ['student-applications'] });
      qc.invalidateQueries({ queryKey: ['student-dashboard'] });
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const handleDelete = async (id: string) => {
    await apiFetch(`/student/applications/${id}`, { method: 'DELETE' });
    showToast('Removed application record.', 'info');
    qc.invalidateQueries({ queryKey: ['student-applications'] });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#111827]">Admission Applications Tracker</h1>
          <p className="text-sm text-[#6B7280] mt-1">Track colleges you have applied to and keep reference notes in one place.</p>
        </div>
        <button onClick={() => setOpen(true)} className="btn-primary">
          <Plus className="w-4 h-4" /> Add Application
        </button>
      </div>

      {isLoading ? (
        <div className="h-48 card-surface animate-pulse" />
      ) : data && data.items.length > 0 ? (
        <div className="space-y-3">
          {data.items.map((app) => (
            <div key={app.id} className="card-surface p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <Badge variant={app.status === 'ACCEPTED' ? 'green' : app.status === 'REJECTED' ? 'red' : 'blue'}>
                    {app.status.replace('_', ' ')}
                  </Badge>
                  {app.applicationRef && <span className="text-xs font-mono text-[#6B7280]">{app.applicationRef}</span>}
                </div>
                <Link to={`/colleges/${app.college.slug}`} className="font-display font-bold text-base text-[#111827] hover:text-[#2563EB]">
                  {app.college.name}
                </Link>
                <p className="text-xs text-[#4B5563] mt-0.5">{app.courseName} · Updated {formatDate(app.submittedAt)}</p>
                {app.notes && <p className="text-xs text-[#6B7280] mt-1">{app.notes}</p>}
              </div>
              <button onClick={() => handleDelete(app.id)} className="p-2 rounded-lg text-[#6B7280] hover:bg-red-50 hover:text-[#EF4444]">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<FileText className="w-6 h-6" />}
          title="No applications tracked yet"
          description="Add your college applications to keep deadlines and status updates organised."
          action={<button onClick={() => setOpen(true)} className="btn-primary">Add First Application</button>}
        />
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Track New Application">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="label-field">College *</label>
            <select required className="input-field" value={form.collegeId} onChange={(e) => setForm({ ...form, collegeId: e.target.value })}>
              <option value="">Select college</option>
              {(collegesData?.items || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label-field">Course Name *</label>
            <input required className="input-field" placeholder="e.g. B.Tech CSE" value={form.courseName} onChange={(e) => setForm({ ...form, courseName: e.target.value })} />
          </div>
          <div>
            <label className="label-field">Current Status</label>
            <select className="input-field" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              <option value="DRAFT">Draft</option>
              <option value="SUBMITTED">Submitted</option>
              <option value="UNDER_REVIEW">Under Review</option>
              <option value="SHORTLISTED">Shortlisted</option>
              <option value="ACCEPTED">Accepted</option>
            </select>
          </div>
          <div>
            <label className="label-field">Notes</label>
            <textarea rows={3} className="input-field" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Save</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
