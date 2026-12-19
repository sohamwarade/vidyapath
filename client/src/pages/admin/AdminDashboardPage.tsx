import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Users,
  Building2,
  BookOpen,
  ClipboardList,
  MessageSquare,
  Clock,
  FileText,
  UserPlus,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { apiFetch } from '../../lib/api';
import { Badge } from '../../components/ui';
import { formatDate } from '../../lib/format';

interface AdminDashboardData {
  kpis: {
    totalStudents: number;
    totalColleges: number;
    totalCourses: number;
    totalExams: number;
    totalEnquiries: number;
    pendingEnquiries: number;
    publishedArticles: number;
    recentRegistrationsCount: number;
  };
  charts: {
    monthlySeries: Array<{ label: string; registrations: number; enquiries: number; activity: number }>;
    topViewedColleges: Array<{ name: string; fullName: string; views: number }>;
    popularCourses: Array<{ name: string; colleges: number; enquiries: number }>;
    enquiryStatusCounts: Array<{ status: string; count: number }>;
  };
  recentRegistrations: Array<{ id: string; fullName: string; email: string; createdAt: string; status: string }>;
  recentEnquiries: Array<{
    id: string;
    studentName: string;
    email: string;
    status: string;
    createdAt: string;
    college?: { name: string } | null;
    course?: { name: string } | null;
  }>;
}

export const AdminDashboardPage: React.FC = () => {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: () => apiFetch<AdminDashboardData>('/admin/dashboard'),
  });

  if (isLoading || !data) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => <div key={n} className="h-28 card-surface animate-pulse" />)}
      </div>
    );
  }

  const kpis = [
    { label: 'Total Students', value: data.kpis.totalStudents, icon: Users, color: 'text-[#2563EB] bg-[#EFF6FF]' },
    { label: 'Total Colleges', value: data.kpis.totalColleges, icon: Building2, color: 'text-[#0D2B5A] bg-slate-100' },
    { label: 'Total Courses', value: data.kpis.totalCourses, icon: BookOpen, color: 'text-[#15803D] bg-green-50' },
    { label: 'Examinations', value: data.kpis.totalExams, icon: ClipboardList, color: 'text-[#D97706] bg-[#FEF8EB]' },
    { label: 'Total Enquiries', value: data.kpis.totalEnquiries, icon: MessageSquare, color: 'text-[#2563EB] bg-[#EFF6FF]' },
    { label: 'Pending Enquiries', value: data.kpis.pendingEnquiries, icon: Clock, color: 'text-[#EF4444] bg-red-50' },
    { label: 'Published Articles', value: data.kpis.publishedArticles, icon: FileText, color: 'text-[#0D2B5A] bg-slate-100' },
    { label: 'Recent Registrations', value: data.kpis.recentRegistrationsCount, icon: UserPlus, color: 'text-[#15803D] bg-green-50' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#111827]">Analytics Overview</h1>
          <p className="text-sm text-[#6B7280]">Live PostgreSQL platform metrics, registrations, enquiries, and college views.</p>
        </div>
        <div className="flex gap-2">
          <Link to="/admin/colleges" className="btn-primary text-xs">Manage Colleges</Link>
          <Link to="/admin/enquiries" className="btn-amber text-xs">View Enquiries</Link>
        </div>
      </div>

      {/* 8 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="card-surface p-5 flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#6B7280]">{label}</p>
              <p className="font-display text-3xl font-extrabold text-[#111827] mt-1">{value}</p>
            </div>
            <div className={`flex h-10 w-10 items-center justify-center rounded-xl shrink-0 ${color}`}>
              <Icon className="w-5 h-5" />
            </div>
          </div>
        ))}
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="card-surface p-5">
          <h2 className="font-display font-bold text-base text-[#0D2B5A] mb-4">Monthly Activity: Registrations & Enquiries</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.charts.monthlySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Area type="monotone" dataKey="registrations" name="Registrations" stroke="#2563EB" fill="#DBEAFE" strokeWidth={2} />
                <Area type="monotone" dataKey="enquiries" name="Enquiries" stroke="#0D2B5A" fill="#CBD5E1" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card-surface p-5">
          <h2 className="font-display font-bold text-base text-[#0D2B5A] mb-4">Most Viewed Colleges</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.charts.topViewedColleges} layout="vertical" margin={{ left: 10, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis type="number" tick={{ fontSize: 12 }} />
                <YAxis dataKey="name" type="category" width={110} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="views" name="Views" fill="#2563EB" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="card-surface p-5">
          <h2 className="font-display font-bold text-base text-[#0D2B5A] mb-4">Popular Courses (Colleges Offering)</h2>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.charts.popularCourses}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="colleges" name="Colleges" fill="#0D2B5A" radius={[6, 6, 0, 0]} />
                <Bar dataKey="enquiries" name="Enquiries" fill="#FFC107" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card-surface p-5">
          <h2 className="font-display font-bold text-base text-[#0D2B5A] mb-4">Enquiries by Status</h2>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.charts.enquiryStatusCounts}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="status" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" name="Enquiries" fill="#3B82F6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Tables */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="card-surface p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display font-bold text-base text-[#0D2B5A]">Recent Student Registrations</h2>
            <Link to="/admin/users" className="text-xs font-semibold text-[#2563EB] hover:underline">Manage →</Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#F1F5F9] uppercase text-[#4B5563]">
                <tr>
                  <th className="px-3 py-2">Name</th>
                  <th className="px-3 py-2">Email</th>
                  <th className="px-3 py-2">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.recentRegistrations.map((u) => (
                  <tr key={u.id}>
                    <td className="px-3 py-2.5 font-semibold text-[#111827]">{u.fullName}</td>
                    <td className="px-3 py-2.5 text-[#4B5563]">{u.email}</td>
                    <td className="px-3 py-2.5 text-[#6B7280]">{formatDate(u.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card-surface p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display font-bold text-base text-[#0D2B5A]">Recent Enquiries</h2>
            <Link to="/admin/enquiries" className="text-xs font-semibold text-[#2563EB] hover:underline">Manage →</Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#F1F5F9] uppercase text-[#4B5563]">
                <tr>
                  <th className="px-3 py-2">Student</th>
                  <th className="px-3 py-2">College</th>
                  <th className="px-3 py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.recentEnquiries.map((e) => (
                  <tr key={e.id}>
                    <td className="px-3 py-2.5 font-semibold text-[#111827]">{e.studentName}</td>
                    <td className="px-3 py-2.5 text-[#4B5563] truncate max-w-[160px]">{e.college?.name || 'General'}</td>
                    <td className="px-3 py-2.5"><Badge variant={e.status === 'RESOLVED' ? 'green' : 'blue'}>{e.status}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
