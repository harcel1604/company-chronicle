const trim = (n: number) => n.toLocaleString('en-IN', { maximumFractionDigits: 2 });

export function money(rupees: number | null): string {
  if (rupees === null) return 'Not available';
  const sign = rupees < 0 ? '−' : '';
  const n = Math.abs(rupees);
  if (n >= 1e7) return `${sign}₹${trim(n / 1e7)} Cr`;
  if (n >= 1e5) return `${sign}₹${trim(n / 1e5)} L`;
  return `${sign}₹${trim(n)}`;
}

export const date = (iso: string) =>
  iso ? new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : 'Unknown date';

/** Keeps long lists readable: "a, b, c and 12 more". */
export const shortList = (items: string[], max = 3) =>
  items.length <= max ? items.join(', ') : `${items.slice(0, max).join(', ')} and ${items.length - max} more`;

export const pct = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n).toFixed(1)}%`;
