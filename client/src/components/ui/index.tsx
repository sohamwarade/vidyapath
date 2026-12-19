import React from 'react';
import { X, Info, AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight } from 'lucide-react';
import { DataStatus } from '../../types';

export const Badge: React.FC<{
  children: React.ReactNode;
  variant?: 'blue' | 'navy' | 'amber' | 'green' | 'red' | 'gray' | 'cream';
  className?: string;
}> = ({ children, variant = 'blue', className = '' }) => {
  const styles: Record<string, string> = {
    blue: 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]',
    navy: 'bg-[#0D2B5A] text-white border-[#0D2B5A]',
    amber: 'bg-[#FEF8EB] text-[#92400E] border-[#FACC15]',
    green: 'bg-green-50 text-[#15803D] border-green-200',
    red: 'bg-red-50 text-[#B91C1C] border-red-200',
    gray: 'bg-[#F1F5F9] text-[#4B5563] border-slate-200',
    cream: 'bg-[#FEF8EB] text-[#0D2B5A] border-[#FDE047]',
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${styles[variant]} ${className}`}
    >
      {children}
    </span>
  );
};

export const DataStatusBadge: React.FC<{ status?: DataStatus; year?: number; source?: string }> = ({
  status = 'SAMPLE',
  year,
  source,
}) => {
  if (status === 'VERIFIED') {
    return (
      <span title={source || 'Verified public data'} className="inline-flex">
        <Badge variant="green">
          <CheckCircle2 className="w-3 h-3" />
          Verified{year ? ` · ${year}` : ''}
        </Badge>
      </span>
    );
  }
  return (
    <span title={source || 'Illustrative sample data — verify on official portal'} className="inline-flex">
      <Badge variant="amber">
        <Info className="w-3 h-3" />
        Sample Data{year ? ` · ${year}` : ''}
      </Badge>
    </span>
  );
};

export const DataDisclaimerBanner: React.FC<{ source?: string; year?: number; status?: DataStatus }> = ({
  source,
  year,
  status = 'SAMPLE',
}) => {
  if (status === 'VERIFIED') return null;
  return (
    <div className="flex items-start gap-2.5 rounded-lg border border-[#FACC15]/70 bg-[#FEF8EB] px-4 py-3 text-xs text-[#374151]">
      <AlertTriangle className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
      <p className="leading-relaxed">
        <strong className="text-[#111827]">Data Provenance Notice{year ? ` (${year})` : ''}:</strong>{' '}
        {source ||
          'Displayed fees, cutoffs, placement indicators, and sample admission dates are illustrative placeholders. Please confirm final figures on the official institute or conducting body website.'}
      </p>
    </div>
  );
};

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidth?: string;
  children: React.ReactNode;
}> = ({ open, onClose, title, subtitle, maxWidth = 'max-w-lg', children }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-[#0D2B5A]/50 backdrop-blur-[1px]" onClick={onClose} />
      <div
        className={`relative z-10 w-full ${maxWidth} max-h-[90vh] overflow-y-auto rounded-2xl bg-white border border-slate-200 shadow-2xl`}
        role="dialog"
        aria-modal="true"
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-slate-200 bg-white px-6 py-4">
          <div>
            <h3 className="text-lg font-bold text-[#111827]">{title}</h3>
            {subtitle && <p className="text-xs text-[#6B7280] mt-0.5">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#6B7280] hover:bg-[#F1F5F9] hover:text-[#111827]"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
};

export const ConfirmDialog: React.FC<{
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
}> = ({ open, onClose, onConfirm, title, message, confirmLabel = 'Confirm', danger = true }) => (
  <Modal open={open} onClose={onClose} title={title} maxWidth="max-w-md">
    <p className="text-sm text-[#4B5563] mb-6">{message}</p>
    <div className="flex justify-end gap-3">
      <button type="button" onClick={onClose} className="btn-secondary">
        Cancel
      </button>
      <button
        type="button"
        onClick={() => {
          onConfirm();
          onClose();
        }}
        className={`inline-flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-semibold text-white transition ${
          danger ? 'bg-[#EF4444] hover:bg-red-600' : 'bg-[#2563EB] hover:bg-[#1D4ED8]'
        }`}
      >
        {confirmLabel}
      </button>
    </div>
  </Modal>
);

export const SkeletonCard: React.FC = () => (
  <div className="card-surface overflow-hidden animate-pulse">
    <div className="h-44 bg-slate-200" />
    <div className="p-4 space-y-3">
      <div className="h-4 w-3/4 rounded bg-slate-200" />
      <div className="h-3 w-1/2 rounded bg-slate-200" />
      <div className="grid grid-cols-2 gap-2 pt-2">
        <div className="h-10 rounded bg-slate-100" />
        <div className="h-10 rounded bg-slate-100" />
      </div>
    </div>
  </div>
);

export const EmptyState: React.FC<{
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ icon, title, description, action }) => (
  <div className="card-surface p-10 text-center">
    {icon && (
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#EFF6FF] text-[#2563EB]">
        {icon}
      </div>
    )}
    <h3 className="text-base font-bold text-[#111827]">{title}</h3>
    <p className="mt-1.5 text-sm text-[#6B7280] max-w-md mx-auto">{description}</p>
    {action && <div className="mt-5">{action}</div>}
  </div>
);

export const Pagination: React.FC<{
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}> = ({ page, totalPages, onPageChange }) => {
  if (totalPages <= 1) return null;
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);
  return (
    <nav className="flex items-center justify-center gap-1.5 mt-8" aria-label="Pagination">
      <button
        onClick={() => onPageChange(page - 1)}
        disabled={page <= 1}
        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-[#374151] hover:bg-[#F1F5F9] disabled:opacity-40"
      >
        <ChevronLeft className="w-4 h-4" /> Prev
      </button>
      {pages.map((p) => (
        <button
          key={p}
          onClick={() => onPageChange(p)}
          className={`h-9 min-w-9 rounded-lg px-2.5 text-sm font-semibold transition ${
            p === page
              ? 'bg-[#2563EB] text-white'
              : 'border border-slate-300 bg-white text-[#374151] hover:bg-[#EFF6FF]'
          }`}
        >
          {p}
        </button>
      ))}
      <button
        onClick={() => onPageChange(page + 1)}
        disabled={page >= totalPages}
        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-[#374151] hover:bg-[#F1F5F9] disabled:opacity-40"
      >
        Next <ChevronRight className="w-4 h-4" />
      </button>
    </nav>
  );
};
