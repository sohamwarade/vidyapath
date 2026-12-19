import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Bookmark, FileText, MessageSquare, Bell, Calendar, ArrowRight, Eye } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { AdmissionNotification, CollegeSummary, CourseSummary, EnquiryItem, User } from '../../types';
import { Badge } from '../../components/ui';
import { formatDate } from '../../lib/format';
import { CollegeCard } from '../../components/college/CollegeCard';

interface DashboardData {
  user: User;
  profileCompletion: number;
  favourites: CollegeSummary[];
  savedCourses: CourseSummary[];
  recentViews: Array<CollegeSummary & { viewedAt: string }>;
  applications: Array<{ id: string; courseName: string; status: string; applicationRef?: string; college: { name: string; slug: string } }>;
  enquiries: EnquiryItem[];
  notifications: Array<{ id: string; title: string; message: string; isRead: boolean; createdAt: string; linkUrl?: string }>;
  upcomingDeadlines: AdmissionNotification[];
  recommendedColleges: CollegeSummary[];
}

export const StudentDashboardPage: React.FC = () => {
  const { data, isLoading } = useQuery({
    queryKey: ['student-dashboard'],
    queryFn: () => apiFetch<DashboardData>('/student/dashboard'),
  });

  if (isLoading || !data) {
    return <div className="space-y-4">{[1, 2, 3].map((n) => <div key={n} className="h-32 card-surface animate-pulse" />)}</div>;
  }

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="rounded-2xl bg-brand-gradient p-6 sm:p-7 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-white">
            Welcome back, {data.user.fullName.split(' ')[0]}!
          </h1>
          <p className="text-sm text-[#DBEAFE] mt-1">
            {data.user.studentProfile?.preferredStream
              ? `Exploring ${data.user.studentProfile.preferredStream} · Target: ${data.user.studentProfile.entranceExam || 'Multiple Exams'}`
              : 'Complete your student profile for personalised college recommendations.'}
          </p>
        </div>
        <div className="bg-white/15 border border-white/20 rounded-xl px-4 py-3 text-center shrink-0">
          <p className="font-display text-2xl font-extrabold text-[#FDE047]">{data.profileCompletion}%</p>
          <p className="text-[11px] text-[#DBEAFE]">Profile Complete</p>
          <Link to="/student/profile" className="mt-1 inline-block text-xs font-semibold text-white underline">
            Edit Profile
          </Link>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Link to="/student/saved" className="card-surface p-4 hover:border-[#2563EB] transition">
          <Bookmark className="w-5 h-5 text-[#2563EB]" />
          <p className="font-display text-2xl font-extrabold text-[#111827] mt-2">{data.favourites.length}</p>
          <p className="text-xs text-[#6B7280]">Saved Colleges</p>
        </Link>
        <Link to="/student/saved" className="card-surface p-4 hover:border-[#2563EB] transition">
          <Bookmark className="w-5 h-5 text-[#D97706]" />
          <p className="font-display text-2xl font-extrabold text-[#111827] mt-2">{data.savedCourses.length}</p>
          <p className="text-xs text-[#6B7280]">Saved Courses</p>
        </Link>
        <Link to="/student/applications" className="card-surface p-4 hover:border-[#2563EB] transition">
          <FileText className="w-5 h-5 text-[#15803D]" />
          <p className="font-display text-2xl font-extrabold text-[#111827] mt-2">{data.applications.length}</p>
          <p className="text-xs text-[#6B7280]">Applications Tracked</p>
        </Link>
        <Link to="/student/enquiries" className="card-surface p-4 hover:border-[#2563EB] transition">
          <MessageSquare className="w-5 h-5 text-[#0D2B5A]" />
          <p className="font-display text-2xl font-extrabold text-[#111827] mt-2">{data.enquiries.length}</p>
          <p className="text-xs text-[#6B7280]">Submitted Enquiries</p>
        </Link>
      </div>

      {/* Upcoming Deadlines & Recent Notifications */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="card-surface p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-bold text-base text-[#0D2B5A] flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#2563EB]" /> Upcoming Admission Deadlines
            </h2>
            <Link to="/admissions" className="text-xs font-semibold text-[#2563EB] hover:underline">All →</Link>
          </div>
          <div className="space-y-3">
            {data.upcomingDeadlines.map((d) => (
              <Link key={d.id} to={`/admissions/${d.slug}`} className="flex items-center justify-between gap-3 rounded-lg border border-slate-100 p-3 hover:bg-[#EFF6FF]">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#111827] truncate">{d.title}</p>
                  <p className="text-xs text-[#6B7280]">Last date: {formatDate(d.closeDate)}</p>
                </div>
                <Badge variant={d.status === 'OPEN' ? 'green' : 'amber'}>{d.status.replace('_', ' ')}</Badge>
              </Link>
            ))}
          </div>
        </div>

        <div className="card-surface p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-bold text-base text-[#0D2B5A] flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#2563EB]" /> Recent Notifications
            </h2>
            <Link to="/student/notifications" className="text-xs font-semibold text-[#2563EB] hover:underline">View all →</Link>
          </div>
          <div className="space-y-3">
            {data.notifications.slice(0, 4).map((n) => (
              <div key={n.id} className="rounded-lg border border-slate-100 p-3 bg-[#F9FAFB]">
                <p className="text-sm font-semibold text-[#111827]">{n.title}</p>
                <p className="text-xs text-[#4B5563] mt-0.5">{n.message}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recently Viewed */}
      {data.recentViews.length > 0 && (
        <div className="card-surface p-5">
          <h2 className="font-display font-bold text-base text-[#0D2B5A] mb-3 flex items-center gap-2">
            <Eye className="w-4 h-4 text-[#2563EB]" /> Recently Viewed Colleges
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {data.recentViews.map((rv) => (
              <Link key={rv.id} to={`/colleges/${rv.slug}`} className="rounded-lg border border-slate-200 p-3 hover:border-[#2563EB] transition">
                <p className="text-sm font-bold text-[#111827] truncate">{rv.name}</p>
                <p className="text-xs text-[#6B7280]">{rv.city}, {rv.state} · {rv.stream}</p>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Recommended Colleges */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-lg font-bold text-[#111827]">Recommended for You</h2>
          <Link to="/colleges" className="text-xs font-semibold text-[#2563EB] inline-flex items-center gap-1 hover:underline">
            Explore more <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {data.recommendedColleges.slice(0, 4).map((c) => (
            <CollegeCard key={c.id} college={c} compact />
          ))}
        </div>
      </div>
    </div>
  );
};
