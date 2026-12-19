import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Bookmark, Clock, GraduationCap, Briefcase, CheckCircle2 } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { CourseSummary, Examination } from '../types';
import { Badge, DataDisclaimerBanner, EmptyState } from '../components/ui';
import { formatINR } from '../lib/format';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

interface CourseDetailData {
  course: CourseSummary & {
    collegeCourses: Array<{
      id: string;
      annualFee?: number | null;
      seats?: number | null;
      acceptedExamText?: string | null;
      college: {
        id: string;
        name: string;
        shortName?: string | null;
        slug: string;
        city: string;
        state: string;
        rating: number;
        accreditation?: string | null;
      };
    }>;
  };
  exams: Examination[];
}

export const CourseDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { user } = useAuth();
  const { showToast } = useToast();
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['course', slug],
    queryFn: () => apiFetch<CourseDetailData>(`/courses/${slug}`),
    enabled: Boolean(slug),
  });

  if (isLoading) return <div className="container-page py-16"><div className="h-64 card-surface animate-pulse" /></div>;
  if (!data?.course) {
    return (
      <div className="container-page py-16">
        <EmptyState title="Course not found" description="This course page is unavailable." action={<Link to="/courses" className="btn-primary">Back to Courses</Link>} />
      </div>
    );
  }

  const c = data.course;
  const handleSave = async () => {
    if (!user) return showToast('Please sign in to save this course.', 'info');
    try {
      const res = await apiFetch<{ message: string }>(`/student/saved-courses/${c.id}`, { method: 'POST' });
      showToast(res.message, 'success');
      qc.invalidateQueries({ queryKey: ['course', slug] });
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <div className="bg-[#F9FAFB] pb-20">
      <section className="bg-[#0D2B5A] text-white py-10">
        <div className="container-page">
          <Link to="/courses" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#BFDBFE] hover:text-white mb-4">
            <ArrowLeft className="w-3.5 h-3.5" /> All Courses
          </Link>
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <Badge variant="amber">{c.stream}</Badge>
            <span className="rounded-full bg-white/15 px-3 py-0.5 text-xs font-semibold">{c.level}</span>
            <span className="inline-flex items-center gap-1 text-xs text-[#BFDBFE]">
              <Clock className="w-3.5 h-3.5" /> {c.duration}
            </span>
          </div>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-white">{c.name}</h1>
              <p className="mt-2 text-sm text-[#DBEAFE] max-w-3xl">
                Typical Annual Fees (Sample): {formatINR(c.avgFeeMin)} – {formatINR(c.avgFeeMax)}
              </p>
            </div>
            <button onClick={handleSave} className="btn-amber">
              <Bookmark className="w-4 h-4" fill={c.isSaved ? 'currentColor' : 'none'} />
              {c.isSaved ? 'Saved' : 'Save Course'}
            </button>
          </div>
        </div>
      </section>

      <div className="container-page mt-8 space-y-6">
        <DataDisclaimerBanner source={c.dataSource} year={c.dataYear} status={c.dataStatus} />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-6">
            <div className="card-surface p-6">
              <h2 className="font-display text-xl font-bold text-[#111827] mb-3">Course Overview</h2>
              <p className="text-sm text-[#374151] leading-relaxed">{c.description}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="card-surface p-6">
                <h3 className="font-display text-base font-bold text-[#0D2B5A] mb-2 flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-[#2563EB]" /> Eligibility Criteria
                </h3>
                <p className="text-sm text-[#374151] leading-relaxed">{c.eligibility}</p>
              </div>
              <div className="card-surface p-6">
                <h3 className="font-display text-base font-bold text-[#0D2B5A] mb-2">Admission Process</h3>
                <p className="text-sm text-[#374151] leading-relaxed">{c.admissionProcess || 'Merit or entrance-exam counselling based on institute norms.'}</p>
              </div>
            </div>

            <div className="card-surface p-6">
              <h2 className="font-display text-xl font-bold text-[#111827] mb-4">Top Colleges Offering {c.shortName || c.name}</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-[#F1F5F9] text-xs uppercase text-[#374151]">
                    <tr>
                      <th className="px-4 py-3">College</th>
                      <th className="px-4 py-3">Location</th>
                      <th className="px-4 py-3">Annual Fee</th>
                      <th className="px-4 py-3">Accepted Exam</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {c.collegeCourses.map((cc) => (
                      <tr key={cc.id} className="hover:bg-[#F9FAFB]">
                        <td className="px-4 py-3 font-semibold text-[#111827]">
                          <Link to={`/colleges/${cc.college.slug}`} className="hover:text-[#2563EB]">
                            {cc.college.name}
                          </Link>
                        </td>
                        <td className="px-4 py-3 text-[#4B5563]">{cc.college.city}, {cc.college.state}</td>
                        <td className="px-4 py-3 font-semibold text-[#0D2B5A]">{formatINR(cc.annualFee)}</td>
                        <td className="px-4 py-3 text-[#4B5563]">{cc.acceptedExamText || 'Check Brochure'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <aside className="lg:col-span-4 space-y-5">
            <div className="card-surface p-5">
              <h3 className="font-display font-bold text-base text-[#0D2B5A] mb-3 flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-[#2563EB]" /> Career Opportunities
              </h3>
              <ul className="space-y-2 text-sm text-[#374151]">
                {(c.careerOpportunities || []).map((role) => (
                  <li key={role} className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0" /> {role}
                  </li>
                ))}
              </ul>
            </div>

            {data.exams.length > 0 && (
              <div className="card-surface p-5">
                <h3 className="font-display font-bold text-base text-[#0D2B5A] mb-3">Relevant Entrance Exams</h3>
                <div className="space-y-2">
                  {data.exams.map((ex) => (
                    <Link
                      key={ex.id}
                      to={`/exams/${ex.slug}`}
                      className="block rounded-lg border border-slate-200 p-3 hover:border-[#2563EB] hover:bg-[#EFF6FF] transition"
                    >
                      <p className="font-bold text-sm text-[#111827]">{ex.name}</p>
                      <p className="text-xs text-[#6B7280]">{ex.conductingBody}</p>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
};
