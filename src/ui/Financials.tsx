import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { YearRow } from '../domain/types';
import { money } from '../domain/format';
import { Section, card } from './parts';

const flag = (y: YearRow) => (y.revenue === null ? 'No accounts' : y.suspect ? 'Needs verification' : y.revised ? 'Revised' : '');

type Point = YearRow & { label: string; r: number | null; p: number | null };

/** Round-number ticks that hug the data, including small losses. */
function ticks(values: number[]) {
  const lo = Math.min(0, ...values), hi = Math.max(0, ...values);
  const raw = (hi - lo) / 4 || 1;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((v) => v >= raw)!;
  const first = Math.floor(lo / step), last = Math.ceil(hi / step);
  return Array.from({ length: last - first + 1 }, (_, i) => +((first + i) * step).toFixed(4));
}

function Chart({ data, dataKey, title }: { data: Point[]; dataKey: 'r' | 'p'; title: string }) {
  const t = ticks(data.map((d) => d[dataKey] ?? 0));
  return (
    <figure className="min-w-0">
      <figcaption className="mb-2 font-semibold">{title}</figcaption>
      <div className="overflow-x-auto">
      <div className="h-64" style={{ minWidth: data.length > 12 ? data.length * 34 : undefined }} role="img" aria-label={`${title} by financial year. Use Show table for exact values.`}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ left: -22, right: 4, top: 6 }}>
            <CartesianGrid vertical={false} stroke="#e2e8f0" />
            <XAxis dataKey="label" interval={0} tick={{ fontSize: 10 }} tickLine={false} />
            <YAxis ticks={t} domain={[t[0], t[t.length - 1]]} tick={{ fontSize: 11 }} />
            <ReferenceLine y={0} stroke="#64748b" />
            <Tooltip formatter={(_, __, item) => [
              `${money(dataKey === 'r' ? item.payload.revenue : item.payload.profit)} (${item.payload.sourceId})`, title]} />
            <Bar dataKey={dataKey} radius={[3, 3, 0, 0]} minPointSize={3} isAnimationActive={false}>
              {data.map((d) => <Cell key={d.year} fill={d.suspect ? '#d97706' : dataKey === 'r' ? '#1e3a5f' : (d.profit ?? 0) < 0 ? '#b91c1c' : '#0f766e'} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      </div>
    </figure>
  );
}

export function Financials({ years }: { years: YearRow[] }) {
  const [table, setTable] = useState(false);
  const data = years.map((y) => ({
    ...y,
    label: `${y.suspect ? '⚠' : y.revenue === null ? '—' : '’'}${y.year.slice(-2)}`,
    r: y.revenue === null ? null : y.revenue / 1e7,
    p: y.profit === null ? null : y.profit / 1e7,
  }));

  return (
    <Section id="money" title="Revenue and profit" hint="In ₹ crore, labelled by the year-end. ⚠ needs verification (amber). — no accounts in the data.">
      <div className={`${card} p-4`}>
        <button className="mb-3 rounded border border-slate-300 px-3 py-2 text-sm" aria-pressed={table} onClick={() => setTable(!table)}>
          {table ? 'Show chart' : 'Show table'}
        </button>
        {table ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead><tr className="border-b">{['FY', 'Revenue', 'Profit', 'Source', 'Note'].map((h) => <th key={h} className="p-2">{h}</th>)}</tr></thead>
              <tbody>
                {years.map((y) => (
                  <tr key={y.year} className="border-b border-slate-100">
                    <th scope="row" className="p-2 whitespace-nowrap">{y.year}</th>
                    <td className="p-2 whitespace-nowrap">{money(y.revenue)}</td>
                    <td className={`p-2 whitespace-nowrap ${(y.profit ?? 0) < 0 ? 'text-red-700' : ''}`}>{money(y.profit)}</td>
                    <td className="p-2">{y.sourceId ?? '—'}</td>
                    <td className="p-2">{flag(y)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-2">
            <Chart data={data} dataKey="r" title="Revenue" />
            <Chart data={data} dataKey="p" title="Profit and loss" />
          </div>
        )}
      </div>
    </Section>
  );
}
