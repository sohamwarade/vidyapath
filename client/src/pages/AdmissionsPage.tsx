import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Calendar, ExternalLink, ArrowRight, Megaphone } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { AdmissionNotification, Article } from '../types';
import { Badge, DataDisclaimerBanner, DataStatusBadge, EmptyState } from '../components/ui';
import { formatDate, safeExternalUrl } from '../lib/format';

export const AdmissionsPage: React.FC = () => {
  const [status, setStatus] = useState('');
  const [stream, setStream] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['admissions', status, stream],
    queryFn: () =>
      apiFetch<{ items: AdmissionNotification[]; guides: Article[] }>(
        `/admissions?status=${encodeURIComponent(status)}&stream=${encodeURIComponent(stream)}`
      ),
  });

  return (
    <div className="bg-[#F9FAFB] pb-20">
      <section className="bg-[#0D2B5A] text-white py-10">
        <div className="container-page">
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white">Admission Notifications & Deadlines</h1>
          <p className="mt-1.5 text-sm text-[#BFDBFE] max-w-2xl">
            Track opening dates, last dates, required documents, counselling steps, and official application links.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-xl bg-white px-4 py-2.5 text-sm text-[#111827]">
              <option value="">All Statuses</option>
              <option value="OPEN">Open</option>
              <option value="CLOSING_SOON">Closing Soon</option>
              <option value="UPCOMING">Upcoming</option>
              <option value="CLOSED">Closed</option>
            </select>
            <select value={stream} onChange={(e) => setStream(e.target.value)} className="rounded-xl bg-white px-4 py-2.5 text-sm text-[#111827]">
              <option value="">All Streams</option>
              {['Engineering', 'Management', 'Medical', 'Law', 'Commerce', 'Design'].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>
      </section>

      <div className="container-page mt-8 space-y-6">
        <DataDisclaimerBanner />

        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((n) => <div key={n} className="h-32 card-surface animate-pulse" />)}
          </div>
        ) : data && data.items.length > 0 ? (
          <div className="space-y-4">
            {data.items.map((a) => {
              const ext = safeExternalUrl(a.officialUrl);
              return (
                <div key={a.id} className="card-surface p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                  <div className="space-y-2 max-w-3xl">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={a.status === 'OPEN' ? 'green' : a.status === 'CLOSING_SOON' ? 'red' : 'amber'}>
                        {a.status.replace('_', ' ')}
                      </Badge>
                      {a.isUrgent && <Badge variant="navy">Urgent Update</Badge>}
                      {a.stream && <Badge variant="blue">{a.stream}</Badge>}
                      <DataStatusBadge status={a.dataStatus} year={a.dataYear} />
                    </div>
                    <Link to={`/admissions/${a.slug}`} className="font-display text-lg font-bold text-[#111827] hover:text-[#2563EB] block">
                      {a.title}
                    </Link>
                    <p className="text-sm text-[#4B5563]">{a.summary}</p>
                    <div className="flex flex-wrap gap-4 text-xs font-medium text-[#6B7280] pt-1">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-[#2563EB]" /> Opens: {formatDate(a.openDate)}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#0D2B5A]">
                        <Calendar className="w-3.5 h-3.5 text-[#EF4444]" /> Deadline: {formatDate(a.closeDate)}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-wrap lg:flex-col gap-2 shrink-0">
                    <Link to={`/admissions/${a.slug}`} className="btn-primary text-xs">
                      View Details <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                    {ext && (
                      <a href={ext} target="_blank" rel="noreferrer" className="btn-secondary text-xs">
                        Official Portal <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <EmptyState icon={<Megaphone className="w-6 h-6" />} title="No notices found" description="Try clearing the status or stream filter." />
        )}

        {data?.guides && data.guides.length > 0 && (
          <section className="pt-8 border-t border-slate-200">
            <h2 className="font-display text-xl font-bold text-[#111827] mb-4">Admission Guides</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {data.guides.map((g) => (
                <Link key={g.id} to={`/articles/${g.slug}`} className="card-surface p-4 hover:border-[#2563EB] transition">
                  <Badge variant="blue">Guide</Badge>
                  <h3 className="mt-2 font-display text-sm font-bold text-[#111827] line-clamp-2">{g.title}</h3>
                  <p className="mt-1 text-xs text-[#6B7280] line-clamp-2">{g.excerpt}</p>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
