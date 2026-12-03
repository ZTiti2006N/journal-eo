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

let testEnvironment: RulesTestEnvironment;

function makeTrade(overrides: Record<string, unknown> = {}) {
  const timestamp = Timestamp.fromDate(new Date('2026-03-01T10:00:00Z'));
  return {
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
      firestore: { host: '127.0.0.1', port: 8080, rules },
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

  test('restricts profile and trade access to their owner', async () => {
    const ownerDb = authenticatedDb('owner');
    const otherDb = authenticatedDb('other');
    const profileRef = doc(ownerDb, 'users/owner');
    const tradeRef = doc(ownerDb, 'users/owner/trades/trade-1');
    const timestamp = Timestamp.now();

    await assertSucceeds(
      setDoc(profileRef, {
        uid: 'owner',
        displayName: 'Owner',
        email: 'owner@example.com',
        initialCapital: 1000,
        currency: 'USD',
        createdAt: timestamp,
        updatedAt: timestamp,
      }),
    );
    await assertFails(updateDoc(profileRef, { initialCapital: Infinity, updatedAt: Timestamp.now() }));
    await assertFails(updateDoc(profileRef, { role: 'admin' }));
    await assertFails(getDoc(doc(otherDb, 'users/owner')));
    await assertFails(deleteDoc(profileRef));

    await assertSucceeds(setDoc(tradeRef, makeTrade()));
    await assertFails(setDoc(doc(ownerDb, 'users/owner/trades/extra-field'), makeTrade({ isAdmin: true })));
    await assertFails(updateDoc(tradeRef, { createdAt: Timestamp.now() }));
    await assertSucceeds(getDoc(tradeRef));
    await assertFails(getDoc(doc(otherDb, 'users/owner/trades/trade-1')));
    await assertFails(setDoc(doc(otherDb, 'users/owner/trades/forged'), makeTrade()));
  });

  test('rejects non-finite trade numbers and outcome/profit mismatches', async () => {
    const db = authenticatedDb('owner');
    const basePath = 'users/owner/trades';

    await assertFails(setDoc(doc(db, `${basePath}/infinite-profit`), makeTrade({ profit: Infinity })));
    await assertFails(setDoc(doc(db, `${basePath}/nan-price`), makeTrade({ entryPrice: Number.NaN })));
    await assertFails(setDoc(doc(db, `${basePath}/wrong-win`), makeTrade({ profit: -10 })));
    await assertFails(setDoc(doc(db, `${basePath}/wrong-break-even`), makeTrade({ result: 'BREAK_EVEN', profit: 1 })));
    await assertSucceeds(setDoc(doc(db, `${basePath}/break-even`), makeTrade({ result: 'BREAK_EVEN', profit: 0 })));
  });

  test('allows unrelated edits to legacy trades but requires consistency when outcome fields change', async () => {
    const tradePath = 'users/owner/trades/legacy';
    await testEnvironment.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), tradePath), makeTrade({ result: 'WIN', profit: -10 }));
    });

    const tradeRef = doc(authenticatedDb('owner'), tradePath);
    await assertSucceeds(updateDoc(tradeRef, { note: 'legacy note edited' }));
    await assertFails(updateDoc(tradeRef, { profit: -20 }));
    await assertSucceeds(updateDoc(tradeRef, { result: 'LOSS' }));
  });

  test('loads symbol-prefix queries with profit ordering', async () => {
    const db = authenticatedDb('owner');
    await testEnvironment.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), 'users/owner/trades/trade-1'), makeTrade({ symbol: 'EURUSD' }));
      await setDoc(
        doc(context.firestore(), 'users/owner/trades/trade-2'),
        makeTrade({ symbol: 'EURJPY', profit: 20, result: 'WIN' }),
      );
    });

    const tradesQuery = query(
      collection(db, 'users/owner/trades'),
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
