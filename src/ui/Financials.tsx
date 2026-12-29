import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Legend, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { YearRow } from '../domain/types';
import { money } from '../domain/format';
import { Section, card } from './parts';

const flag = (y: YearRow) => (y.revenue === null ? 'No accounts' : y.suspect ? 'Needs verification' : y.revised ? 'Revised' : '');

export function Financials({ years }: { years: YearRow[] }) {
  const [table, setTable] = useState(false);
  const data = years.map((y) => ({
    ...y,
    label: `${y.year.slice(2)}${y.suspect ? ' ⚠' : y.revenue === null ? ' —' : ''}`,
    r: y.revenue === null ? null : y.revenue / 1e7,
    p: y.profit === null ? null : y.profit / 1e7,
  }));

  return (
    <Section title="Revenue and profit" hint="In ₹ crore. ⚠ needs verification (amber). — no accounts in the data.">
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
          <div className="h-80" role="img" aria-label="Bar chart of revenue and profit by financial year. Use Show table for exact values.">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} margin={{ left: -16, right: 4 }}>
                <CartesianGrid vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="label" interval={0} angle={-40} textAnchor="end" height={50} tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} domain={[(min: number) => Math.min(0, Math.floor(min)), 'auto']} />
                <ReferenceLine y={0} stroke="#64748b" />
                <Tooltip formatter={(v, name, item) => [
                  `${money(name === 'Revenue' ? item.payload.revenue : item.payload.profit)}${item.payload.sourceId ? ` (${item.payload.sourceId})` : ''}`, name]} />
                <Legend />
                <Bar dataKey="r" name="Revenue" fill="#1e3a5f" minPointSize={3} isAnimationActive={false}>
                  {data.map((d) => <Cell key={d.year} fill={d.suspect ? '#d97706' : '#1e3a5f'} />)}
                </Bar>
                <Bar dataKey="p" name="Profit (red = loss)" fill="#0f766e" minPointSize={3} isAnimationActive={false}>
                  {data.map((d) => <Cell key={d.year} fill={(d.profit ?? 0) < 0 ? '#b91c1c' : d.suspect ? '#fbbf24' : '#0f766e'} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </Section>
  );
}
