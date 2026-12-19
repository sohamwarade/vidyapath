import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Modal } from '../ui';
import { apiFetch } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const enquirySchema = z.object({
  studentName: z.string().min(2, 'Please enter your full name'),
  email: z.string().email('Please enter a valid email'),
  phone: z.string().min(8, 'Enter a valid phone number'),
  courseId: z.string().optional(),
  courseText: z.string().optional(),
  message: z.string().min(5, 'Please share your question (min 5 chars)'),
});

type EnquiryForm = z.infer<typeof enquirySchema>;

interface EnquiryModalProps {
  open: boolean;
  onClose: () => void;
  collegeId: string;
  collegeName: string;
  courses?: Array<{ id: string; name: string }>;
}

export const EnquiryModal: React.FC<EnquiryModalProps> = ({
  open,
  onClose,
  collegeId,
  collegeName,
  courses = [],
}) => {
  const { user } = useAuth();
  const { showToast } = useToast();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<EnquiryForm>({
    resolver: zodResolver(enquirySchema),
    defaultValues: {
      studentName: user?.fullName || '',
      email: user?.email || '',
      phone: user?.phone || '',
      message: '',
    },
  });

  const onSubmit = async (data: EnquiryForm) => {
    try {
      const selectedCourse = courses.find((c) => c.id === data.courseId);
      await apiFetch(`/colleges/${collegeId}/enquiries`, {
        method: 'POST',
        body: JSON.stringify({
          ...data,
          courseText: selectedCourse?.name || data.courseText || undefined,
        }),
      });
      showToast('Enquiry submitted! Track updates from your student dashboard.', 'success');
      reset();
      onClose();
    } catch (err) {
      showToast((err as Error).message || 'Could not submit enquiry', 'error');
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Enquire About Admission"
      subtitle={collegeName}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="label-field">Full Name *</label>
          <input className="input-field" placeholder="Your full name" {...register('studentName')} />
          {errors.studentName && <p className="text-xs text-[#EF4444] mt-1">{errors.studentName.message}</p>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="label-field">Email *</label>
            <input type="email" className="input-field" placeholder="you@example.com" {...register('email')} />
            {errors.email && <p className="text-xs text-[#EF4444] mt-1">{errors.email.message}</p>}
          </div>
          <div>
            <label className="label-field">Phone Number *</label>
            <input className="input-field" placeholder="+91 98765 43210" {...register('phone')} />
            {errors.phone && <p className="text-xs text-[#EF4444] mt-1">{errors.phone.message}</p>}
          </div>
        </div>

        <div>
          <label className="label-field">Course of Interest</label>
          {courses.length > 0 ? (
            <select className="input-field" {...register('courseId')}>
              <option value="">Select a course</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          ) : (
            <input className="input-field" placeholder="e.g., B.Tech CSE, MBA" {...register('courseText')} />
          )}
        </div>

        <div>
          <label className="label-field">Your Question *</label>
          <textarea
            rows={4}
            className="input-field"
            placeholder="Ask about fees, eligibility, hostel, cutoffs, or counselling timelines..."
            {...register('message')}
          />
          {errors.message && <p className="text-xs text-[#EF4444] mt-1">{errors.message.message}</p>}
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className="btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={isSubmitting} className="btn-primary">
            {isSubmitting ? 'Submitting...' : 'Submit Enquiry'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
