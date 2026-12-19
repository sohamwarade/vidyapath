import React from 'react';
import { Link } from 'react-router-dom';
import { GitCompareArrows, X } from 'lucide-react';
import { useCompare } from '../../context/CompareContext';

export const CompareBar: React.FC = () => {
  const { items, removeCompare, clearCompare } = useCompare();
  if (items.length === 0) return null;

  const idsParam = items.map((i) => i.slug).join(',');

  return (
    <div className="fixed bottom-0 inset-x-0 z-40 bg-[#0D2B5A] text-white border-t border-[#1D4ED8] shadow-2xl">
      <div className="container-page py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#FDE047] mr-1">
            <GitCompareArrows className="w-4 h-4" />
            Compare ({items.length}/4):
          </span>
          {items.map((item) => (
            <span
              key={item.id}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium"
            >
              {item.shortName || item.name}
              <button
                type="button"
                onClick={() => removeCompare(item.id)}
                className="text-white/70 hover:text-white"
                aria-label={`Remove ${item.name}`}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </span>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={clearCompare}
            className="text-xs font-semibold text-[#BFDBFE] hover:text-white px-2"
          >
            Clear
          </button>
          <Link to={`/compare?ids=${idsParam}`} className="btn-amber py-2 px-4 text-xs">
            Compare Now
          </Link>
        </div>
      </div>
    </div>
  );
};
