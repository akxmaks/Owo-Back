export type StatementFormat = 'pdf' | 'xlsx' | 'csv' | 'markup';

export interface RawTable {
  format: StatementFormat;
  rows: string[][];
}

export interface ParseIssue {
  rowIndex: number | null;
  message: string;
}
