import { useState } from 'react';
import type { Company } from '../domain/process';
import type { Issue } from '../domain/types';
import { Section, card } from './parts';

const tone: Record<Issue['kind'], string> = {
  'Needs verification': 'bg-amber-100 text-amber-900', Missing: 'bg-slate-200 text-slate-800',
  Revised: 'bg-indigo-100 text-indigo-900', Corrected: 'bg-teal-100 text-teal-900',
};

export function Checks({ company }: { company: Company }) {
  const [all, setAll] = useState(false);
  const shown = all ? company.issues : company.issues.slice(0, 12);
  return (
      <Section id="checks" title="Things to verify, and what was cleaned" hint="Filed figures are never altered to resolve a doubt.">
        <ul className="grid gap-3 md:grid-cols-2">
          {shown.map((i, n) => (
            <li key={n} className={`${card} p-4`}>
              <span className={`rounded px-2 py-0.5 text-xs font-medium ${tone[i.kind]}`}>{i.kind}</span>
              <h3 className="mt-2 font-semibold">{i.title}</h3>
              <p className="mt-1 text-sm text-slate-700">{i.detail}</p>
              {i.ids.length > 0 && <p className="mt-2 text-xs text-slate-500">Filings: {i.ids.join(', ')}</p>}
            </li>
          ))}
        </ul>
        {company.issues.length > shown.length && (
          <button className="mt-3 rounded border border-slate-300 bg-white px-3 py-2 text-sm" onClick={() => setAll(true)}>Show all {company.issues.length} items</button>
        )}
      </Section>
  );
}
