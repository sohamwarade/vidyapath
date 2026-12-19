import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Clock } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { Article } from '../types';
import { Badge, EmptyState } from '../components/ui';
import { FALLBACK_CAMPUS_IMAGE, formatDate } from '../lib/format';

export const ArticleDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { data, isLoading } = useQuery({
    queryKey: ['article', slug],
    queryFn: () => apiFetch<{ article: Article; related: Article[] }>(`/public/articles/${slug}`),
    enabled: Boolean(slug),
  });

  if (isLoading) return <div className="container-page py-16"><div className="h-72 card-surface animate-pulse" /></div>;
  if (!data?.article) {
    return (
      <div className="container-page py-16">
        <EmptyState title="Article not found" description="Explore more guides in News & Articles." action={<Link to="/articles" className="btn-primary">All Articles</Link>} />
      </div>
    );
  }

  const a = data.article;

  return (
    <div className="bg-[#F9FAFB] pb-20">
      <div className="container-page py-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <article className="lg:col-span-8 card-surface overflow-hidden">
          <div className="h-64 sm:h-80 bg-[#0D2B5A]">
            <img
              src={a.coverImage || FALLBACK_CAMPUS_IMAGE}
              alt={a.title}
              onError={(e) => { (e.currentTarget as HTMLImageElement).src = FALLBACK_CAMPUS_IMAGE; }}
              className="h-full w-full object-cover"
            />
          </div>
          <div className="p-6 sm:p-8">
            <Link to="/articles" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] hover:underline mb-4">
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Articles
            </Link>
            <div className="flex flex-wrap items-center gap-3 mb-3">
              <Badge variant="blue">{a.type.replace('_', ' ')}</Badge>
              <span className="inline-flex items-center gap-1 text-xs text-[#6B7280]"><Clock className="w-3.5 h-3.5" /> {a.readTimeMin} min read</span>
              <span className="text-xs text-[#6B7280]">{formatDate(a.publishedAt)}</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#111827] leading-tight">{a.title}</h1>
            <p className="mt-2 text-xs text-[#6B7280]">By {a.authorName}</p>
            <div className="mt-6 text-sm sm:text-base text-[#374151] leading-relaxed whitespace-pre-line">{a.content}</div>
          </div>
        </article>

        <aside className="lg:col-span-4 space-y-4">
          <h3 className="font-display font-bold text-base text-[#0D2B5A]">Related Reading</h3>
          {data.related.map((r) => (
            <Link key={r.id} to={`/articles/${r.slug}`} className="card-surface p-4 block hover:border-[#2563EB] transition">
              <Badge variant="gray">{r.type.replace('_', ' ')}</Badge>
              <p className="mt-2 font-display font-bold text-sm text-[#111827] line-clamp-2">{r.title}</p>
              <p className="mt-1 text-xs text-[#6B7280]">{r.readTimeMin} min read</p>
            </Link>
          ))}
        </aside>
      </div>
    </div>
  );
};
