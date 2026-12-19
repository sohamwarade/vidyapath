import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Star, Award, GitCompareArrows, Bookmark, ArrowRight } from 'lucide-react';
import { CollegeSummary } from '../../types';
import { FALLBACK_CAMPUS_IMAGE, formatFeeRange, formatLpa } from '../../lib/format';
import { DataStatusBadge } from '../ui';
import { useCompare } from '../../context/CompareContext';

interface CollegeCardProps {
  college: CollegeSummary;
  onSaveToggle?: (collegeId: string) => void;
  compact?: boolean;
}

export const CollegeCard: React.FC<CollegeCardProps> = ({ college, onSaveToggle, compact = false }) => {
  const { isInCompare, toggleCompare } = useCompare();
  const inCompare = isInCompare(college.id);

  return (
    <article className="card-surface overflow-hidden flex flex-col transition hover:shadow-card-hover hover:-translate-y-0.5 group">
      <div className={`relative ${compact ? 'h-36' : 'h-44'} bg-[#0D2B5A] overflow-hidden`}>
        <img
          src={college.heroImageUrl || FALLBACK_CAMPUS_IMAGE}
          alt={college.name}
          loading="lazy"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).src = FALLBACK_CAMPUS_IMAGE;
          }}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0D2B5A]/80 via-[#0D2B5A]/15 to-transparent" />

        <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
          <span className="rounded-full bg-[#0D2B5A]/90 px-2.5 py-0.5 text-[11px] font-semibold text-white">
            {college.stream}
          </span>
          {college.ownership && (
            <span className="rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-semibold text-[#0D2B5A]">
              {college.ownership === 'GOVERNMENT'
                ? 'Govt'
                : college.ownership === 'PRIVATE'
                ? 'Private'
                : 'Govt-Aided'}
            </span>
          )}
        </div>

        <div className="absolute top-3 right-3 flex items-center gap-1.5">
          {onSaveToggle && (
            <button
              type="button"
              onClick={() => onSaveToggle(college.id)}
              title={college.isSaved ? 'Remove from saved' : 'Save college'}
              className={`rounded-full p-1.5 shadow transition ${
                college.isSaved
                  ? 'bg-[#FFC107] text-[#0D2B5A]'
                  : 'bg-white/95 text-[#374151] hover:text-[#2563EB]'
              }`}
            >
              <Bookmark className="w-4 h-4" fill={college.isSaved ? 'currentColor' : 'none'} />
            </button>
          )}
          <div className="flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-0.5 text-xs font-bold text-[#0D2B5A] shadow">
            <Star className="w-3.5 h-3.5 text-[#FFC107] fill-[#FFC107]" />
            {college.rating ? college.rating.toFixed(1) : 'N/A'}
          </div>
        </div>

        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 text-white">
          <span className="inline-flex items-center gap-1 text-xs font-medium truncate">
            <MapPin className="w-3.5 h-3.5 text-[#FDE047] shrink-0" />
            {college.city}, {college.state}
          </span>
        </div>
      </div>

      <div className="p-4 flex-1 flex flex-col">
        <div className="flex items-start justify-between gap-2">
          <Link
            to={`/colleges/${college.slug}`}
            className="font-display font-bold text-[15px] leading-snug text-[#111827] hover:text-[#2563EB] line-clamp-2"
          >
            {college.name}
          </Link>
        </div>

        {college.accreditation && (
          <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-[#4B5563]">
            <Award className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
            <span className="truncate">{college.accreditation}</span>
          </p>
        )}

        {college.courses && college.courses.length > 0 && !compact && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {college.courses.slice(0, 3).map((cc) => (
              <span
                key={cc.id}
                className="rounded-md bg-[#F1F5F9] px-2 py-0.5 text-[11px] font-medium text-[#374151]"
              >
                {cc.course.shortName || cc.course.name}
              </span>
            ))}
          </div>
        )}

        <div className="mt-3.5 grid grid-cols-2 gap-2 rounded-lg bg-[#EFF6FF]/70 border border-[#DBEAFE] p-2.5">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wide text-[#6B7280]">Annual Fees</p>
            <p className="text-xs font-bold text-[#0D2B5A] mt-0.5">
              {formatFeeRange(college.minAnnualFee, college.maxAnnualFee)}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wide text-[#6B7280]">Avg. Package</p>
            <p className="text-xs font-bold text-[#15803D] mt-0.5">
              {college.avgPackageLpa ? formatLpa(college.avgPackageLpa) : 'Refer Report'}
            </p>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2 pt-3 border-t border-slate-100 mt-auto">
          <DataStatusBadge status={college.dataStatus} year={college.dataYear} source={college.dataSource} />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                toggleCompare({
                  id: college.id,
                  slug: college.slug,
                  name: college.name,
                  shortName: college.shortName,
                })
              }
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                inCompare
                  ? 'border-[#2563EB] bg-[#EFF6FF] text-[#1D4ED8]'
                  : 'border-slate-200 bg-white text-[#4B5563] hover:bg-[#F1F5F9]'
              }`}
              title="Add to compare"
            >
              <GitCompareArrows className="w-3.5 h-3.5" />
              {inCompare ? 'Added' : 'Compare'}
            </button>
            <Link
              to={`/colleges/${college.slug}`}
              className="inline-flex items-center gap-1 rounded-lg bg-[#2563EB] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8] transition"
            >
              View <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
};
