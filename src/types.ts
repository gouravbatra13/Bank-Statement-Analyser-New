export interface StatementMetadata {
  accountHolder?: string;
  accountNumber?: string;
  statementPeriod?: string;
  openingBalance?: number;
  closingBalance?: number;
}

export interface ExtractionResult {
  metadata: StatementMetadata;
  transactions: Transaction[];
}

export interface Transaction {
  date: string;
  description: string;
  amount: number;
  category: string;
  notes: string;
}

export type Category = 
  | 'Income'
  | 'Food & Drink'
  | 'Shopping'
  | 'Transport'
  | 'Bills'
  | 'Entertainment'
  | 'Transfer'
  | 'Health'
  | 'Education'
  | 'Other';
