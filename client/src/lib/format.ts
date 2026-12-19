export function formatINR(amount?: number | null): string {
  if (amount == null || Number.isNaN(amount)) return 'Contact Institute';
  if (amount >= 100000) {
    const lakhs = amount / 100000;
    return `₹${lakhs % 1 === 0 ? lakhs.toFixed(0) : lakhs.toFixed(2)} Lakh`;
  }
  return `₹${amount.toLocaleString('en-IN')}`;
}

export function formatFeeRange(min?: number | null, max?: number | null): string {
  if (min == null && max == null) return 'Refer Official Brochure';
  if (min != null && max != null && min !== max) {
    return `${formatINR(min)} – ${formatINR(max)} / yr`;
  }
  return `${formatINR(min ?? max)} / yr`;
}

export function formatLpa(value?: number | null): string {
  if (value == null || Number.isNaN(value)) return 'N/A';
  return `₹${value.toFixed(1)} LPA`;
}

export function formatDate(input?: string | Date | null): string {
  if (!input) return 'TBA';
  const d = new Date(input);
  if (Number.isNaN(d.getTime())) return 'TBA';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function safeExternalUrl(url?: string | null): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

export const FALLBACK_CAMPUS_IMAGE =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450" viewBox="0 0 800 450"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0D2B5A"/><stop offset="100%" stop-color="#2563EB"/></linearGradient></defs><rect width="800" height="450" fill="url(#g)"/><g fill="none" stroke="rgba(255,255,255,0.2)" stroke-width="2"><path d="M260 310h280M290 310V210l110-60 110 60v100M330 310v-60h40v60M430 310v-60h40v60"/></g><text x="400" y="365" font-family="Inter,sans-serif" font-size="22" font-weight="600" text-anchor="middle" fill="#EFF6FF">VidyaPath Campus Preview</text></svg>`
  );
