import React, { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../../lib/api';
import { User } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export const StudentProfilePage: React.FC = () => {
  const { refreshUser } = useAuth();
  const { showToast } = useToast();
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['student-profile'],
    queryFn: () => apiFetch<{ user: User }>('/student/profile'),
  });

  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    dateOfBirth: '',
    state: '',
    city: '',
    educationLevel: '',
    preferredStream: '',
    preferredCourse: '',
    entranceExam: '',
    examScore: '',
    examScoreType: 'PERCENTILE',
    category: '',
    bio: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (data?.user) {
      const p = data.user.studentProfile;
      setForm({
        fullName: data.user.fullName || '',
        phone: data.user.phone || '',
        dateOfBirth: p?.dateOfBirth ? p.dateOfBirth.slice(0, 10) : '',
        state: p?.state || '',
        city: p?.city || '',
        educationLevel: p?.educationLevel || '',
        preferredStream: p?.preferredStream || '',
        preferredCourse: p?.preferredCourse || '',
        entranceExam: p?.entranceExam || '',
        examScore: p?.examScore != null ? String(p.examScore) : '',
        examScoreType: p?.examScoreType || 'PERCENTILE',
        category: p?.category || '',
        bio: p?.bio || '',
      });
    }
  }, [data]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiFetch<{ message: string }>('/student/profile', {
        method: 'PATCH',
        body: JSON.stringify(form),
      });
      showToast(res.message, 'success');
      qc.invalidateQueries({ queryKey: ['student-profile'] });
      qc.invalidateQueries({ queryKey: ['student-dashboard'] });
      refreshUser();
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (isLoading) return <div className="h-96 card-surface animate-pulse" />;

  return (
    <form onSubmit={handleSubmit} className="card-surface p-6 sm:p-8 space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#111827]">Student Profile</h1>
        <p className="text-sm text-[#6B7280] mt-1">Keep your academic details updated for relevant college suggestions.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="label-field">Full Name *</label>
          <input required className="input-field" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
        </div>
        <div>
          <label className="label-field">Email Address (read-only)</label>
          <input disabled className="input-field bg-[#F1F5F9]" value={data?.user.email || ''} />
        </div>
        <div>
          <label className="label-field">Phone Number</label>
          <input className="input-field" placeholder="+91 98765 43210" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        </div>
        <div>
          <label className="label-field">Date of Birth</label>
          <input type="date" className="input-field" value={form.dateOfBirth} onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })} />
        </div>
        <div>
          <label className="label-field">State</label>
          <input className="input-field" placeholder="e.g. Maharashtra" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
        </div>
        <div>
          <label className="label-field">City</label>
          <input className="input-field" placeholder="e.g. Pune" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
        </div>
        <div>
          <label className="label-field">Current Education Level</label>
          <select className="input-field" value={form.educationLevel} onChange={(e) => setForm({ ...form, educationLevel: e.target.value })}>
            <option value="">Select</option>
            <option value="Class 11">Class 11</option>
            <option value="Class 12 (PCM)">Class 12 (PCM)</option>
            <option value="Class 12 (PCB)">Class 12 (PCB)</option>
            <option value="Class 12 (Commerce)">Class 12 (Commerce)</option>
            <option value="Class 12 (Arts)">Class 12 (Arts)</option>
            <option value="Undergraduate">Undergraduate</option>
            <option value="Final Year Graduate">Final Year Graduate</option>
            <option value="Graduate">Graduate</option>
          </select>
        </div>
        <div>
          <label className="label-field">Preferred Stream</label>
          <select className="input-field" value={form.preferredStream} onChange={(e) => setForm({ ...form, preferredStream: e.target.value })}>
            <option value="">Select</option>
            {['Engineering', 'Management', 'Medical', 'Law', 'Design', 'Science', 'Commerce', 'Arts and Humanities'].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label-field">Preferred Course</label>
          <input className="input-field" placeholder="e.g. B.Tech Computer Science, MBA" value={form.preferredCourse} onChange={(e) => setForm({ ...form, preferredCourse: e.target.value })} />
        </div>
        <div>
          <label className="label-field">Entrance Examination</label>
          <select className="input-field" value={form.entranceExam} onChange={(e) => setForm({ ...form, entranceExam: e.target.value })}>
            <option value="">Select</option>
            {['JEE Main', 'JEE Advanced', 'MHT CET', 'NEET UG', 'CAT', 'GATE', 'CUET UG', 'CLAT'].map((ex) => (
              <option key={ex} value={ex}>{ex}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label-field">Entrance Exam Score / Percentile / Rank</label>
          <div className="flex gap-2">
            <input type="number" step="any" className="input-field" placeholder="e.g. 98.4" value={form.examScore} onChange={(e) => setForm({ ...form, examScore: e.target.value })} />
            <select className="input-field w-36 shrink-0" value={form.examScoreType} onChange={(e) => setForm({ ...form, examScoreType: e.target.value })}>
              <option value="PERCENTILE">Percentile</option>
              <option value="RANK">Rank</option>
              <option value="SCORE">Score</option>
            </select>
          </div>
        </div>
        <div>
          <label className="label-field">Category (Voluntary)</label>
          <select className="input-field" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
            <option value="">Prefer not to say</option>
            <option value="General">General</option>
            <option value="EWS">EWS</option>
            <option value="OBC-NCL">OBC-NCL</option>
            <option value="SC">SC</option>
            <option value="ST">ST</option>
          </select>
        </div>
      </div>

      <div>
        <label className="label-field">Short Note / Goals</label>
        <textarea rows={3} className="input-field" placeholder="Share preferred cities, budget, or career goals..." value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
      </div>

      <div className="flex justify-end">
        <button type="submit" disabled={saving} className="btn-primary px-6">
          {saving ? 'Saving...' : 'Save Profile'}
        </button>
      </div>
    </form>
  );
};
