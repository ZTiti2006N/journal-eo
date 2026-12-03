import type { Timestamp } from 'firebase/firestore';

export type TradingAccountType = 'propfirm' | 'personal';
export type TradingAccountCurrency = 'USD' | 'EUR' | 'GBP' | 'MGA';

export interface TradingAccountInput {
  accountNumber: string;
  brokerName: string;
  accountType: TradingAccountType;
  initialCapital: number;
  currency: TradingAccountCurrency;
}

export interface TradingAccount extends TradingAccountInput {
  id: string;
  userId: string;
  currentCapital: number;
  createdAt: Timestamp;
}
