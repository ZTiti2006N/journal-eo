import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { readFile } from 'node:fs/promises';
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest';

const PROJECT_ID = 'demo-journal-eo-rules';
const FIRESTORE_EMULATOR_PORT = Number(process.env.FIRESTORE_EMULATOR_PORT || 8080);

let testEnvironment: RulesTestEnvironment;

function makeTradingAccount(uid: string, overrides: Record<string, unknown> = {}) {
  const timestamp = Timestamp.fromDate(new Date('2026-03-01T10:00:00Z'));
  return {
    userId: uid,
    accountNumber: '123456',
    brokerName: 'FTMO',
    accountType: 'propfirm',
    initialCapital: 1000,
    currentCapital: 1000,
    currency: 'EUR',
    createdAt: timestamp,
    ...overrides,
  };
}

function makeTrade(uid: string, accountId: string, overrides: Record<string, unknown> = {}) {
  const timestamp = Timestamp.fromDate(new Date('2026-03-01T10:00:00Z'));
  return {
    userId: uid,
    accountId,
    symbol: 'EURUSD',
    type: 'BUY',
    entryPrice: 1.1,
    exitPrice: 1.11,
    stopLoss: 1.09,
    takeProfit: 1.12,
    lotSize: 0.1,
    profit: 10,
    result: 'WIN',
    strategy: 'Breakout',
    note: '',
    imageUrls: [],
    openedAt: timestamp,
    closedAt: timestamp,
    createdAt: timestamp,
    updatedAt: timestamp,
    ...overrides,
  };
}

function authenticatedDb(uid: string) {
  return testEnvironment.authenticatedContext(uid, { email: `${uid}@example.com` }).firestore();
}

describe('Firestore security rules', () => {
  beforeAll(async () => {
    const rules = await readFile(new URL('../../firestore.rules', import.meta.url), 'utf8');
    testEnvironment = await initializeTestEnvironment({
      projectId: PROJECT_ID,
      firestore: { host: '127.0.0.1', port: FIRESTORE_EMULATOR_PORT, rules },
    });
  });

  beforeEach(async () => {
    await testEnvironment.clearFirestore();
  });

  afterAll(async () => {
    if (testEnvironment) {
      await testEnvironment.cleanup();
    }
  });

  test('keeps profiles and trading accounts private to their owner', async () => {
    const ownerDb = authenticatedDb('owner');
    const otherDb = authenticatedDb('other');
    const profileRef = doc(ownerDb, 'users/owner');
    const accountRef = doc(ownerDb, 'tradingAccounts/account-1');
    const timestamp = Timestamp.now();

    await assertSucceeds(
      setDoc(profileRef, {
        uid: 'owner',
        displayName: 'Owner',
        email: 'owner@example.com',
        createdAt: timestamp,
        updatedAt: timestamp,
      }),
    );
    await assertFails(updateDoc(profileRef, { role: 'admin' }));
    await assertFails(getDoc(doc(otherDb, 'users/owner')));
    await assertFails(deleteDoc(profileRef));

    await assertSucceeds(setDoc(accountRef, makeTradingAccount('owner')));
    await assertFails(getDoc(doc(otherDb, 'tradingAccounts/account-1')));
    await assertFails(setDoc(doc(otherDb, 'tradingAccounts/forged'), makeTradingAccount('owner')));
    await assertSucceeds(updateDoc(accountRef, { currentCapital: 950 }));
    await assertFails(updateDoc(accountRef, { userId: 'other' }));

    const accountsQuery = query(
      collection(ownerDb, 'tradingAccounts'),
      where('userId', '==', 'owner'),
      orderBy('createdAt', 'desc'),
    );
    const accountsSnapshot = await assertSucceeds(getDocs(accountsQuery));
    expect(accountsSnapshot.docs).toHaveLength(1);
  });

  test('requires trades to reference an account owned by the authenticated user', async () => {
    const ownerDb = authenticatedDb('owner');
    const otherDb = authenticatedDb('other');
    await assertSucceeds(setDoc(doc(ownerDb, 'tradingAccounts/account-1'), makeTradingAccount('owner')));

    const tradeRef = doc(ownerDb, 'trades/trade-1');
    await assertSucceeds(setDoc(tradeRef, makeTrade('owner', 'account-1')));
    await assertFails(setDoc(doc(ownerDb, 'trades/forged-user'), makeTrade('other', 'account-1')));
    await assertFails(setDoc(doc(ownerDb, 'trades/forged-account'), makeTrade('owner', 'missing-account')));
    await assertFails(setDoc(doc(otherDb, 'trades/forged-owner'), makeTrade('owner', 'account-1')));
    await assertFails(getDoc(doc(otherDb, 'trades/trade-1')));
    await assertSucceeds(getDoc(tradeRef));
    await assertFails(setDoc(doc(ownerDb, 'users/owner/trades/legacy'), makeTrade('owner', 'account-1')));
  });

  test('rejects invalid trade numbers and outcome/profit mismatches', async () => {
    const db = authenticatedDb('owner');
    await assertSucceeds(setDoc(doc(db, 'tradingAccounts/account-1'), makeTradingAccount('owner')));

    await assertFails(setDoc(doc(db, 'trades/infinite-profit'), makeTrade('owner', 'account-1', { profit: Infinity })));
    await assertFails(setDoc(doc(db, 'trades/nan-price'), makeTrade('owner', 'account-1', { entryPrice: Number.NaN })));
    await assertFails(setDoc(doc(db, 'trades/wrong-win'), makeTrade('owner', 'account-1', { profit: -10 })));
    await assertFails(
      setDoc(doc(db, 'trades/wrong-break-even'), makeTrade('owner', 'account-1', { result: 'BREAK_EVEN', profit: 1 })),
    );
    await assertSucceeds(
      setDoc(doc(db, 'trades/break-even'), makeTrade('owner', 'account-1', { result: 'BREAK_EVEN', profit: 0 })),
    );
  });

  test('validates trade updates and permits owner-only filtered history queries', async () => {
    const db = authenticatedDb('owner');
    await assertSucceeds(setDoc(doc(db, 'tradingAccounts/account-1'), makeTradingAccount('owner')));
    await assertSucceeds(setDoc(doc(db, 'trades/trade-1'), makeTrade('owner', 'account-1')));
    await assertSucceeds(updateDoc(doc(db, 'trades/trade-1'), { note: 'reviewed' }));
    await assertFails(updateDoc(doc(db, 'trades/trade-1'), { profit: -20 }));
    await assertSucceeds(updateDoc(doc(db, 'trades/trade-1'), { result: 'LOSS', profit: -20 }));

    await assertSucceeds(
      setDoc(
        doc(db, 'trades/trade-2'),
        makeTrade('owner', 'account-1', { symbol: 'EURJPY', profit: 20, result: 'WIN' }),
      ),
    );
    const tradesQuery = query(
      collection(db, 'trades'),
      where('userId', '==', 'owner'),
      where('accountId', '==', 'account-1'),
      where('symbol', '>=', 'EUR'),
      where('symbol', '<=', `EUR${'\uf8ff'}`),
      orderBy('profit', 'desc'),
      orderBy('openedAt', 'desc'),
      orderBy('symbol', 'asc'),
      limit(21),
    );

    const snapshot = await assertSucceeds(getDocs(tradesQuery));
    expect(snapshot.docs).toHaveLength(2);
  });
});
