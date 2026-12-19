import React from 'react';
import { GraduationCap } from 'lucide-react';

export const BrandLogo: React.FC<{ dark?: boolean; compact?: boolean }> = ({ dark = true, compact = false }) => (
  <div className="inline-flex items-center gap-2.5 select-none">
    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFC107] text-[#0D2B5A] shadow-sm">
      <GraduationCap className="w-5 h-5" />
    </span>
    {!compact && (
      <div className="leading-tight">
        <span className={`font-display text-lg font-extrabold tracking-tight ${dark ? 'text-white' : 'text-[#0D2B5A]'}`}>
          Vidya<span className="text-[#FFC107]">Path</span>
        </span>
        <span className={`block text-[10px] font-medium tracking-wide uppercase ${dark ? 'text-[#BFDBFE]' : 'text-[#6B7280]'}`}>
          India Education Portal
        </span>
      </div>
    )}
  </div>
);
