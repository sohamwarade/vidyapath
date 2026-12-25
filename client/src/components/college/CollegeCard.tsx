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
    <article className="card-interactive overflow-hidden flex flex-col group">
      <div className={`relative ${compact ? 'h-40' : 'h-48'} bg-[#0D2B5A] overflow-hidden`}>
        <img
          src={college.heroImageUrl || FALLBACK_CAMPUS_IMAGE}
          alt={college.name}
          loading="lazy"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).src = FALLBACK_CAMPUS_IMAGE;
          }}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0D2B5A]/90 via-[#0D2B5A]/20 to-transparent" />

        {/* Top badges */}
        <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
          <span className="rounded-lg bg-[#0D2B5A]/85 px-2.5 py-1 text-[11px] font-semibold text-white tracking-wide">
            {college.stream}
          </span>
          {college.ownership && (
            <span className="rounded-lg bg-white/95 px-2 py-1 text-[11px] font-semibold text-[#0D2B5A] shadow-sm">
              {college.ownership === 'GOVERNMENT'
                ? 'Govt'
                : college.ownership === 'PRIVATE'
                ? 'Private'
                : 'Govt-Aided'}
            </span>
          )}
        </div>

        {/* Save + Rating */}
        <div className="absolute top-3 right-3 flex items-center gap-1.5">
          {onSaveToggle && (
            <button
              type="button"
              onClick={() => onSaveToggle(college.id)}
              title={college.isSaved ? 'Remove from saved' : 'Save college'}
              className={`rounded-lg p-1.5 shadow-sm transition ${
                college.isSaved
                  ? 'bg-[#FFC107] text-[#0D2B5A]'
                  : 'bg-white/95 text-[#374151] hover:text-[#2563EB]'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" fill={college.isSaved ? 'currentColor' : 'none'} />
            </button>
          )}
          <div className="flex items-center gap-1 rounded-lg bg-white/95 px-2 py-1 text-xs font-extrabold text-[#0D2B5A] shadow-sm">
            <Star className="w-3.5 h-3.5 text-[#FFC107] fill-[#FFC107]" />
            {college.rating ? college.rating.toFixed(1) : 'N/A'}
          </div>
        </div>

        {/* Bottom location */}
        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 text-white">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-white/95 truncate">
            <MapPin className="w-3.5 h-3.5 text-[#FDE047] shrink-0" />
            {college.city}, {college.state}
          </span>
        </div>
      </div>

      <div className="p-4 sm:p-5 flex-1 flex flex-col">
        <Link
          to={`/colleges/${college.slug}`}
          className="font-display font-bold text-[15px] leading-snug text-[#111827] hover:text-[#2563EB] transition line-clamp-2"
        >
          {college.name}
        </Link>

        {college.accreditation && (
          <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#4B5563]">
            <Award className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
            <span className="truncate">{college.accreditation}</span>
          </p>
        )}

        {college.courses && college.courses.length > 0 && !compact && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {college.courses.slice(0, 3).map((cc) => (
              <span
                key={cc.id}
                className="rounded-md bg-[#F1F5F9] border border-slate-200/70 px-2 py-0.5 text-[11px] font-medium text-[#374151]"
              >
                {cc.course.shortName || cc.course.name}
              </span>
            ))}
          </div>
        )}

        <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-[#EFF6FF]/80 border border-[#DBEAFE] p-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B7280]">Annual Fees</p>
            <p className="text-xs font-bold text-[#0D2B5A] mt-0.5 leading-snug">
              {formatFeeRange(college.minAnnualFee, college.maxAnnualFee)}
            </p>
          </div>
          <div className="border-l border-[#BFDBFE]/70 pl-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B7280]">Avg. Package</p>
            <p className="text-xs font-bold text-[#15803D] mt-0.5 leading-snug">
              {college.avgPackageLpa ? formatLpa(college.avgPackageLpa) : 'Refer Report'}
            </p>
          </div>
        </div>

        <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-center justify-between gap-2 mt-auto">
          <DataStatusBadge status={college.dataStatus} year={college.dataYear} source={college.dataSource} />
          <div className="flex items-center gap-1.5">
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
                  : 'border-slate-200 bg-white text-[#4B5563] hover:bg-[#F1F5F9] hover:border-slate-300'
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
