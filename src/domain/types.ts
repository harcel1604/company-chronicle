/** A filing exactly as supplied. Never modified. */
export type Raw = Record<string, unknown>;

export type Status = 'used' | 'duplicate' | 'superseded' | 'conflict' | 'invalid';

export interface Filing {
  key: number;            // position in the source file
  raw: Raw;
  id: string;
  form: string;
  date: string;           // ISO yyyy-mm-dd ('' if unreadable)
  year: string | null;    // financial year, e.g. "2021-22"
  revenue: number | null; // rupees
  profit: number | null;  // rupees
  status: Status;
  problem?: string;
}

export interface YearRow {
  year: string;
  revenue: number | null; // null = no accounts. Never zero.
  profit: number | null;
  sourceId: string | null;
  revised: boolean;
  suspect: boolean;
}

export interface Issue {
  kind: 'Corrected' | 'Revised' | 'Missing' | 'Needs verification';
  title: string;
  detail: string;
  ids: string[];
}
