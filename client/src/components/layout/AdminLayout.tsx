import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  BookOpen,
  ClipboardList,
  BarChart3,
  Megaphone,
  MessageSquare,
  Users,
  FileText,
  Image,
  Settings,
  LogOut,
  ExternalLink,
  Menu,
  X,
  ShieldCheck,
} from 'lucide-react';
import { BrandLogo } from '../ui/BrandLogo';
import { useAuth } from '../../context/AuthContext';

const adminNav = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/colleges', label: 'Colleges', icon: Building2 },
  { to: '/admin/courses', label: 'Courses', icon: BookOpen },
  { to: '/admin/exams', label: 'Examinations', icon: ClipboardList },
  { to: '/admin/cutoffs', label: 'Cutoffs & CSV', icon: BarChart3 },
  { to: '/admin/admissions', label: 'Admissions', icon: Megaphone },
  { to: '/admin/enquiries', label: 'Enquiries', icon: MessageSquare },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/content', label: 'Content CMS', icon: FileText },
  { to: '/admin/media', label: 'Media Library', icon: Image },
  { to: '/admin/settings', label: 'Settings & Logs', icon: Settings },
];

export const AdminLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#0D2B5A] text-white">
      <div className="flex items-center justify-between px-5 h-16 border-b border-white/10">
        <Link to="/admin" className="flex items-center gap-2">
          <BrandLogo dark />
        </Link>
        <button
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1 text-slate-300 hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="px-4 py-3 border-b border-white/10 bg-[#091f42]">
        <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#FFC107]">
          <ShieldCheck className="w-3.5 h-3.5" /> Admin Management Console
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {adminNav.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                isActive
                  ? 'bg-[#2563EB] text-white shadow-sm'
                  : 'text-[#BFDBFE] hover:bg-white/10 hover:text-white'
              }`
            }
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-white/10 space-y-2">
        <Link
          to="/"
          target="_blank"
          className="flex items-center justify-center gap-2 rounded-lg border border-white/20 px-3 py-2 text-xs font-semibold text-[#BFDBFE] hover:bg-white/10 hover:text-white transition"
        >
          <ExternalLink className="w-3.5 h-3.5" /> View Public Portal
        </Link>
        <button
          type="button"
          onClick={() => {
            logout();
            navigate('/admin/login');
          }}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-xs font-semibold text-red-200 hover:bg-red-500/20 hover:text-white transition"
        >
          <LogOut className="w-3.5 h-3.5" /> Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F1F5F9] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">{sidebarContent}</aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/50" onClick={() => setSidebarOpen(false)} />
          <aside className="relative z-10 w-64 h-full">{sidebarContent}</aside>
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden rounded-lg p-2 text-[#374151] hover:bg-[#F1F5F9]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden sm:block">
              <p className="text-sm font-bold text-[#111827]">VidyaPath Administration</p>
              <p className="text-[11px] text-[#6B7280]">Manage colleges, courses, exams, cutoffs & enquiries</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-semibold text-[#111827]">{user?.fullName}</p>
              <p className="text-[11px] text-[#2563EB] font-medium">{user?.adminRoleName || 'Administrator'}</p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0D2B5A] text-[#FFC107] font-bold text-sm">
              {user?.fullName?.charAt(0).toUpperCase() || 'A'}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
