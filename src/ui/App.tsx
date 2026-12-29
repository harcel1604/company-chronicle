import source from '../data/filings.json?raw';
import { processFilings } from '../domain/process';
import { story } from '../domain/story';
import { Kpis } from './Kpis';
import { Financials } from './Financials';
import { Timeline } from './Timeline';
import { Checks } from './Checks';
import { Ledger } from './Ledger';

const company = processFilings(JSON.parse(source));
// The download is the original text, byte for byte.
const download = `data:application/json;charset=utf-8,${encodeURIComponent(source)}`;

export default function App() {
  const open = company.issues.filter((i) => i.kind === 'Needs verification').length;
  return (
    <main className="mx-auto max-w-6xl px-4 py-6">
      <header className="border-b border-slate-300 pb-5">
        <p className="text-sm font-medium text-teal-800">Company Chronicle</p>
        <h1 className="mt-1 text-3xl font-semibold">{company.company}</h1>
        {company.note && <p className="mt-1 text-sm text-slate-600">{company.note}</p>}
        <div className="mt-3 flex flex-wrap gap-2 text-sm">
          <a href="#checks" className="rounded bg-amber-100 px-3 py-2 font-medium text-amber-900">{open} to verify</a>
          <a href={download} download="filings.json" className="rounded border border-slate-400 px-3 py-2">Download filings.json</a>
        </div>
      </header>
      <section aria-label="Company story" className="mt-6 max-w-3xl space-y-1 text-lg leading-relaxed">
        <p>{story(company).join(' ')}</p>
      </section>
      <Kpis company={company} />
      <Financials years={company.years} />
      <Timeline company={company} />
      <Checks company={company} />
      <Ledger company={company} />
    </main>
  );
}
