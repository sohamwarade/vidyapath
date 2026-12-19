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
    <div>
      {/* 1. HERO SECTION */}
      <section className="relative bg-[#FEF8EB] border-b border-[#FDE047]/60 overflow-hidden">
        <div className="container-page py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 relative z-20">
            <div className="inline-flex items-center gap-2 rounded-full bg-white border border-[#FACC15] px-3.5 py-1 text-xs font-semibold text-[#0D2B5A] shadow-sm mb-5">
              <Sparkles className="w-3.5 h-3.5 text-[#D97706]" />
              Trusted Discovery Across Indian Higher Education
            </div>

            <h1 className="font-display text-3xl sm:text-5xl font-extrabold text-[#0D2B5A] leading-[1.12] tracking-tight">
              Find the Right College for Your{' '}
              <span className="text-[#2563EB]">Future Career</span>
            </h1>

            <p className="mt-4 text-base sm:text-lg text-[#4B5563] max-w-2xl leading-relaxed">
              Explore accredited colleges, degree courses, entrance examinations, cutoffs, fees, and admission
              deadlines across India — with transparent source labelling on every record.
            </p>

            {/* Live Search Bar */}
            <form onSubmit={handleSearchSubmit} className="mt-7 relative max-w-2xl">
              <div className="flex flex-col sm:flex-row gap-2 rounded-2xl bg-white p-2 border border-slate-200 shadow-lg focus-within:ring-2 focus-within:ring-[#93C5FD]">
                <div className="flex flex-1 items-center gap-2.5 px-3">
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
                    placeholder="Search college, course, city, or entrance exam..."
                    className="w-full py-2.5 text-sm text-[#111827] placeholder-[#6B7280] focus:outline-none bg-transparent"
                  />
                </div>
                <button type="submit" className="btn-primary px-6 py-3 rounded-xl shrink-0">
                  Search
                </button>
              </div>

              {showDropdown && debouncedQuery.length >= 2 && hasSuggestions && (
                <div className="absolute left-0 right-0 top-full mt-2 rounded-xl bg-white border border-slate-200 shadow-2xl p-3 z-50 max-h-80 overflow-y-auto">
                  {suggestions.colleges.length > 0 && (
                    <div className="mb-2">
                      <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-[#6B7280]">Colleges</p>
                      {suggestions.colleges.map((c) => (
                        <Link
                          key={c.id}
                          to={`/colleges/${c.slug}`}
                          className="flex items-center justify-between px-2.5 py-2 rounded-lg hover:bg-[#EFF6FF] text-sm"
                        >
                          <span className="font-semibold text-[#111827]">{c.name}</span>
                          <span className="text-xs text-[#6B7280]">{c.city}</span>
                        </Link>
                      ))}
                    </div>
                  )}
                  {suggestions.courses.length > 0 && (
                    <div className="mb-2">
                      <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-[#6B7280]">Courses</p>
                      {suggestions.courses.map((c) => (
                        <Link
                          key={c.id}
                          to={`/courses/${c.slug}`}
                          className="flex items-center justify-between px-2.5 py-2 rounded-lg hover:bg-[#EFF6FF] text-sm"
                        >
                          <span className="font-medium text-[#111827]">{c.name}</span>
                          <span className="text-xs text-[#6B7280]">{c.level}</span>
                        </Link>
                      ))}
                    </div>
                  )}
                  {suggestions.exams.length > 0 && (
                    <div className="mb-2">
                      <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-[#6B7280]">Examinations</p>
                      {suggestions.exams.map((ex) => (
                        <Link
                          key={ex.id}
                          to={`/exams/${ex.slug}`}
                          className="flex items-center justify-between px-2.5 py-2 rounded-lg hover:bg-[#EFF6FF] text-sm"
                        >
                          <span className="font-medium text-[#111827]">{ex.name}</span>
                          <span className="text-xs text-[#6B7280]">{ex.stream}</span>
                        </Link>
                      ))}
                    </div>
                  )}
                  {suggestions.cities.length > 0 && (
                    <div>
                      <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-[#6B7280]">Cities</p>
                      <div className="flex flex-wrap gap-1.5 px-2 py-1">
                        {suggestions.cities.map((c) => (
                          <Link
                            key={c.city}
                            to={`/colleges?city=${encodeURIComponent(c.city)}`}
                            className="rounded-full bg-[#EFF6FF] px-3 py-1 text-xs font-semibold text-[#1D4ED8] hover:bg-[#DBEAFE]"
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
              <span className="font-semibold text-[#4B5563]">Popular searches:</span>
              {['Engineering', 'MBA', 'JEE Main', 'MHT CET', 'Pune', 'Mumbai', 'NEET'].map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => navigate(`/colleges?q=${encodeURIComponent(term)}`)}
                  className="rounded-full bg-white border border-slate-200 px-3 py-1 font-medium text-[#374151] hover:border-[#2563EB] hover:text-[#1D4ED8] transition"
                >
                  {term}
                </button>
              ))}
            </div>

            {/* CTAs */}
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/colleges" className="btn-amber px-6 py-3 text-sm shadow-sm">
                Find Your College <ArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/courses" className="btn-navy px-6 py-3 text-sm">
                Explore Courses
              </Link>
              <Link to="/predictor" className="btn-secondary px-5 py-3 text-sm">
                Try College Predictor
              </Link>
            </div>
          </div>

          {/* Hero Imagery & Live Counters */}
          <div className="lg:col-span-5">
            <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-[#0D2B5A] shadow-xl">
              <img
                src="https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=1000&q=80"
                alt="University students studying on campus"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = FALLBACK_CAMPUS_IMAGE;
                }}
                className="h-72 sm:h-80 w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0D2B5A] via-[#0D2B5A]/30 to-transparent" />
              <div className="absolute bottom-0 inset-x-0 p-5 text-white">
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-white/10 backdrop-blur-sm border border-white/20 p-3">
                    <p className="font-display text-2xl font-extrabold text-[#FDE047]">
                      {data?.stats.collegeCount ?? '14'}+
                    </p>
                    <p className="text-xs text-[#DBEAFE]">Listed Institutes</p>
                  </div>
                  <div className="rounded-xl bg-white/10 backdrop-blur-sm border border-white/20 p-3">
                    <p className="font-display text-2xl font-extrabold text-white">
                      {data?.stats.courseCount ?? '12'}+
                    </p>
                    <p className="text-xs text-[#DBEAFE]">Courses & Degrees</p>
                  </div>
                  <div className="rounded-xl bg-white/10 backdrop-blur-sm border border-white/20 p-3">
                    <p className="font-display text-2xl font-extrabold text-white">
                      {data?.stats.examCount ?? '8'}
                    </p>
                    <p className="text-xs text-[#DBEAFE]">Entrance Exam Hubs</p>
                  </div>
                  <div className="rounded-xl bg-white/10 backdrop-blur-sm border border-white/20 p-3">
                    <p className="font-display text-2xl font-extrabold text-[#FDE047]">100%</p>
                    <p className="text-xs text-[#DBEAFE]">Source-Labelled Data</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. POPULAR CATEGORIES */}
      <section className="py-14 bg-white border-b border-slate-200/80">
        <div className="container-page">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">Explore by Stream</p>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#111827] mt-1">
                Popular Categories
              </h2>
            </div>
            <Link to="/colleges" className="text-sm font-semibold text-[#2563EB] hover:underline inline-flex items-center gap-1">
              View all disciplines <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {(data?.categories || []).map((cat) => {
              const Icon = (cat.icon && iconMap[cat.icon]) || BookOpen;
              return (
                <Link
                  key={cat.id}
                  to={`/colleges?stream=${encodeURIComponent(cat.name)}`}
                  className="group rounded-xl border border-slate-200 bg-[#F9FAFB] p-5 transition hover:bg-[#EFF6FF] hover:border-[#93C5FD]"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white border border-slate-200 text-[#2563EB] group-hover:bg-[#2563EB] group-hover:text-white transition">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="mt-3.5 font-display text-base font-bold text-[#111827]">{cat.name}</h3>
                  <p className="mt-1 text-xs text-[#6B7280]">
                    {cat._count?.colleges ?? 0} colleges · {cat._count?.courses ?? 0} courses
                  </p>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. FEATURED COLLEGES */}
      <section className="py-14 bg-[#F9FAFB]">
        <div className="container-page">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">Handpicked Institutions</p>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#111827] mt-1">
                Featured Colleges
              </h2>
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
      <section className="py-14 bg-[#EFF6FF] border-y border-[#DBEAFE]">
        <div className="container-page">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">Entrance Exam Hubs</p>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0D2B5A] mt-1">
                Popular Examinations
              </h2>
            </div>
            <Link to="/exams" className="text-sm font-semibold text-[#1D4ED8] hover:underline inline-flex items-center gap-1">
              Explore all exams <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {(data?.popularExams || []).map((exam) => (
              <Link
                key={exam.id}
                to={`/exams/${exam.slug}`}
                className="card-surface p-5 flex flex-col hover:border-[#2563EB] hover:shadow-card-hover transition"
              >
                <div className="flex items-start justify-between gap-2">
                  <Badge variant="blue">{exam.stream}</Badge>
                  <span className="text-[11px] font-semibold text-[#6B7280]">{exam.level}</span>
                </div>
                <h3 className="mt-3 font-display text-lg font-bold text-[#0D2B5A]">{exam.name}</h3>
                <p className="mt-1 text-xs text-[#6B7280] line-clamp-2">{exam.conductingBody}</p>
                {exam.dates?.[0] && (
                  <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-[#374151] bg-[#FEF8EB] rounded-md px-2.5 py-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
                    <span className="truncate">{exam.dates[0].dateLabel || formatDate(exam.dates[0].eventDate)}</span>
                  </p>
                )}
                <span className="mt-4 pt-3 border-t border-slate-100 text-xs font-semibold text-[#2563EB] inline-flex items-center gap-1 mt-auto">
                  View Syllabus & Cutoffs <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 5. ADMISSION NOTIFICATIONS & DEADLINES */}
      <section className="py-14 bg-white">
        <div className="container-page">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">Stay Ahead of Deadlines</p>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#111827] mt-1">
                Current Admission Notifications
              </h2>
            </div>
            <Link to="/admissions" className="btn-primary text-xs">
              All Admission Updates <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {(data?.admissions || []).map((notice) => (
              <div key={notice.id} className="card-surface p-5 flex flex-col">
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
                  className="font-display text-base font-bold text-[#111827] hover:text-[#2563EB] line-clamp-2"
                >
                  {notice.title}
                </Link>
                <p className="mt-2 text-xs text-[#4B5563] line-clamp-2 leading-relaxed">{notice.summary}</p>
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs mt-auto">
                  <span className="inline-flex items-center gap-1 text-[#6B7280] font-medium">
                    <Clock className="w-3.5 h-3.5 text-[#2563EB]" />
                    Deadline: {formatDate(notice.closeDate)}
                  </span>
                  <Link
                    to={`/admissions/${notice.slug}`}
                    className="inline-flex items-center gap-1 font-semibold text-[#2563EB] hover:underline"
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
      <section className="py-10 bg-[#F9FAFB]">
        <div className="container-page">
          <div className="rounded-2xl bg-brand-gradient p-8 sm:p-10 text-white flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 shadow-lg">
            <div className="max-w-2xl">
              <Badge variant="cream" className="mb-3">
                <ShieldCheck className="w-3.5 h-3.5" /> Interactive Admission Tool
              </Badge>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
                Check Your Admission Chances with the College Predictor
              </h2>
              <p className="mt-2 text-sm text-[#DBEAFE] leading-relaxed">
                Enter your JEE Main, JEE Advanced, MHT CET, NEET, CAT, GATE, CUET, or CLAT rank/percentile and
                filter by category and quota against stored cutoff records.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link to="/predictor" className="btn-amber px-6 py-3">
                Launch Predictor <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/compare"
                className="rounded-lg border border-white/40 px-5 py-3 text-sm font-semibold text-white hover:bg-white/10 transition"
              >
                Compare Colleges
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 7. TOP COLLEGES BY STREAM */}
      {streamKeys.length > 0 && (
        <section className="py-14 bg-white border-t border-slate-200/80">
          <div className="container-page">
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#111827] mb-5">
              Top Colleges by Stream
            </h2>
            <div className="flex flex-wrap gap-2 mb-7">
              {streamKeys.map((stream) => (
                <button
                  key={stream}
                  type="button"
                  onClick={() => setActiveStream(stream)}
                  className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                    effectiveStream === stream
                      ? 'bg-[#0D2B5A] text-white'
                      : 'bg-[#F1F5F9] text-[#374151] hover:bg-[#DBEAFE]'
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
      <section className="py-14 bg-[#F9FAFB] border-t border-slate-200/80">
        <div className="container-page grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">Study Hubs Across India</p>
            <h2 className="font-display text-2xl font-extrabold text-[#111827] mt-1 mb-5">
              Colleges by Location
            </h2>
            <div className="grid grid-cols-2 gap-3">
              {(data?.locations || []).map((loc) => (
                <Link
                  key={loc.city}
                  to={`/colleges?city=${encodeURIComponent(loc.city)}`}
                  className="card-surface p-4 hover:border-[#2563EB] transition flex items-center gap-3"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB] shrink-0">
                    <MapPin className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-[#111827] truncate">{loc.city}</p>
                    <p className="text-xs text-[#6B7280]">{loc.count} institute{loc.count > 1 ? 's' : ''}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="flex items-end justify-between mb-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">In-Demand Degrees</p>
                <h2 className="font-display text-2xl font-extrabold text-[#111827] mt-1">
                  Popular Courses
                </h2>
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
                  className="card-surface p-4 hover:border-[#2563EB] transition"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="blue">{course.stream}</Badge>
                    <span className="text-[11px] font-semibold text-[#6B7280]">{course.duration}</span>
                  </div>
                  <h3 className="mt-2.5 font-display text-sm font-bold text-[#111827] line-clamp-1">
                    {course.name}
                  </h3>
                  <p className="mt-1 text-xs text-[#6B7280]">
                    Avg fee: {course.avgFeeMin ? formatINR(course.avgFeeMin) : 'Varies'} –{' '}
                    {course.avgFeeMax ? formatINR(course.avgFeeMax) : ''}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 9. LATEST NEWS & ARTICLES */}
      <section className="py-14 bg-white border-t border-slate-200/80">
        <div className="container-page">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">Guides & Insights</p>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#111827] mt-1">
                Latest Educational News & Articles
              </h2>
            </div>
            <Link to="/articles" className="text-sm font-semibold text-[#2563EB] hover:underline">
              Read all articles →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {(data?.articles || []).map((art) => (
              <Link key={art.id} to={`/articles/${art.slug}`} className="card-surface overflow-hidden flex flex-col group">
                <div className="h-36 bg-[#0D2B5A] overflow-hidden">
                  <img
                    src={art.coverImage || FALLBACK_CAMPUS_IMAGE}
                    alt={art.title}
                    loading="lazy"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = FALLBACK_CAMPUS_IMAGE;
                    }}
                    className="h-full w-full object-cover group-hover:scale-105 transition duration-300"
                  />
                </div>
                <div className="p-4 flex-1 flex flex-col">
                  <div className="flex items-center justify-between text-[11px] mb-2">
                    <Badge variant="blue">{art.type.replace('_', ' ')}</Badge>
                    <span className="text-[#6B7280]">{art.readTimeMin} min read</span>
                  </div>
                  <h3 className="font-display text-sm font-bold text-[#111827] group-hover:text-[#2563EB] line-clamp-2">
                    {art.title}
                  </h3>
                  <p className="mt-1.5 text-xs text-[#6B7280] line-clamp-2">{art.excerpt}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 10. RECENTLY ADDED COLLEGES & TESTIMONIALS */}
      <section className="py-14 bg-[#FEF8EB]/60 border-t border-slate-200/80">
        <div className="container-page">
          <div className="mb-10">
            <h2 className="font-display text-2xl font-extrabold text-[#0D2B5A] mb-6">
              Recently Added Colleges
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {(data?.recentColleges || []).map((c) => (
                <CollegeCard key={c.id} college={c} compact />
              ))}
            </div>
          </div>

          <div className="pt-8 border-t border-[#FDE047]/60">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
              <h2 className="font-display text-2xl font-extrabold text-[#0D2B5A]">Student Perspectives</h2>
              <Badge variant="amber">Illustrative Sample Testimonials</Badge>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {(data?.testimonials || []).map((t) => (
                <div key={t.id} className="card-surface p-6">
                  <div className="flex items-center gap-0.5 mb-3">
                    {Array.from({ length: t.rating }).map((_, i) => (
                      <Star key={i} className="w-4 h-4 text-[#FFC107] fill-[#FFC107]" />
                    ))}
                  </div>
                  <p className="text-sm text-[#374151] leading-relaxed">“{t.quote}”</p>
                  <div className="mt-4 pt-3 border-t border-slate-100">
                    <p className="font-bold text-sm text-[#111827]">{t.name}</p>
                    <p className="text-xs text-[#6B7280]">{t.role}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 11. FAQ & NEWSLETTER */}
      <section className="py-14 bg-white border-t border-slate-200/80">
        <div className="container-page grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-7">
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#111827] mb-6">
              Frequently Asked Questions
            </h2>
            <div className="space-y-3">
              {(data?.faqs || []).map((faq) => {
                const isOpen = openFaq === faq.id;
                return (
                  <div key={faq.id} className="rounded-xl border border-slate-200 bg-[#F9FAFB] overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : faq.id)}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-semibold text-sm text-[#111827]"
                    >
                      <span>{faq.question}</span>
                      <ChevronDown className={`w-4 h-4 text-[#2563EB] shrink-0 transition ${isOpen ? 'rotate-180' : ''}`} />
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
            <div className="rounded-2xl bg-[#0D2B5A] text-white p-7 shadow-lg">
              <h3 className="font-display text-xl font-extrabold text-white">
                Subscribe to Admission Alerts
              </h3>
              <p className="mt-2 text-sm text-[#BFDBFE] leading-relaxed">
                Receive curated exam reminders, admission checklists, and education guides directly in your inbox.
              </p>
              <form onSubmit={handleNewsletter} className="mt-5 space-y-3">
                <input
                  type="email"
                  required
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="Enter your email address"
                  className="w-full rounded-lg bg-white px-4 py-3 text-sm text-[#111827] placeholder-[#6B7280] focus:outline-none focus:ring-2 focus:ring-[#FFC107]"
                />
                <button type="submit" disabled={subscribing} className="btn-amber w-full py-3">
                  {subscribing ? 'Subscribing...' : 'Subscribe Free'}
                </button>
              </form>
              <ul className="mt-5 space-y-2 text-xs text-[#DBEAFE]">
                <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-[#FDE047]" /> Zero spam — unsubscribe anytime</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-[#FDE047]" /> JEE, MHT CET, NEET, CAT, CLAT & CUET updates</li>
              </ul>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
