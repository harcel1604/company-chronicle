import { describe, it, expect } from 'vitest';
import data from '../data/filings.json';
import { processFilings } from './process';
import { facts } from './story';
import { toIso, isFinancialYear } from './normalize';
import { readFilings } from './read';
import { journey } from '../ui/journeyData';

// Expected values are worked by hand from the raw records (1 lakh = 100000).
const c = processFilings(data);
const year = (y: string) => c.years.find((r) => r.year === y)!;

describe('supplied filings', () => {
  it('converts every unit to rupees', () => {
    expect(year('2016-17').revenue).toBe(1_840_000);
    expect(year('2022-23').revenue).toBe(63_800_000);
    expect(year('2024-25').profit).toBe(10_230_000);
  });
  it('counts S1081 once', () => {
    expect(c.filings.filter((f) => f.id === 'S1081').map((f) => f.status)).toEqual(['used', 'duplicate']);
    expect(year('2018-19').revenue).toBe(21_470_000);
  });
  it('uses the revision', () => {
    expect(year('2021-22')).toMatchObject({ revenue: 41_290_000, profit: 2_980_000, sourceId: 'S1171' });
    expect(c.filings.find((f) => f.id === 'S1166')!.status).toBe('superseded');
  });
  it('shows the missing year as null', () => expect(year('2020-21').revenue).toBeNull());
  it('flags FY 2023-24 without changing it', () => {
    expect(year('2023-24')).toMatchObject({ revenue: 891_000, suspect: true });
    expect(c.years.filter((y) => y.suspect)).toHaveLength(1);
  });
  it('does not quote growth against a suspect year', () => expect(facts(c).growth).toBeNull());
  it('flags the loan dates and the S1190 sequence', () => {
    const ids = c.issues.filter((i) => i.kind === 'Needs verification').map((i) => i.ids.join());
    expect(ids).toEqual(['S1239', 'S1102,S1190', 'S1190']);
  });
  it('derives directors and shareholders', () => {
    expect(facts(c).directors).toEqual(['Meera Joshi', 'Farah Khan']);
    expect(facts(c).shareholders!.raw.shareholders).toBe(5);
  });
  it('places events in the April-March year they were filed', () => {
    const j = journey(c);
    expect(j.find((y) => y.year === '2018-19')!.events.map((e) => e.id)).toEqual(['S1077']);
    expect(j.find((y) => y.year === '2020-21')!.events.map((e) => e.id)).toEqual(['S1130', 'S1131']);
  });
  it('leaves the source untouched', () => {
    const before = JSON.stringify(data);
    processFilings(data);
    expect(JSON.stringify(data)).toBe(before);
  });
});

describe('bad input', () => {
  it('rejects impossible dates', () => {
    expect(toIso('31/02/2020')).toBe('');
    expect(toIso('29/10/2019')).toBe('2019-10-29');
  });
  it('sets aside bad records and keeps going', () => {
    const r = processFilings({ filings: [null, { id: 'X', form: 'Accounts', filed: '2020-01-01', unit: 'millions' }] });
    expect(r.filings.map((f) => f.status)).toEqual(['invalid', 'invalid']);
    expect(facts(r).directors).toEqual([]);
  });
  it('does not pick between two unmarked accounts', () => {
    const a = { id: 'A', form: 'Accounts', filed: '2020-01-01', financial_year: '2019-20', unit: 'lakhs', revenue: 1, profit: 0 };
    const r = processFilings({ filings: [a, { ...a, id: 'B', revenue: 2 }] });
    expect(r.years[0].revenue).toBeNull();
  });
  it('handles an empty list', () => expect(processFilings({ filings: [] }).years).toEqual([]));
  it('refuses a file without filings', () => expect(() => processFilings({})).toThrow());
});

describe('regressions from review', () => {
  const acc = { id: 'A', form: 'Accounts', filed: '2020-01-01', financial_year: '2019-20', unit: 'lakhs', revenue: 1, profit: 0 };
  const join = { id: 'X', form: 'Director joined', filed: '2020-01-01', name: 'A' };

  it('rejects a financial year that does not follow on', () => {
    expect(isFinancialYear('1999-00')).toBe(true);
    expect(isFinancialYear('2019-25')).toBe(false);
    expect(processFilings({ filings: [{ ...acc, financial_year: '2019-25' }] }).filings[0].status).toBe('invalid');
  });
  it('flags one ID with different content', () => {
    const r = processFilings({ filings: [join, { ...join, name: 'B' }] });
    expect(r.issues.map((i) => i.title)).toContain('Filing ID X has conflicting records');
  });
  it('shows events outside the accounts range, or with no accounts at all', () => {
    expect(journey(processFilings({ filings: [join] })).map((y) => y.year)).toEqual(['2019-20']);
    const r = processFilings({ filings: [acc, { ...join, filed: '2023-05-01' }] });
    expect(journey(r).map((y) => y.year)).toEqual(['2019-20', '2023-24']);
  });
  it('includes annual returns in the year they report on', () => {
    expect(journey(c).find((y) => y.year === '2022-23')!.events.map((e) => e.id)).toEqual(['S1205']);
  });
  it('rejects event records with missing or wrong fields', () => {
    const r = processFilings({ filings: [
      { id: 'I', form: 'Incorporation', filed: '2020-01-01', directors: 'Meera' },
      { id: 'S', form: 'Share allotment', filed: '2020-01-01' },
    ] });
    expect(r.filings.map((f) => f.status)).toEqual(['invalid', 'invalid']);
  });
  it('gives a clear message for empty or malformed text', () => {
    expect(() => readFilings('   ')).toThrow('The file is empty');
    expect(() => readFilings('{oops')).toThrow('not valid JSON');
    expect(() => readFilings('null')).toThrow('No "filings" list');
  });
  it('handles 10,000 records', () => {
    const many = Array.from({ length: 10_000 }, (_, i) => ({ ...join, id: `S${i}`, name: `P${i}` }));
    expect(processFilings({ filings: many }).filings).toHaveLength(10_000);
  });
});

describe('regressions from second review', () => {
  const a = { id: 'X', form: 'Accounts', filed: '2025-01-01', financial_year: '2024-25', unit: 'lakhs', revenue: 1, profit: 1 };

  it('rejects units that are only object property names', () => {
    for (const unit of ['constructor', 'toString', '__proto__', ['lakhs']]) {
      const f = processFilings({ filings: [{ ...a, unit }] }).filings[0];
      expect([f.status, f.revenue]).toEqual(['invalid', null]);
    }
  });
  it('rejects amounts too large to calculate', () => {
    const f = processFilings({ filings: [{ ...a, unit: 'crores', revenue: 1e308 }] }).filings[0];
    expect([f.status, f.revenue]).toEqual(['invalid', null]);
  });
  it('leaves conflicting IDs out of figures but keeps both records', () => {
    const r = processFilings({ filings: [{ ...a, financial_year: '2023-24' }, a, { ...a, id: 'Y', financial_year: '2022-23' }] });
    expect(r.filings.map((f) => f.status)).toEqual(['conflict', 'conflict', 'used']);
    expect(r.years.map((y) => y.revenue)).toEqual([100_000, null, null]);
    const only = processFilings({ filings: [a, { ...a, revenue: 2 }] });
    expect(only.years).toMatchObject([{ year: '2024-25', revenue: null }]);
  });
  it('does not choose between different revisions dated the same day', () => {
    const v = { ...a, note: 'Revised' };
    const r = processFilings({ filings: [{ ...v, id: 'B' }, { ...v, id: 'C', revenue: 9 }] });
    expect(r.years[0].revenue).toBeNull();
  });
  it('takes the later of two revisions', () => {
    const v = { ...a, note: 'Revised' };
    const r = processFilings({ filings: [{ ...v, id: 'B' }, { ...v, id: 'C', filed: '2025-02-01', revenue: 9 }] });
    expect(r.years[0].revenue).toBe(900_000);
  });
  it('ignores a company name that is not text', () => {
    expect(processFilings({ company: {}, filings: [] }).company).toBe('Unnamed company');
  });
});
