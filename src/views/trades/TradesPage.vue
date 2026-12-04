<template>
  <ion-page>
    <AppHeader title="Mes transactions">
      <template #actions>
        <ion-button :disabled="loading" @click="refreshTrades(true)">Actualiser</ion-button>
        <ion-button :router-link="accountPath('trades/new')">+ Ajouter</ion-button>
      </template>
    </AppHeader>

    <ion-content class="ion-padding trades-content">
      <div class="trades-container">
        <section class="filters-card" aria-label="Filtres de l'historique">
          <div class="filter-grid">
            <label class="field">
              <span>Symbole</span>
              <input
                v-model="symbolFilter"
                type="search"
                list="history-symbol-options"
                placeholder="Ex. XAU ou EURUSD"
              />
              <datalist id="history-symbol-options">
                <option v-for="item in symbolCatalog" :key="item.name" :value="item.name">
                  {{ item.description }}
                </option>
              </datalist>
            </label>

            <label class="field">
              <span>Direction</span>
              <select v-model="typeFilter">
                <option value="">Toutes</option>
                <option value="BUY">BUY</option>
                <option value="SELL">SELL</option>
              </select>
            </label>

            <label class="field">
              <span>Résultat</span>
              <select v-model="resultFilter">
                <option value="">Tous</option>
                <option value="OPEN">Ouvert</option>
                <option value="WIN">Gagnant</option>
                <option value="LOSS">Perdant</option>
                <option value="BREAK_EVEN">Break-even</option>
              </select>
            </label>

            <label class="field">
              <span>Stratégie (nom exact)</span>
              <input v-model="strategyFilter" type="search" placeholder="Ex. Breakout" />
            </label>

            <label class="field">
              <span>Période</span>
              <select v-model="periodFilter">
                <option value="all">Toutes les dates</option>
                <option value="today">Aujourd'hui</option>
                <option value="week">Cette semaine</option>
                <option value="month">Ce mois-ci</option>
                <option value="year">Cette année</option>
                <option value="custom">Personnalisée</option>
              </select>
            </label>

            <label class="field">
              <span>Trier par</span>
              <select v-model="sortBy">
                <option value="openedAt">Date d'ouverture</option>
                <option value="profit">Profit / perte</option>
              </select>
            </label>

            <label class="field">
              <span>Ordre</span>
              <select v-model="sortDirection">
                <option value="desc">
                  {{ sortBy === 'openedAt' ? 'Plus récentes' : 'Du plus élevé au plus faible' }}
                </option>
                <option value="asc">
                  {{ sortBy === 'openedAt' ? 'Plus anciennes' : 'Du plus faible au plus élevé' }}
                </option>
              </select>
            </label>
          </div>

          <div v-if="periodFilter === 'custom'" class="filter-grid custom-range">
            <label class="field">
              <span>Du</span>
              <input v-model="customStartDate" type="date" />
            </label>
            <label class="field">
              <span>Au</span>
              <input v-model="customEndDate" type="date" />
            </label>
          </div>

          <div class="filter-footer">
            <p>Le symbole est recherché par préfixe; la stratégie doit correspondre exactement.</p>
            <button type="button" class="clear-filters" @click="clearFilters">Effacer les filtres</button>
          </div>
        </section>

        <p v-if="filterError" class="error-text" role="alert">{{ filterError }}</p>
        <div v-else-if="loading && trades.length === 0" class="state-box">
          <ion-spinner name="crescent" />
          <p>Chargement des transactions...</p>
        </div>

        <div v-else-if="errorMessage && trades.length === 0" class="state-box error-box" role="alert">
          <p>{{ errorMessage }}</p>
          <ion-button size="small" @click="refreshTrades(true)">Réessayer</ion-button>
        </div>

        <div v-else-if="trades.length === 0" class="state-box">
          <h2>Aucune transaction trouvée</h2>
          <p>Essayez de modifier les filtres ou ajoutez votre premier trade.</p>
          <ion-button :router-link="accountPath('trades/new')" expand="block">Ajouter une transaction</ion-button>
        </div>

        <template v-else>
          <div class="list-status">
            <span>
              {{ trades.length }} transaction{{ trades.length === 1 ? '' : 's' }} chargée{{
                trades.length === 1 ? '' : 's'
              }}
            </span>
            <ion-spinner v-if="loading" name="crescent" />
          </div>
          <div class="trades-list">
            <TradeCard
              v-for="trade in trades"
              :key="trade.id"
              :trade="trade"
              :currency="currency"
              @select="openTrade"
            />
          </div>

          <p v-if="errorMessage" class="error-text" role="alert">{{ errorMessage }}</p>
          <div v-if="hasMore" class="pagination">
            <ion-button expand="block" :disabled="loading || loadingMore" @click="loadMore">
              <ion-spinner v-if="loadingMore" name="crescent" />
              <span v-else>Charger plus</span>
            </ion-button>
          </div>
          <p v-else class="end-of-list">Fin de l'historique</p>
        </template>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { IonButton, IonContent, IonPage, IonSpinner, onIonViewWillEnter } from '@ionic/vue';
import { Timestamp } from 'firebase/firestore';
import type { DocumentData, QueryDocumentSnapshot } from 'firebase/firestore';
import { useRoute, useRouter } from 'vue-router';

import AppHeader from '@/components/shared/AppHeader.vue';
import TradeCard from '@/components/trades/TradeCard.vue';
import { useAuth } from '@/composables/auth/useAuth';
import { useSymbols } from '@/composables/market/useSymbols';
import { getTradingAccountTradesPage, invalidateTradeHistoryCache } from '@/services/trades/tradeService';
import { getTradingAccount } from '@/services/tradingAccountService';
import type {
  TradeDirection,
  TradeHistoryFilters,
  TradeHistorySortField,
  TradeRecord,
  TradeResult,
  TradeSortDirection,
} from '@/types/trades/trade.types';

const router = useRouter();
const route = useRoute();
const { user } = useAuth();
const accountId = computed(() => (typeof route.params.accountId === 'string' ? route.params.accountId : ''));

const trades = ref<TradeRecord[]>([]);
const currency = ref('USD');
let currencyAccountId = '';
const loading = ref(false);
const loadingMore = ref(false);
const errorMessage = ref('');
const hasMore = ref(false);
const cursor = ref<QueryDocumentSnapshot<DocumentData> | null>(null);
const filterError = ref('');
const symbolFilter = ref('');
const typeFilter = ref<TradeDirection | ''>('');
const resultFilter = ref<TradeResult | ''>('');
const strategyFilter = ref('');
const periodFilter = ref<'all' | 'today' | 'week' | 'month' | 'year' | 'custom'>('all');
const customStartDate = ref('');
const customEndDate = ref('');
const sortBy = ref<TradeHistorySortField>('openedAt');
const sortDirection = ref<TradeSortDirection>('desc');
const { catalog: symbolCatalog, loadCatalog: loadSymbolCatalog } = useSymbols();
void loadSymbolCatalog();

let requestVersion = 0;
let filterDebounce: ReturnType<typeof setTimeout> | undefined;

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function parseDateBoundary(value: string, endOfDate: boolean): Date | null {
  if (!value) {
    return null;
  }
  const [year, month, day] = value.split('-').map(Number);
  if (!year || !month || !day) {
    return null;
  }
  const date = endOfDate ? new Date(year, month - 1, day, 23, 59, 59, 999) : new Date(year, month - 1, day);
  return Number.isNaN(date.getTime()) ? null : date;
}

function getDateBounds(): { start: Date | null; end: Date | null } {
  const now = new Date();
  switch (periodFilter.value) {
    case 'today':
      return { start: startOfDay(now), end: now };
    case 'week': {
      const monday = startOfDay(now);
      monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
      return { start: monday, end: now };
    }
    case 'month':
      return { start: new Date(now.getFullYear(), now.getMonth(), 1), end: now };
    case 'year':
      return { start: new Date(now.getFullYear(), 0, 1), end: now };
    case 'custom':
      return {
        start: parseDateBoundary(customStartDate.value, false),
        end: parseDateBoundary(customEndDate.value, true),
      };
    default:
      return { start: null, end: null };
  }
}

function getFilters(): TradeHistoryFilters | null {
  const { start, end } = getDateBounds();
  if (periodFilter.value === 'custom' && !start && !end) {
    filterError.value = 'Choisissez au moins une date pour la période personnalisée.';
    return null;
  }
  if (start && end && start > end) {
    filterError.value = 'La date de début doit précéder la date de fin.';
    return null;
  }

  filterError.value = '';
  return {
    symbolPrefix: symbolFilter.value.trim(),
    type: typeFilter.value || null,
    result: resultFilter.value || null,
    strategy: strategyFilter.value.trim(),
    startAt: start ? Timestamp.fromDate(start) : null,
    endAt: end ? Timestamp.fromDate(end) : null,
    sortBy: sortBy.value,
    sortDirection: sortDirection.value,
  };
}

function getLoadErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message === 'trading-accounts/not-found') {
    return 'Sous-compte introuvable.';
  }
  const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : '';
  if (code === 'failed-precondition') {
    return 'Un index Firestore est requis pour ces filtres. Déployez firestore.indexes.json puis réessayez.';
  }
  return code ? `Impossible de charger les transactions (${code}).` : 'Impossible de charger les transactions.';
}

async function loadFirstPage(version: number): Promise<void> {
  const filters = getFilters();
  if (!filters || version !== requestVersion) {
    return;
  }

  const uid = user.value?.uid;
  const tradingAccountId = accountId.value;
  if (!uid || !tradingAccountId) {
    trades.value = [];
    hasMore.value = false;
    cursor.value = null;
    errorMessage.value = uid ? 'Sous-compte introuvable.' : 'Utilisateur non authentifié.';
    return;
  }

  loading.value = true;
  loadingMore.value = false;
  errorMessage.value = '';
  trades.value = [];
  cursor.value = null;
  hasMore.value = false;

  try {
    const accountCacheKey = `${uid}:${tradingAccountId}`;
    if (currencyAccountId !== accountCacheKey) {
      const account = await getTradingAccount(uid, tradingAccountId);
      if (version !== requestVersion) {
        return;
      }
      if (!account) {
        throw new Error('trading-accounts/not-found');
      }
      currency.value = account.currency;
      currencyAccountId = accountCacheKey;
    }
    const page = await getTradingAccountTradesPage(uid, tradingAccountId, filters);
    if (version !== requestVersion) {
      return;
    }
    trades.value = page.trades;
    cursor.value = page.nextCursor;
    hasMore.value = page.hasMore;
  } catch (error) {
    if (version === requestVersion) {
      errorMessage.value = getLoadErrorMessage(error);
    }
  } finally {
    if (version === requestVersion) {
      loading.value = false;
    }
  }
}

function refreshTrades(force = false): void {
  if (filterDebounce) {
    clearTimeout(filterDebounce);
    filterDebounce = undefined;
  }
  if (force && user.value?.uid) {
    invalidateTradeHistoryCache(user.value.uid);
  }
  requestVersion += 1;
  void loadFirstPage(requestVersion);
}

async function loadMore(): Promise<void> {
  const uid = user.value?.uid;
  const tradingAccountId = accountId.value;
  const nextCursor = cursor.value;
  const filters = getFilters();
  const version = requestVersion;
  if (
    !uid ||
    !tradingAccountId ||
    !nextCursor ||
    !hasMore.value ||
    loading.value ||
    loadingMore.value ||
    filterDebounce ||
    !filters
  ) {
    return;
  }

  loadingMore.value = true;
  errorMessage.value = '';
  try {
    const page = await getTradingAccountTradesPage(uid, tradingAccountId, filters, nextCursor);
    if (version !== requestVersion) {
      return;
    }
    trades.value = [...trades.value, ...page.trades];
    cursor.value = page.nextCursor;
    hasMore.value = page.hasMore;
  } catch (error) {
    if (version === requestVersion) {
      errorMessage.value = getLoadErrorMessage(error);
    }
  } finally {
    if (version === requestVersion) {
      loadingMore.value = false;
    }
  }
}

function clearFilters(): void {
  symbolFilter.value = '';
  typeFilter.value = '';
  resultFilter.value = '';
  strategyFilter.value = '';
  periodFilter.value = 'all';
  customStartDate.value = '';
  customEndDate.value = '';
  sortBy.value = 'openedAt';
  sortDirection.value = 'desc';
}

function openTrade(id: string) {
  router.push(accountPath(`trades/${encodeURIComponent(id)}`));
}

function accountPath(path: string): string {
  return `/accounts/${encodeURIComponent(accountId.value)}/${path}`;
}

watch(
  [
    symbolFilter,
    typeFilter,
    resultFilter,
    strategyFilter,
    periodFilter,
    customStartDate,
    customEndDate,
    sortBy,
    sortDirection,
    accountId,
  ],
  () => {
    requestVersion += 1;
    loading.value = false;
    loadingMore.value = false;
    if (filterDebounce) {
      clearTimeout(filterDebounce);
    }
    filterDebounce = setTimeout(() => {
      filterDebounce = undefined;
      void loadFirstPage(requestVersion);
    }, 350);
  },
);

onIonViewWillEnter(() => {
  refreshTrades();
});

onBeforeUnmount(() => {
  if (filterDebounce) {
    clearTimeout(filterDebounce);
  }
});
</script>

<style scoped>
.trades-content {
  --background: var(--jt-background);
}

.trades-container {
  max-width: 900px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding-bottom: 24px;
}

.filters-card {
  background: var(--jt-surface);
  border: 1px solid var(--jt-border);
  border-radius: var(--jt-radius-lg);
  padding: 16px;
}

.filter-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.custom-range {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  margin-top: 12px;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  color: var(--jt-text-secondary);
  font-size: 0.82rem;
}

.field input,
.field select {
  min-width: 0;
  background: var(--jt-surface-elevated);
  border: 1px solid var(--jt-border);
  border-radius: 10px;
  color: var(--jt-text-primary);
  padding: 10px 12px;
  font: inherit;
}

.field select option {
  color: var(--jt-text-primary);
  background: var(--jt-surface);
}

.filter-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 12px;
}

.filter-footer p,
.end-of-list {
  margin: 0;
  color: var(--jt-text-secondary);
  font-size: 0.78rem;
}

.clear-filters {
  border: 0;
  background: transparent;
  color: var(--jt-accent);
  font: inherit;
  cursor: pointer;
  white-space: nowrap;
}

.error-text {
  margin: 0;
  color: var(--ion-color-danger);
}

.list-status {
  display: flex;
  justify-content: space-between;
  align-items: center;
  color: var(--jt-text-secondary);
  font-size: 0.82rem;
}

.trades-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.state-box {
  background: var(--jt-surface);
  border: 1px solid var(--jt-border);
  border-radius: var(--jt-radius-lg);
  padding: 24px;
  text-align: center;
  color: var(--jt-text-secondary);
}

.state-box h2 {
  margin: 0 0 6px;
  color: var(--jt-text-primary);
}

.error-box {
  color: var(--ion-color-danger);
}

.pagination {
  max-width: 360px;
  width: 100%;
  margin: 0 auto;
}

.end-of-list {
  text-align: center;
  padding: 4px 0 12px;
}

@media (max-width: 720px) {
  .filter-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 420px) {
  .filter-grid,
  .custom-range {
    grid-template-columns: 1fr;
  }

  .filter-footer {
    align-items: flex-start;
    flex-direction: column;
  }
}
</style>
