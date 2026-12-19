import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Calendar, ExternalLink, Sparkles } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { CollegeSummary, Examination } from '../types';
import { Badge, DataDisclaimerBanner, EmptyState } from '../components/ui';
import { formatDate, safeExternalUrl } from '../lib/format';

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'eligibility', label: 'Eligibility' },
  { id: 'pattern', label: 'Exam Pattern' },
  { id: 'syllabus', label: 'Syllabus' },
  { id: 'dates', label: 'Important Dates' },
  { id: 'application', label: 'Application Process' },
  { id: 'results', label: 'Results' },
  { id: 'cutoffs', label: 'Cutoffs' },
  { id: 'prep', label: 'Preparation' },
  { id: 'colleges', label: 'Related Colleges' },
];

export const ExamDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const [tab, setTab] = useState('overview');

  const { data, isLoading } = useQuery({
    queryKey: ['exam', slug],
    queryFn: () => apiFetch<{ exam: Examination; relatedColleges: CollegeSummary[] }>(`/exams/${slug}`),
    enabled: Boolean(slug),
  });

  if (isLoading) return <div className="container-page py-16"><div className="h-64 card-surface animate-pulse" /></div>;
  if (!data?.exam) {
    return (
      <div className="container-page py-16">
        <EmptyState title="Exam not found" description="Check the exams directory for available guides." action={<Link to="/exams" className="btn-primary">All Exams</Link>} />
      </div>
    );
  }

  const ex = data.exam;
  const officialUrl = safeExternalUrl(ex.officialWebsite);

  return (
    <div className="bg-[#F9FAFB] pb-20">
      <section className="bg-[#0D2B5A] text-white">
        <div className="container-page py-9">
          <Link to="/exams" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#BFDBFE] hover:text-white mb-4">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Entrance Exams
          </Link>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap gap-2 mb-2.5">
                <Badge variant="amber">{ex.stream}</Badge>
                <span className="rounded-full bg-white/15 px-3 py-0.5 text-xs font-semibold">{ex.level} Level</span>
                {ex.frequency && <span className="text-xs text-[#BFDBFE] self-center">{ex.frequency}</span>}
              </div>
              <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-white">{ex.name}</h1>
              <p className="mt-1.5 text-sm text-[#DBEAFE]">Conducted by {ex.conductingBody}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link to={`/predictor?exam=${ex.slug}`} className="btn-amber">
                <Sparkles className="w-4 h-4" /> Open Predictor
              </Link>
              {officialUrl && (
                <a href={officialUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-lg border border-white/30 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/10">
                  Official Portal <ExternalLink className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="bg-white border-t border-b border-slate-200 sticky top-16 z-30">
          <div className="container-page flex items-center gap-1 overflow-x-auto py-2">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                  tab === t.id ? 'bg-[#2563EB] text-white' : 'text-[#4B5563] hover:bg-[#EFF6FF] hover:text-[#1D4ED8]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="container-page mt-6 space-y-6">
        <DataDisclaimerBanner source={ex.dataSource} year={ex.dataYear} status={ex.dataStatus} />

        <div className="card-surface p-6">
          {tab === 'overview' && (
            <div className="space-y-4">
              <h2 className="font-display text-xl font-bold text-[#111827]">Examination Overview</h2>
              <p className="text-sm text-[#374151] leading-relaxed">{ex.overview}</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3">
                <div className="rounded-xl bg-[#EFF6FF] p-4">
                  <p className="text-xs text-[#6B7280]">Exam Mode</p>
                  <p className="font-bold text-sm text-[#0D2B5A] mt-0.5">{ex.mode || 'Refer Brochure'}</p>
                </div>
                <div className="rounded-xl bg-[#EFF6FF] p-4">
                  <p className="text-xs text-[#6B7280]">Frequency</p>
                  <p className="font-bold text-sm text-[#0D2B5A] mt-0.5">{ex.frequency || 'Annual'}</p>
                </div>
                <div className="rounded-xl bg-[#EFF6FF] p-4">
                  <p className="text-xs text-[#6B7280]">Application Fee</p>
                  <p className="font-bold text-sm text-[#0D2B5A] mt-0.5">{ex.applicationFee || 'Refer Official Notification'}</p>
                </div>
              </div>
            </div>
          )}

          {tab === 'eligibility' && (
            <>
              <h2 className="font-display text-xl font-bold text-[#111827] mb-3">Eligibility Criteria</h2>
              <p className="text-sm text-[#374151] leading-relaxed">{ex.eligibility}</p>
            </>
          )}
          {tab === 'pattern' && (
            <>
              <h2 className="font-display text-xl font-bold text-[#111827] mb-3">Exam Pattern</h2>
              <p className="text-sm text-[#374151] leading-relaxed">{ex.examPattern || 'Verify official brochure for current exam pattern.'}</p>
            </>
          )}
          {tab === 'syllabus' && (
            <>
              <h2 className="font-display text-xl font-bold text-[#111827] mb-3">Syllabus Highlights</h2>
              <p className="text-sm text-[#374151] leading-relaxed whitespace-pre-line">{ex.syllabus || 'Download official syllabus PDF from the conducting body website.'}</p>
            </>
          )}
          {tab === 'dates' && (
            <>
              <h2 className="font-display text-xl font-bold text-[#111827] mb-4">Important Dates (Indicative)</h2>
              <div className="space-y-3">
                {(ex.dates || []).map((d) => (
                  <div key={d.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-4">
                    <div className="flex items-center gap-3">
                      <Calendar className="w-5 h-5 text-[#2563EB]" />
                      <div>
                        <p className="font-semibold text-sm text-[#111827]">{d.eventName}</p>
                        {d.description && <p className="text-xs text-[#6B7280]">{d.description}</p>}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-[#0D2B5A]">{d.dateLabel || formatDate(d.eventDate)}</span>
                      <Badge variant={d.status === 'COMPLETED' ? 'gray' : d.status === 'UPCOMING' ? 'green' : 'amber'}>
                        {d.status}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
          {tab === 'application' && (
            <>
              <h2 className="font-display text-xl font-bold text-[#111827] mb-3">Application Process</h2>
              <p className="text-sm text-[#374151] leading-relaxed">{ex.applicationProcess || 'Complete online registration on the official conducting body portal.'}</p>
            </>
          )}
          {tab === 'results' && (
            <>
              <h2 className="font-display text-xl font-bold text-[#111827] mb-3">Results & Scorecards</h2>
              <p className="text-sm text-[#374151] leading-relaxed">{ex.resultsInfo || 'Results are declared on the official portal.'}</p>
            </>
          )}
          {tab === 'cutoffs' && (
            <>
              <h2 className="font-display text-xl font-bold text-[#111827] mb-3">Stored Cutoff Records (Sample Data)</h2>
              {ex.cutoffsInfo && <p className="text-sm text-[#4B5563] mb-4">{ex.cutoffsInfo}</p>}
              {ex.cutoffs && ex.cutoffs.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-[#F1F5F9] text-xs uppercase text-[#374151]">
                      <tr>
                        <th className="px-3 py-2.5">College</th>
                        <th className="px-3 py-2.5">Branch / Course</th>
                        <th className="px-3 py-2.5">Year / Round</th>
                        <th className="px-3 py-2.5">Category</th>
                        <th className="px-3 py-2.5">Quota</th>
                        <th className="px-3 py-2.5">Closing</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {ex.cutoffs.map((c) => (
                        <tr key={c.id}>
                          <td className="px-3 py-2.5 font-semibold">
                            <Link to={`/colleges/${c.college?.slug}`} className="hover:text-[#2563EB]">
                              {c.college?.shortName || c.college?.name}
                            </Link>
                          </td>
                          <td className="px-3 py-2.5">{c.specialization || c.course?.shortName || 'General'}</td>
                          <td className="px-3 py-2.5 text-[#4B5563]">{c.year} · {c.round}</td>
                          <td className="px-3 py-2.5"><Badge variant="blue">{c.category}</Badge></td>
                          <td className="px-3 py-2.5 text-[#4B5563]">{c.quota}</td>
                          <td className="px-3 py-2.5 font-bold text-[#0D2B5A]">
                            {c.closingValue} {c.metricType === 'PERCENTILE' ? '%ile' : c.metricType === 'RANK' ? 'Rank' : 'Score'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-sm text-[#6B7280]">No cutoff rows added yet.</p>
              )}
            </>
          )}
          {tab === 'prep' && (
            <>
              <h2 className="font-display text-xl font-bold text-[#111827] mb-3">Preparation Strategy & Resources</h2>
              <p className="text-sm text-[#374151] leading-relaxed">{ex.preparationTips || 'Build fundamentals from standard textbooks and take timed mock tests.'}</p>
            </>
          )}
          {tab === 'colleges' && (
            <>
              <h2 className="font-display text-xl font-bold text-[#111827] mb-4">Related Colleges Accepting {ex.shortName || ex.name}</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {data.relatedColleges.map((c) => (
                  <Link key={c.id} to={`/colleges/${c.slug}`} className="rounded-xl border border-slate-200 p-4 hover:border-[#2563EB] transition">
                    <p className="font-bold text-sm text-[#111827]">{c.name}</p>
                    <p className="text-xs text-[#6B7280] mt-1">{c.city}, {c.state}</p>
                  </Link>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
