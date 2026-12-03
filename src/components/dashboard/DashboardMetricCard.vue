<template>
  <article class="metric-card" :class="`tone-${tone}`">
    <div class="metric-heading">
      <span class="metric-icon" aria-hidden="true">
        <ion-icon :icon="icon" />
      </span>
      <span class="metric-label">{{ label }}</span>
    </div>
    <strong class="metric-value">{{ value }}</strong>
    <p v-if="$slots.detail" class="metric-detail">
      <slot name="detail" />
    </p>
  </article>
</template>

<script setup lang="ts">
import { IonIcon } from '@ionic/vue';

withDefaults(
  defineProps<{
    label: string;
    value: string;
    icon: string;
    tone?: 'accent' | 'positive' | 'negative' | 'neutral';
  }>(),
  { tone: 'accent' },
);
</script>

<style scoped>
.metric-card {
  min-width: 0;
  padding: 14px;
  border: 1px solid var(--jt-border);
  border-radius: var(--jt-radius-lg);
  background: var(--jt-surface);
}

.metric-heading {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 28px;
}

.metric-icon {
  display: grid;
  flex: 0 0 28px;
  width: 28px;
  height: 28px;
  place-items: center;
  border-radius: var(--jt-radius-sm);
  background: var(--jt-accent-soft);
  color: var(--jt-accent);
  font-size: 0.95rem;
}

.tone-positive .metric-icon {
  background: var(--jt-profit-soft);
  color: var(--jt-profit);
}

.tone-negative .metric-icon {
  background: var(--jt-loss-soft);
  color: var(--jt-loss);
}

.metric-label {
  min-width: 0;
  color: var(--jt-text-secondary);
  font-size: 0.75rem;
  font-weight: 550;
  line-height: 1.25;
}

.metric-value {
  display: block;
  margin-top: 12px;
  color: var(--jt-text-primary);
  font-size: clamp(1.25rem, 5vw, 1.55rem);
  font-weight: 720;
  letter-spacing: -0.025em;
  line-height: 1.15;
  overflow-wrap: anywhere;
}

.metric-detail {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 8px 0 0;
  color: var(--jt-text-muted);
  font-size: 0.7rem;
  line-height: 1.35;
}
</style>
