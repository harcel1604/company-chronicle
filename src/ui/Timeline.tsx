import type { Company } from '../domain/process';
import type { Filing } from '../domain/types';
import { money, date } from '../domain/format';
import { Section } from './parts';

function describe(f: Filing): string {
  const r = f.raw;
  switch (f.form) {
    case 'Incorporation': return `Incorporated. Directors: ${(r.directors as string[] ?? []).join(', ')}. Capital stated: ${money(Number(r.capital_inr))}.`;
    case 'Share allotment': return `${Number(r.shares).toLocaleString('en-IN')} shares allotted, raising ${money(Number(r.raised_inr))}.`;
    case 'Loan registered': return `Loan of ${money(Number(r.amount_inr))} from ${r.lender} registered.`;
    case 'Loan repaid': return `Repayment of ${money(Number(r.amount_inr))} to ${r.lender} recorded.`;
    case 'Director joined': return `${r.name} joined as director.`;
    case 'Director left': return `${r.name} left as director.`;
    default: return f.form;
  }
}

/** Corporate events only; accounts and returns are in the chart and the filing list. */
export function Timeline({ company }: { company: Company }) {
  const flagged = new Set(company.issues.filter((i) => i.kind === 'Needs verification').flatMap((i) => i.ids));
  const events = company.filings
    .filter((f) => f.status === 'used' && !['Accounts', 'Annual return'].includes(f.form))
    .sort((a, b) => a.date.localeCompare(b.date));
  return (
    <Section title="Key events" hint="Dated by filing date, which may differ from when the event took effect.">
      <ol className="border-l-2 border-slate-300">
        {events.map((f) => (
          <li key={f.key} className="relative pb-5 pl-5">
            <span aria-hidden className={`absolute -left-[7px] top-1.5 h-3 w-3 rounded-full ${flagged.has(f.id) ? 'bg-amber-500' : 'bg-teal-700'}`} />
            <p className="text-xs text-slate-600">{date(f.date)} · {f.id}{flagged.has(f.id) && <b className="text-amber-800"> · Needs verification</b>}</p>
            <p>{describe(f)}</p>
          </li>
        ))}
      </ol>
    </Section>
  );
}
