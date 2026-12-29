import type { Company } from '../domain/process';
import type { Filing, YearRow } from '../domain/types';

/** Indian financial year (April to March) that a date falls in. */
export function fyOf(iso: string): string {
  const y = +iso.slice(0, 4) - (+iso.slice(5, 7) < 4 ? 1 : 0);
  return `${y}-${String((y + 1) % 100).padStart(2, '0')}`;
}

export type JourneyRow = YearRow & { events: Filing[] };

/**
 * Every year that has accounts or an event. Events sit in the year they were filed;
 * an annual return sits in the year it reports on.
 */
export function journey(c: Company): JourneyRow[] {
  const events = c.filings
    .filter((f) => f.status === 'used' && f.form !== 'Accounts')
    .sort((a, b) => a.date.localeCompare(b.date));
  const yearOf = (f: Filing) => (f.form === 'Annual return' && f.year ? f.year : fyOf(f.date));
  const grouped = new Map<string, Filing[]>();
  for (const e of events) {
    const y = yearOf(e);
    if (!grouped.has(y)) grouped.set(y, []);
    grouped.get(y)!.push(e);
  }
  const accounts = new Map(c.years.map((y) => [y.year, y]));
  return [...new Set([...accounts.keys(), ...grouped.keys()])].sort().map((year) => ({
    ...(accounts.get(year) ?? { year, revenue: null, profit: null, sourceId: null, revised: false, suspect: false }),
    events: grouped.get(year) ?? [],
  }));
}
