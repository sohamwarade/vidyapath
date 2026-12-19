import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, Clock, Bookmark, ArrowRight, BookOpen } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { CourseSummary } from '../types';
import { Badge, DataStatusBadge, EmptyState, Pagination } from '../components/ui';
import { formatINR } from '../lib/format';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export const CoursesPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const qc = useQueryClient();
  const [q, setQ] = useState('');
  const [stream, setStream] = useState('');
  const [level, setLevel] = useState('');
  const [page, setPage] = useState(1);

  const query = new URLSearchParams({
    ...(q ? { q } : {}),
    ...(stream ? { stream } : {}),
    ...(level ? { level } : {}),
    page: String(page),
  }).toString();

  const { data, isLoading } = useQuery({
    queryKey: ['courses', query],
    queryFn: () =>
      apiFetch<{
        items: CourseSummary[];
        total: number;
        page: number;
        totalPages: number;
        facets: { streams: string[]; levels: string[] };
      }>(`/courses?${query}`),
  });

  const handleSave = async (courseId: string) => {
    if (!user) {
      showToast('Please sign in to save courses.', 'info');
      return;
    }
    try {
      const res = await apiFetch<{ message: string }>(`/student/saved-courses/${courseId}`, { method: 'POST' });
      showToast(res.message, 'success');
      qc.invalidateQueries({ queryKey: ['courses'] });
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <div className="bg-[#F9FAFB] pb-20">
      <section className="bg-[#0D2B5A] text-white py-10">
        <div className="container-page">
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white">Courses & Degree Guides</h1>
          <p className="mt-1.5 text-sm text-[#BFDBFE] max-w-2xl">
            Explore eligibility, duration, typical fee ranges, accepted entrance exams, and career opportunities.
          </p>
          <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-3xl">
            <div className="relative">
              <Search className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={q}
                onChange={(e) => { setQ(e.target.value); setPage(1); }}
                placeholder="Search course (e.g. MBA, B.Tech)..."
                className="w-full rounded-xl bg-white pl-9 pr-3 py-2.5 text-sm text-[#111827]"
              />
            </div>
            <select
              value={stream}
              onChange={(e) => { setStream(e.target.value); setPage(1); }}
              className="rounded-xl bg-white px-3 py-2.5 text-sm text-[#111827]"
            >
              <option value="">All Streams</option>
              {(data?.facets.streams || []).map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <select
              value={level}
              onChange={(e) => { setLevel(e.target.value); setPage(1); }}
              className="rounded-xl bg-white px-3 py-2.5 text-sm text-[#111827]"
            >
              <option value="">All Levels</option>
              {(data?.facets.levels || []).map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>
        </div>
      </section>

      <div className="container-page mt-8">
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="h-52 card-surface animate-pulse" />
            ))}
          </div>
        ) : data && data.items.length > 0 ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {data.items.map((c) => (
                <article key={c.id} className="card-surface p-5 flex flex-col hover:shadow-card-hover transition">
                  <div className="flex items-start justify-between gap-2 mb-2.5">
                    <div className="flex flex-wrap gap-1.5">
                      <Badge variant="blue">{c.stream}</Badge>
                      <Badge variant="gray">{c.level}</Badge>
                    </div>
                    <button
                      onClick={() => handleSave(c.id)}
                      title={c.isSaved ? 'Remove saved course' : 'Save course'}
                      className={`p-1.5 rounded-lg transition ${c.isSaved ? 'text-[#D97706] bg-[#FEF8EB]' : 'text-[#6B7280] hover:bg-[#F1F5F9]'}`}
                    >
                      <Bookmark className="w-4 h-4" fill={c.isSaved ? 'currentColor' : 'none'} />
                    </button>
                  </div>
                  <Link to={`/courses/${c.slug}`} className="font-display font-bold text-base text-[#111827] hover:text-[#2563EB]">
                    {c.name}
                  </Link>
                  <p className="mt-2 text-xs text-[#4B5563] line-clamp-2 leading-relaxed">{c.description}</p>
                  <div className="mt-4 grid grid-cols-2 gap-2 rounded-lg bg-[#EFF6FF]/70 p-2.5 text-xs">
                    <div>
                      <span className="text-[#6B7280] block text-[10px] uppercase font-semibold">Duration</span>
                      <span className="font-bold text-[#0D2B5A] inline-flex items-center gap-1 mt-0.5">
                        <Clock className="w-3 h-3" /> {c.duration}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#6B7280] block text-[10px] uppercase font-semibold">Avg. Fee / yr</span>
                      <span className="font-bold text-[#0D2B5A] mt-0.5 block">
                        {c.avgFeeMin ? formatINR(c.avgFeeMin) : 'Varies'}
                      </span>
                    </div>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between mt-auto">
                    <DataStatusBadge status={c.dataStatus} year={c.dataYear} />
                    <Link to={`/courses/${c.slug}`} className="text-xs font-bold text-[#2563EB] inline-flex items-center gap-1 hover:underline">
                      View Details <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
            <Pagination page={data.page} totalPages={data.totalPages} onPageChange={setPage} />
          </>
        ) : (
          <EmptyState
            icon={<BookOpen className="w-6 h-6" />}
            title="No courses found"
            description="Try a different stream, level, or search term."
          />
        )}
      </div>
    </div>
  );
};
