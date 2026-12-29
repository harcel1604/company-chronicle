import type { Filing } from '../domain/types';
import { money } from '../domain/format';

export function describe(f: Filing): string {
  const r = f.raw;
  switch (f.form) {
    case 'Incorporation': return `Incorporated. Directors: ${(r.directors as string[] ?? []).join(', ')}. Capital stated: ${money(Number(r.capital_inr))}.`;
    case 'Share allotment': return `${Number(r.shares).toLocaleString('en-IN')} shares allotted, raising ${money(Number(r.raised_inr))}.`;
    case 'Loan registered': return `Loan of ${money(Number(r.amount_inr))} from ${r.lender} registered.`;
    case 'Loan repaid': return `Repayment of ${money(Number(r.amount_inr))} to ${r.lender} recorded.`;
    case 'Director joined': return `${r.name} joined as director.`;
    case 'Director left': return `${r.name} left as director.`;
    case 'Annual return': return `Annual return: ${Number(r.shareholders).toLocaleString('en-IN')} shareholders.`;
    default: return f.form;
  }
}

