import { computed, ref, watch, type ComputedRef, type Ref } from 'vue';

import {
  buildTradingMonthSummary,
  fetchClosedTradesForCalendarMonth,
  fetchTradingCalendarCurrency,
  getLocalDateKey,
} from '@/services/calendar/calendarService';
import type { TradingDaySummary, TradingMonthSummary } from '@/types/calendar/calendar.types';

const MAX_CACHED_MONTHS = 12;

export interface TradingCalendarState {
  displayedMonth: Ref<Date>;
  displayedMonthKey: ComputedRef<string>;
  displayedMonthLabel: ComputedRef<string>;
  selectedDate: Ref<Date>;
  selectedDateKey: ComputedRef<string>;
  selectedDaySummary: ComputedRef<TradingDaySummary | null>;
  todayDateKey: string;
  monthSummary: Ref<TradingMonthSummary | null>;
  currency: Ref<string>;
  loading: Ref<boolean>;
  errorMessage: Ref<string>;
  canGoToNextMonth: ComputedRef<boolean>;
  previousMonth: () => void;
  nextMonth: () => void;
  goToToday: () => void;
  selectDate: (dateKey: string) => void;
  refresh: () => Promise<void>;
}

function getErrorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : '';
  const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : '';

  if (message.startsWith('statistics/invalid-trade')) {
    return 'Une transaction clôturée contient un résultat ou un P&L invalide.';
  }
  if (message.startsWith('calendar/invalid-closing-date') || message.startsWith('calendar/trade-outside-month')) {
    return 'Une transaction contient une date de clôture invalide.';
  }
  if (message === 'calendar/invalid-currency') {
    return 'La devise définie pour ce sous-compte n’est pas reconnue.';
  }
  if (code === 'permission-denied') {
    return 'Accès Firestore refusé. Vérifiez les règles de sécurité.';
  }
  return code
    ? `Impossible de charger le calendrier (${code}).`
    : 'Impossible de charger le calendrier. Vérifiez votre connexion puis réessayez.';
}

export function useTradingCalendar(
  userId: Ref<string | null>,
  accountId: Ref<string | null>,
  initialDate = new Date(),
  today = new Date(),
): TradingCalendarState {
  const displayedMonth = ref(new Date(initialDate.getFullYear(), initialDate.getMonth(), 1));
  const selectedDate = ref(new Date(initialDate.getFullYear(), initialDate.getMonth(), initialDate.getDate()));
  const currency = ref('USD');
  const monthSummary = ref<TradingMonthSummary | null>(null);
  const loading = ref(false);
  const errorMessage = ref('');

  const monthCache = new Map<string, TradingMonthSummary>();
  const currencyCache = new Map<string, string>();
  const currencyRequests = new Map<string, Promise<string>>();
  let activeContext: string | null = null;
  let requestVersion = 0;

  const displayedMonthKey = computed(
    () => `${displayedMonth.value.getFullYear()}-${String(displayedMonth.value.getMonth() + 1).padStart(2, '0')}`,
  );
  const displayedMonthLabel = computed(() =>
    displayedMonth.value.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }),
  );
  const selectedDateKey = computed(() => getLocalDateKey(selectedDate.value));
  const selectedDaySummary = computed<TradingDaySummary | null>(
    () => monthSummary.value?.days[selectedDateKey.value] ?? null,
  );
  const todayDateKey = getLocalDateKey(today);
  const canGoToNextMonth = computed(() => {
    return (
      displayedMonth.value.getFullYear() < today.getFullYear() ||
      (displayedMonth.value.getFullYear() === today.getFullYear() && displayedMonth.value.getMonth() < today.getMonth())
    );
  });

  async function resolveCurrency(uid: string, tradingAccountId: string): Promise<string> {
    const key = `${uid}:${tradingAccountId}`;
    const cached = currencyCache.get(key);
    if (cached) {
      return cached;
    }

    const existingRequest = currencyRequests.get(key);
    if (existingRequest) {
      return existingRequest;
    }

    const request = fetchTradingCalendarCurrency(uid, tradingAccountId).then((value) => {
      currencyCache.set(key, value);
      return value;
    });
    currencyRequests.set(key, request);
    try {
      return await request;
    } finally {
      if (currencyRequests.get(key) === request) {
        currencyRequests.delete(key);
      }
    }
  }

  async function loadMonth(force = false): Promise<void> {
    const version = ++requestVersion;
    const uid = userId.value;
    const tradingAccountId = accountId.value;
    if (!uid || !tradingAccountId) {
      monthSummary.value = null;
      loading.value = false;
      errorMessage.value = uid ? 'Sous-compte introuvable.' : 'Utilisateur non authentifié.';
      return;
    }

    const context = `${uid}:${tradingAccountId}`;
    if (context !== activeContext) {
      activeContext = context;
      monthCache.clear();
      currencyCache.clear();
      currencyRequests.clear();
      monthSummary.value = null;
      currency.value = 'USD';
    }

    const year = displayedMonth.value.getFullYear();
    const month = displayedMonth.value.getMonth();
    const cacheKey = `${context}:${displayedMonthKey.value}`;
    const cachedSummary = monthCache.get(cacheKey);
    if (cachedSummary && !force) {
      monthSummary.value = cachedSummary;
      loading.value = false;
    } else {
      loading.value = true;
      if (!cachedSummary) {
        monthSummary.value = null;
      }
    }
    errorMessage.value = '';

    try {
      const tradesRequest =
        cachedSummary && !force
          ? Promise.resolve(null)
          : fetchClosedTradesForCalendarMonth(uid, tradingAccountId, year, month);
      const [resolvedCurrency, trades] = await Promise.all([
        resolveCurrency(uid, tradingAccountId),
        tradesRequest,
      ]);
      if (version !== requestVersion) {
        return;
      }

      currency.value = resolvedCurrency;
      if (trades) {
        const summary = buildTradingMonthSummary(trades, year, month);
        monthCache.set(cacheKey, summary);
        if (monthCache.size > MAX_CACHED_MONTHS) {
          const oldestKey = monthCache.keys().next().value;
          if (oldestKey) {
            monthCache.delete(oldestKey);
          }
        }
        monthSummary.value = summary;
      } else if (cachedSummary) {
        monthSummary.value = cachedSummary;
      }
    } catch (error) {
      if (version === requestVersion) {
        errorMessage.value = getErrorMessage(error);
      }
    } finally {
      if (version === requestVersion) {
        loading.value = false;
      }
    }
  }

  function navigateMonth(offset: number): void {
    const target = new Date(displayedMonth.value.getFullYear(), displayedMonth.value.getMonth() + offset, 1);
    if (
      target.getFullYear() > today.getFullYear() ||
      (target.getFullYear() === today.getFullYear() && target.getMonth() > today.getMonth())
    ) {
      return;
    }

    const selectedDay = selectedDate.value.getDate();
    const finalDayOfTargetMonth = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
    displayedMonth.value = target;
    selectedDate.value = new Date(
      target.getFullYear(),
      target.getMonth(),
      Math.min(selectedDay, finalDayOfTargetMonth),
    );
  }

  function selectDate(dateKey: string): void {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
    if (!match) {
      return;
    }
    const [year, month, day] = match.slice(1).map(Number);
    const date = new Date(year, month - 1, day);
    if (
      getLocalDateKey(date) !== dateKey ||
      date.getFullYear() !== displayedMonth.value.getFullYear() ||
      date.getMonth() !== displayedMonth.value.getMonth()
    ) {
      return;
    }
    selectedDate.value = date;
  }

  function goToToday(): void {
    displayedMonth.value = new Date(today.getFullYear(), today.getMonth(), 1);
    selectedDate.value = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  }

  watch([userId, accountId, displayedMonth], () => void loadMonth(), { immediate: true });

  return {
    displayedMonth,
    displayedMonthKey,
    displayedMonthLabel,
    selectedDate,
    selectedDateKey,
    selectedDaySummary,
    todayDateKey,
    monthSummary,
    currency,
    loading,
    errorMessage,
    canGoToNextMonth,
    previousMonth: () => navigateMonth(-1),
    nextMonth: () => navigateMonth(1),
    goToToday,
    selectDate,
    refresh: () => loadMonth(true),
  };
}
