import React from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  User,
  Bookmark,
  FileText,
  MessageSquare,
  Bell,
} from 'lucide-react';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { useAuth } from '../../context/AuthContext';

const studentLinks = [
  { to: '/student/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/student/profile', label: 'My Profile', icon: User },
  { to: '/student/saved', label: 'Saved Colleges & Courses', icon: Bookmark },
  { to: '/student/applications', label: 'Applications', icon: FileText },
  { to: '/student/enquiries', label: 'My Enquiries', icon: MessageSquare },
  { to: '/student/notifications', label: 'Notifications', icon: Bell },
];

export const StudentLayout: React.FC = () => {
  const { user } = useAuth();

  return (
    <div className="min-h-screen flex flex-col bg-[#F9FAFB]">
      <Navbar />
      <div className="container-page flex-1 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-6 items-start">
          <aside className="card-surface p-4 lg:sticky lg:top-24">
            <div className="flex items-center gap-3 pb-4 mb-4 border-b border-slate-100">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-gradient text-white font-display font-bold text-lg shrink-0">
                {user?.fullName.charAt(0).toUpperCase() || 'S'}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#111827] truncate">{user?.fullName}</p>
                <p className="text-xs text-[#6B7280] truncate">{user?.email}</p>
              </div>
            </div>
            <nav className="space-y-1">
              {studentLinks.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                      isActive
                        ? 'bg-[#EFF6FF] text-[#1D4ED8] font-semibold'
                        : 'text-[#4B5563] hover:bg-[#F1F5F9] hover:text-[#111827]'
                    }`
                  }
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{label}</span>
                </NavLink>
              ))}
            </nav>
          </aside>
          <main className="min-w-0">
            <Outlet />
          </main>
        </div>
      </div>
      <Footer />
    </div>
  );
};
