import { pct } from './format';
import type { Company } from './process';
import type { YearRow } from './types';

const used = (c: Company, form: string) =>
  c.filings.filter((f) => f.form === form && f.status === 'used').sort((a, b) => a.date.localeCompare(b.date));

export function facts(c: Company) {
  const inc = used(c, 'Incorporation')[0];
  const directors = new Set<string>((inc?.raw.directors as string[] | undefined) ?? []);
  const changes = c.filings
    .filter((f) => f.status === 'used' && /^Director /.test(f.form))
    .sort((a, b) => a.date.localeCompare(b.date));
  for (const f of changes) f.form === 'Director left' ? directors.delete(String(f.raw.name)) : directors.add(String(f.raw.name));

  const allotments = used(c, 'Share allotment');
  const reported = c.years.filter((y) => y.revenue !== null);
  const latest: YearRow | undefined = reported.at(-1);
  const prev = latest && c.years[c.years.indexOf(latest) - 1];
  // Growth is only quoted between two consecutive, unflagged years.
  const growth = latest && prev && prev.revenue && !prev.suspect && !latest.suspect
    ? ((latest.revenue! - prev.revenue) / prev.revenue) * 100 : null;
  const growthNote = growth !== null ? `against FY ${prev!.year}`
    : prev?.suspect ? `Not quoted: FY ${prev.year} needs verification` : 'No comparable previous year';

  return {
    inc, latest, reported, growth, growthNote, changes, allotments,
    directors: [...directors],
    raised: allotments.length ? allotments.reduce((s, f) => s + Number(f.raw.raised_inr), 0) : null,
    shares: allotments.reduce((s, f) => s + Number(f.raw.shares), 0),
    shareholders: used(c, 'Annual return').at(-1),
    margin: latest?.revenue ? (latest.profit! / latest.revenue) * 100 : null,
  };
}

