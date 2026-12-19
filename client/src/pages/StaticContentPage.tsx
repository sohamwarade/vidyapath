import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '../lib/api';

export const StaticContentPage: React.FC<{ slug: string; fallbackTitle: string }> = ({ slug, fallbackTitle }) => {
  const { data, isLoading } = useQuery({
    queryKey: ['static-page', slug],
    queryFn: () => apiFetch<{ page: { title: string; content: string; updatedAt: string } }>(`/public/pages/${slug}`),
  });

  return (
    <div className="bg-[#F9FAFB] pb-20">
      <section className="bg-[#0D2B5A] text-white py-10">
        <div className="container-page">
          <h1 className="font-display text-3xl font-extrabold text-white">{data?.page.title || fallbackTitle}</h1>
        </div>
      </section>
      <div className="container-page mt-8">
        <div className="card-surface p-6 sm:p-10 max-w-4xl">
          {isLoading ? (
            <div className="h-40 bg-slate-100 rounded animate-pulse" />
          ) : (
            <div className="text-sm sm:text-base text-[#374151] leading-relaxed whitespace-pre-line">
              {data?.page.content}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
