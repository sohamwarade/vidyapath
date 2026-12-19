import React, { useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { GitCompareArrows, Plus, X, Save, Star } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { CollegeDetail, CollegeSummary } from '../types';
import { useCompare } from '../context/CompareContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Badge, DataDisclaimerBanner, EmptyState } from '../components/ui';
import { formatFeeRange, formatLpa } from '../lib/format';

export const ComparePage: React.FC = () => {
  const [params, setParams] = useSearchParams();
  const { items, toggleCompare, removeCompare } = useCompare();
  const { user } = useAuth();
  const { showToast } = useToast();
  const [searchText, setSearchText] = useState('');

  const idsFromUrl = params.get('ids');
  const activeIds = idsFromUrl
    ? idsFromUrl.split(',').filter(Boolean).slice(0, 4)
    : items.map((i) => i.slug).slice(0, 4);

  const { data, isLoading } = useQuery({
    queryKey: ['compare', activeIds.join(',')],
    queryFn: () => apiFetch<{ colleges: CollegeDetail[] }>(`/colleges/compare?ids=${activeIds.join(',')}`),
    enabled: activeIds.length > 0,
  });

  const { data: catalog } = useQuery({
    queryKey: ['compare-catalog', searchText],
    queryFn: () => apiFetch<{ items: CollegeSummary[] }>(`/colleges?limit=12&q=${encodeURIComponent(searchText)}`),
  });

  const colleges = data?.colleges || [];

  const handleAdd = (c: CollegeSummary) => {
    if (activeIds.includes(c.slug) || activeIds.includes(c.id)) return;
    if (activeIds.length >= 4) {
      showToast('Maximum 4 colleges can be compared side by side.', 'error');
      return;
    }
    toggleCompare({ id: c.id, slug: c.slug, name: c.name, shortName: c.shortName });
    const next = [...activeIds, c.slug];
    setParams({ ids: next.join(',') });
  };

  const handleRemove = (c: CollegeDetail) => {
    removeCompare(c.id);
    const next = activeIds.filter((id) => id !== c.id && id !== c.slug);
    if (next.length) setParams({ ids: next.join(',') });
    else setParams({});
  };

  const handleSaveComparison = async () => {
    if (!user) {
      showToast('Sign in as a student to save comparisons.', 'info');
      return;
    }
    try {
      await apiFetch('/student/comparisons', {
        method: 'POST',
        body: JSON.stringify({
          title: colleges.map((c) => c.shortName || c.name).join(' vs '),
          collegeIds: colleges.map((c) => c.id),
        }),
      });
      showToast('Comparison saved to your student account.', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const rows: Array<{ label: string; render: (c: CollegeDetail) => React.ReactNode }> = [
    { label: 'Location', render: (c) => `${c.city}, ${c.state}` },
    { label: 'Stream', render: (c) => <Badge variant="blue">{c.stream}</Badge> },
    { label: 'Ownership & Type', render: (c) => `${c.ownership || 'N/A'} · ${c.collegeType || 'Institute'}` },
    { label: 'Accreditation', render: (c) => c.accreditation || 'Refer official portal' },
    {
      label: 'Student Rating',
      render: (c) => (
        <span className="inline-flex items-center gap-1 font-bold text-[#0D2B5A]">
          <Star className="w-4 h-4 text-[#FFC107] fill-[#FFC107]" /> {c.rating.toFixed(1)}
        </span>
      ),
    },
    { label: 'Annual Fees (Sample)', render: (c) => <span className="font-semibold text-[#0D2B5A]">{formatFeeRange(c.minAnnualFee, c.maxAnnualFee)}</span> },
    { label: 'Average Package (Sample)', render: (c) => <span className="font-semibold text-[#15803D]">{formatLpa(c.avgPackageLpa)}</span> },
    { label: 'Highest Package (Sample)', render: (c) => formatLpa(c.highestPackageLpa) },
    { label: 'Placement Rate (Sample)', render: (c) => (c.placementRate ? `${c.placementRate}%` : 'N/A') },
    {
      label: 'Courses Offered',
      render: (c) => (
        <div className="flex flex-wrap gap-1">
          {(c.courses || []).slice(0, 4).map((cc) => (
            <span key={cc.id} className="rounded bg-[#F1F5F9] px-2 py-0.5 text-xs">{cc.course.shortName || cc.course.name}</span>
          ))}
        </div>
      ),
    },
    {
      label: 'Admission Criteria',
      render: (c) => <p className="text-xs text-[#4B5563] leading-relaxed">{c.admissionSummary || 'Check official website'}</p>,
    },
    {
      label: 'Infrastructure & Area',
      render: (c) => `${c.campusAreaAcres ? `${c.campusAreaAcres} Acres · ` : ''}${c.facilities.length} listed facilities`,
    },
  ];

  return (
    <div className="bg-[#F9FAFB] pb-20">
      <section className="bg-[#0D2B5A] text-white py-10">
        <div className="container-page flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white flex items-center gap-2.5">
              <GitCompareArrows className="w-7 h-7 text-[#FFC107]" /> Compare Colleges Side by Side
            </h1>
            <p className="mt-1.5 text-sm text-[#BFDBFE]">Compare up to 4 colleges across fees, placements, courses, accreditation, and infrastructure.</p>
          </div>
          {colleges.length >= 2 && (
            <button onClick={handleSaveComparison} className="btn-amber">
              <Save className="w-4 h-4" /> Save Comparison
            </button>
          )}
        </div>
      </section>

      <div className="container-page mt-8 space-y-6">
        <DataDisclaimerBanner />

        {/* Add College Quick Selector */}
        {activeIds.length < 4 && (
          <div className="card-surface p-5">
            <h3 className="font-display font-bold text-sm text-[#0D2B5A] mb-3">
              Add a College to Compare ({activeIds.length}/4 selected)
            </h3>
            <input
              type="text"
              className="input-field max-w-md mb-3"
              placeholder="Search college to add..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
            />
            <div className="flex flex-wrap gap-2">
              {(catalog?.items || [])
                .filter((c) => !activeIds.includes(c.slug) && !activeIds.includes(c.id))
                .slice(0, 8)
                .map((c) => (
                  <button
                    key={c.id}
                    onClick={() => handleAdd(c)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#BFDBFE] bg-[#EFF6FF] px-3 py-1.5 text-xs font-semibold text-[#1D4ED8] hover:bg-[#DBEAFE]"
                  >
                    <Plus className="w-3.5 h-3.5" /> {c.shortName || c.name}
                  </button>
                ))}
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="h-96 card-surface animate-pulse" />
        ) : colleges.length === 0 ? (
          <EmptyState
            icon={<GitCompareArrows className="w-6 h-6" />}
            title="Select colleges to compare"
            description="Pick up to four colleges using the quick selector above or from the colleges directory."
            action={<Link to="/colleges" className="btn-primary">Browse Colleges</Link>}
          />
        ) : (
          <div className="card-surface overflow-x-auto">
            <table className="w-full min-w-[700px] text-sm text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-[#EFF6FF]">
                  <th className="p-4 w-48 text-xs font-bold uppercase tracking-wider text-[#0D2B5A]">Parameter</th>
                  {colleges.map((c) => (
                    <th key={c.id} className="p-4 align-top">
                      <div className="flex items-start justify-between gap-2">
                        <Link to={`/colleges/${c.slug}`} className="font-display font-bold text-sm text-[#0D2B5A] hover:text-[#2563EB]">
                          {c.name}
                        </Link>
                        <button onClick={() => handleRemove(c)} className="text-[#6B7280] hover:text-[#EF4444]">
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                      <Link to={`/colleges/${c.slug}`} className="mt-2 inline-block text-xs font-semibold text-[#2563EB] hover:underline">
                        View Details →
                      </Link>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((row) => (
                  <tr key={row.label} className="hover:bg-[#F9FAFB]">
                    <td className="p-4 font-semibold text-[#374151] bg-[#F9FAFB]">{row.label}</td>
                    {colleges.map((c) => (
                      <td key={c.id} className="p-4 align-top text-[#374151]">{row.render(c)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
