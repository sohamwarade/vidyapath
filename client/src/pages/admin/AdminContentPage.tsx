import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { Article, Faq, Testimonial } from '../../types';
import { Badge, Modal } from '../../components/ui';
import { useToast } from '../../context/ToastContext';

export const AdminContentPage: React.FC = () => {
  const { showToast } = useToast();
  const qc = useQueryClient();
  const [tab, setTab] = useState<'articles' | 'banners' | 'faqs' | 'testimonials'>('articles');
  const [modalOpen, setModalOpen] = useState(false);

  const [artForm, setArtForm] = useState({ title: '', excerpt: '', content: '', type: 'NEWS', readTimeMin: '4' });
  const [faqForm, setFaqForm] = useState({ question: '', answer: '', scope: 'HOME' });
  const [testForm, setTestForm] = useState({ name: '', role: '', quote: '', rating: '5' });
  const [bannerForm, setBannerForm] = useState({ title: '', subtitle: '', ctaText: '', ctaUrl: '/colleges', placement: 'HOME_HERO' });

  const { data: articles } = useQuery({ queryKey: ['admin-articles'], queryFn: () => apiFetch<{ items: Article[] }>('/admin/articles') });
  const { data: faqs } = useQuery({ queryKey: ['admin-faqs'], queryFn: () => apiFetch<{ items: Faq[] }>('/admin/faqs') });
  const { data: testimonials } = useQuery({ queryKey: ['admin-testimonials'], queryFn: () => apiFetch<{ items: Testimonial[] }>('/admin/testimonials') });
  const { data: banners } = useQuery({
    queryKey: ['admin-banners'],
    queryFn: () => apiFetch<{ items: Array<{ id: string; title: string; subtitle?: string; placement: string; isActive: boolean }> }>('/admin/banners'),
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (tab === 'articles') {
        await apiFetch('/admin/articles', { method: 'POST', body: JSON.stringify({ ...artForm, readTimeMin: Number(artForm.readTimeMin) }) });
        qc.invalidateQueries({ queryKey: ['admin-articles'] });
      } else if (tab === 'faqs') {
        await apiFetch('/admin/faqs', { method: 'POST', body: JSON.stringify(faqForm) });
        qc.invalidateQueries({ queryKey: ['admin-faqs'] });
      } else if (tab === 'testimonials') {
        await apiFetch('/admin/testimonials', { method: 'POST', body: JSON.stringify({ ...testForm, rating: Number(testForm.rating) }) });
        qc.invalidateQueries({ queryKey: ['admin-testimonials'] });
      } else {
        await apiFetch('/admin/banners', { method: 'POST', body: JSON.stringify(bannerForm) });
        qc.invalidateQueries({ queryKey: ['admin-banners'] });
      }
      showToast('Content item created.', 'success');
      setModalOpen(false);
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#111827]">Content Management (CMS)</h1>
          <p className="text-sm text-[#6B7280]">Manage homepage banners, news articles, guides, FAQs, and testimonials.</p>
        </div>
        <button onClick={() => setModalOpen(true)} className="btn-primary">
          <Plus className="w-4 h-4" /> Add {tab.slice(0, -1)}
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {(['articles', 'banners', 'faqs', 'testimonials'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`rounded-lg px-4 py-2 text-xs font-semibold capitalize transition ${
              tab === t ? 'bg-[#0D2B5A] text-white' : 'bg-white border border-slate-200 text-[#374151] hover:bg-[#EFF6FF]'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="card-surface overflow-x-auto">
        {tab === 'articles' && (
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F1F5F9] text-xs uppercase text-[#374151]"><tr><th className="px-4 py-3">Title</th><th className="px-4 py-3">Type</th><th className="px-4 py-3 text-right">Action</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {(articles?.items || []).map((a) => (
                <tr key={a.id}>
                  <td className="px-4 py-3 font-semibold">{a.title}</td>
                  <td className="px-4 py-3"><Badge variant="blue">{a.type}</Badge></td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={async () => { await apiFetch(`/admin/articles/${a.id}`, { method: 'DELETE' }); qc.invalidateQueries({ queryKey: ['admin-articles'] }); }} className="p-1.5 text-[#EF4444]"><Trash2 className="w-4 h-4" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {tab === 'banners' && (
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F1F5F9] text-xs uppercase text-[#374151]"><tr><th className="px-4 py-3">Title</th><th className="px-4 py-3">Placement</th><th className="px-4 py-3 text-right">Action</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {(banners?.items || []).map((b) => (
                <tr key={b.id}>
                  <td className="px-4 py-3"><p className="font-semibold">{b.title}</p><p className="text-xs text-[#6B7280]">{b.subtitle}</p></td>
                  <td className="px-4 py-3"><Badge variant="amber">{b.placement}</Badge></td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={async () => { await apiFetch(`/admin/banners/${b.id}`, { method: 'DELETE' }); qc.invalidateQueries({ queryKey: ['admin-banners'] }); }} className="p-1.5 text-[#EF4444]"><Trash2 className="w-4 h-4" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {tab === 'faqs' && (
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F1F5F9] text-xs uppercase text-[#374151]"><tr><th className="px-4 py-3">Question</th><th className="px-4 py-3">Scope</th><th className="px-4 py-3 text-right">Action</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {(faqs?.items || []).map((f) => (
                <tr key={f.id}>
                  <td className="px-4 py-3 font-semibold">{f.question}</td>
                  <td className="px-4 py-3"><Badge variant="gray">{f.scope}</Badge></td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={async () => { await apiFetch(`/admin/faqs/${f.id}`, { method: 'DELETE' }); qc.invalidateQueries({ queryKey: ['admin-faqs'] }); }} className="p-1.5 text-[#EF4444]"><Trash2 className="w-4 h-4" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {tab === 'testimonials' && (
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F1F5F9] text-xs uppercase text-[#374151]"><tr><th className="px-4 py-3">Student</th><th className="px-4 py-3">Quote</th><th className="px-4 py-3 text-right">Action</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {(testimonials?.items || []).map((t) => (
                <tr key={t.id}>
                  <td className="px-4 py-3"><p className="font-semibold">{t.name}</p><p className="text-xs text-[#6B7280]">{t.role}</p></td>
                  <td className="px-4 py-3 text-xs text-[#4B5563] max-w-md truncate">{t.quote}</td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={async () => { await apiFetch(`/admin/testimonials/${t.id}`, { method: 'DELETE' }); qc.invalidateQueries({ queryKey: ['admin-testimonials'] }); }} className="p-1.5 text-[#EF4444]"><Trash2 className="w-4 h-4" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={`Add ${tab.slice(0, -1)}`}>
        <form onSubmit={handleSubmit} className="space-y-3">
          {tab === 'articles' && (
            <>
              <div><label className="label-field">Title *</label><input required className="input-field" value={artForm.title} onChange={(e) => setArtForm({ ...artForm, title: e.target.value })} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label-field">Type</label><select className="input-field" value={artForm.type} onChange={(e) => setArtForm({ ...artForm, type: e.target.value })}><option>NEWS</option><option>GUIDE</option><option>BLOG</option><option>EXAM_UPDATE</option></select></div>
                <div><label className="label-field">Read Time (min)</label><input type="number" className="input-field" value={artForm.readTimeMin} onChange={(e) => setArtForm({ ...artForm, readTimeMin: e.target.value })} /></div>
              </div>
              <div><label className="label-field">Excerpt *</label><textarea required rows={2} className="input-field" value={artForm.excerpt} onChange={(e) => setArtForm({ ...artForm, excerpt: e.target.value })} /></div>
              <div><label className="label-field">Content *</label><textarea required rows={4} className="input-field" value={artForm.content} onChange={(e) => setArtForm({ ...artForm, content: e.target.value })} /></div>
            </>
          )}
          {tab === 'banners' && (
            <>
              <div><label className="label-field">Title *</label><input required className="input-field" value={bannerForm.title} onChange={(e) => setBannerForm({ ...bannerForm, title: e.target.value })} /></div>
              <div><label className="label-field">Subtitle</label><input className="input-field" value={bannerForm.subtitle} onChange={(e) => setBannerForm({ ...bannerForm, subtitle: e.target.value })} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label-field">CTA Text</label><input className="input-field" value={bannerForm.ctaText} onChange={(e) => setBannerForm({ ...bannerForm, ctaText: e.target.value })} /></div>
                <div><label className="label-field">CTA URL</label><input className="input-field" value={bannerForm.ctaUrl} onChange={(e) => setBannerForm({ ...bannerForm, ctaUrl: e.target.value })} /></div>
              </div>
            </>
          )}
          {tab === 'faqs' && (
            <>
              <div><label className="label-field">Question *</label><input required className="input-field" value={faqForm.question} onChange={(e) => setFaqForm({ ...faqForm, question: e.target.value })} /></div>
              <div><label className="label-field">Answer *</label><textarea required rows={3} className="input-field" value={faqForm.answer} onChange={(e) => setFaqForm({ ...faqForm, answer: e.target.value })} /></div>
            </>
          )}
          {tab === 'testimonials' && (
            <>
              <div><label className="label-field">Name *</label><input required className="input-field" value={testForm.name} onChange={(e) => setTestForm({ ...testForm, name: e.target.value })} /></div>
              <div><label className="label-field">Role *</label><input required className="input-field" value={testForm.role} onChange={(e) => setTestForm({ ...testForm, role: e.target.value })} /></div>
              <div><label className="label-field">Quote *</label><textarea required rows={3} className="input-field" value={testForm.quote} onChange={(e) => setTestForm({ ...testForm, quote: e.target.value })} /></div>
            </>
          )}
          <div className="flex justify-end gap-2 pt-2"><button type="submit" className="btn-primary">Save</button></div>
        </form>
      </Modal>
    </div>
  );
};
