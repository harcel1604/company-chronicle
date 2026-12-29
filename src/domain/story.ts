import { money, date, pct } from './format';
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

/** Sentences built only from the data. */
export function story(c: Company): string[] {
  const s = facts(c);
  const out: string[] = [];
  if (s.inc) out.push(`${c.company} was incorporated on ${date(s.inc.date)}.`);
  const first = s.reported[0];
  if (first && s.latest && first !== s.latest)
    out.push(`Reported annual revenue went from ${money(first.revenue)} in FY ${first.year} to ${money(s.latest.revenue)} in FY ${s.latest.year}.`);
  if (s.latest) {
    const losses = s.reported.filter((y) => y.profit! < 0).map((y) => `FY ${y.year}`);
    out.push(`It reported a ${s.latest.profit! < 0 ? 'loss' : 'profit'} of ${money(Math.abs(s.latest.profit!))} in the latest year (${pct(s.margin!).replace('+', '')} margin)` +
      (losses.length ? `, after losses in ${losses.join(' and ')}.` : '.'));
  }
  for (const f of s.changes)
    out.push(`${String(f.raw.name)} ${f.form === 'Director left' ? 'left' : 'joined'} the board (filed ${date(f.date)}).`);
  const loan = used(c, 'Loan registered')[0];
  if (s.raised !== null) out.push(`It raised ${money(s.raised)} by allotting ${s.shares.toLocaleString('en-IN')} shares.`);
  if (loan) out.push(`A loan of ${money(Number(loan.raw.amount_inr))} from ${String(loan.raw.lender)} was registered on ${date(loan.date)}${c.issues.some((i) => i.ids.includes(loan.id)) ? '; the repayment record does not match it' : ''}.`);
  const open = c.issues.filter((i) => i.kind === 'Needs verification').length;
  if (open) out.push(`${open} item${open > 1 ? 's' : ''} in these filings should be verified before relying on them.`);
  return out;
}
