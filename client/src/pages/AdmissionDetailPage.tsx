import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Calendar, CheckCircle2, ExternalLink } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { AdmissionNotification } from '../types';
import { Badge, DataDisclaimerBanner, EmptyState } from '../components/ui';
import { formatDate, safeExternalUrl } from '../lib/format';

export const AdmissionDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { data, isLoading } = useQuery({
    queryKey: ['admission', slug],
    queryFn: () => apiFetch<{ admission: AdmissionNotification }>(`/admissions/${slug}`),
    enabled: Boolean(slug),
  });

  if (isLoading) return <div className="container-page py-16"><div className="h-64 card-surface animate-pulse" /></div>;
  if (!data?.admission) {
    return (
      <div className="container-page py-16">
        <EmptyState title="Admission notice not found" description="Return to all admission notifications." action={<Link to="/admissions" className="btn-primary">All Admissions</Link>} />
      </div>
    );
  }

  const a = data.admission;
  const ext = safeExternalUrl(a.officialUrl);

  return (
    <div className="bg-[#F9FAFB] pb-20">
      <section className="bg-[#0D2B5A] text-white py-10">
        <div className="container-page">
          <Link to="/admissions" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#BFDBFE] hover:text-white mb-4">
            <ArrowLeft className="w-3.5 h-3.5" /> All Admission Notices
          </Link>
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <Badge variant={a.status === 'OPEN' ? 'green' : 'amber'}>{a.status.replace('_', ' ')}</Badge>
            {a.isUrgent && <Badge variant="cream">Urgent Update</Badge>}
            {a.stream && <span className="text-xs text-[#BFDBFE]">{a.stream}</span>}
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white max-w-4xl">{a.title}</h1>
          <div className="mt-4 flex flex-wrap gap-5 text-sm text-[#DBEAFE]">
            <span className="inline-flex items-center gap-1.5"><Calendar className="w-4 h-4 text-[#FFC107]" /> Opens: {formatDate(a.openDate)}</span>
            <span className="inline-flex items-center gap-1.5"><Calendar className="w-4 h-4 text-[#FFC107]" /> Last Date: {formatDate(a.closeDate)}</span>
          </div>
        </div>
      </section>

      <div className="container-page mt-8 space-y-6">
        <DataDisclaimerBanner source={a.dataSource} year={a.dataYear} status={a.dataStatus} />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-5">
            <div className="card-surface p-6">
              <h2 className="font-display text-lg font-bold text-[#111827] mb-2">Overview</h2>
              <p className="text-sm text-[#374151] leading-relaxed">{a.summary}</p>
            </div>
            {a.eligibility && (
              <div className="card-surface p-6">
                <h2 className="font-display text-lg font-bold text-[#111827] mb-2">Eligibility Requirements</h2>
                <p className="text-sm text-[#374151] leading-relaxed">{a.eligibility}</p>
              </div>
            )}
            {a.applicationProcedure && (
              <div className="card-surface p-6">
                <h2 className="font-display text-lg font-bold text-[#111827] mb-2">Application Procedure</h2>
                <p className="text-sm text-[#374151] leading-relaxed">{a.applicationProcedure}</p>
              </div>
            )}
            {a.counsellingInfo && (
              <div className="card-surface p-6">
                <h2 className="font-display text-lg font-bold text-[#111827] mb-2">Counselling Information</h2>
                <p className="text-sm text-[#374151] leading-relaxed">{a.counsellingInfo}</p>
              </div>
            )}
          </div>
          <aside className="lg:col-span-4 space-y-5">
            {a.requiredDocuments.length > 0 && (
              <div className="card-surface p-5">
                <h3 className="font-display font-bold text-base text-[#0D2B5A] mb-3">Required Documents</h3>
                <ul className="space-y-2 text-sm text-[#374151]">
                  {a.requiredDocuments.map((doc) => (
                    <li key={doc} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
                      <span>{doc}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="card-surface p-5 space-y-3">
              <h3 className="font-display font-bold text-base text-[#0D2B5A]">Official Links</h3>
              {ext && (
                <a href={ext} target="_blank" rel="noreferrer" className="btn-amber w-full">
                  Open Official Portal <ExternalLink className="w-4 h-4" />
                </a>
              )}
              {a.college && (
                <Link to={`/colleges/${a.college.slug}`} className="btn-secondary w-full text-xs">
                  View {a.college.shortName || a.college.name}
                </Link>
              )}
              {a.examination && (
                <Link to={`/exams/${a.examination.slug}`} className="btn-secondary w-full text-xs">
                  View {a.examination.name} Guide
                </Link>
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
