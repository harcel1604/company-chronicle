import type { Filing, Issue, YearRow } from './types';
import { money, date } from './format';

/** Thresholds are choices, not facts. Change them here. */
export const SCALE_JUMP = 5;       // a year 5x away from BOTH neighbours is suspect
export const ID_DATE_GAP_DAYS = 90; // dated this much before the previous filing ID

type Rule = (filings: Filing[], years: YearRow[]) => Issue[];

const live = (fs: Filing[]) => fs.filter((f) => f.status === 'used' || f.status === 'superseded');

const invalid: Rule = (fs) => fs.filter((f) => f.status === 'invalid').map((f) => ({
  kind: 'Needs verification', title: 'Record could not be read', ids: [f.id],
  detail: `${f.problem}. It is left out of all figures.`,
}));

const duplicates: Rule = (fs) => fs.filter((f) => f.status === 'duplicate').map((f) => ({
  kind: 'Corrected', title: 'Same filing listed twice', ids: [f.id],
  detail: `${f.id} appears again with identical content (the date may be written differently). It is counted once.`,
}));

const conflicts: Rule = (fs) => {
  const byId = new Map<string, number>();
  for (const f of fs) if (f.status === 'conflict') byId.set(f.id, (byId.get(f.id) ?? 0) + 1);
  return [...byId].map(([id, n]) => ({
    kind: 'Needs verification', title: `Filing ID ${id} has conflicting records`, ids: [id],
    detail: `${n} records share this ID but differ in content. All are left out of figures and events, and kept under All filings.`,
  }));
};

const KNOWN = ['Incorporation', 'Accounts', 'Annual return', 'Share allotment', 'Loan registered', 'Loan repaid', 'Director joined', 'Director left'];

const unknownForms: Rule = (fs) => live(fs).filter((f) => !KNOWN.includes(f.form)).map((f) => ({
  kind: 'Needs verification', title: `Unrecognised filing type: ${f.form}`, ids: [f.id],
  detail: 'It is listed with its date, but no figures or meaning are taken from it.',
}));

const formats: Rule = (fs) => {
  const units = [...new Set(fs.filter((f) => f.form === 'Accounts' && f.raw.unit).map((f) => String(f.raw.unit)))];
  return units.length > 1 ? [{
    kind: 'Corrected', title: 'Accounts use different units', ids: [],
    detail: `Figures were filed in ${units.join(', ')}. All are converted to rupees before any comparison.`,
  }] : [];
};

const revisions: Rule = (fs, years) => years.filter((y) => y.revised).map((y) => {
  const old = fs.filter((f) => f.year === y.year && f.status === 'superseded');
  return {
    kind: 'Revised', title: `FY ${y.year} accounts were revised`, ids: [...old.map((f) => f.id), y.sourceId!],
    detail: `Earlier revenue ${old.map((f) => money(f.revenue)).join(', ')}, profit ${old.map((f) => money(f.profit)).join(', ')}. ` +
      `The page uses the revision: revenue ${money(y.revenue)}, profit ${money(y.profit)}.`,
  };
});

const missingAccounts: Rule = (_, years) => years.filter((y) => y.revenue === null).map((y) => ({
  kind: 'Missing', title: `No usable accounts for FY ${y.year}`, ids: [],
  detail: 'The supplied data has no single set of accounts for this year. It is shown as a gap, not as zero.',
}));

const missingReturns: Rule = (fs, years) => {
  const have = new Set(live(fs).filter((f) => f.form === 'Annual return').map((f) => f.year));
  const gap = years.filter((y) => !have.has(y.year)).map((y) => y.year);
  return gap.length ? [{
    kind: 'Missing', title: 'Annual returns not in this data', ids: [],
    detail: `None supplied for FY ${gap.join(', ')}. This does not show that they were never filed.`,
  }] : [];
};

/** Marks the year row as suspect. The figure itself is left as filed. */
const scaleJump: Rule = (_, years) => {
  const have = years.filter((y) => y.revenue !== null && y.revenue > 0);
  const far = (a: number, b: number) => Math.max(a, b) / Math.min(a, b) >= SCALE_JUMP;
  return have.flatMap((y, i) => {
    const prev = have[i - 1], next = have[i + 1];
    if (!prev || !next || !far(y.revenue!, prev.revenue!) || !far(y.revenue!, next.revenue!)) return [];
    y.suspect = true;
    return [{
      kind: 'Needs verification' as const, title: `FY ${y.year} figures look out of scale`, ids: [y.sourceId!],
      detail: `Revenue is ${money(y.revenue)} as filed, against ${money(prev.revenue)} (FY ${prev.year}) and ${money(next.revenue)} ` +
        `(FY ${next.year}). A unit error is possible but not proven, so the filed figure is kept.`,
    }];
  });
};

const loanOrder: Rule = (fs) => {
  const loans = live(fs).filter((f) => f.form === 'Loan registered');
  return live(fs).filter((f) => f.form === 'Loan repaid').flatMap((r) => {
    const loan = loans.find((l) => l.raw.lender === r.raw.lender && l.raw.amount_inr === r.raw.amount_inr);
    if (loan && r.date >= loan.date) return [];
    return [{
      kind: 'Needs verification' as const, title: 'Loan repayment does not match the registration',
      ids: loan ? [loan.id, r.id] : [r.id],
      detail: loan
        ? `Repayment is dated ${date(r.date)}, before the loan was registered on ${date(loan.date)}. Whether the loan is still open cannot be confirmed.`
        : `A repayment dated ${date(r.date)} has no matching loan in this data.`,
    }];
  });
};

const idOrder: Rule = (fs) => {
  const sorted = live(fs).slice().sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }));
  return sorted.flatMap((f, i) => {
    const prev = sorted[i - 1];
    if (!prev || (Date.parse(prev.date) - Date.parse(f.date)) / 864e5 <= ID_DATE_GAP_DAYS) return [];
    return [{
      kind: 'Needs verification' as const, title: `Date of ${f.id} is out of sequence`, ids: [f.id],
      detail: `${f.id} is dated ${date(f.date)}, earlier than ${prev.id} (${date(prev.date)}). If IDs are issued in order, this date may be wrong.`,
    }];
  });
};

export const RULES: Rule[] = [invalid, conflicts, unknownForms, scaleJump, loanOrder, idOrder, revisions, missingAccounts, missingReturns, duplicates, formats];
export const runRules = (f: Filing[], y: YearRow[]) => RULES.flatMap((rule) => rule(f, y));
