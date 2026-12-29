import type { Filing, Raw } from './types';

export const UNIT: Record<string, number> = { rupees: 1, lakhs: 100_000, crores: 10_000_000 };

/** Accepts yyyy-mm-dd or dd/mm/yyyy. Returns '' for anything else, including 31/02. */
export function toIso(value: unknown): string {
  if (typeof value !== 'string') return '';
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  const dmy = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);
  const [y, m, d] = iso ? [iso[1], iso[2], iso[3]] : dmy ? [dmy[3], dmy[2], dmy[1]] : ['', '', ''];
  if (!y) return '';
  const check = new Date(Date.UTC(+y, +m - 1, +d));
  return check.getUTCMonth() === +m - 1 && check.getUTCDate() === +d ? `${y}-${m}-${d}` : '';
}

const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

export function normalize(raw: Raw, key: number): Filing {
  const f: Filing = {
    key, raw,
    id: typeof raw?.id === 'string' ? raw.id : `(no id, row ${key + 1})`,
    form: typeof raw?.form === 'string' ? raw.form : 'Unknown',
    date: toIso(raw?.filed),
    year: typeof raw?.financial_year === 'string' ? raw.financial_year : null,
    revenue: null, profit: null, status: 'used',
  };
  const fail = (problem: string): Filing => ({ ...f, status: 'invalid', problem });

  if (typeof raw?.id !== 'string') return fail('Missing filing ID');
  if (!f.date) return fail('Unreadable filing date');
  if (f.form === 'Accounts') {
    const scale = UNIT[String(raw.unit)];
    if (!scale) return fail(`Unsupported unit: ${String(raw.unit)}`);
    if (!num(raw.revenue) || !num(raw.profit)) return fail('Revenue or profit is not a number');
    if (!/^\d{4}-\d{2}$/.test(f.year ?? '')) return fail('Missing financial year');
    f.revenue = Math.round(raw.revenue * scale);
    f.profit = Math.round(raw.profit * scale);
  }
  return f;
}
