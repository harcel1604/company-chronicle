import type { Company } from '../domain/process';
import { money, date } from '../domain/format';
import { journey } from './journeyData';
import { describe } from './describe';
import { Section, card } from './parts';

export function Journey({ company }: { company: Company }) {
  const rows = journey(company);
  const max = rows.reduce((m, r) => Math.max(m, r.revenue ?? 0), 1);
  const flagged = new Set(company.issues.filter((i) => i.kind === 'Needs verification').flatMap((i) => i.ids));
  return (
    <Section id="journey" title="Year by year" hint="April to March. Events sit in the year filed; annual returns in the year they report on.">
      <ol className="space-y-3">
        {rows.map((r) => (
          <li key={r.year} className={`${card} grid gap-4 p-4 md:grid-cols-[7rem_1fr_1.3fr] ${r.suspect ? 'border-amber-500! bg-amber-50!' : ''} ${r.revenue === null ? 'border-dashed' : ''}`}>
            <h3 className="font-serif text-2xl">{r.year}</h3>
            <div>
              {r.revenue === null ? <p className="text-slate-600">No accounts in this data</p> : (
                <>
                  <p><b className="text-lg">{money(r.revenue)}</b> <span className="text-sm text-slate-600">revenue</span></p>
                  <div aria-hidden className="mt-1 h-2 rounded bg-slate-100">
                    <div className={`h-2 rounded ${r.suspect ? 'bg-amber-500' : 'bg-[#1e3a5f]'}`} style={{ width: `${Math.max(1, (r.revenue / max) * 100)}%` }} />
                  </div>
                  <p className={`mt-2 text-sm font-medium ${r.profit! < 0 ? 'text-red-700' : 'text-teal-800'}`}>{r.profit! < 0 ? 'Loss' : 'Profit'} {money(Math.abs(r.profit!))}</p>
                  <p className="text-xs text-slate-500">{r.sourceId}{r.revised && ' · revised accounts'}{r.suspect && ' · needs verification'}</p>
                </>
              )}
            </div>
            <ul className="space-y-2 text-sm">
              {r.events.slice(0, 8).map((e) => (
                <li key={e.key} className={`border-l-4 pl-3 ${flagged.has(e.id) ? 'border-amber-500' : 'border-teal-600'}`}>
                  {describe(e)}
                  <span className="block text-xs text-slate-500">{date(e.date)} · {e.id}{flagged.has(e.id) && ' · needs verification'}</span>
                </li>
              ))}
              {r.events.length > 8 && <li className="text-slate-600">{r.events.length - 8} more. See All filings.</li>}
              {!r.events.length && <li className="text-slate-400">No other corporate events filed</li>}
            </ul>
          </li>
        ))}
      </ol>
    </Section>
  );
}
