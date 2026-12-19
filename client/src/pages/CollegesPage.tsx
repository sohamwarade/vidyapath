import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, SlidersHorizontal, X, Building2 } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { CollegeSummary } from '../types';
import { CollegeCard } from '../components/college/CollegeCard';
import { EmptyState, Pagination, SkeletonCard } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

interface CollegesResponse {
  items: CollegeSummary[];
  total: number;
  page: number;
  totalPages: number;
  facets: { cities: string[]; states: string[]; streams: string[]; accreditations: string[] };
}

export const CollegesPage: React.FC = () => {
  const [params, setParams] = useSearchParams();
  const { user } = useAuth();
  const { showToast } = useToast();
  const qc = useQueryClient();
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const q = params.get('q') || '';
  const stream = params.get('stream') || '';
  const city = params.get('city') || '';
  const state = params.get('state') || '';
  const ownership = params.get('ownership') || '';
  const collegeType = params.get('collegeType') || '';
  const accreditation = params.get('accreditation') || '';
  const exam = params.get('exam') || '';
  const course = params.get('course') || '';
  const maxFee = params.get('maxFee') || '';
  const minRating = params.get('minRating') || '';
  const sort = params.get('sort') || 'rating_desc';
  const page = Number(params.get('page') || 1);

  const queryString = params.toString();

  const { data, isLoading } = useQuery({
    queryKey: ['colleges', queryString],
    queryFn: () => apiFetch<CollegesResponse>(`/colleges?${queryString}`),
  });

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setParams(next);
  };

  const clearFilters = () => setParams(new URLSearchParams());

  const handleSaveToggle = async (collegeId: string) => {
    if (!user) {
      showToast('Please sign in to save colleges to your shortlist.', 'info');
      return;
    }
    try {
      const res = await apiFetch<{ saved: boolean; message: string }>(`/student/favourites/${collegeId}`, {
        method: 'POST',
      });
      showToast(res.message, 'success');
      qc.invalidateQueries({ queryKey: ['colleges'] });
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const filterForm = (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-display font-bold text-sm text-[#0D2B5A]">Filter Colleges</h3>
        <button type="button" onClick={clearFilters} className="text-xs font-semibold text-[#2563EB] hover:underline">
          Reset all
        </button>
      </div>

      <div>
        <label className="label-field">Stream / Discipline</label>
        <select className="input-field py-2" value={stream} onChange={(e) => updateParam('stream', e.target.value)}>
          <option value="">All Streams</option>
          {(data?.facets.streams || []).map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="label-field">City</label>
        <select className="input-field py-2" value={city} onChange={(e) => updateParam('city', e.target.value)}>
          <option value="">All Cities</option>
          {(data?.facets.cities || []).map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="label-field">State</label>
        <select className="input-field py-2" value={state} onChange={(e) => updateParam('state', e.target.value)}>
          <option value="">All States</option>
          {(data?.facets.states || []).map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="label-field">Ownership</label>
        <select className="input-field py-2" value={ownership} onChange={(e) => updateParam('ownership', e.target.value)}>
          <option value="">Any Ownership</option>
          <option value="GOVERNMENT">Government / Public</option>
          <option value="PRIVATE">Private</option>
          <option value="PUBLIC_PRIVATE">Government-Aided / Public-Private</option>
        </select>
      </div>

      <div>
        <label className="label-field">College Type</label>
        <select className="input-field py-2" value={collegeType} onChange={(e) => updateParam('collegeType', e.target.value)}>
          <option value="">Any Type</option>
          <option value="INSTITUTE">Institute</option>
          <option value="UNIVERSITY">University</option>
          <option value="COLLEGE">College</option>
          <option value="AUTONOMOUS">Autonomous</option>
          <option value="DEEMED">Deemed University</option>
        </select>
      </div>

      <div>
        <label className="label-field">Entrance Examination</label>
        <select className="input-field py-2" value={exam} onChange={(e) => updateParam('exam', e.target.value)}>
          <option value="">All Exams</option>
          {['JEE Main', 'JEE Advanced', 'MHT CET', 'NEET', 'CAT', 'GATE', 'CUET', 'CLAT', 'BITSAT'].map((ex) => (
            <option key={ex} value={ex}>{ex}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="label-field">Course Keyword</label>
        <input
          className="input-field py-2"
          placeholder="e.g. B.Tech, MBA, MBBS"
          value={course}
          onChange={(e) => updateParam('course', e.target.value)}
        />
      </div>

      <div>
        <label className="label-field">Max Annual Fee (INR)</label>
        <select className="input-field py-2" value={maxFee} onChange={(e) => updateParam('maxFee', e.target.value)}>
          <option value="">Any Fee Range</option>
          <option value="50000">Up to ₹50,000 / yr</option>
          <option value="150000">Up to ₹1.5 Lakh / yr</option>
          <option value="300000">Up to ₹3 Lakh / yr</option>
          <option value="600000">Up to ₹6 Lakh / yr</option>
          <option value="1500000">Up to ₹15 Lakh / yr</option>
        </select>
      </div>

      <div>
        <label className="label-field">Accreditation</label>
        <input
          className="input-field py-2"
          placeholder="e.g. NAAC, NBA, NMC"
          value={accreditation}
          onChange={(e) => updateParam('accreditation', e.target.value)}
        />
      </div>

      <div>
        <label className="label-field">Minimum Rating</label>
        <select className="input-field py-2" value={minRating} onChange={(e) => updateParam('minRating', e.target.value)}>
          <option value="">Any Rating</option>
          <option value="4.5">4.5 ★ & above</option>
          <option value="4">4.0 ★ & above</option>
          <option value="3.5">3.5 ★ & above</option>
        </select>
      </div>
    </div>
  );

  return (
    <div className="bg-[#F9FAFB] min-h-screen pb-16">
      <section className="bg-[#0D2B5A] text-white py-10">
        <div className="container-page">
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
            Explore Indian Colleges & Institutes
          </h1>
          <p className="mt-1.5 text-sm text-[#BFDBFE] max-w-2xl">
            Filter by stream, location, entrance examination, annual fees, ownership, accreditation, and ratings.
          </p>
          <div className="mt-5 flex flex-col sm:flex-row gap-3 max-w-3xl">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={q}
                onChange={(e) => updateParam('q', e.target.value)}
                placeholder="Search college name, city, state, or stream..."
                className="w-full rounded-xl bg-white pl-10 pr-4 py-3 text-sm text-[#111827] placeholder-[#6B7280] focus:outline-none focus:ring-2 focus:ring-[#FFC107]"
              />
            </div>
            <button
              type="button"
              onClick={() => setMobileFilterOpen(true)}
              className="lg:hidden btn-amber py-3"
            >
              <SlidersHorizontal className="w-4 h-4" /> Filters
            </button>
          </div>
        </div>
      </section>

      <div className="container-page mt-8 grid grid-cols-1 lg:grid-cols-[270px_1fr] gap-6 items-start">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block card-surface p-5 sticky top-20">{filterForm}</aside>

        {/* Mobile Filters Modal */}
        {mobileFilterOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div className="fixed inset-0 bg-black/50" onClick={() => setMobileFilterOpen(false)} />
            <div className="relative z-10 w-80 max-w-[85vw] bg-white h-full overflow-y-auto p-5">
              <div className="flex justify-end mb-2">
                <button onClick={() => setMobileFilterOpen(false)} className="p-1 text-[#6B7280]">
                  <X className="w-5 h-5" />
                </button>
              </div>
              {filterForm}
              <button onClick={() => setMobileFilterOpen(false)} className="btn-primary w-full mt-5">
                Apply Filters
              </button>
            </div>
          </div>
        )}

        <div>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <p className="text-sm text-[#4B5563]">
              Showing <strong className="text-[#111827]">{data?.total ?? 0}</strong> colleges
              {stream ? ` in ${stream}` : ''}
              {city ? ` · ${city}` : ''}
            </p>
            <div className="flex items-center gap-2">
              <label className="text-xs font-semibold text-[#4B5563]">Sort by:</label>
              <select
                value={sort}
                onChange={(e) => updateParam('sort', e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#111827]"
              >
                <option value="rating_desc">Highest Rated</option>
                <option value="popular">Most Viewed</option>
                <option value="package_desc">Highest Avg. Package</option>
                <option value="fee_asc">Fees: Low to High</option>
                <option value="fee_desc">Fees: High to Low</option>
                <option value="name_asc">Name: A to Z</option>
              </select>
            </div>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <SkeletonCard key={n} />
              ))}
            </div>
          ) : data && data.items.length > 0 ? (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                {data.items.map((college) => (
                  <CollegeCard key={college.id} college={college} onSaveToggle={handleSaveToggle} />
                ))}
              </div>
              <Pagination
                page={data.page}
                totalPages={data.totalPages}
                onPageChange={(p) => updateParam('page', String(p))}
              />
            </>
          ) : (
            <EmptyState
              icon={<Building2 className="w-6 h-6" />}
              title="No matching colleges found"
              description="Try adjusting your stream, location, fee range, or search keyword."
              action={
                <button onClick={clearFilters} className="btn-primary">
                  Clear all filters
                </button>
              }
            />
          )}
        </div>
      </div>
    </div>
  );
};
