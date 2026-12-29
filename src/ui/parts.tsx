import type { ReactNode } from 'react';

export const Section = ({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) => (
  <section className="mt-10">
    <h2 className="text-xl font-semibold">{title}</h2>
    {hint && <p className="mt-1 text-sm text-slate-600">{hint}</p>}
    <div className="mt-4">{children}</div>
  </section>
);

export const card = 'rounded-lg border border-slate-200 bg-white';
