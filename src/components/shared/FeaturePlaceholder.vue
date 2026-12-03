<template>
  <section class="empty-state">
    <h2>{{ title }}</h2>
    <p>Cette page est un point de départ pour la fonctionnalité.</p>
  </section>
</template>

<script setup lang="ts">
defineProps<{ title: string }>();
</script>

<style scoped>
.empty-state {
  margin: 20vh auto 0;
  max-width: 34rem;
  text-align: center;
}

.empty-state p {
  color: var(--ion-color-medium);
}
</style>
