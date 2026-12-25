import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Search,
  Cpu,
  Briefcase,
  Stethoscope,
  Scale,
  Palette,
  FlaskConical,
  TrendingUp,
  BookOpen,
  ArrowRight,
  Calendar,
  MapPin,
  ChevronDown,
  Sparkles,
  ExternalLink,
  CheckCircle2,
  Star,
  Clock,
  ShieldCheck,
  Building2,
  GraduationCap,
  ClipboardList,
  Compass,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import {
  AdmissionNotification,
  Article,
  Category,
  CollegeSummary,
  CourseSummary,
  Examination,
  Faq,
  Testimonial,
} from '../types';
import { CollegeCard } from '../components/college/CollegeCard';
import { Badge, DataStatusBadge, SkeletonCard } from '../components/ui';
import { FALLBACK_CAMPUS_IMAGE, formatDate, formatINR } from '../lib/format';
import { useToast } from '../context/ToastContext';

interface HomeData {
  stats: { collegeCount: number; courseCount: number; examCount: number; studentCount: number };
  categories: Category[];
  featuredColleges: CollegeSummary[];
  recentColleges: CollegeSummary[];
  popularExams: Examination[];
  admissions: AdmissionNotification[];
  popularCourses: CourseSummary[];
  articles: Article[];
  testimonials: Testimonial[];
  faqs: Faq[];
  locations: Array<{ city: string; state: string; count: number }>;
  topByStream: Record<string, CollegeSummary[]>;
}

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  Cpu,
  Briefcase,
  Stethoscope,
  Scale,
  Palette,
  FlaskConical,
  TrendingUp,
  BookOpen,
};

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const [activeStream, setActiveStream] = useState('Engineering');
  const [openFaq, setOpenFaq] = useState<string | null>(null);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subscribing, setSubscribing] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(searchQuery.trim()), 250);
    return () => clearTimeout(t);
  }, [searchQuery]);

  const { data, isLoading } = useQuery({
    queryKey: ['home'],
    queryFn: () => apiFetch<HomeData>('/public/home'),
  });

  const { data: suggestions } = useQuery({
    queryKey: ['search-suggest', debouncedQuery],
    queryFn: () =>
      apiFetch<{
        colleges: Array<{ id: string; name: string; slug: string; city: string; stream: string }>;
        courses: Array<{ id: string; name: string; slug: string; level: string }>;
        exams: Array<{ id: string; name: string; slug: string; stream: string }>;
        cities: Array<{ city: string; state: string }>;
      }>(`/public/search?q=${encodeURIComponent(debouncedQuery)}`),
    enabled: debouncedQuery.length >= 2,
  });

  const streamKeys = data ? Object.keys(data.topByStream) : [];
  const effectiveStream = streamKeys.includes(activeStream) ? activeStream : streamKeys[0] || '';

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setShowDropdown(false);
    navigate(searchQuery.trim() ? `/colleges?q=${encodeURIComponent(searchQuery.trim())}` : '/colleges');
  };

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setSubscribing(true);
    try {
      const res = await apiFetch<{ message: string }>('/public/newsletter', {
        method: 'POST',
        body: JSON.stringify({ email: newsletterEmail }),
      });
      showToast(res.message, 'success');
      setNewsletterEmail('');
    } catch (err) {
      showToast((err as Error).message || 'Could not subscribe', 'error');
    } finally {
      setSubscribing(false);
    }
  };

  const hasSuggestions =
    suggestions &&
    (suggestions.colleges.length > 0 ||
      suggestions.courses.length > 0 ||
      suggestions.exams.length > 0 ||
      suggestions.cities.length > 0);

  return (
    <div className="bg-[#F9FAFB]">
      {/* 1. HERO SECTION */}
      <section className="relative bg-hero-pattern border-b border-[#FDE047]/60">
        <div className="container-page pt-12 pb-20 lg:pt-16 lg:pb-24 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-7 relative z-20">
            <div className="inline-flex items-center gap-2 rounded-full bg-white border border-[#FACC15]/80 px-3.5 py-1.5 text-xs font-semibold text-[#0D2B5A] shadow-sm mb-6">
              <span className="flex h-2 w-2 rounded-full bg-[#2563EB]" />
              India’s Transparent Education & Admission Platform
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.4rem] font-extrabold text-[#0D2B5A] leading-[1.08] tracking-tight">
              Discover the right{' '}
              <span className="text-[#2563EB]">college & career</span>{' '}
              with confidence.
            </h1>

            <p className="mt-5 text-base sm:text-lg text-[#4B5563] max-w-2xl leading-relaxed">
              Compare accredited Indian institutes, degree courses, entrance exams, cutoffs, fees, and live
              admission deadlines — every record clearly labelled with its source and year.
            </p>

            {/* Live Search Bar */}
            <form onSubmit={handleSearchSubmit} className="mt-8 relative max-w-2xl">
              <div className="flex flex-col sm:flex-row gap-2 rounded-2xl bg-white p-2 border border-slate-200/90 shadow-[0_12px_32px_-8px_rgba(13,43,90,0.14)] focus-within:ring-2 focus-within:ring-[#93C5FD] focus-within:border-[#2563EB] transition">
                <div className="flex flex-1 items-center gap-3 px-3.5">
                  <Search className="w-5 h-5 text-[#2563EB] shrink-0" />
                  <input
                    type="text"
                    value={searchQuery}
                    onFocus={() => setShowDropdown(true)}
                    onBlur={() => setTimeout(() => setShowDropdown(false), 180)}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setShowDropdown(true);
                    }}
                    placeholder="Search college, course, city, or exam (e.g. IIT, MBA, Pune)..."
                    className="w-full py-2.5 text-sm font-medium text-[#111827] placeholder-[#6B7280] focus:outline-none bg-transparent"
                  />
                </div>
                <button type="submit" className="btn-primary px-7 py-3 rounded-xl shrink-0">
                  Search
                </button>
              </div>

              {showDropdown && debouncedQuery.length >= 2 && hasSuggestions && (
                <div className="absolute left-0 right-0 top-full mt-2 rounded-2xl bg-white border border-slate-200 shadow-2xl p-3 z-50 max-h-80 overflow-y-auto">
                  {suggestions.colleges.length > 0 && (
                    <div className="mb-2">
                      <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#6B7280]">Colleges</p>
                      {suggestions.colleges.map((c) => (
                        <Link
                          key={c.id}
                          to={`/colleges/${c.slug}`}
                          className="flex items-center justify-between px-3 py-2 rounded-xl hover:bg-[#EFF6FF] text-sm transition"
                        >
                          <span className="font-semibold text-[#111827]">{c.name}</span>
                          <span className="text-xs text-[#6B7280]">{c.city}</span>
                        </Link>
                      ))}
                    </div>
                  )}
                  {suggestions.courses.length > 0 && (
                    <div className="mb-2">
                      <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#6B7280]">Courses</p>
                      {suggestions.courses.map((c) => (
                        <Link
                          key={c.id}
                          to={`/courses/${c.slug}`}
                          className="flex items-center justify-between px-3 py-2 rounded-xl hover:bg-[#EFF6FF] text-sm transition"
                        >
                          <span className="font-medium text-[#111827]">{c.name}</span>
                          <span className="text-xs text-[#6B7280]">{c.level}</span>
                        </Link>
                      ))}
                    </div>
                  )}
                  {suggestions.exams.length > 0 && (
                    <div className="mb-2">
                      <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#6B7280]">Examinations</p>
                      {suggestions.exams.map((ex) => (
                        <Link
                          key={ex.id}
                          to={`/exams/${ex.slug}`}
                          className="flex items-center justify-between px-3 py-2 rounded-xl hover:bg-[#EFF6FF] text-sm transition"
                        >
                          <span className="font-medium text-[#111827]">{ex.name}</span>
                          <span className="text-xs text-[#6B7280]">{ex.stream}</span>
                        </Link>
                      ))}
                    </div>
                  )}
                  {suggestions.cities.length > 0 && (
                    <div>
                      <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#6B7280]">Cities</p>
                      <div className="flex flex-wrap gap-1.5 px-2.5 py-1.5">
                        {suggestions.cities.map((c) => (
                          <Link
                            key={c.city}
                            to={`/colleges?city=${encodeURIComponent(c.city)}`}
                            className="rounded-full bg-[#EFF6FF] border border-[#BFDBFE] px-3 py-1 text-xs font-semibold text-[#1D4ED8] hover:bg-[#DBEAFE]"
                          >
                            {c.city}
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </form>

            {/* Popular Searches */}
            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-[#4B5563]">Trending:</span>
              {['Engineering', 'MBA', 'JEE Main', 'MHT CET', 'Pune', 'Mumbai', 'NEET'].map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => navigate(`/colleges?q=${encodeURIComponent(term)}`)}
                  className="rounded-full bg-white/90 border border-slate-200 px-3 py-1 font-medium text-[#374151] hover:border-[#2563EB] hover:bg-[#EFF6FF] hover:text-[#1D4ED8] transition"
                >
                  {term}
                </button>
              ))}
            </div>

            {/* CTAs */}
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/colleges" className="btn-amber px-6 py-3 text-sm">
                Find Your College <ArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/courses" className="btn-navy px-6 py-3 text-sm">
                Explore Courses
              </Link>
              <Link to="/predictor" className="btn-secondary px-5 py-3 text-sm">
                <Compass className="w-4 h-4 text-[#2563EB]" /> College Predictor
              </Link>
            </div>
          </div>

          {/* Right Hero Visual Card */}
          <div className="lg:col-span-5">
            <div className="relative rounded-3xl overflow-hidden border-4 border-white bg-[#0D2B5A] shadow-[0_24px_50px_-16px_rgba(13,43,90,0.28)]">
              <img
                src="https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=1000&q=80"
                alt="University students studying on campus"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = FALLBACK_CAMPUS_IMAGE;
                }}
                className="h-80 sm:h-96 w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0D2B5A]/95 via-[#0D2B5A]/25 to-transparent" />
              <div className="absolute bottom-0 inset-x-0 p-6 text-white">
                <div className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFC107] px-2.5 py-1 text-[11px] font-bold text-[#0D2B5A] mb-3">
                  <Sparkles className="w-3.5 h-3.5" /> Built for 2026–27 Admissions
                </div>
                <h2 className="font-display text-xl font-bold text-white leading-snug">
                  Shortlist, compare & predict in one unified workspace.
                </h2>
                <p className="mt-1.5 text-xs text-[#DBEAFE] leading-relaxed">
                  Verified & sample data clearly separated so you always make informed choices.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FLOATING STATS BAR */}
      <section className="relative z-10 -mt-9 mb-4">
        <div className="container-page">
          <div className="card-surface grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-200/80 shadow-[0_12px_30px_-10px_rgba(13,43,90,0.1)]">
            {[
              { icon: Building2, value: `${data?.stats.collegeCount ?? 14}+`, label: 'Listed Institutes', sub: 'Across major cities' },
              { icon: GraduationCap, value: `${data?.stats.courseCount ?? 12}+`, label: 'Degree Programmes', sub: 'UG, PG & Diploma' },
              { icon: ClipboardList, value: `${data?.stats.examCount ?? 8}`, label: 'Entrance Exam Hubs', sub: 'Syllabus & cutoffs' },
              { icon: ShieldCheck, value: '100%', label: 'Source-Labelled', sub: 'Transparent data tags' },
            ].map(({ icon: Icon, value, label, sub }) => (
              <div key={label} className="p-5 sm:p-6 flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EFF6FF] text-[#2563EB] shrink-0">
                  <Icon className="w-6 h-6" />
                </div>
                <div>
                  <p className="font-display text-2xl font-extrabold text-[#0D2B5A] leading-none">{value}</p>
                  <p className="text-xs font-bold text-[#111827] mt-1">{label}</p>
                  <p className="text-[11px] text-[#6B7280]">{sub}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2. POPULAR CATEGORIES */}
      <section className="py-16 bg-white border-b border-slate-200/70">
        <div className="container-page">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-9">
            <div>
              <span className="section-eyebrow">Explore by Stream</span>
              <h2 className="section-title">Popular Categories</h2>
            </div>
            <Link to="/colleges" className="text-sm font-semibold text-[#2563EB] hover:text-[#1D4ED8] inline-flex items-center gap-1.5 group">
              View all disciplines <ArrowRight className="w-4 h-4 transition group-hover:translate-x-0.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {(data?.categories || []).map((cat) => {
              const Icon = (cat.icon && iconMap[cat.icon]) || BookOpen;
              return (
                <Link
                  key={cat.id}
                  to={`/colleges?stream=${encodeURIComponent(cat.name)}`}
                  className="group rounded-2xl border border-slate-200/90 bg-[#F9FAFB] p-5 transition-all duration-200 hover:bg-white hover:border-[#93C5FD] hover:shadow-[0_12px_24px_-10px_rgba(37,99,235,0.2)] hover:-translate-y-0.5"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white border border-slate-200/80 text-[#2563EB] shadow-sm group-hover:bg-[#2563EB] group-hover:border-[#2563EB] group-hover:text-white transition">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="mt-4 font-display text-base font-bold text-[#111827] group-hover:text-[#0D2B5A]">
                    {cat.name}
                  </h3>
                  <p className="mt-1 text-xs font-medium text-[#6B7280]">
                    {cat._count?.colleges ?? 0} colleges · {cat._count?.courses ?? 0} courses
                  </p>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. FEATURED COLLEGES */}
      <section className="py-16 bg-[#F9FAFB]">
        <div className="container-page">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-9">
            <div>
              <span className="section-eyebrow">Handpicked Institutions</span>
              <h2 className="section-title">Featured Colleges</h2>
            </div>
            <Link to="/colleges" className="btn-secondary text-xs">
              Browse Full Directory <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((n) => (
                <SkeletonCard key={n} />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {(data?.featuredColleges || []).map((college) => (
                <CollegeCard key={college.id} college={college} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 4. POPULAR EXAMINATIONS */}
      <section className="py-16 bg-[#EFF6FF] border-y border-[#DBEAFE]">
        <div className="container-page">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-9">
            <div>
              <span className="section-eyebrow">Entrance Exam Hubs</span>
              <h2 className="section-title text-[#0D2B5A]">Popular Examinations</h2>
            </div>
            <Link to="/exams" className="text-sm font-semibold text-[#1D4ED8] hover:underline inline-flex items-center gap-1.5">
              Explore all exams <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {(data?.popularExams || []).map((exam) => (
              <Link
                key={exam.id}
                to={`/exams/${exam.slug}`}
                className="card-interactive p-5 flex flex-col"
              >
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="blue">{exam.stream}</Badge>
                  <span className="text-[11px] font-semibold text-[#6B7280]">{exam.level}</span>
                </div>
                <h3 className="mt-3.5 font-display text-lg font-extrabold text-[#0D2B5A]">{exam.name}</h3>
                <p className="mt-1 text-xs text-[#6B7280] line-clamp-2 leading-relaxed">{exam.conductingBody}</p>
                {exam.dates?.[0] && (
                  <p className="mt-3.5 inline-flex items-center gap-1.5 text-xs font-medium text-[#374151] bg-[#FEF8EB] border border-[#FDE047]/80 rounded-lg px-2.5 py-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
                    <span className="truncate">{exam.dates[0].dateLabel || formatDate(exam.dates[0].eventDate)}</span>
                  </p>
                )}
                <span className="mt-4 pt-3 border-t border-slate-100 text-xs font-bold text-[#2563EB] inline-flex items-center gap-1 mt-auto">
                  Syllabus & Cutoffs <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 5. ADMISSION NOTIFICATIONS */}
      <section className="py-16 bg-white">
        <div className="container-page">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-9">
            <div>
              <span className="section-eyebrow">Stay Ahead of Deadlines</span>
              <h2 className="section-title">Current Admission Notifications</h2>
            </div>
            <Link to="/admissions" className="btn-primary text-xs">
              All Admission Updates <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {(data?.admissions || []).map((notice) => (
              <div key={notice.id} className="card-interactive p-5 flex flex-col">
                <div className="flex flex-wrap items-center gap-2 mb-3">
                  <Badge
                    variant={
                      notice.status === 'OPEN'
                        ? 'green'
                        : notice.status === 'CLOSING_SOON'
                        ? 'red'
                        : 'amber'
                    }
                  >
                    {notice.status.replace('_', ' ')}
                  </Badge>
                  {notice.isUrgent && <Badge variant="navy">Priority</Badge>}
                  <DataStatusBadge status={notice.dataStatus} year={notice.dataYear} />
                </div>
                <Link
                  to={`/admissions/${notice.slug}`}
                  className="font-display text-[15px] font-bold text-[#111827] hover:text-[#2563EB] line-clamp-2 leading-snug"
                >
                  {notice.title}
                </Link>
                <p className="mt-2 text-xs text-[#4B5563] line-clamp-2 leading-relaxed">{notice.summary}</p>
                <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-center justify-between text-xs mt-auto">
                  <span className="inline-flex items-center gap-1.5 text-[#374151] font-medium">
                    <Clock className="w-3.5 h-3.5 text-[#2563EB]" />
                    Deadline: <strong className="text-[#0D2B5A]">{formatDate(notice.closeDate)}</strong>
                  </span>
                  <Link
                    to={`/admissions/${notice.slug}`}
                    className="inline-flex items-center gap-1 font-bold text-[#2563EB] hover:underline"
                  >
                    Guide <ExternalLink className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. PROMO BANNER — COLLEGE PREDICTOR */}
      <section className="py-6 bg-[#F9FAFB]">
        <div className="container-page">
          <div className="rounded-3xl bg-brand-gradient p-8 sm:p-12 text-white flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8 shadow-[0_20px_40px_-14px_rgba(29,78,216,0.45)]">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 border border-white/25 px-3 py-1 text-xs font-semibold text-[#FDE047] mb-4">
                <ShieldCheck className="w-3.5 h-3.5" /> Interactive Admission Tool
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white leading-tight">
                Estimate your admission chances with the College Predictor.
              </h2>
              <p className="mt-3 text-sm sm:text-base text-[#DBEAFE] leading-relaxed">
                Enter your JEE Main, JEE Advanced, MHT CET, NEET, CAT, GATE, CUET, or CLAT rank/percentile and
                filter by category and quota against stored cutoff records.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link to="/predictor" className="btn-amber px-6 py-3.5">
                Launch Predictor <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/compare"
                className="rounded-xl border border-white/40 bg-white/10 px-5 py-3.5 text-sm font-semibold text-white hover:bg-white/20 transition"
              >
                Compare Colleges
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 7. TOP COLLEGES BY STREAM */}
      {streamKeys.length > 0 && (
        <section className="py-16 bg-white border-t border-slate-200/70">
          <div className="container-page">
            <span className="section-eyebrow">Curated Shortlists</span>
            <h2 className="section-title mb-6">Top Colleges by Stream</h2>
            <div className="flex flex-wrap gap-2 mb-8">
              {streamKeys.map((stream) => (
                <button
                  key={stream}
                  type="button"
                  onClick={() => setActiveStream(stream)}
                  className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                    effectiveStream === stream
                      ? 'bg-[#0D2B5A] text-white shadow-sm'
                      : 'bg-[#F1F5F9] text-[#374151] hover:bg-[#DBEAFE] hover:text-[#0D2B5A]'
                  }`}
                >
                  {stream}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              {(data?.topByStream[effectiveStream] || []).map((college) => (
                <CollegeCard key={college.id} college={college} compact />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 8. COLLEGES BY LOCATION & POPULAR COURSES */}
      <section className="py-16 bg-[#F9FAFB] border-t border-slate-200/70">
        <div className="container-page grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5">
            <span className="section-eyebrow">Study Hubs</span>
            <h2 className="section-title mb-6">Colleges by Location</h2>
            <div className="grid grid-cols-2 gap-3">
              {(data?.locations || []).map((loc) => (
                <Link
                  key={loc.city}
                  to={`/colleges?city=${encodeURIComponent(loc.city)}`}
                  className="card-interactive p-4 flex items-center gap-3"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB] shrink-0">
                    <MapPin className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-[#111827] truncate">{loc.city}</p>
                    <p className="text-xs text-[#6B7280]">{loc.count} institute{loc.count > 1 ? 's' : ''}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="flex items-end justify-between mb-6">
              <div>
                <span className="section-eyebrow">In-Demand Degrees</span>
                <h2 className="section-title">Popular Courses</h2>
              </div>
              <Link to="/courses" className="text-sm font-semibold text-[#2563EB] hover:underline">
                View all →
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {(data?.popularCourses || []).map((course) => (
                <Link
                  key={course.id}
                  to={`/courses/${course.slug}`}
                  className="card-interactive p-5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="blue">{course.stream}</Badge>
                    <span className="text-[11px] font-semibold text-[#6B7280]">{course.duration}</span>
                  </div>
                  <h3 className="mt-3 font-display text-sm font-bold text-[#111827] line-clamp-1">
                    {course.name}
                  </h3>
                  <p className="mt-1.5 text-xs text-[#6B7280]">
                    Avg. fee: <strong className="text-[#0D2B5A]">{course.avgFeeMin ? formatINR(course.avgFeeMin) : 'Varies'}</strong>
                    {course.avgFeeMax ? ` – ${formatINR(course.avgFeeMax)}` : ''}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 9. LATEST NEWS & ARTICLES */}
      <section className="py-16 bg-white border-t border-slate-200/70">
        <div className="container-page">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-9">
            <div>
              <span className="section-eyebrow">Guides & Insights</span>
              <h2 className="section-title">Latest Educational News & Articles</h2>
            </div>
            <Link to="/articles" className="text-sm font-semibold text-[#2563EB] hover:underline">
              Read all articles →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {(data?.articles || []).map((art) => (
              <Link key={art.id} to={`/articles/${art.slug}`} className="card-interactive overflow-hidden flex flex-col group">
                <div className="h-40 bg-[#0D2B5A] overflow-hidden">
                  <img
                    src={art.coverImage || FALLBACK_CAMPUS_IMAGE}
                    alt={art.title}
                    loading="lazy"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = FALLBACK_CAMPUS_IMAGE;
                    }}
                    className="h-full w-full object-cover group-hover:scale-105 transition duration-500"
                  />
                </div>
                <div className="p-4 flex-1 flex flex-col">
                  <div className="flex items-center justify-between text-[11px] mb-2.5">
                    <Badge variant="blue">{art.type.replace('_', ' ')}</Badge>
                    <span className="text-[#6B7280] font-medium">{art.readTimeMin} min read</span>
                  </div>
                  <h3 className="font-display text-sm font-bold text-[#111827] group-hover:text-[#2563EB] line-clamp-2 leading-snug">
                    {art.title}
                  </h3>
                  <p className="mt-1.5 text-xs text-[#6B7280] line-clamp-2 leading-relaxed">{art.excerpt}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 10. RECENTLY ADDED COLLEGES & TESTIMONIALS */}
      <section className="py-16 bg-[#FEF8EB]/70 border-t border-[#FDE047]/60">
        <div className="container-page">
          <div className="mb-12">
            <span className="section-eyebrow">Fresh Listings</span>
            <h2 className="section-title text-[#0D2B5A] mb-6">Recently Added Colleges</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {(data?.recentColleges || []).map((c) => (
                <CollegeCard key={c.id} college={c} compact />
              ))}
            </div>
          </div>

          <div className="pt-10 border-t border-[#FDE047]/60">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
              <div>
                <span className="section-eyebrow">Community Voices</span>
                <h2 className="section-title text-[#0D2B5A]">Student Perspectives</h2>
              </div>
              <Badge variant="amber">Illustrative Sample Testimonials</Badge>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {(data?.testimonials || []).map((t) => (
                <div key={t.id} className="card-surface p-6 flex flex-col">
                  <div className="flex items-center gap-0.5 mb-3">
                    {Array.from({ length: t.rating }).map((_, i) => (
                      <Star key={i} className="w-4 h-4 text-[#FFC107] fill-[#FFC107]" />
                    ))}
                  </div>
                  <p className="text-sm text-[#374151] leading-relaxed flex-1">“{t.quote}”</p>
                  <div className="mt-5 pt-4 border-t border-slate-100 flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#EFF6FF] font-display font-bold text-sm text-[#0D2B5A]">
                      {t.name.charAt(0)}
                    </div>
                    <div>
                      <p className="font-bold text-sm text-[#111827]">{t.name}</p>
                      <p className="text-xs text-[#6B7280]">{t.role}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 11. FAQ & NEWSLETTER */}
      <section className="py-16 bg-white border-t border-slate-200/70">
        <div className="container-page grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-7">
            <span className="section-eyebrow">Support & Clarity</span>
            <h2 className="section-title mb-6">Frequently Asked Questions</h2>
            <div className="space-y-3">
              {(data?.faqs || []).map((faq) => {
                const isOpen = openFaq === faq.id;
                return (
                  <div key={faq.id} className={`rounded-2xl border transition overflow-hidden ${isOpen ? 'border-[#93C5FD] bg-[#EFF6FF]/40' : 'border-slate-200 bg-[#F9FAFB]'}`}>
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : faq.id)}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-semibold text-sm text-[#111827]"
                    >
                      <span>{faq.question}</span>
                      <ChevronDown className={`w-4 h-4 text-[#2563EB] shrink-0 transition duration-200 ${isOpen ? 'rotate-180' : ''}`} />
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-4 text-sm text-[#4B5563] leading-relaxed border-t border-slate-200/60 pt-3 bg-white">
                        {faq.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-3xl bg-navy-pattern text-white p-8 shadow-xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#FDE047]">
                Weekly Digest
              </span>
              <h3 className="font-display text-2xl font-extrabold text-white mt-4 leading-tight">
                Never miss an admission deadline.
              </h3>
              <p className="mt-2.5 text-sm text-[#BFDBFE] leading-relaxed">
                Get curated exam alerts, counselling checklists, and college guides straight to your inbox.
              </p>
              <form onSubmit={handleNewsletter} className="mt-6 space-y-3">
                <input
                  type="email"
                  required
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="Enter your email address"
                  className="w-full rounded-xl bg-white px-4 py-3 text-sm text-[#111827] placeholder-[#6B7280] focus:outline-none focus:ring-2 focus:ring-[#FFC107]"
                />
                <button type="submit" disabled={subscribing} className="btn-amber w-full py-3">
                  {subscribing ? 'Subscribing...' : 'Subscribe Free'}
                </button>
              </form>
              <ul className="mt-6 space-y-2.5 text-xs text-[#DBEAFE]">
                <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#FDE047]" /> Zero spam — unsubscribe anytime</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#FDE047]" /> JEE, MHT CET, NEET, CAT, CLAT & CUET updates</li>
              </ul>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
