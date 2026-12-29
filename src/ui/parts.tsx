import type { ReactNode } from 'react';

export const Section = ({ id, title, hint, children }: { id?: string; title: string; hint?: string; children: ReactNode }) => (
  <section id={id} className="mt-14 scroll-mt-16 break-words">
    <h2 className="font-serif text-3xl">{title}</h2>
    {hint && <p className="mt-1 text-sm text-slate-600">{hint}</p>}
    <div className="mt-4">{children}</div>
  </section>
);

export const card = 'rounded-xl border border-slate-200 bg-white';
