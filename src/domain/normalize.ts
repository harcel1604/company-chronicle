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

/** "2019-20" is valid; "2019-25" and years far outside company records are not. */
export function isFinancialYear(v: string): boolean {
  const m = /^(\d{4})-(\d{2})$/.exec(v);
  return !!m && +m[1] >= 1850 && +m[1] <= 2100 && +m[2] === (+m[1] + 1) % 100;
}

const text = (v: unknown) => typeof v === 'string' && v.trim() !== '';

/** What each event form must contain before the page can describe it. */
function eventProblem(form: string, r: Raw): string | null {
  const need: Record<string, boolean> = {
    Incorporation: Array.isArray(r.directors) && r.directors.every(text) && num(r.capital_inr),
    'Share allotment': num(r.shares) && num(r.raised_inr),
    'Loan registered': text(r.lender) && num(r.amount_inr),
    'Loan repaid': text(r.lender) && num(r.amount_inr),
    'Director joined': text(r.name),
    'Director left': text(r.name),
    'Annual return': num(r.shareholders),
  };
  return Object.hasOwn(need, form) && !need[form] ? `${form} record has missing or wrong fields` : null;
}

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
  if (f.year !== null && !isFinancialYear(f.year)) return fail(`Invalid financial year: ${f.year}`);
  const problem = eventProblem(f.form, raw);
  if (problem) return fail(problem);
  if (f.form === 'Accounts') {
    // hasOwn: names like "constructor" exist on every object but are not units
    const scale = typeof raw.unit === 'string' && Object.hasOwn(UNIT, raw.unit) ? UNIT[raw.unit] : undefined;
    if (!scale) return fail(`Unsupported unit: ${String(raw.unit)}`);
    if (!num(raw.revenue) || !num(raw.profit)) return fail('Revenue or profit is not a number');
    if (!f.year) return fail('Missing financial year');
    f.revenue = Math.round(raw.revenue * scale);
    f.profit = Math.round(raw.profit * scale);
    if (!Number.isSafeInteger(f.revenue) || !Number.isSafeInteger(f.profit)) {
      f.revenue = f.profit = null;
      return fail('Revenue or profit is too large to calculate exactly');
    }
  }
  return f;
}
