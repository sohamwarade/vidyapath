import React from 'react';
import { Navigate, Route, Routes, Link } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { PublicLayout } from './components/layout/PublicLayout';
import { StudentLayout } from './components/layout/StudentLayout';
import { AdminLayout } from './components/layout/AdminLayout';

import { HomePage } from './pages/HomePage';
import { CollegesPage } from './pages/CollegesPage';
import { CollegeDetailPage } from './pages/CollegeDetailPage';
import { ComparePage } from './pages/ComparePage';
import { CoursesPage } from './pages/CoursesPage';
import { CourseDetailPage } from './pages/CourseDetailPage';
import { ExamsPage } from './pages/ExamsPage';
import { ExamDetailPage } from './pages/ExamDetailPage';
import { AdmissionsPage } from './pages/AdmissionsPage';
import { AdmissionDetailPage } from './pages/AdmissionDetailPage';
import { PredictorPage } from './pages/PredictorPage';
import { ArticlesPage } from './pages/ArticlesPage';
import { ArticleDetailPage } from './pages/ArticleDetailPage';
import { StaticContentPage } from './pages/StaticContentPage';
import { ContactPage } from './pages/ContactPage';

import {
  LoginPage,
  RegisterPage,
  ForgotPasswordPage,
  ResetPasswordPage,
  VerifyEmailPage,
} from './pages/auth/AuthPages';

import { StudentDashboardPage } from './pages/student/StudentDashboardPage';
import { StudentProfilePage } from './pages/student/StudentProfilePage';
import { StudentSavedPage } from './pages/student/StudentSavedPage';
import { StudentApplicationsPage } from './pages/student/StudentApplicationsPage';
import { StudentEnquiriesPage } from './pages/student/StudentEnquiriesPage';
import { StudentNotificationsPage } from './pages/student/StudentNotificationsPage';

import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminCollegesPage } from './pages/admin/AdminCollegesPage';
import { AdminCoursesPage } from './pages/admin/AdminCoursesPage';
import { AdminExamsPage } from './pages/admin/AdminExamsPage';
import { AdminCutoffsPage } from './pages/admin/AdminCutoffsPage';
import { AdminAdmissionsPage } from './pages/admin/AdminAdmissionsPage';
import { AdminEnquiriesPage } from './pages/admin/AdminEnquiriesPage';
import { AdminUsersPage } from './pages/admin/AdminUsersPage';
import { AdminContentPage } from './pages/admin/AdminContentPage';
import { AdminMediaPage } from './pages/admin/AdminMediaPage';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage';

const RequireStudent: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center text-sm text-[#4B5563]">Loading session...</div>;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
};

const RequireAdmin: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center text-sm text-[#4B5563]">Verifying administrator session...</div>;
  if (!user) return <Navigate to="/admin/login" replace />;
  if (user.role !== 'ADMIN') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F1F5F9] px-4">
        <div className="card-surface max-w-md w-full p-8 text-center space-y-4">
          <h1 className="font-display text-2xl font-extrabold text-[#0D2B5A]">Access Restricted</h1>
          <p className="text-sm text-[#4B5563]">This management console is restricted to authorized administrators.</p>
          <div className="flex justify-center gap-3">
            <Link to="/student/dashboard" className="btn-primary">Student Dashboard</Link>
            <Link to="/" className="btn-secondary">Home</Link>
          </div>
        </div>
      </div>
    );
  }
  return <>{children}</>;
};

export default function App() {
  return (
    <Routes>
      {/* Independent Admin Auth */}
      <Route path="/admin/login" element={<LoginPage adminMode />} />

      {/* Independent Admin Panel */}
      <Route
        path="/admin"
        element={
          <RequireAdmin>
            <AdminLayout />
          </RequireAdmin>
        }
      >
        <Route index element={<AdminDashboardPage />} />
        <Route path="colleges" element={<AdminCollegesPage />} />
        <Route path="courses" element={<AdminCoursesPage />} />
        <Route path="exams" element={<AdminExamsPage />} />
        <Route path="cutoffs" element={<AdminCutoffsPage />} />
        <Route path="admissions" element={<AdminAdmissionsPage />} />
        <Route path="enquiries" element={<AdminEnquiriesPage />} />
        <Route path="users" element={<AdminUsersPage />} />
        <Route path="content" element={<AdminContentPage />} />
        <Route path="media" element={<AdminMediaPage />} />
        <Route path="settings" element={<AdminSettingsPage />} />
      </Route>

      {/* Protected Student Dashboard */}
      <Route
        path="/student"
        element={
          <RequireStudent>
            <StudentLayout />
          </RequireStudent>
        }
      >
        <Route index element={<Navigate to="/student/dashboard" replace />} />
        <Route path="dashboard" element={<StudentDashboardPage />} />
        <Route path="profile" element={<StudentProfilePage />} />
        <Route path="saved" element={<StudentSavedPage />} />
        <Route path="applications" element={<StudentApplicationsPage />} />
        <Route path="enquiries" element={<StudentEnquiriesPage />} />
        <Route path="notifications" element={<StudentNotificationsPage />} />
      </Route>

      {/* Public Website */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/colleges" element={<CollegesPage />} />
        <Route path="/colleges/:slug" element={<CollegeDetailPage />} />
        <Route path="/compare" element={<ComparePage />} />
        <Route path="/courses" element={<CoursesPage />} />
        <Route path="/courses/:slug" element={<CourseDetailPage />} />
        <Route path="/exams" element={<ExamsPage />} />
        <Route path="/exams/:slug" element={<ExamDetailPage />} />
        <Route path="/admissions" element={<AdmissionsPage />} />
        <Route path="/admissions/:slug" element={<AdmissionDetailPage />} />
        <Route path="/predictor" element={<PredictorPage />} />
        <Route path="/articles" element={<ArticlesPage />} />
        <Route path="/articles/:slug" element={<ArticleDetailPage />} />
        <Route path="/about" element={<StaticContentPage slug="about" fallbackTitle="About VidyaPath" />} />
        <Route path="/privacy" element={<StaticContentPage slug="privacy" fallbackTitle="Privacy Policy" />} />
        <Route path="/terms" element={<StaticContentPage slug="terms" fallbackTitle="Terms & Conditions" />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route
          path="*"
          element={
            <div className="container-page py-24 text-center space-y-4">
              <h1 className="font-display text-4xl font-extrabold text-[#0D2B5A]">404</h1>
              <p className="text-sm text-[#4B5563]">The page you are looking for does not exist.</p>
              <Link to="/" className="btn-primary inline-flex">Return Home</Link>
            </div>
          }
        />
      </Route>
    </Routes>
  );
}
