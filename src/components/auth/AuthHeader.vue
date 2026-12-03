<template>
  <header class="brand-header">
    <div class="logo-container">
      <span class="logo-text">Journal</span>
      <span class="logo-accent">{{ isJournalEo ? '-Eo' : ' Trading' }}</span>
    </div>
  </header>
</template>

<script setup lang="ts">
withDefaults(defineProps<{ isJournalEo?: boolean }>(), {
  isJournalEo: false,
});
</script>

<style scoped>
.brand-header {
  margin-top: 4vh;
  text-align: center;
}

.logo-container {
  display: flex;
  justify-content: center;
  align-items: baseline;
  margin-bottom: 10px;
}

.logo-text,
.logo-accent {
  font-size: 2.25rem;
  font-weight: 900;
  letter-spacing: -1px;
}

.logo-text {
  color: var(--jt-text-primary);
}

.logo-accent {
  color: var(--jt-accent);
}

@media (max-width: 380px) {
  .logo-text,
  .logo-accent {
    font-size: 2rem;
  }
}
</style>
