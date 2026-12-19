import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Search, Calendar, ArrowRight, ClipboardList } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { Examination } from '../types';
import { Badge, DataStatusBadge, EmptyState } from '../components/ui';
import { formatDate } from '../lib/format';

export const ExamsPage: React.FC = () => {
  const [q, setQ] = useState('');
  const [stream, setStream] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['exams', q, stream],
    queryFn: () =>
      apiFetch<{ items: Examination[]; facets: { streams: string[] } }>(
        `/exams?q=${encodeURIComponent(q)}&stream=${encodeURIComponent(stream)}`
      ),
  });

  return (
    <div className="bg-[#F9FAFB] pb-20">
      <section className="bg-[#0D2B5A] text-white py-10">
        <div className="container-page">
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white">Entrance Examinations</h1>
          <p className="mt-1.5 text-sm text-[#BFDBFE] max-w-2xl">
            Complete guides for JEE Main, JEE Advanced, MHT CET, NEET, CAT, GATE, CUET, and CLAT — including syllabus, pattern, dates, and cutoffs.
          </p>
          <div className="mt-5 flex flex-col sm:flex-row gap-3 max-w-2xl">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search exam name or conducting body..."
                className="w-full rounded-xl bg-white pl-9 pr-3 py-2.5 text-sm text-[#111827]"
              />
            </div>
            <select
              value={stream}
              onChange={(e) => setStream(e.target.value)}
              className="rounded-xl bg-white px-4 py-2.5 text-sm text-[#111827]"
            >
              <option value="">All Streams</option>
              {(data?.facets.streams || []).map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </div>
      </section>

      <div className="container-page mt-8">
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3, 4, 5, 6].map((n) => <div key={n} className="h-56 card-surface animate-pulse" />)}
          </div>
        ) : data && data.items.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {data.items.map((ex) => (
              <Link
                key={ex.id}
                to={`/exams/${ex.slug}`}
                className="card-surface p-5 flex flex-col hover:border-[#2563EB] hover:shadow-card-hover transition"
              >
                <div className="flex items-start justify-between gap-2 mb-2.5">
                  <div className="flex gap-1.5">
                    <Badge variant="blue">{ex.stream}</Badge>
                    <Badge variant="gray">{ex.level}</Badge>
                  </div>
                  <DataStatusBadge status={ex.dataStatus} year={ex.dataYear} />
                </div>
                <h2 className="font-display text-xl font-bold text-[#0D2B5A]">{ex.name}</h2>
                <p className="text-xs text-[#6B7280] mt-1">{ex.conductingBody}</p>
                <p className="text-xs text-[#4B5563] mt-3 line-clamp-2 leading-relaxed">{ex.overview}</p>
                {ex.dates?.[0] && (
                  <p className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#FEF8EB] px-3 py-1.5 text-xs font-medium text-[#374151]">
                    <Calendar className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
                    <span className="truncate">{ex.dates[0].eventName}: {ex.dates[0].dateLabel || formatDate(ex.dates[0].eventDate)}</span>
                  </p>
                )}
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs mt-auto">
                  <span className="text-[#6B7280]">{ex._count?.cutoffs ?? 0} sample cutoff rows</span>
                  <span className="font-bold text-[#2563EB] inline-flex items-center gap-1">
                    Open Guide <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <EmptyState icon={<ClipboardList className="w-6 h-6" />} title="No examinations found" description="Try clearing the search or stream filter." />
        )}
      </div>
    </div>
  );
};
