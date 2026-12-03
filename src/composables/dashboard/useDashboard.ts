import { computed, ref } from 'vue';
import type { ComputedRef, Ref } from 'vue';

import { useAuth } from '@/composables/auth/useAuth';
import {
  computeDashboardMetrics,
  fetchTradingAccountDashboardData,
  filterTradesByPeriod,
} from '@/services/dashboard/dashboardService';
import { computeTradeStatistics } from '@/services/statistics/statisticsService';
import type {
  CustomDateRange,
  DashboardMetrics,
  DashboardPeriod,
  DashboardTrade,
} from '@/types/dashboard/dashboard.types';
import type { TradeStatistics } from '@/types/statistics.types';

export interface UseDashboardReturn {
  period: Ref<DashboardPeriod>;
  customRange: Ref<CustomDateRange>;
  loading: Ref<boolean>;
  errorMessage: Ref<string>;
  loaded: Ref<boolean>;
  hasTrades: ComputedRef<boolean>;
  metrics: ComputedRef<DashboardMetrics>;
  periodStatistics: ComputedRef<TradeStatistics>;
  loadDashboard: () => Promise<void>;
  setPeriod: (newPeriod: DashboardPeriod) => void;
  setCustomRange: (range: CustomDateRange) => void;
}

export function useDashboard(accountId: Ref<string>): UseDashboardReturn {
  const { user } = useAuth();

  const period = ref<DashboardPeriod>('all');
  const customRange = ref<CustomDateRange>({ startDate: '', endDate: '' });
  const initialCapital = ref(0);
  const currency = ref('USD');
  const allTrades = ref<DashboardTrade[]>([]);
  const loading = ref(false);
  const errorMessage = ref('');
  const loaded = ref(false);

  const metrics = computed(() =>
    computeDashboardMetrics(initialCapital.value, currency.value, allTrades.value, period.value, customRange.value),
  );

  const periodStatistics = computed(() =>
    computeTradeStatistics(
      initialCapital.value,
      currency.value,
      filterTradesByPeriod(allTrades.value, period.value, customRange.value),
    ),
  );

  const hasTrades = computed(() => allTrades.value.length > 0);

  async function loadDashboard() {
    if (loading.value) {
      return;
    }

    const uid = user.value?.uid;
    if (!uid) {
      errorMessage.value = 'Utilisateur non authentifié.';
      return;
    }

    loading.value = true;
    errorMessage.value = '';
    try {
      if (!accountId.value) {
        errorMessage.value = 'Sous-compte introuvable.';
        return;
      }
      const data = await fetchTradingAccountDashboardData(uid, accountId.value);
      initialCapital.value = data.initialCapital;
      currency.value = data.currency;
      allTrades.value = data.trades;
      loaded.value = true;
    } catch (error) {
      const code =
        error && typeof error === 'object' && 'code' in error ? String((error as { code: unknown }).code) : '';
      if (code === 'permission-denied') {
        errorMessage.value = 'Accès Firestore refusé (permission-denied). Déployez firestore.rules dans Firebase.';
      } else if (code === 'unavailable') {
        errorMessage.value = 'Firestore est inaccessible. Vérifiez votre connexion ou que la base Firestore est créée.';
      } else {
        errorMessage.value = code
          ? `Impossible de charger les données du tableau de bord (${code}).`
          : 'Impossible de charger les données du tableau de bord.';
      }
    } finally {
      loading.value = false;
    }
  }

  function setPeriod(newPeriod: DashboardPeriod) {
    period.value = newPeriod;
  }

  function setCustomRange(range: CustomDateRange) {
    customRange.value = range;
  }

  return {
    period,
    customRange,
    loading,
    errorMessage,
    loaded,
    hasTrades,
    metrics,
    periodStatistics,
    loadDashboard,
    setPeriod,
    setCustomRange,
  };
}
