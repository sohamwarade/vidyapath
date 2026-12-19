import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  MapPin,
  Star,
  Award,
  Globe,
  Mail,
  Phone,
  Bookmark,
  GitCompareArrows,
  MessageSquare,
  CheckCircle2,
  Building2,
  Home,
  Users,
  Briefcase,
  ArrowLeft,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { CollegeDetail, CollegeSummary } from '../types';
import { Badge, DataDisclaimerBanner, DataStatusBadge, EmptyState } from '../components/ui';
import { FALLBACK_CAMPUS_IMAGE, formatDate, formatFeeRange, formatINR, formatLpa, safeExternalUrl } from '../lib/format';
import { EnquiryModal } from '../components/college/EnquiryModal';
import { CollegeCard } from '../components/college/CollegeCard';
import { useCompare } from '../context/CompareContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const SECTIONS = [
  { id: 'overview', label: 'Overview' },
  { id: 'courses', label: 'Courses & Fees' },
  { id: 'admissions', label: 'Admissions' },
  { id: 'eligibility', label: 'Eligibility' },
  { id: 'exams', label: 'Entrance Exams' },
  { id: 'cutoffs', label: 'Cutoffs' },
  { id: 'placements', label: 'Placements' },
  { id: 'infrastructure', label: 'Infrastructure' },
  { id: 'hostel', label: 'Hostel Facilities' },
  { id: 'campus', label: 'Campus Life' },
  { id: 'reviews', label: 'Student Reviews' },
  { id: 'faqs', label: 'FAQs' },
];

export const CollegeDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { user } = useAuth();
  const { showToast } = useToast();
  const { isInCompare, toggleCompare } = useCompare();
  const qc = useQueryClient();

  const [activeTab, setActiveTab] = useState('overview');
  const [enquiryOpen, setEnquiryOpen] = useState(false);
  const [activePhoto, setActivePhoto] = useState<string | null>(null);
  const [reviewForm, setReviewForm] = useState({ rating: 5, title: '', comment: '', pros: '', cons: '', courseTaken: '' });
  const [submittingReview, setSubmittingReview] = useState(false);

  const { data, isLoading, error } = useQuery({
    queryKey: ['college', slug],
    queryFn: () => apiFetch<{ college: CollegeDetail; similarColleges: CollegeSummary[] }>(`/colleges/${slug}`),
    enabled: Boolean(slug),
  });

  if (isLoading) {
    return (
      <div className="container-page py-16">
        <div className="h-64 rounded-2xl bg-slate-200 animate-pulse mb-6" />
        <div className="h-8 w-1/2 bg-slate-200 animate-pulse rounded mb-3" />
        <div className="h-40 bg-slate-200 animate-pulse rounded-xl" />
      </div>
    );
  }

  if (error || !data?.college) {
    return (
      <div className="container-page py-16">
        <EmptyState
          title="College not found"
          description="This college record may have been moved or unpublished."
          action={<Link to="/colleges" className="btn-primary">Back to Colleges</Link>}
        />
      </div>
    );
  }

  const c = data.college;
  const website = safeExternalUrl(c.websiteUrl);
  const mainPhoto = activePhoto || c.images[0]?.url || c.heroImageUrl || FALLBACK_CAMPUS_IMAGE;
  const inCompare = isInCompare(c.id);

  const handleSave = async () => {
    if (!user) {
      showToast('Please sign in to save this college.', 'info');
      return;
    }
    try {
      const res = await apiFetch<{ saved: boolean; message: string }>(`/student/favourites/${c.id}`, {
        method: 'POST',
      });
      showToast(res.message, 'success');
      qc.invalidateQueries({ queryKey: ['college', slug] });
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      showToast('Please sign in to submit a student review.', 'info');
      return;
    }
    setSubmittingReview(true);
    try {
      await apiFetch(`/colleges/${c.id}/reviews`, {
        method: 'POST',
        body: JSON.stringify(reviewForm),
      });
      showToast('Thank you! Your review has been posted.', 'success');
      setReviewForm({ rating: 5, title: '', comment: '', pros: '', cons: '', courseTaken: '' });
      qc.invalidateQueries({ queryKey: ['college', slug] });
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  const uniqueExams = Array.from(
    new Set([
      ...(c.cutoffs.map((x) => x.examination?.name).filter(Boolean) as string[]),
      ...(c.courses?.map((x) => x.acceptedExamText).filter(Boolean) as string[]),
    ])
  );

  return (
    <div className="bg-[#F9FAFB] pb-20">
      {/* Header Banner */}
      <section className="bg-[#0D2B5A] text-white">
        <div className="container-page py-8">
          <Link to="/colleges" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#BFDBFE] hover:text-white mb-4">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Colleges Directory
          </Link>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-8">
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <Badge variant="amber">{c.stream}</Badge>
                {c.ownership && (
                  <span className="rounded-full bg-white/15 px-3 py-0.5 text-xs font-semibold text-white">
                    {c.ownership === 'GOVERNMENT' ? 'Government' : c.ownership === 'PRIVATE' ? 'Private' : 'Public-Private'}
                  </span>
                )}
                {c.establishedYear && (
                  <span className="text-xs text-[#BFDBFE]">Est. {c.establishedYear}</span>
                )}
                <DataStatusBadge status={c.dataStatus} year={c.dataYear} source={c.dataSource} />
              </div>

              <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-white leading-tight">
                {c.name}
              </h1>
              {c.tagline && <p className="mt-2 text-sm sm:text-base text-[#DBEAFE]">{c.tagline}</p>}

              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[#BFDBFE]">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-[#FFC107]" /> {c.city}, {c.state}
                </span>
                {c.accreditation && (
                  <span className="inline-flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-[#FFC107]" /> {c.accreditation}
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5 text-white font-bold">
                  <Star className="w-4 h-4 text-[#FFC107] fill-[#FFC107]" /> {c.rating.toFixed(1)} ({c.reviews.length} reviews)
                </span>
              </div>

              {/* Action buttons */}
              <div className="mt-6 flex flex-wrap gap-3">
                <button onClick={() => setEnquiryOpen(true)} className="btn-amber">
                  <MessageSquare className="w-4 h-4" /> Enquire Now
                </button>
                <button
                  onClick={handleSave}
                  className="inline-flex items-center gap-2 rounded-lg border border-white/30 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/20"
                >
                  <Bookmark className="w-4 h-4" fill={c.isSaved ? 'currentColor' : 'none'} />
                  {c.isSaved ? 'Saved' : 'Save College'}
                </button>
                <button
                  onClick={() =>
                    toggleCompare({ id: c.id, slug: c.slug, name: c.name, shortName: c.shortName })
                  }
                  className="inline-flex items-center gap-2 rounded-lg border border-white/30 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/20"
                >
                  <GitCompareArrows className="w-4 h-4" />
                  {inCompare ? 'Added to Compare' : 'Compare'}
                </button>
                {website && (
                  <a
                    href={website}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-lg border border-white/30 px-4 py-2.5 text-sm font-semibold text-[#FDE047] hover:bg-white/10"
                  >
                    <Globe className="w-4 h-4" /> Official Website
                  </a>
                )}
              </div>
            </div>

            {/* Key Quick Metrics */}
            <div className="lg:col-span-4 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-white/10 border border-white/15 p-4">
                <p className="text-[11px] uppercase tracking-wider text-[#BFDBFE]">Annual Fees</p>
                <p className="font-display text-base font-bold text-white mt-1">
                  {formatFeeRange(c.minAnnualFee, c.maxAnnualFee)}
                </p>
              </div>
              <div className="rounded-xl bg-white/10 border border-white/15 p-4">
                <p className="text-[11px] uppercase tracking-wider text-[#BFDBFE]">Avg. Package</p>
                <p className="font-display text-base font-bold text-[#FDE047] mt-1">
                  {c.avgPackageLpa ? formatLpa(c.avgPackageLpa) : 'Refer Report'}
                </p>
              </div>
              <div className="rounded-xl bg-white/10 border border-white/15 p-4">
                <p className="text-[11px] uppercase tracking-wider text-[#BFDBFE]">Highest Package</p>
                <p className="font-display text-base font-bold text-white mt-1">
                  {c.highestPackageLpa ? formatLpa(c.highestPackageLpa) : 'N/A'}
                </p>
              </div>
              <div className="rounded-xl bg-white/10 border border-white/15 p-4">
                <p className="text-[11px] uppercase tracking-wider text-[#BFDBFE]">Courses Listed</p>
                <p className="font-display text-base font-bold text-white mt-1">{c.courses?.length ?? 0}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Sticky 12-section tabs */}
        <div className="bg-white border-t border-b border-slate-200 sticky top-16 z-30 shadow-sm">
          <div className="container-page flex items-center gap-1 overflow-x-auto py-2">
            {SECTIONS.map((s) => (
              <button
                key={s.id}
                onClick={() => setActiveTab(s.id)}
                className={`whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                  activeTab === s.id
                    ? 'bg-[#2563EB] text-white'
                    : 'text-[#4B5563] hover:bg-[#EFF6FF] hover:text-[#1D4ED8]'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="container-page mt-6 space-y-6">
        <DataDisclaimerBanner source={c.dataSource} year={c.dataYear} status={c.dataStatus} />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Main Content Area */}
          <div className="lg:col-span-8 space-y-6">
            {/* Gallery on Overview */}
            {activeTab === 'overview' && (
              <>
                <div className="card-surface overflow-hidden">
                  <div className="h-64 sm:h-80 bg-[#0D2B5A]">
                    <img
                      src={mainPhoto}
                      alt={c.name}
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = FALLBACK_CAMPUS_IMAGE;
                      }}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  {c.images.length > 1 && (
                    <div className="p-3 flex gap-2 overflow-x-auto bg-[#F1F5F9]">
                      {c.images.map((img) => (
                        <button
                          key={img.id}
                          onClick={() => setActivePhoto(img.url)}
                          className={`h-16 w-24 rounded-lg overflow-hidden border-2 shrink-0 ${
                            mainPhoto === img.url ? 'border-[#2563EB]' : 'border-transparent'
                          }`}
                        >
                          <img src={img.url} alt={img.caption || c.name} className="h-full w-full object-cover" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="card-surface p-6">
                  <h2 className="font-display text-xl font-bold text-[#111827] mb-3">1. Institute Overview</h2>
                  <p className="text-sm text-[#374151] leading-relaxed whitespace-pre-line">{c.overview}</p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 pt-5 border-t border-slate-100">
                    <div className="rounded-lg bg-[#EFF6FF] p-3">
                      <p className="text-[11px] text-[#6B7280]">Campus Area</p>
                      <p className="font-bold text-sm text-[#0D2B5A]">{c.campusAreaAcres ? `${c.campusAreaAcres} Acres` : 'N/A'}</p>
                    </div>
                    <div className="rounded-lg bg-[#EFF6FF] p-3">
                      <p className="text-[11px] text-[#6B7280]">Student Strength</p>
                      <p className="font-bold text-sm text-[#0D2B5A]">{c.studentStrength ? c.studentStrength.toLocaleString('en-IN') : 'N/A'}</p>
                    </div>
                    <div className="rounded-lg bg-[#EFF6FF] p-3">
                      <p className="text-[11px] text-[#6B7280]">Approved By</p>
                      <p className="font-bold text-sm text-[#0D2B5A]">{c.approvedBy || 'UGC / AICTE'}</p>
                    </div>
                    <div className="rounded-lg bg-[#EFF6FF] p-3">
                      <p className="text-[11px] text-[#6B7280]">Type</p>
                      <p className="font-bold text-sm text-[#0D2B5A]">{c.collegeType}</p>
                    </div>
                  </div>
                </div>
              </>
            )}

            {activeTab === 'courses' && (
              <div className="card-surface p-6">
                <h2 className="font-display text-xl font-bold text-[#111827] mb-4">2. Courses & Fees</h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-[#F1F5F9] text-[#374151] text-xs uppercase">
                      <tr>
                        <th className="px-4 py-3 rounded-l-lg">Course</th>
                        <th className="px-4 py-3">Duration</th>
                        <th className="px-4 py-3">Annual Fee</th>
                        <th className="px-4 py-3">Intake</th>
                        <th className="px-4 py-3 rounded-r-lg">Accepted Exam</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(c.courses || []).map((cc) => (
                        <tr key={cc.id} className="hover:bg-[#F9FAFB]">
                          <td className="px-4 py-3 font-semibold text-[#111827]">
                            <Link to={`/courses/${cc.course.slug}`} className="hover:text-[#2563EB]">
                              {cc.course.name}
                            </Link>
                          </td>
                          <td className="px-4 py-3 text-[#4B5563]">{cc.course.duration || 'Varies'}</td>
                          <td className="px-4 py-3 font-semibold text-[#0D2B5A]">{formatINR(cc.annualFee)}</td>
                          <td className="px-4 py-3 text-[#4B5563]">{cc.seats ?? 'TBA'}</td>
                          <td className="px-4 py-3 text-[#4B5563]">{cc.acceptedExamText || 'Check Brochure'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === 'admissions' && (
              <div className="card-surface p-6 space-y-4">
                <h2 className="font-display text-xl font-bold text-[#111827]">3. Admissions Process</h2>
                <p className="text-sm text-[#374151] leading-relaxed">
                  {c.admissionSummary || 'Refer official institute admission brochure for current cycle selection criteria.'}
                </p>
                {c.admissions.length > 0 && (
                  <div className="space-y-3 pt-2">
                    <h3 className="text-sm font-bold text-[#0D2B5A]">Linked Admission Notices</h3>
                    {c.admissions.map((a) => (
                      <Link
                        key={a.id}
                        to={`/admissions/${a.slug}`}
                        className="block rounded-xl border border-slate-200 p-4 hover:border-[#2563EB] transition"
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <Badge variant={a.status === 'OPEN' ? 'green' : 'amber'}>{a.status}</Badge>
                          <span className="text-xs text-[#6B7280]">Deadline: {formatDate(a.closeDate)}</span>
                        </div>
                        <p className="font-semibold text-sm text-[#111827]">{a.title}</p>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'eligibility' && (
              <div className="card-surface p-6">
                <h2 className="font-display text-xl font-bold text-[#111827] mb-3">4. Eligibility Criteria</h2>
                <p className="text-sm text-[#374151] leading-relaxed">
                  {c.eligibilitySummary || 'Eligibility requirements vary by degree programme and category. Confirm exact criteria on the official website.'}
                </p>
              </div>
            )}

            {activeTab === 'exams' && (
              <div className="card-surface p-6">
                <h2 className="font-display text-xl font-bold text-[#111827] mb-4">5. Accepted Entrance Examinations</h2>
                {uniqueExams.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {uniqueExams.map((ex) => (
                      <Link
                        key={ex}
                        to={`/exams`}
                        className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] px-4 py-2.5 text-sm font-semibold text-[#1D4ED8] hover:bg-[#DBEAFE]"
                      >
                        {ex}
                      </Link>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-[#6B7280]">Refer official admissions notice for accepted entrance tests.</p>
                )}
              </div>
            )}

            {activeTab === 'cutoffs' && (
              <div className="card-surface p-6">
                <h2 className="font-display text-xl font-bold text-[#111827] mb-4">6. Cutoffs (Illustrative Sample Data)</h2>
                {c.cutoffs.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="bg-[#F1F5F9] text-[#374151] text-xs uppercase">
                        <tr>
                          <th className="px-3 py-2.5">Exam</th>
                          <th className="px-3 py-2.5">Course / Branch</th>
                          <th className="px-3 py-2.5">Year / Round</th>
                          <th className="px-3 py-2.5">Category</th>
                          <th className="px-3 py-2.5">Quota</th>
                          <th className="px-3 py-2.5">Closing</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {c.cutoffs.map((co) => (
                          <tr key={co.id}>
                            <td className="px-3 py-2.5 font-semibold">{co.examination?.shortName || co.examination?.name}</td>
                            <td className="px-3 py-2.5">{co.specialization || co.course?.shortName || 'General'}</td>
                            <td className="px-3 py-2.5 text-[#4B5563]">{co.year} · {co.round}</td>
                            <td className="px-3 py-2.5"><Badge variant="blue">{co.category}</Badge></td>
                            <td className="px-3 py-2.5 text-[#4B5563]">{co.quota}</td>
                            <td className="px-3 py-2.5 font-bold text-[#0D2B5A]">
                              {co.closingValue} {co.metricType === 'PERCENTILE' ? '%ile' : co.metricType === 'RANK' ? 'Rank' : 'Score'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-sm text-[#6B7280]">No cutoff entries recorded yet for this institute.</p>
                )}
              </div>
            )}

            {activeTab === 'placements' && (
              <div className="card-surface p-6 space-y-5">
                <h2 className="font-display text-xl font-bold text-[#111827] flex items-center gap-2">
                  <Briefcase className="w-5 h-5 text-[#2563EB]" /> 7. Placements & Recruiters
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="rounded-xl bg-[#EFF6FF] p-4 border border-[#DBEAFE]">
                    <p className="text-xs text-[#6B7280]">Average Package (Sample)</p>
                    <p className="font-display text-2xl font-extrabold text-[#0D2B5A] mt-1">{formatLpa(c.avgPackageLpa)}</p>
                  </div>
                  <div className="rounded-xl bg-green-50 p-4 border border-green-200">
                    <p className="text-xs text-[#6B7280]">Highest Package (Sample)</p>
                    <p className="font-display text-2xl font-extrabold text-[#15803D] mt-1">{formatLpa(c.highestPackageLpa)}</p>
                  </div>
                  <div className="rounded-xl bg-[#FEF8EB] p-4 border border-[#FACC15]">
                    <p className="text-xs text-[#6B7280]">Placement Rate (Sample)</p>
                    <p className="font-display text-2xl font-extrabold text-[#0D2B5A] mt-1">
                      {c.placementRate ? `${c.placementRate}%` : 'N/A'}
                    </p>
                  </div>
                </div>
                {c.placementSummary && <p className="text-sm text-[#374151] leading-relaxed">{c.placementSummary}</p>}
                {c.topRecruiters.length > 0 && (
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#6B7280] mb-2.5">Notable Recruiters</h3>
                    <div className="flex flex-wrap gap-2">
                      {c.topRecruiters.map((r) => (
                        <span key={r} className="rounded-lg border border-slate-200 bg-[#F9FAFB] px-3 py-1.5 text-xs font-semibold text-[#111827]">
                          {r}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'infrastructure' && (
              <div className="card-surface p-6 space-y-4">
                <h2 className="font-display text-xl font-bold text-[#111827] flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-[#2563EB]" /> 8. Infrastructure & Facilities
                </h2>
                <p className="text-sm text-[#374151] leading-relaxed">{c.infrastructureNote}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {c.facilities.map((f) => (
                    <div key={f.id} className="rounded-xl border border-slate-200 p-4 flex items-start gap-3">
                      <CheckCircle2 className="w-5 h-5 text-[#15803D] shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold text-sm text-[#111827]">{f.name}</p>
                        {f.description && <p className="text-xs text-[#6B7280] mt-0.5">{f.description}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'hostel' && (
              <div className="card-surface p-6">
                <h2 className="font-display text-xl font-bold text-[#111827] flex items-center gap-2 mb-3">
                  <Home className="w-5 h-5 text-[#2563EB]" /> 9. Hostel Facilities
                </h2>
                <p className="text-sm text-[#374151] leading-relaxed">
                  {c.hostelNote || 'Contact the institute hostel office directly for current room availability and mess charges.'}
                </p>
              </div>
            )}

            {activeTab === 'campus' && (
              <div className="card-surface p-6">
                <h2 className="font-display text-xl font-bold text-[#111827] flex items-center gap-2 mb-3">
                  <Users className="w-5 h-5 text-[#2563EB]" /> 10. Campus Life
                </h2>
                <p className="text-sm text-[#374151] leading-relaxed">
                  {c.campusLifeNote || 'Active student clubs, sports leagues, cultural festivals, and technical societies.'}
                </p>
              </div>
            )}

            {activeTab === 'reviews' && (
              <div className="space-y-6">
                <div className="card-surface p-6">
                  <h2 className="font-display text-xl font-bold text-[#111827] mb-4">11. Student Reviews</h2>
                  <div className="space-y-4">
                    {c.reviews.length > 0 ? (
                      c.reviews.map((r) => (
                        <div key={r.id} className="rounded-xl border border-slate-200 p-4 bg-[#F9FAFB]">
                          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                            <div className="flex items-center gap-2">
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#FFC107] px-2 py-0.5 text-xs font-bold text-[#0D2B5A]">
                                {r.rating} <Star className="w-3 h-3 fill-current" />
                              </span>
                              <p className="font-bold text-sm text-[#111827]">{r.title}</p>
                            </div>
                            {r.isSample && <Badge variant="amber">Sample Review</Badge>}
                          </div>
                          <p className="text-sm text-[#374151]">{r.comment}</p>
                          {(r.pros || r.cons) && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3 text-xs">
                              {r.pros && <div className="text-[#15803D]"><strong>Pros:</strong> {r.pros}</div>}
                              {r.cons && <div className="text-[#B91C1C]"><strong>Cons:</strong> {r.cons}</div>}
                            </div>
                          )}
                          <p className="mt-2 text-xs text-[#6B7280]">
                            By {r.user.fullName}{r.courseTaken ? ` · ${r.courseTaken}` : ''} · {formatDate(r.createdAt)}
                          </p>
                        </div>
                      ))
                    ) : (
                      <p className="text-sm text-[#6B7280]">No reviews yet. Be the first to share your experience!</p>
                    )}
                  </div>
                </div>

                <div className="card-surface p-6">
                  <h3 className="font-display text-lg font-bold text-[#111827] mb-4">Write a Review</h3>
                  <form onSubmit={handleReviewSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="label-field">Rating</label>
                        <select
                          className="input-field"
                          value={reviewForm.rating}
                          onChange={(e) => setReviewForm({ ...reviewForm, rating: Number(e.target.value) })}
                        >
                          {[5, 4, 3, 2, 1].map((n) => (
                            <option key={n} value={n}>{n} Star{n > 1 ? 's' : ''}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="label-field">Course Taken</label>
                        <input
                          className="input-field"
                          placeholder="e.g., B.Tech CSE"
                          value={reviewForm.courseTaken}
                          onChange={(e) => setReviewForm({ ...reviewForm, courseTaken: e.target.value })}
                        />
                      </div>
                    </div>
                    <div>
                      <label className="label-field">Review Headline *</label>
                      <input
                        required
                        className="input-field"
                        placeholder="Summarise your experience"
                        value={reviewForm.title}
                        onChange={(e) => setReviewForm({ ...reviewForm, title: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="label-field">Detailed Review (min 20 chars) *</label>
                      <textarea
                        required
                        rows={3}
                        className="input-field"
                        placeholder="Share honest feedback about academics, faculty, campus, and placements..."
                        value={reviewForm.comment}
                        onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <input
                        className="input-field"
                        placeholder="Pros (optional)"
                        value={reviewForm.pros}
                        onChange={(e) => setReviewForm({ ...reviewForm, pros: e.target.value })}
                      />
                      <input
                        className="input-field"
                        placeholder="Cons (optional)"
                        value={reviewForm.cons}
                        onChange={(e) => setReviewForm({ ...reviewForm, cons: e.target.value })}
                      />
                    </div>
                    <button type="submit" disabled={submittingReview} className="btn-primary">
                      {submittingReview ? 'Posting...' : user ? 'Submit Review' : 'Sign in to Submit Review'}
                    </button>
                  </form>
                </div>
              </div>
            )}

            {activeTab === 'faqs' && (
              <div className="card-surface p-6 space-y-4">
                <h2 className="font-display text-xl font-bold text-[#111827]">12. Frequently Asked Questions</h2>
                {c.faqs.length > 0 ? (
                  c.faqs.map((faq) => (
                    <div key={faq.id} className="rounded-xl border border-slate-200 p-4">
                      <p className="font-bold text-sm text-[#111827]">{faq.question}</p>
                      <p className="text-sm text-[#4B5563] mt-1">{faq.answer}</p>
                    </div>
                  ))
                ) : (
                  <div className="space-y-3 text-sm text-[#4B5563]">
                    <div className="rounded-xl border border-slate-200 p-4">
                      <p className="font-bold text-[#111827]">How do I verify exact admission dates and fees?</p>
                      <p className="mt-1">Always consult the official website linked in the contact card for the latest prospectus and counselling notice.</p>
                    </div>
                    <div className="rounded-xl border border-slate-200 p-4">
                      <p className="font-bold text-[#111827]">Can I submit an admission enquiry here?</p>
                      <p className="mt-1">Yes, click "Enquire Now" to send a question and track responses from your student dashboard.</p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Contact & CTA Sidebar */}
          <aside className="lg:col-span-4 space-y-5">
            <div className="card-surface p-5 space-y-4">
              <h3 className="font-display font-bold text-base text-[#0D2B5A]">Contact & Location</h3>
              <ul className="space-y-3 text-sm text-[#374151]">
                <li className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
                  <span>{c.address || `${c.city}, ${c.state}`}</span>
                </li>
                {c.phone && (
                  <li className="flex items-center gap-2.5">
                    <Phone className="w-4 h-4 text-[#2563EB] shrink-0" />
                    <span>{c.phone}</span>
                  </li>
                )}
                {c.email && (
                  <li className="flex items-center gap-2.5">
                    <Mail className="w-4 h-4 text-[#2563EB] shrink-0" />
                    <span>{c.email}</span>
                  </li>
                )}
                {website && (
                  <li className="flex items-center gap-2.5">
                    <Globe className="w-4 h-4 text-[#2563EB] shrink-0" />
                    <a href={website} target="_blank" rel="noreferrer" className="text-[#2563EB] hover:underline truncate">
                      {c.websiteUrl}
                    </a>
                  </li>
                )}
              </ul>
              <button onClick={() => setEnquiryOpen(true)} className="btn-primary w-full">
                Enquire Now
              </button>
            </div>

            <div className="card-surface p-5 bg-[#FEF8EB] border-[#FACC15]/70">
              <h3 className="font-display font-bold text-sm text-[#0D2B5A]">Compare This College</h3>
              <p className="text-xs text-[#4B5563] mt-1">
                Line up {c.shortName || c.name} side-by-side against up to three other colleges.
              </p>
              <button
                onClick={() => toggleCompare({ id: c.id, slug: c.slug, name: c.name, shortName: c.shortName })}
                className="btn-navy w-full mt-3 text-xs"
              >
                <GitCompareArrows className="w-4 h-4" />
                {inCompare ? 'Added to Compare Bar' : 'Add to Compare'}
              </button>
            </div>
          </aside>
        </div>

        {/* Similar Colleges */}
        {data.similarColleges.length > 0 && (
          <section className="pt-8 border-t border-slate-200">
            <h2 className="font-display text-xl font-bold text-[#111827] mb-5">Similar Colleges in {c.stream}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {data.similarColleges.map((sc) => (
                <CollegeCard key={sc.id} college={sc} compact />
              ))}
            </div>
          </section>
        )}
      </div>

      <EnquiryModal
        open={enquiryOpen}
        onClose={() => setEnquiryOpen(false)}
        collegeId={c.id}
        collegeName={c.name}
        courses={(c.courses || []).map((cc) => ({ id: cc.course.id, name: cc.course.name }))}
      />
    </div>
  );
};
