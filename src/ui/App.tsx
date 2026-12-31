import { useState, type ChangeEvent } from 'react';
import source from '../data/filings.json?raw';
import { processFilings, type Company } from '../domain/process';
import { readFilings } from '../domain/read';
import { Hero } from './Hero';
import { Kpis } from './Kpis';
import { Financials } from './Financials';
import { Journey } from './Journey';
import { Checks } from './Checks';
import { Ledger } from './Ledger';

const sample = processFilings(JSON.parse(source));
// The download is the original text, byte for byte.
const download = `data:application/json;charset=utf-8,${encodeURIComponent(source)}`;
const links = [['money', 'Money'], ['journey', 'Year by year'], ['checks', 'To verify'], ['filings', 'Filings']];
const button = 'cursor-pointer rounded-full border border-white/30 px-4 py-2 hover:bg-white/10';

export default function App() {
  const [data, setData] = useState<{ company: Company; version: number; custom: boolean }>({ company: sample, version: 0, custom: false });
  const [error, setError] = useState('');
  const { company, version, custom } = data;

  async function load(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ''; // lets the same file be chosen again
    if (!file) return;
    try {
      if (file.size > 5_000_000) throw new Error('The file is larger than 5 MB');
      const next = readFilings(await file.text());
      setData({ company: next, version: version + 1, custom: true });
      setError('');
    } catch (err) {
      setError(`Could not load ${file.name}: ${(err as Error).message}. The page still shows the previous data.`);
    }
  }

  const actions = (
    <>
      <label className={`${button} focus-within:outline-2`}>
        Load a JSON file
        <input type="file" accept=".json,application/json" className="sr-only" onChange={load} />
      </label>
      {custom && <button className={button} onClick={() => { setData({ company: sample, version: version + 1, custom: false }); setError(''); }}>Reset to sample</button>}
      <a href={download} download="filings.json" className={button}>{custom ? 'Download sample filings.json' : 'Download filings.json'}</a>
    </>
  );

  return (
    <div key={version}>
      {error && <p role="alert" className="bg-red-100 px-4 py-3 text-center text-sm text-red-900">{error}</p>}
      <Hero company={company} actions={actions} />
      {company.filings.length === 0 ? (
        <p className="mx-auto max-w-6xl px-4 py-12">This file has no filings. Load another file or reset to the sample.</p>
      ) : (
        <>
          <nav aria-label="Sections" className="sticky top-0 z-10 border-b border-slate-200 bg-white/95">
            <ul className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-2 text-sm">
              {links.map(([id, name]) => <li key={id}><a href={`#${id}`} className="block whitespace-nowrap px-3 py-3 hover:text-teal-800">{name}</a></li>)}
            </ul>
          </nav>
          <main className="mx-auto max-w-6xl px-4 pb-16">
            <Kpis company={company} />
            {company.years.length > 0 ? <Financials years={company.years} /> : <p id="money" className="mt-10">No readable accounts, so there is no chart.</p>}
            <Journey company={company} />
            <Checks company={company} />
            <Ledger company={company} />
          </main>
        </>
      )}
    </div>
  );
}
