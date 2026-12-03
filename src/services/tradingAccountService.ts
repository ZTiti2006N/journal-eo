import { addDoc, collection, doc, getDoc, getDocs, orderBy, query, serverTimestamp, where } from 'firebase/firestore';

import { db } from '@/infrastructure/firebase/firestore';
import type { TradingAccount, TradingAccountInput } from '@/types/trading-account.types';

function requireDb() {
  if (!db) {
    throw new Error('firebase/not-configured');
  }
  return db;
}

function toTradingAccount(id: string, value: unknown): TradingAccount {
  if (typeof value !== 'object' || value === null) {
    throw new Error('trading-accounts/invalid-record');
  }

  const data = value as Record<string, unknown>;
  if (
    typeof data.userId !== 'string' ||
    typeof data.accountNumber !== 'string' ||
    typeof data.brokerName !== 'string' ||
    !['propfirm', 'personal'].includes(String(data.accountType)) ||
    typeof data.initialCapital !== 'number' ||
    !Number.isFinite(data.initialCapital) ||
    typeof data.currentCapital !== 'number' ||
    !Number.isFinite(data.currentCapital) ||
    !['USD', 'EUR', 'GBP', 'MGA'].includes(String(data.currency)) ||
    typeof data.createdAt !== 'object' ||
    data.createdAt === null ||
    !('toDate' in data.createdAt) ||
    typeof data.createdAt.toDate !== 'function'
  ) {
    throw new Error('trading-accounts/invalid-record');
  }

  return { id, ...(data as Omit<TradingAccount, 'id'>) };
}

export async function listTradingAccounts(uid: string): Promise<TradingAccount[]> {
  const firestore = requireDb();
  const accountsQuery = query(
    collection(firestore, 'tradingAccounts'),
    where('userId', '==', uid),
    orderBy('createdAt', 'desc'),
  );
  const snapshot = await getDocs(accountsQuery);
  return snapshot.docs.map((account) => toTradingAccount(account.id, account.data()));
}

export async function getTradingAccount(uid: string, accountId: string): Promise<TradingAccount | null> {
  const firestore = requireDb();
  const snapshot = await getDoc(doc(firestore, 'tradingAccounts', accountId));
  if (!snapshot.exists()) {
    return null;
  }

  const account = toTradingAccount(snapshot.id, snapshot.data());
  return account.userId === uid ? account : null;
}

export async function createTradingAccount(uid: string, input: TradingAccountInput): Promise<string> {
  const firestore = requireDb();
  const accountNumber = input.accountNumber.trim();
  const brokerName = input.brokerName.trim();
  if (!accountNumber || accountNumber.length > 50) {
    throw new Error('trading-accounts/invalid-account-number');
  }
  if (!brokerName || brokerName.length > 100) {
    throw new Error('trading-accounts/invalid-broker-name');
  }
  if (!['propfirm', 'personal'].includes(input.accountType)) {
    throw new Error('trading-accounts/invalid-account-type');
  }
  if (!Number.isFinite(input.initialCapital) || input.initialCapital < 0) {
    throw new Error('trading-accounts/invalid-initial-capital');
  }
  if (!['USD', 'EUR', 'GBP', 'MGA'].includes(input.currency)) {
    throw new Error('trading-accounts/invalid-currency');
  }

  const account = await addDoc(collection(firestore, 'tradingAccounts'), {
    userId: uid,
    accountNumber,
    brokerName,
    accountType: input.accountType,
    initialCapital: input.initialCapital,
    currentCapital: input.initialCapital,
    currency: input.currency,
    createdAt: serverTimestamp(),
  });
  return account.id;
}

export function tradingAccountFromDocument(id: string, value: unknown): TradingAccount {
  return toTradingAccount(id, value);
}
