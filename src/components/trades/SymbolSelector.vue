<template>
  <div class="symbol-selector">
    <button
      type="button"
      class="symbol-trigger"
      :aria-label="modelValue ? `Symbole sélectionné : ${modelValue}. Modifier le symbole` : 'Choisir un symbole'"
      aria-haspopup="dialog"
      :aria-expanded="isOpen"
      :disabled="disabled"
      @click="openPicker"
    >
      <span :class="{ placeholder: !modelValue }">{{ modelValue || 'Sélectionner un symbole' }}</span>
      <ion-icon :icon="chevronDownOutline" aria-hidden="true" />
    </button>

    <ion-modal
      :is-open="isOpen"
      :initial-breakpoint="0.72"
      :breakpoints="[0, 0.55, 0.72, 0.9]"
      @didDismiss="resetPicker"
    >
      <ion-header>
        <ion-toolbar>
          <ion-title>{{ customMode ? 'Autre symbole' : 'Catalogue des symboles' }}</ion-title>
          <ion-buttons slot="end">
            <ion-button type="button" @click="closePicker">Fermer</ion-button>
          </ion-buttons>
        </ion-toolbar>
      </ion-header>

      <ion-content class="symbol-picker-content">
        <template v-if="!customMode">
          <div class="picker-search">
            <ion-icon :icon="searchOutline" aria-hidden="true" />
            <input
              v-model="searchQuery"
              type="search"
              placeholder="Rechercher un symbole ou un nom"
              aria-label="Rechercher un symbole ou un nom"
              autocomplete="off"
              autocapitalize="off"
            />
            <ion-spinner v-if="searchLoading" name="crescent" aria-label="Recherche en cours" />
          </div>

          <div class="category-filters" aria-label="Filtrer par catégorie">
            <button
              v-for="category in categories"
              :key="category.value"
              type="button"
              :class="{ active: selectedCategory === category.value }"
              :aria-pressed="selectedCategory === category.value"
              @click="setCategory(category.value)"
            >
              {{ category.label }}
            </button>
          </div>

          <div v-if="catalogLoading && !catalogLoaded" class="loading-state" role="status">
            <ion-spinner name="crescent" />
            <span>Chargement du catalogue BiQuote...</span>
          </div>
          <div v-if="errorMessage" class="error-state" role="alert">
            <p>{{ errorMessage }}</p>
            <ion-button type="button" size="small" fill="outline" @click="retry">Réessayer</ion-button>
          </div>

          <div v-if="displayedSymbols.length" class="symbol-options" role="listbox" aria-label="Résultats des symboles">
            <button
              v-for="symbol in displayedSymbols"
              :key="symbol.name"
              type="button"
              class="symbol-option"
              :class="{ selected: modelValue === symbol.name }"
              role="option"
              :aria-selected="modelValue === symbol.name"
              @click="selectSymbol(symbol.name)"
            >
              <span class="symbol-main">
                <strong>{{ symbol.name }}</strong>
                <span class="symbol-description">{{ symbol.description }}</span>
              </span>
              <span class="symbol-category" :class="`category-${symbol.category.toLowerCase()}`">
                {{ categoryLabel(symbol.category) }}
              </span>
            </button>
            <p v-if="displayedSymbols.length === MAX_VISIBLE_SYMBOLS" class="results-limit">
              Affichage limité à {{ MAX_VISIBLE_SYMBOLS }} résultats. Affinez votre recherche.
            </p>
          </div>

          <p v-else-if="!catalogLoading && !searchLoading && !errorMessage" class="empty-state">
            Aucun symbole trouvé. Essayez une autre recherche ou saisissez-le manuellement.
          </p>

          <button type="button" class="other-symbol-option" @click="showCustomEntry">
            Autre symbole — saisie personnalisée
          </button>
        </template>

        <div v-else class="custom-entry">
          <label for="custom-trade-symbol">Saisir un symbole personnalisé</label>
          <input
            id="custom-trade-symbol"
            class="custom-symbol-input"
            :value="customSymbol"
            type="text"
            placeholder="Ex. EURUSD.pro"
            autocomplete="off"
            autocapitalize="characters"
            @input="updateCustomSymbol"
          />
          <ion-button
            type="button"
            class="use-custom-symbol"
            expand="block"
            :disabled="!customSymbol"
            @click="confirmCustomSymbol"
          >
            Utiliser {{ customSymbol || 'ce symbole' }}
          </ion-button>
          <ion-button type="button" fill="clear" expand="block" @click="customMode = false">
            Retour au catalogue
          </ion-button>
        </div>
      </ion-content>
    </ion-modal>
  </div>
</template>

<script setup lang="ts">
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonModal,
  IonSpinner,
  IonTitle,
  IonToolbar,
} from '@ionic/vue';
import { chevronDownOutline, searchOutline } from 'ionicons/icons';
import { ref } from 'vue';

import { useSymbols } from '@/composables/market/useSymbols';
import type { SymbolCategoryFilter } from '@/composables/market/useSymbols';
import type { SymbolCategory } from '@/types/market/symbol.types';
import { normalizeTradeSymbol } from '@/utils/tradeSymbol';

const props = withDefaults(
  defineProps<{
    modelValue: string;
    disabled?: boolean;
  }>(),
  { disabled: false },
);

const emit = defineEmits<{
  'update:modelValue': [value: string];
}>();

const isOpen = ref(false);
const customMode = ref(false);
const customSymbol = ref('');
const {
  searchQuery,
  selectedCategory,
  displayedSymbols,
  catalogLoading,
  searchLoading,
  catalogLoaded,
  errorMessage,
  loadCatalog,
  setCategory,
  retry,
} = useSymbols();

const MAX_VISIBLE_SYMBOLS = 25;
const categories: { value: SymbolCategoryFilter; label: string }[] = [
  { value: 'All', label: 'Tout' },
  { value: 'Forex', label: 'Forex' },
  { value: 'Commodity', label: 'Matières' },
  { value: 'Crypto', label: 'Crypto' },
  { value: 'Index', label: 'Indices' },
  { value: 'Stock', label: 'Actions' },
];

function openPicker(): void {
  isOpen.value = true;
  void loadCatalog();
}

function selectSymbol(symbol: string): void {
  emit('update:modelValue', symbol);
  closePicker();
}

function showCustomEntry(): void {
  customSymbol.value = normalizeTradeSymbol(searchQuery.value || props.modelValue || '');
  searchQuery.value = '';
  customMode.value = true;
}

function updateCustomSymbol(event: Event): void {
  if (event.target instanceof HTMLInputElement) {
    customSymbol.value = normalizeTradeSymbol(event.target.value);
  }
}

function confirmCustomSymbol(): void {
  const symbol = normalizeTradeSymbol(customSymbol.value);
  if (!symbol) {
    return;
  }
  emit('update:modelValue', symbol);
  closePicker();
}

function categoryLabel(category: SymbolCategory): string {
  return categories.find((entry) => entry.value === category)?.label ?? category;
}

function closePicker(): void {
  isOpen.value = false;
}

function resetPicker(): void {
  isOpen.value = false;
  customMode.value = false;
  customSymbol.value = '';
  searchQuery.value = '';
  setCategory('All');
}
</script>

<style scoped>
.symbol-selector {
  position: relative;
  width: 100%;
}

.symbol-trigger {
  display: flex;
  width: 100%;
  min-height: 44px;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 12px;
  border: 1px solid var(--jt-border);
  border-radius: 10px;
  background: var(--jt-surface-elevated);
  color: var(--jt-text-primary);
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.symbol-trigger:focus-visible,
.category-filters button:focus-visible,
.symbol-option:focus-visible,
.other-symbol-option:focus-visible {
  outline: 2px solid #60a5fa;
  outline-offset: 2px;
}

.symbol-trigger:disabled {
  cursor: not-allowed;
  opacity: 0.55;
}

.symbol-trigger .placeholder {
  color: var(--jt-text-secondary);
}

.symbol-trigger ion-icon {
  flex: 0 0 auto;
  color: var(--jt-text-secondary);
}

.symbol-picker-content {
  --background: var(--jt-surface);
}

.picker-search {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 12px 16px 8px;
  padding: 0 12px;
  border: 1px solid var(--jt-border);
  border-radius: 12px;
  background: var(--jt-surface-elevated);
  color: var(--jt-text-secondary);
}

.picker-search input {
  width: 100%;
  min-width: 0;
  min-height: 44px;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--jt-text-primary);
  font: inherit;
}

.picker-search input::placeholder {
  color: var(--jt-text-muted);
}

.picker-search ion-spinner {
  flex: 0 0 auto;
  width: 18px;
  height: 18px;
}

.category-filters {
  display: flex;
  gap: 8px;
  overflow-x: auto;
  padding: 4px 16px 12px;
  scrollbar-width: none;
}

.category-filters::-webkit-scrollbar {
  display: none;
}

.category-filters button {
  min-height: 34px;
  flex: 0 0 auto;
  padding: 0 12px;
  border: 1px solid rgba(148, 163, 184, 0.2);
  border-radius: 999px;
  background: rgba(148, 163, 184, 0.07);
  color: var(--jt-text-secondary);
  font-size: 0.76rem;
  cursor: pointer;
}

.category-filters button.active {
  border-color: rgba(96, 165, 250, 0.55);
  background: rgba(96, 165, 250, 0.14);
  color: #bfdbfe;
}

.symbol-options {
  display: grid;
  padding: 0 16px;
}

.symbol-option {
  display: flex;
  min-width: 0;
  min-height: 58px;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 9px 10px;
  border: 0;
  border-bottom: 1px solid rgba(148, 163, 184, 0.1);
  background: transparent;
  color: var(--jt-text-primary);
  text-align: left;
  cursor: pointer;
}

.symbol-option:hover,
.symbol-option.selected {
  border-radius: 10px;
  background: rgba(96, 165, 250, 0.1);
}

.symbol-main {
  display: grid;
  min-width: 0;
  gap: 4px;
}

.symbol-main strong {
  color: var(--jt-text-primary);
  font-size: 0.9rem;
}

.symbol-description {
  overflow: hidden;
  color: var(--jt-text-secondary);
  font-size: 0.75rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.symbol-category {
  flex: 0 0 auto;
  padding: 4px 8px;
  border-radius: 999px;
  background: rgba(148, 163, 184, 0.12);
  color: var(--jt-text-secondary);
  font-size: 0.66rem;
}

.category-forex {
  background: rgba(96, 165, 250, 0.13);
  color: #bfdbfe;
}

.category-commodity {
  background: rgba(251, 191, 36, 0.12);
  color: #fde68a;
}

.category-crypto {
  background: rgba(167, 139, 250, 0.14);
  color: #ddd6fe;
}

.category-index {
  background: rgba(45, 212, 191, 0.12);
  color: #99f6e4;
}

.category-stock {
  background: rgba(244, 114, 182, 0.12);
  color: #fbcfe8;
}

.loading-state,
.empty-state {
  display: flex;
  min-height: 76px;
  align-items: center;
  justify-content: center;
  gap: 10px;
  margin: 0;
  padding: 16px;
  color: var(--jt-text-secondary);
  font-size: 0.84rem;
  text-align: center;
}

.loading-state ion-spinner {
  width: 20px;
  height: 20px;
}

.error-state {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin: 4px 16px 12px;
  padding: 12px;
  border: 1px solid rgba(248, 113, 113, 0.24);
  border-radius: 12px;
  background: rgba(127, 29, 29, 0.16);
}

.error-state p {
  margin: 0;
  color: #fecaca;
  font-size: 0.78rem;
  line-height: 1.45;
}

.results-limit {
  margin: 12px 4px;
  color: var(--jt-text-muted);
  font-size: 0.72rem;
}

.other-symbol-option {
  width: calc(100% - 32px);
  min-height: 46px;
  margin: 12px 16px 20px;
  padding: 0 12px;
  border: 1px dashed rgba(96, 165, 250, 0.35);
  border-radius: 10px;
  background: rgba(96, 165, 250, 0.06);
  color: #bfdbfe;
  font-size: 0.84rem;
  font-weight: 600;
  text-align: left;
  cursor: pointer;
}

.other-symbol-option:hover {
  background: rgba(96, 165, 250, 0.12);
}

.custom-entry {
  display: grid;
  gap: 14px;
  padding: 16px;
  color: var(--jt-text-secondary);
  font-size: 0.88rem;
}

.custom-symbol-input {
  width: 100%;
  min-height: 44px;
  padding: 10px 12px;
  border: 1px solid var(--jt-border);
  border-radius: 10px;
  outline: none;
  background: var(--jt-surface-elevated);
  color: var(--jt-text-primary);
  font: inherit;
  text-transform: uppercase;
}

.custom-symbol-input:focus {
  border-color: #60a5fa;
}

.custom-symbol-input::placeholder {
  color: var(--jt-text-muted);
}

.use-custom-symbol {
  margin-top: 4px;
}
</style>
