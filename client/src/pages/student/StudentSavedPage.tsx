import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Trash2, Bookmark } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { CollegeSummary, CourseSummary } from '../../types';
import { CollegeCard } from '../../components/college/CollegeCard';
import { Badge, EmptyState } from '../../components/ui';
import { useToast } from '../../context/ToastContext';

export const StudentSavedPage: React.FC = () => {
  const { showToast } = useToast();
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['student-dashboard'],
    queryFn: () => apiFetch<{ favourites: CollegeSummary[]; savedCourses: CourseSummary[] }>('/student/dashboard'),
  });

  const removeCollege = async (id: string) => {
    await apiFetch(`/student/favourites/${id}`, { method: 'POST' });
    showToast('Removed from saved colleges', 'info');
    qc.invalidateQueries({ queryKey: ['student-dashboard'] });
  };

  const removeCourse = async (id: string) => {
    await apiFetch(`/student/saved-courses/${id}`, { method: 'POST' });
    showToast('Removed from saved courses', 'info');
    qc.invalidateQueries({ queryKey: ['student-dashboard'] });
  };

  if (isLoading) return <div className="h-64 card-surface animate-pulse" />;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#111827]">Saved Colleges & Courses</h1>
        <p className="text-sm text-[#6B7280] mt-1">Manage your personal shortlist across institutes and degree programmes.</p>
      </div>

      <section className="space-y-4">
        <h2 className="font-display font-bold text-lg text-[#0D2B5A]">Saved Colleges ({data?.favourites.length || 0})</h2>
        {data && data.favourites.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {data.favourites.map((c) => (
              <CollegeCard key={c.id} college={{ ...c, isSaved: true }} onSaveToggle={removeCollege} compact />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<Bookmark className="w-6 h-6" />}
            title="No saved colleges yet"
            description="Bookmark colleges while browsing the directory to keep them handy here."
            action={<Link to="/colleges" className="btn-primary">Browse Colleges</Link>}
          />
        )}
      </section>

      <section className="space-y-4">
        <h2 className="font-display font-bold text-lg text-[#0D2B5A]">Saved Courses ({data?.savedCourses.length || 0})</h2>
        {data && data.savedCourses.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.savedCourses.map((course) => (
              <div key={course.id} className="card-surface p-4 flex items-center justify-between gap-3">
                <div>
                  <Badge variant="blue">{course.stream}</Badge>
                  <Link to={`/courses/${course.slug}`} className="mt-1.5 block font-display font-bold text-sm text-[#111827] hover:text-[#2563EB]">
                    {course.name}
                  </Link>
                  <p className="text-xs text-[#6B7280]">{course.level} · {course.duration}</p>
                </div>
                <button onClick={() => removeCourse(course.id)} className="p-2 rounded-lg text-[#6B7280] hover:bg-red-50 hover:text-[#EF4444]">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState title="No saved courses yet" description="Save courses to compare degree options later." action={<Link to="/courses" className="btn-secondary">Browse Courses</Link>} />
        )}
      </section>
    </div>
  );
};
