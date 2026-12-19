import React, { useState } from 'react';
import { Mail, Phone, MapPin } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useToast } from '../context/ToastContext';

export const ContactPage: React.FC = () => {
  const { showToast } = useToast();
  const [form, setForm] = useState({ studentName: '', email: '', phone: '', message: '' });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await apiFetch<{ message: string }>('/public/contact', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      showToast(res.message, 'success');
      setForm({ studentName: '', email: '', phone: '', message: '' });
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#F9FAFB] pb-20">
      <section className="bg-[#0D2B5A] text-white py-10">
        <div className="container-page">
          <h1 className="font-display text-3xl font-extrabold text-white">Contact VidyaPath</h1>
          <p className="mt-1.5 text-sm text-[#BFDBFE]">Have questions about admissions, data corrections, or partnerships? Send us a message.</p>
        </div>
      </section>
      <div className="container-page mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-4">
          <div className="card-surface p-6 space-y-4">
            <h2 className="font-display font-bold text-lg text-[#0D2B5A]">Reach Our Team</h2>
            <div className="flex items-start gap-3 text-sm text-[#374151]">
              <Mail className="w-5 h-5 text-[#2563EB] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[#111827]">Email</p>
                <p>support@vidyapath.in</p>
              </div>
            </div>
            <div className="flex items-start gap-3 text-sm text-[#374151]">
              <Phone className="w-5 h-5 text-[#2563EB] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[#111827]">Phone</p>
                <p>+91 20 4000 1234</p>
              </div>
            </div>
            <div className="flex items-start gap-3 text-sm text-[#374151]">
              <MapPin className="w-5 h-5 text-[#2563EB] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[#111827]">Office</p>
                <p>Baner Road, Pune, Maharashtra 411045, India</p>
              </div>
            </div>
          </div>
        </div>
        <div className="lg:col-span-7">
          <form onSubmit={handleSubmit} className="card-surface p-6 sm:p-8 space-y-4">
            <h2 className="font-display font-bold text-xl text-[#111827]">Send a Message</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label-field">Full Name *</label>
                <input required className="input-field" value={form.studentName} onChange={(e) => setForm({ ...form, studentName: e.target.value })} />
              </div>
              <div>
                <label className="label-field">Phone Number *</label>
                <input required className="input-field" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
            </div>
            <div>
              <label className="label-field">Email *</label>
              <input required type="email" className="input-field" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div>
              <label className="label-field">Message *</label>
              <textarea required rows={5} className="input-field" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
            </div>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Sending...' : 'Send Message'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
