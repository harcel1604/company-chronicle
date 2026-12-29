import { useState } from 'react';
import type { Company } from '../domain/process';
import type { Filing } from '../domain/types';
import { date, money } from '../domain/format';
import { Section, card } from './parts';

export function Ledger({ company }: { company: Company }) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('All');
  const [page, setPage] = useState(0);
  const flagged = new Set(company.issues.filter((i) => i.kind === 'Needs verification').flatMap((i) => i.ids));
  const statusOf = (f: Filing) => (f.status === 'used' && flagged.has(f.id) ? 'flagged' : f.status);
  const rows = company.filings.filter((f) =>
    (filter === 'All' || f.form === filter || statusOf(f) === filter) &&
    `${f.id} ${f.form} ${f.year ?? ''} ${f.date}`.toLowerCase().includes(query.trim().toLowerCase()));
  const SIZE = 25;
  const pages = Math.max(1, Math.ceil(rows.length / SIZE));
  const current = Math.min(page, pages - 1);
  const options = ['All', ...new Set(company.filings.map((f) => f.form)), ...new Set(company.filings.map(statusOf))];

  return (
    <Section id="filings" title="All filings" hint={`${rows.length} of ${company.filings.length} records. Open a row to see it as supplied.`}>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input aria-label="Search filings" placeholder="Search ID, form or year" value={query} onChange={(e) => { setQuery(e.target.value); setPage(0); }}
          className="rounded border border-slate-300 bg-white px-3 py-2 sm:w-64" />
        <select aria-label="Filter by form or status" value={filter} onChange={(e) => { setFilter(e.target.value); setPage(0); }}
          className="rounded border border-slate-300 bg-white px-3 py-2">
          {options.map((o) => <option key={o}>{o}</option>)}
        </select>
      </div>
      <ul className={`${card} mt-3 divide-y divide-slate-100`}>
        {rows.slice(current * SIZE, (current + 1) * SIZE).map((f) => (
          <li key={f.key}>
            <details>
              <summary className="cursor-pointer p-3 text-sm">
                <b>{f.id}</b> · {f.form}{f.year && ` · FY ${f.year}`} · {date(f.date)}
                <span className="ml-2 rounded bg-slate-100 px-2 py-0.5 text-xs">{statusOf(f)}</span>
              </summary>
              <div className="grid gap-3 p-3 text-xs md:grid-cols-2">
                <div><h4 className="mb-1 font-semibold">As supplied</h4><pre className="overflow-x-auto rounded bg-slate-50 p-2">{JSON.stringify(f.raw, null, 2)}</pre></div>
                <div><h4 className="mb-1 font-semibold">As read</h4>
                  <p>Filing date: {f.date || 'Unreadable'}</p>
                  {f.revenue !== null && <p>Revenue: {money(f.revenue)}<br />Profit: {money(f.profit)}</p>}
                  {f.problem && <p>Problem: {f.problem}</p>}
                </div>
              </div>
            </details>
          </li>
        ))}
        {!rows.length && <li className="p-4 text-sm">No filings match.</li>}
      </ul>
      {pages > 1 && (
        <div className="mt-3 flex items-center gap-3 text-sm">
          <button className="rounded border border-slate-300 bg-white px-3 py-2 disabled:opacity-40" disabled={current === 0} onClick={() => setPage(current - 1)}>Previous</button>
          <span>Page {current + 1} of {pages}</span>
          <button className="rounded border border-slate-300 bg-white px-3 py-2 disabled:opacity-40" disabled={current === pages - 1} onClick={() => setPage(current + 1)}>Next</button>
        </div>
      )}
    </Section>
  );
}
