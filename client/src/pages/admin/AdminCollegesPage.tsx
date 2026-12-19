import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Edit2, Trash2, Eye, EyeOff, Search } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { CollegeSummary } from '../../types';
import { Badge, ConfirmDialog, DataStatusBadge, Modal } from '../../components/ui';
import { formatFeeRange } from '../../lib/format';
import { useToast } from '../../context/ToastContext';

const emptyCollege = {
  name: '',
  shortName: '',
  stream: 'Engineering',
  collegeType: 'INSTITUTE',
  ownership: 'GOVERNMENT',
  city: '',
  state: '',
  overview: '',
  accreditation: '',
  websiteUrl: '',
  email: '',
  phone: '',
  minAnnualFee: '',
  maxAnnualFee: '',
  avgPackageLpa: '',
  highestPackageLpa: '',
  rating: '4.0',
  heroImageUrl: '',
  isFeatured: false,
  isPublished: true,
  dataStatus: 'SAMPLE',
  dataSource: 'Added by Administrator — verify official brochure',
  dataYear: '2025',
};

export const AdminCollegesPage: React.FC = () => {
  const { showToast } = useToast();
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CollegeSummary | null>(null);
  const [form, setForm] = useState(emptyCollege);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-colleges', search],
    queryFn: () => apiFetch<{ items: CollegeSummary[] }>(`/admin/colleges?q=${encodeURIComponent(search)}`),
  });

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyCollege);
    setModalOpen(true);
  };

  const openEdit = (c: CollegeSummary & { overview?: string; websiteUrl?: string; email?: string; phone?: string; dataSource?: string }) => {
    setEditingId(c.id);
    setForm({
      name: c.name || '',
      shortName: c.shortName || '',
      stream: c.stream || 'Engineering',
      collegeType: c.collegeType || 'INSTITUTE',
      ownership: c.ownership || 'GOVERNMENT',
      city: c.city || '',
      state: c.state || '',
      overview: c.overview || '',
      accreditation: c.accreditation || '',
      websiteUrl: c.websiteUrl || '',
      email: c.email || '',
      phone: c.phone || '',
      minAnnualFee: c.minAnnualFee != null ? String(c.minAnnualFee) : '',
      maxAnnualFee: c.maxAnnualFee != null ? String(c.maxAnnualFee) : '',
      avgPackageLpa: c.avgPackageLpa != null ? String(c.avgPackageLpa) : '',
      highestPackageLpa: c.highestPackageLpa != null ? String(c.highestPackageLpa) : '',
      rating: String(c.rating ?? 4.0),
      heroImageUrl: c.heroImageUrl || '',
      isFeatured: Boolean(c.isFeatured),
      isPublished: c.isPublished !== false,
      dataStatus: c.dataStatus || 'SAMPLE',
      dataSource: c.dataSource || '',
      dataYear: String(c.dataYear || 2025),
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...form,
      minAnnualFee: form.minAnnualFee ? Number(form.minAnnualFee) : null,
      maxAnnualFee: form.maxAnnualFee ? Number(form.maxAnnualFee) : null,
      avgPackageLpa: form.avgPackageLpa ? Number(form.avgPackageLpa) : null,
      highestPackageLpa: form.highestPackageLpa ? Number(form.highestPackageLpa) : null,
      rating: Number(form.rating || 0),
      dataYear: Number(form.dataYear || 2025),
    };
    try {
      if (editingId) {
        await apiFetch(`/admin/colleges/${editingId}`, { method: 'PUT', body: JSON.stringify(payload) });
        showToast('College updated successfully.', 'success');
      } else {
        await apiFetch('/admin/colleges', { method: 'POST', body: JSON.stringify(payload) });
        showToast('College created successfully.', 'success');
      }
      setModalOpen(false);
      qc.invalidateQueries({ queryKey: ['admin-colleges'] });
      qc.invalidateQueries({ queryKey: ['admin-dashboard'] });
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const togglePublish = async (id: string) => {
    await apiFetch(`/admin/colleges/${id}/publish`, { method: 'PATCH' });
    showToast('Publish status updated.', 'success');
    qc.invalidateQueries({ queryKey: ['admin-colleges'] });
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await apiFetch(`/admin/colleges/${deleteTarget.id}`, { method: 'DELETE' });
    showToast('College deleted.', 'info');
    qc.invalidateQueries({ queryKey: ['admin-colleges'] });
    qc.invalidateQueries({ queryKey: ['admin-dashboard'] });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#111827]">College Management</h1>
          <p className="text-sm text-[#6B7280]">Create, edit, publish/unpublish, and manage college profiles in PostgreSQL.</p>
        </div>
        <button onClick={openCreate} className="btn-primary">
          <Plus className="w-4 h-4" /> Add College
        </button>
      </div>

      <div className="card-surface p-4 flex items-center gap-2 max-w-md">
        <Search className="w-4 h-4 text-[#6B7280]" />
        <input
          className="w-full text-sm focus:outline-none"
          placeholder="Search colleges by name, city, or stream..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="card-surface overflow-x-auto">
        {isLoading ? (
          <div className="p-8 text-center text-sm text-[#6B7280]">Loading colleges...</div>
        ) : (
          <table className="w-full min-w-[900px] text-sm text-left">
            <thead className="bg-[#F1F5F9] text-xs uppercase text-[#374151]">
              <tr>
                <th className="px-4 py-3">College</th>
                <th className="px-4 py-3">Stream / City</th>
                <th className="px-4 py-3">Annual Fees</th>
                <th className="px-4 py-3">Provenance</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(data?.items || []).map((c) => (
                <tr key={c.id} className="hover:bg-[#F9FAFB]">
                  <td className="px-4 py-3">
                    <p className="font-bold text-[#111827]">{c.name}</p>
                    <p className="text-xs text-[#6B7280]">{c.ownership} · Views: {c.viewCount ?? 0}</p>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant="blue">{c.stream}</Badge>
                    <p className="text-xs text-[#4B5563] mt-1">{c.city}, {c.state}</p>
                  </td>
                  <td className="px-4 py-3 text-xs font-semibold text-[#0D2B5A]">
                    {formatFeeRange(c.minAnnualFee, c.maxAnnualFee)}
                  </td>
                  <td className="px-4 py-3">
                    <DataStatusBadge status={c.dataStatus} year={c.dataYear} />
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={c.isPublished ? 'green' : 'gray'}>
                      {c.isPublished ? 'Published' : 'Draft'}
                    </Badge>
                    {c.isFeatured && <Badge variant="amber" className="ml-1">Featured</Badge>}
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <button onClick={() => togglePublish(c.id)} title="Toggle Publish" className="p-1.5 rounded-lg hover:bg-[#EFF6FF] text-[#2563EB]">
                      {c.isPublished ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                    <button onClick={() => openEdit(c)} title="Edit" className="p-1.5 rounded-lg hover:bg-[#EFF6FF] text-[#0D2B5A]">
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button onClick={() => setDeleteTarget(c)} title="Delete" className="p-1.5 rounded-lg hover:bg-red-50 text-[#EF4444]">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Edit College' : 'Add New College'} maxWidth="max-w-2xl">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="label-field">College Name *</label>
              <input required className="input-field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <label className="label-field">Short Name</label>
              <input className="input-field" value={form.shortName} onChange={(e) => setForm({ ...form, shortName: e.target.value })} />
            </div>
            <div>
              <label className="label-field">Stream *</label>
              <select className="input-field" value={form.stream} onChange={(e) => setForm({ ...form, stream: e.target.value })}>
                {['Engineering', 'Management', 'Medical', 'Law', 'Design', 'Science', 'Commerce', 'Arts and Humanities'].map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-field">City *</label>
              <input required className="input-field" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
            </div>
            <div>
              <label className="label-field">State *</label>
              <input required className="input-field" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
            </div>
            <div>
              <label className="label-field">Ownership</label>
              <select className="input-field" value={form.ownership} onChange={(e) => setForm({ ...form, ownership: e.target.value })}>
                <option value="GOVERNMENT">Government</option>
                <option value="PRIVATE">Private</option>
                <option value="PUBLIC_PRIVATE">Public-Private</option>
              </select>
            </div>
            <div>
              <label className="label-field">College Type</label>
              <select className="input-field" value={form.collegeType} onChange={(e) => setForm({ ...form, collegeType: e.target.value })}>
                <option value="INSTITUTE">Institute</option>
                <option value="UNIVERSITY">University</option>
                <option value="COLLEGE">College</option>
                <option value="AUTONOMOUS">Autonomous</option>
                <option value="DEEMED">Deemed</option>
              </select>
            </div>
            <div>
              <label className="label-field">Accreditation</label>
              <input className="input-field" placeholder="e.g. NAAC A++, AICTE" value={form.accreditation} onChange={(e) => setForm({ ...form, accreditation: e.target.value })} />
            </div>
            <div>
              <label className="label-field">Official Website URL</label>
              <input className="input-field" placeholder="https://..." value={form.websiteUrl} onChange={(e) => setForm({ ...form, websiteUrl: e.target.value })} />
            </div>
            <div>
              <label className="label-field">Min Annual Fee (INR)</label>
              <input type="number" className="input-field" value={form.minAnnualFee} onChange={(e) => setForm({ ...form, minAnnualFee: e.target.value })} />
            </div>
            <div>
              <label className="label-field">Max Annual Fee (INR)</label>
              <input type="number" className="input-field" value={form.maxAnnualFee} onChange={(e) => setForm({ ...form, maxAnnualFee: e.target.value })} />
            </div>
            <div>
              <label className="label-field">Avg Package (LPA)</label>
              <input type="number" step="0.1" className="input-field" value={form.avgPackageLpa} onChange={(e) => setForm({ ...form, avgPackageLpa: e.target.value })} />
            </div>
            <div>
              <label className="label-field">Highest Package (LPA)</label>
              <input type="number" step="0.1" className="input-field" value={form.highestPackageLpa} onChange={(e) => setForm({ ...form, highestPackageLpa: e.target.value })} />
            </div>
            <div>
              <label className="label-field">Data Provenance</label>
              <select className="input-field" value={form.dataStatus} onChange={(e) => setForm({ ...form, dataStatus: e.target.value })}>
                <option value="SAMPLE">Sample Data</option>
                <option value="VERIFIED">Verified</option>
                <option value="PENDING_REVIEW">Pending Review</option>
              </select>
            </div>
            <div>
              <label className="label-field">Data Year</label>
              <input type="number" className="input-field" value={form.dataYear} onChange={(e) => setForm({ ...form, dataYear: e.target.value })} />
            </div>
            <div className="sm:col-span-2">
              <label className="label-field">Data Source Note</label>
              <input className="input-field" value={form.dataSource} onChange={(e) => setForm({ ...form, dataSource: e.target.value })} />
            </div>
            <div className="sm:col-span-2">
              <label className="label-field">Overview (min 10 chars) *</label>
              <textarea required rows={3} className="input-field" value={form.overview} onChange={(e) => setForm({ ...form, overview: e.target.value })} />
            </div>
            <div className="sm:col-span-2">
              <label className="label-field">Hero Image URL</label>
              <input className="input-field" placeholder="https://..." value={form.heroImageUrl} onChange={(e) => setForm({ ...form, heroImageUrl: e.target.value })} />
            </div>
          </div>
          <div className="flex flex-wrap gap-6 pt-1">
            <label className="inline-flex items-center gap-2 text-sm">
              <input type="checkbox" checked={form.isFeatured} onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })} />
              Featured on Homepage
            </label>
            <label className="inline-flex items-center gap-2 text-sm">
              <input type="checkbox" checked={form.isPublished} onChange={(e) => setForm({ ...form, isPublished: e.target.checked })} />
              Published
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">{editingId ? 'Save Changes' : 'Create College'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete College"
        message={`Permanently delete "${deleteTarget?.name}" and its linked records?`}
        confirmLabel="Delete"
      />
    </div>
  );
};
