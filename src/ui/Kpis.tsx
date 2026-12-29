import type { Company } from '../domain/process';
import { facts } from '../domain/story';
import { money, pct, date, shortList } from '../domain/format';
import { card } from './parts';

export function Kpis({ company }: { company: Company }) {
  const s = facts(company);
  const y = s.latest;
  const items = [
    { label: `Revenue, FY ${y?.year ?? '—'}`, value: money(y?.revenue ?? null), note: s.growth !== null ? `${pct(s.growth)} ${s.growthNote}` : s.growthNote, src: y?.sourceId },
    { label: (y?.profit ?? 0) < 0 ? 'Net loss' : 'Profit', value: money(y?.profit ?? null), note: s.margin !== null ? `${s.margin.toFixed(2)}% of revenue` : '', src: y?.sourceId },
    { label: 'Raised from share allotment', value: money(s.raised), note: s.shares ? `${s.shares.toLocaleString('en-IN')} shares (not paid-up capital)` : '', src: shortList(s.allotments.map((f) => f.id)) },
    { label: 'Directors per filings', value: String(s.directors.length), note: shortList(s.directors), src: shortList([s.inc?.id, ...s.changes.map((f) => f.id)].filter((v): v is string => !!v)) },
    { label: 'Shareholders', value: s.shareholders ? String(s.shareholders.raw.shareholders) : 'Not available', note: s.shareholders ? `At FY ${s.shareholders.year}, filed ${date(s.shareholders.date)}` : '', src: s.shareholders?.id },
  ];
  return (
    <dl className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
      {items.map((k) => (
        <div key={k.label} className={`${card} min-w-0 break-words p-4`}>
          <dt className="text-sm text-slate-600">{k.label}</dt>
          <dd className="mt-1 text-2xl font-semibold">{k.value}</dd>
          <dd className="mt-1 text-xs text-slate-600">{k.note}</dd>
          {k.src && <dd className="mt-2 text-xs text-slate-500">Source: {k.src}</dd>}
        </div>
      ))}
    </dl>
  );
}
