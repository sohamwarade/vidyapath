import React, { useState, useRef, useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  Menu,
  X,
  User as UserIcon,
  LayoutDashboard,
  ShieldCheck,
  LogOut,
  Bookmark,
  FileCheck2,
} from 'lucide-react';
import { BrandLogo } from '../ui/BrandLogo';
import { useAuth } from '../../context/AuthContext';

const STREAMS = ['Engineering', 'Management', 'Medical', 'Law', 'Design', 'Science', 'Commerce', 'Arts and Humanities'];
const POPULAR_EXAMS = [
  { name: 'JEE Main', slug: 'jee-main' },
  { name: 'JEE Advanced', slug: 'jee-advanced' },
  { name: 'MHT CET', slug: 'mht-cet' },
  { name: 'NEET UG', slug: 'neet-ug' },
  { name: 'CAT', slug: 'cat' },
  { name: 'GATE', slug: 'gate' },
  { name: 'CUET UG', slug: 'cuet-ug' },
  { name: 'CLAT', slug: 'clat' },
];

export const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const navRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `px-2.5 py-1.5 text-sm font-medium rounded-md transition whitespace-nowrap ${
      isActive ? 'text-[#FDE047] bg-white/10' : 'text-slate-100 hover:text-white hover:bg-white/10'
    }`;

  return (
    <header ref={navRef} className="sticky top-0 z-40 bg-[#0D2B5A] text-white border-b border-white/10 shadow-sm">
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <Link to="/" onClick={() => setMobileOpen(false)} className="shrink-0">
          <BrandLogo dark />
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-0.5" aria-label="Main navigation">
          <NavLink to="/" end className={linkClass}>
            Home
          </NavLink>

          {/* Colleges Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu(openMenu === 'colleges' ? null : 'colleges')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-sm font-medium text-slate-100 hover:text-white hover:bg-white/10 rounded-md whitespace-nowrap"
            >
              Colleges <ChevronDown className="w-3.5 h-3.5" />
            </button>
            {openMenu === 'colleges' && (
              <div className="absolute left-0 top-full mt-2 w-72 rounded-xl bg-white text-[#111827] border border-slate-200 shadow-xl p-3 grid grid-cols-2 gap-1">
                {STREAMS.map((s) => (
                  <Link
                    key={s}
                    to={`/colleges?stream=${encodeURIComponent(s)}`}
                    onClick={() => setOpenMenu(null)}
                    className="rounded-lg px-2.5 py-2 text-xs font-medium text-[#374151] hover:bg-[#EFF6FF] hover:text-[#1D4ED8]"
                  >
                    {s}
                  </Link>
                ))}
                <div className="col-span-2 border-t border-slate-100 mt-1 pt-2 flex justify-between px-2">
                  <Link
                    to="/colleges"
                    onClick={() => setOpenMenu(null)}
                    className="text-xs font-bold text-[#2563EB] hover:underline"
                  >
                    View all colleges →
                  </Link>
                  <Link
                    to="/compare"
                    onClick={() => setOpenMenu(null)}
                    className="text-xs font-semibold text-[#0D2B5A] hover:underline"
                  >
                    Compare
                  </Link>
                </div>
              </div>
            )}
          </div>

          <NavLink to="/courses" className={linkClass}>
            Courses
          </NavLink>

          {/* Exams Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu(openMenu === 'exams' ? null : 'exams')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-sm font-medium text-slate-100 hover:text-white hover:bg-white/10 rounded-md whitespace-nowrap"
            >
              Exams <ChevronDown className="w-3.5 h-3.5" />
            </button>
            {openMenu === 'exams' && (
              <div className="absolute left-0 top-full mt-2 w-64 rounded-xl bg-white text-[#111827] border border-slate-200 shadow-xl p-3">
                <div className="grid grid-cols-2 gap-1">
                  {POPULAR_EXAMS.map((ex) => (
                    <Link
                      key={ex.slug}
                      to={`/exams/${ex.slug}`}
                      onClick={() => setOpenMenu(null)}
                      className="rounded-lg px-2.5 py-2 text-xs font-medium text-[#374151] hover:bg-[#EFF6FF] hover:text-[#1D4ED8]"
                    >
                      {ex.name}
                    </Link>
                  ))}
                </div>
                <div className="border-t border-slate-100 mt-2 pt-2 px-2">
                  <Link
                    to="/exams"
                    onClick={() => setOpenMenu(null)}
                    className="text-xs font-bold text-[#2563EB] hover:underline"
                  >
                    Browse all exams →
                  </Link>
                </div>
              </div>
            )}
          </div>

          <NavLink to="/admissions" className={linkClass}>
            Admissions
          </NavLink>
          <NavLink to="/predictor" className={linkClass}>
            College Predictor
          </NavLink>
          <NavLink to="/articles" className={linkClass}>
            News & Articles
          </NavLink>
        </nav>

        {/* Desktop Actions */}
        <div className="hidden lg:flex items-center gap-2 shrink-0">
          {user ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenMenu(openMenu === 'user' ? null : 'user')}
                className="inline-flex items-center gap-2 rounded-lg bg-white/10 px-3 py-1.5 text-sm font-medium text-white hover:bg-white/20"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#FFC107] text-[#0D2B5A] text-xs font-bold">
                  {user.fullName.charAt(0).toUpperCase()}
                </span>
                <span className="max-w-[110px] truncate">{user.fullName.split(' ')[0]}</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
              {openMenu === 'user' && (
                <div className="absolute right-0 top-full mt-2 w-56 rounded-xl bg-white text-[#111827] border border-slate-200 shadow-xl py-2">
                  <div className="px-4 py-2 border-b border-slate-100">
                    <p className="text-sm font-bold truncate">{user.fullName}</p>
                    <p className="text-xs text-[#6B7280] truncate">{user.email}</p>
                  </div>
                  <Link
                    to="/student/dashboard"
                    onClick={() => setOpenMenu(null)}
                    className="flex items-center gap-2.5 px-4 py-2 text-sm text-[#374151] hover:bg-[#EFF6FF]"
                  >
                    <LayoutDashboard className="w-4 h-4 text-[#2563EB]" /> Student Dashboard
                  </Link>
                  <Link
                    to="/student/profile"
                    onClick={() => setOpenMenu(null)}
                    className="flex items-center gap-2.5 px-4 py-2 text-sm text-[#374151] hover:bg-[#EFF6FF]"
                  >
                    <UserIcon className="w-4 h-4 text-[#2563EB]" /> My Profile
                  </Link>
                  <Link
                    to="/student/saved"
                    onClick={() => setOpenMenu(null)}
                    className="flex items-center gap-2.5 px-4 py-2 text-sm text-[#374151] hover:bg-[#EFF6FF]"
                  >
                    <Bookmark className="w-4 h-4 text-[#2563EB]" /> Saved List
                  </Link>
                  <Link
                    to="/student/enquiries"
                    onClick={() => setOpenMenu(null)}
                    className="flex items-center gap-2.5 px-4 py-2 text-sm text-[#374151] hover:bg-[#EFF6FF]"
                  >
                    <FileCheck2 className="w-4 h-4 text-[#2563EB]" /> My Enquiries
                  </Link>
                  {user.role === 'ADMIN' && (
                    <Link
                      to="/admin"
                      onClick={() => setOpenMenu(null)}
                      className="flex items-center gap-2.5 px-4 py-2 text-sm font-semibold text-[#0D2B5A] bg-[#FEF8EB] hover:bg-[#FDE047]/40"
                    >
                      <ShieldCheck className="w-4 h-4" /> Admin Panel
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      setOpenMenu(null);
                      navigate('/');
                    }}
                    className="flex w-full items-center gap-2.5 px-4 py-2 text-sm text-[#EF4444] hover:bg-red-50 border-t border-slate-100 mt-1"
                  >
                    <LogOut className="w-4 h-4" /> Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link
                to="/login"
                className="px-3 py-1.5 text-sm font-semibold text-white hover:text-[#FDE047] transition"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="rounded-lg border border-white/30 px-3 py-1.5 text-sm font-semibold text-white hover:bg-white/10 transition"
              >
                Register
              </Link>
            </>
          )}
          <Link to="/colleges" className="btn-amber py-2 px-3.5 text-xs">
            Explore Colleges
          </Link>
        </div>

        {/* Mobile menu trigger */}
        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="lg:hidden rounded-lg p-2 text-white hover:bg-white/10"
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-[#0D2B5A] border-t border-white/10 px-4 pb-5 pt-3 space-y-1">
          {[
            { to: '/', label: 'Home' },
            { to: '/colleges', label: 'Colleges' },
            { to: '/courses', label: 'Courses' },
            { to: '/exams', label: 'Exams' },
            { to: '/admissions', label: 'Admissions' },
            { to: '/predictor', label: 'College Predictor' },
            { to: '/compare', label: 'Compare Colleges' },
            { to: '/articles', label: 'News & Articles' },
          ].map((item) => (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className="block rounded-lg px-3 py-2.5 text-sm font-medium text-slate-100 hover:bg-white/10"
            >
              {item.label}
            </Link>
          ))}
          <div className="pt-3 mt-3 border-t border-white/15 flex flex-col gap-2">
            {user ? (
              <>
                <Link
                  to="/student/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="btn-primary w-full"
                >
                  Student Dashboard
                </Link>
                {user.role === 'ADMIN' && (
                  <Link
                    to="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="btn-amber w-full"
                  >
                    Admin Panel
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setMobileOpen(false);
                    navigate('/');
                  }}
                  className="rounded-lg border border-white/30 px-4 py-2 text-sm font-semibold text-white"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link to="/login" onClick={() => setMobileOpen(false)} className="rounded-lg border border-white/30 px-4 py-2 text-center text-sm font-semibold text-white">
                  Login
                </Link>
                <Link to="/register" onClick={() => setMobileOpen(false)} className="btn-amber text-center">
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
