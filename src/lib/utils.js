/** Join class names, skipping falsy values. */
export function cn(...classes) {
  return classes.flat().filter(Boolean).join(' ');
}

/** Map a 0–100 score to the platform-wide score tone. */
export function scoreTone(score) {
  if (score >= 75) return 'success';
  if (score >= 50) return 'warning';
  return 'danger';
}

export const toneText = {
  success: 'text-success',
  warning: 'text-warning',
  danger: 'text-danger',
  brand: 'text-brand',
  info: 'text-info',
  teal: 'text-teal',
  neutral: 'text-muted',
};

export const toneVar = {
  success: 'var(--success)',
  warning: 'var(--warning)',
  danger: 'var(--danger)',
  brand: 'var(--brand)',
  info: 'var(--info)',
  teal: 'var(--teal)',
  violet: 'var(--violet)',
};

export function scoreLabel(score) {
  if (score >= 85) return 'Excellent';
  if (score >= 75) return 'Strong';
  if (score >= 60) return 'Good';
  if (score >= 50) return 'Fair';
  return 'Needs work';
}

export function initials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}

const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

/** "2 days ago" style relative time from an ISO string or Date. */
export function timeAgo(date) {
  const diff = (new Date(date).getTime() - Date.now()) / 1000;
  const units = [
    ['year', 31536000],
    ['month', 2592000],
    ['week', 604800],
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60],
  ];
  for (const [unit, secs] of units) {
    if (Math.abs(diff) >= secs) return rtf.format(Math.round(diff / secs), unit);
  }
  return 'just now';
}

export function formatDate(date, opts = { month: 'short', day: 'numeric', year: 'numeric' }) {
  return new Intl.DateTimeFormat('en-IN', opts).format(new Date(date));
}

export function formatSalary(min, max, currency = 'INR') {
  if (!min && !max) return 'Not disclosed';
  const fmt = (n) => {
    if (currency === 'INR') return n >= 100000 ? `₹${(n / 100000).toFixed(n % 100000 ? 1 : 0)}L` : `₹${(n / 1000).toFixed(0)}k`;
    return `$${Math.round(n / 1000)}k`;
  };
  if (min && max) return `${fmt(min)} – ${fmt(max)}`;
  return fmt(min || max);
}

export function greeting(date = new Date()) {
  const h = date.getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

/** Simulate network latency for mock services. */
export const delay = (ms = 600) => new Promise((r) => setTimeout(r, ms));

export function daysFromNow(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString();
}
