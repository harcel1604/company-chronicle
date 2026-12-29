import type { ReactNode } from 'react';
import type { Company } from '../domain/process';
import { facts } from '../domain/story';
import { money, date, shortList } from '../domain/format';

export function Hero({ company, actions }: { company: Company; actions: ReactNode }) {
  const s = facts(company);
  const first = s.reported[0];
  const last = s.latest;
  const open = company.issues.filter((i) => i.kind === 'Needs verification').length;
  const loan = company.filings.find((f) => f.form === 'Loan registered' && f.status === 'used');
  const grew = first && last && first !== last && last.revenue! > first.revenue!;
  const losses = s.reported.filter((y) => y.profit! < 0).map((y) => `FY ${y.year}`);

  const doubtful = s.reported.filter((y) => y.suspect).map((y) => `FY ${y.year}`);
  const summary = [
    losses.length ? `It reported a loss in ${shortList(losses)}.` : 'No loss is reported in any year on file.',
    last && last.profit! >= 0 && `The latest year on file shows a profit.`,
    doubtful.length > 0 && `Figures for ${shortList(doubtful)} look out of scale and need checking.`,
  ].filter(Boolean).join(' ');

  const chapters = [
    { title: 'Business', text: last ? `${last.profit! < 0 ? 'Loss' : 'Profit'} of ${money(Math.abs(last.profit!))} on revenue of ${money(last.revenue)} in FY ${last.year}.` : 'No accounts available.' },
    { title: 'Money', text: [s.raised !== null && `Raised ${money(s.raised)} from a share allotment.`, loan && `Loan of ${money(Number(loan.raw.amount_inr))} registered in ${loan.date.slice(0, 4)}.`].filter(Boolean).join(' ') || 'No funding or loan filings.' },
    { title: 'People', text: `${shortList(s.directors) || 'No directors listed'}. ${s.changes.slice(-3).map((f) => `${String(f.raw.name)} ${f.form === 'Director left' ? 'left' : 'joined'} (filed ${date(f.date)}).`).join(' ')}` },
    { title: 'Before you rely on it', text: open ? `${open} item${open > 1 ? 's need' : ' needs'} checking: ${company.issues.filter((i) => i.kind === 'Needs verification').slice(0, 3).map((i) => i.title).join('; ')}${open > 3 ? '; and more' : ''}.` : 'No unresolved items found by these checks.', warn: open > 0 },
  ];

  return (
    <header className="break-words bg-[#0d1b33] text-white">
      <div className="mx-auto max-w-6xl px-4 pb-10 pt-5">
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <p className="font-semibold tracking-wide text-teal-300">Company Chronicle</p>
          <div className="flex flex-wrap gap-2">{actions}</div>
        </div>
        <p className="mt-8 text-slate-300">{company.company}{s.inc && ` · Incorporated ${date(s.inc.date)}`}</p>
        <h1 className="mt-2 max-w-3xl font-serif text-4xl leading-tight sm:text-6xl">
          {grew ? <>Revenue went from {money(first.revenue)} to <span className="text-teal-300">{money(last.revenue)}</span></> : 'The story in its filings'}
        </h1>
        {grew && <p className="mt-3 max-w-2xl text-slate-200">As reported, FY {first.year} to FY {last.year}. {summary}</p>}
        <div className="mt-8 grid gap-px overflow-hidden rounded-xl bg-white/15 sm:grid-cols-2 lg:grid-cols-4">
          {chapters.map((ch) => (
            <div key={ch.title} className="bg-[#14264a] p-5">
              <h2 className={`text-sm font-semibold ${ch.warn ? 'text-amber-300' : 'text-teal-300'}`}>{ch.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-100">{ch.text}</p>
            </div>
          ))}
        </div>
        {company.note && <p className="mt-4 text-xs text-slate-400">{company.note}</p>}
      </div>
    </header>
  );
}
