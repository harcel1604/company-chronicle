import { normalize } from './normalize';
import { runRules } from './rules';
import type { Filing, Raw, YearRow } from './types';

/** Same ID and same content (after date clean-up) = duplicate. */
function markDuplicates(filings: Filing[]) {
  const seen = new Set<string>();
  for (const f of filings) {
    if (f.status === 'invalid') continue;
    const { filed: _filed, ...rest } = f.raw;
    const fingerprint = JSON.stringify([f.date, Object.entries(rest).sort()]);
    if (seen.has(fingerprint)) f.status = 'duplicate';
    seen.add(fingerprint);
  }
}

const isRevision = (f: Filing) => /revis/i.test(String(f.raw.note ?? ''));

const fyLabel = (start: number) => `${start}-${String((start + 1) % 100).padStart(2, '0')}`;

/** One row per financial year between the first and last accounts. */
function buildYears(filings: Filing[]): YearRow[] {
  const accounts = filings.filter((f) => f.form === 'Accounts' && f.status === 'used');
  if (!accounts.length) return [];
  const starts = accounts.map((f) => +f.year!.slice(0, 4));
  const rows: YearRow[] = [];
  for (let y = Math.min(...starts); y <= Math.max(...starts); y++) {
    const year = fyLabel(y);
    const found = accounts.filter((f) => f.year === year);
    const revisions = found.filter(isRevision).sort((a, b) => b.date.localeCompare(a.date));
    // Several accounts and none marked revised: we cannot choose, so show nothing.
    const chosen = found.length === 1 ? found[0] : revisions[0];
    if (chosen) for (const f of found) if (f !== chosen) f.status = 'superseded';
    rows.push({
      year, revenue: chosen?.revenue ?? null, profit: chosen?.profit ?? null,
      sourceId: chosen?.id ?? null, revised: !!chosen && found.length > 1, suspect: false,
    });
  }
  return rows;
}

export function processFilings(input: unknown) {
  const data = input as { company?: unknown; note?: unknown; filings?: unknown };
  if (!data || !Array.isArray(data.filings)) throw new Error('No "filings" list found');
  if (data.filings.length > 20_000) throw new Error('Too many filings (the limit is 20,000)');
  const filings = data.filings.map((r, i) => normalize((r ?? {}) as Raw, i));
  markDuplicates(filings);
  const years = buildYears(filings);
  const issues = runRules(filings, years);
  return {
    company: String(data.company ?? 'Unnamed company'),
    note: String(data.note ?? ''),
    filings, years, issues,
  };
}
export type Company = ReturnType<typeof processFilings>;
