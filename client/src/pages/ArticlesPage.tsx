import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Search, Clock } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { Article } from '../types';
import { Badge, EmptyState, Pagination } from '../components/ui';
import { FALLBACK_CAMPUS_IMAGE, formatDate } from '../lib/format';

export const ArticlesPage: React.FC = () => {
  const [q, setQ] = useState('');
  const [type, setType] = useState('');
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['articles', q, type, page],
    queryFn: () =>
      apiFetch<{ items: Article[]; totalPages: number; page: number }>(
        `/public/articles?q=${encodeURIComponent(q)}&type=${encodeURIComponent(type)}&page=${page}`
      ),
  });

  return (
    <div className="bg-[#F9FAFB] pb-20">
      <section className="bg-[#0D2B5A] text-white py-10">
        <div className="container-page">
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white">News, Articles & Admission Guides</h1>
          <p className="mt-1.5 text-sm text-[#BFDBFE]">Practical guides on shortlisting, counselling rounds, ROI, and entrance exams.</p>
          <div className="mt-5 flex flex-wrap gap-3 max-w-2xl">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={q}
                onChange={(e) => { setQ(e.target.value); setPage(1); }}
                placeholder="Search articles..."
                className="w-full rounded-xl bg-white pl-9 pr-3 py-2.5 text-sm text-[#111827]"
              />
            </div>
            <select value={type} onChange={(e) => { setType(e.target.value); setPage(1); }} className="rounded-xl bg-white px-4 py-2.5 text-sm text-[#111827]">
              <option value="">All Categories</option>
              <option value="NEWS">News</option>
              <option value="GUIDE">Guides</option>
              <option value="EXAM_UPDATE">Exam Updates</option>
              <option value="BLOG">Blogs</option>
            </select>
          </div>
        </div>
      </section>

      <div className="container-page mt-8">
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => <div key={n} className="h-72 card-surface animate-pulse" />)}
          </div>
        ) : data && data.items.length > 0 ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {data.items.map((a) => (
                <Link key={a.id} to={`/articles/${a.slug}`} className="card-surface overflow-hidden flex flex-col group hover:shadow-card-hover transition">
                  <div className="h-44 bg-[#0D2B5A] overflow-hidden">
                    <img
                      src={a.coverImage || FALLBACK_CAMPUS_IMAGE}
                      alt={a.title}
                      onError={(e) => { (e.currentTarget as HTMLImageElement).src = FALLBACK_CAMPUS_IMAGE; }}
                      className="h-full w-full object-cover group-hover:scale-105 transition duration-300"
                    />
                  </div>
                  <div className="p-5 flex-1 flex flex-col">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <Badge variant="blue">{a.type.replace('_', ' ')}</Badge>
                      <span className="inline-flex items-center gap-1 text-xs text-[#6B7280]">
                        <Clock className="w-3.5 h-3.5" /> {a.readTimeMin} min
                      </span>
                    </div>
                    <h2 className="font-display font-bold text-base text-[#111827] group-hover:text-[#2563EB] line-clamp-2">{a.title}</h2>
                    <p className="mt-2 text-xs text-[#4B5563] line-clamp-3 leading-relaxed">{a.excerpt}</p>
                    <p className="mt-4 pt-3 border-t border-slate-100 text-[11px] text-[#6B7280] mt-auto">
                      {a.authorName} · {formatDate(a.publishedAt)}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
            <Pagination page={data.page} totalPages={data.totalPages} onPageChange={setPage} />
          </>
        ) : (
          <EmptyState title="No articles found" description="Try another search keyword or filter." />
        )}
      </div>
    </div>
  );
};
