import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Sparkles, AlertTriangle, ArrowRight } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { CollegeSummary, Examination } from '../types';
import { Badge, DataStatusBadge, EmptyState } from '../components/ui';
import { formatFeeRange } from '../lib/format';

interface PredictionRow {
  cutoffId: string;
  college: Partial<CollegeSummary>;
  course?: { name: string; shortName?: string | null } | null;
  specialization?: string | null;
  year: number;
  round: string;
  category: string;
  quota: string;
  metricType: 'RANK' | 'PERCENTILE' | 'SCORE';
  closingValue: number;
  chance: 'HIGH' | 'MODERATE' | 'LOW';
  dataStatus: 'VERIFIED' | 'SAMPLE' | 'PENDING_REVIEW';
  dataSource: string;
}

export const PredictorPage: React.FC = () => {
  const [params] = useSearchParams();
  const [examSlug, setExamSlug] = useState(params.get('exam') || 'jee-main');
  const [value, setValue] = useState('8500');
  const [category, setCategory] = useState('General');
  const [quota, setQuota] = useState('ALL');
  const [submitted, setSubmitted] = useState(false);
  const [results, setResults] = useState<PredictionRow[]>([]);
  const [disclaimer, setDisclaimer] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const { data: examsData } = useQuery({
    queryKey: ['exams-predictor'],
    queryFn: () => apiFetch<{ items: Examination[] }>('/exams'),
  });

  const handlePredict = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch<{ results: PredictionRow[]; disclaimer: string }>(
        `/exams/predict?examId=${encodeURIComponent(examSlug)}&value=${encodeURIComponent(value)}&category=${encodeURIComponent(category)}&quota=${encodeURIComponent(quota)}`
      );
      setResults(res.results);
      setDisclaimer(res.disclaimer);
      setSubmitted(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const hintByExam: Record<string, string> = {
    'jee-main': 'Enter All India Rank (e.g. 8500)',
    'jee-advanced': 'Enter JEE Advanced Rank (e.g. 1200)',
    'mht-cet': 'Enter Percentile (e.g. 98.5)',
    'neet-ug': 'Enter Score out of 720 (e.g. 660)',
    cat: 'Enter Percentile (e.g. 98.2)',
    gate: 'Enter GATE Score out of 1000 (e.g. 740)',
    'cuet-ug': 'Enter Percentile (e.g. 98.8)',
    clat: 'Enter All India Rank (e.g. 150)',
  };

  return (
    <div className="bg-[#F9FAFB] pb-20">
      <section className="bg-brand-gradient text-white py-12">
        <div className="container-page">
          <Badge variant="cream" className="mb-3">
            <Sparkles className="w-3.5 h-3.5" /> Live Cutoff-Based Tool
          </Badge>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white">Indian College Predictor</h1>
          <p className="mt-2 text-sm sm:text-base text-[#DBEAFE] max-w-2xl">
            Compare your entrance exam rank, percentile, or score against stored institute cutoff records.
          </p>
        </div>
      </section>

      <div className="container-page -mt-6 space-y-6">
        <form onSubmit={handlePredict} className="card-surface p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end shadow-lg">
          <div>
            <label className="label-field">Entrance Examination</label>
            <select className="input-field" value={examSlug} onChange={(e) => setExamSlug(e.target.value)}>
              {(examsData?.items || []).map((ex) => (
                <option key={ex.id} value={ex.slug}>{ex.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label-field">Your Score / %ile / Rank</label>
            <input
              type="number"
              step="any"
              required
              className="input-field"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder={hintByExam[examSlug] || 'Enter numeric value'}
            />
            <span className="text-[11px] text-[#6B7280] mt-1 block">{hintByExam[examSlug] || 'Rank, percentile, or score'}</span>
          </div>
          <div>
            <label className="label-field">Category</label>
            <select className="input-field" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="General">General</option>
              <option value="OBC-NCL">OBC-NCL</option>
              <option value="EWS">EWS</option>
              <option value="SC">SC</option>
              <option value="ST">ST</option>
              <option value="ALL">All Categories</option>
            </select>
          </div>
          <div>
            <label className="label-field">Quota</label>
            <select className="input-field" value={quota} onChange={(e) => setQuota(e.target.value)}>
              <option value="ALL">All Quotas</option>
              <option value="All India">All India</option>
              <option value="Home State">Home State</option>
            </select>
          </div>
          <button type="submit" disabled={loading} className="btn-amber py-2.5">
            {loading ? 'Checking...' : 'Predict Colleges'}
          </button>
        </form>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#B91C1C]">{error}</div>
        )}

        {submitted && (
          <div className="space-y-4">
            <div className="flex items-start gap-2.5 rounded-lg border border-[#FACC15] bg-[#FEF8EB] px-4 py-3 text-xs text-[#374151]">
              <AlertTriangle className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
              <p>{disclaimer}</p>
            </div>

            {results.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {results.map((r) => (
                  <div key={r.cutoffId} className="card-surface p-5 flex flex-col">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <Badge variant={r.chance === 'HIGH' ? 'green' : r.chance === 'MODERATE' ? 'amber' : 'red'}>
                        {r.chance} CHANCE
                      </Badge>
                      <DataStatusBadge status={r.dataStatus} year={r.year} source={r.dataSource} />
                    </div>
                    <Link to={`/colleges/${r.college.slug}`} className="font-display font-bold text-lg text-[#0D2B5A] hover:text-[#2563EB]">
                      {r.college.name}
                    </Link>
                    <p className="text-xs text-[#6B7280] mt-0.5">
                      {r.college.city}, {r.college.state} · {r.specialization || r.course?.name || 'General'}
                    </p>
                    <div className="mt-4 grid grid-cols-2 gap-3 rounded-lg bg-[#EFF6FF] p-3 text-xs">
                      <div>
                        <span className="text-[#6B7280] block">Closing ({r.year} · {r.round})</span>
                        <span className="font-bold text-[#0D2B5A]">
                          {r.closingValue} {r.metricType === 'PERCENTILE' ? '%ile' : r.metricType === 'RANK' ? 'Rank' : 'Score'}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#6B7280] block">Annual Fee (Sample)</span>
                        <span className="font-bold text-[#0D2B5A]">
                          {formatFeeRange(r.college.minAnnualFee, r.college.maxAnnualFee)}
                        </span>
                      </div>
                    </div>
                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs mt-auto">
                      <span className="text-[#4B5563]">{r.category} · {r.quota}</span>
                      <Link to={`/colleges/${r.college.slug}`} className="font-bold text-[#2563EB] inline-flex items-center gap-1 hover:underline">
                        View College <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                title="No close matches found for those filters"
                description="Try selecting 'All Quotas' or 'All Categories', or adjust your rank/percentile score."
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
};
