<template>
  <div class="gallery">
    <p v-if="images.length === 0" class="empty-gallery">Aucune capture associée.</p>
    <div v-else class="gallery-grid">
      <a
        v-for="(url, index) in images"
        :key="`${url}-${index}`"
        :href="url"
        target="_blank"
        rel="noopener noreferrer"
        class="gallery-item"
      >
        <img :src="url" :alt="`Capture trade ${index + 1}`" loading="lazy" />
      </a>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  images: string[];
}>();
</script>

<style scoped>
.empty-gallery {
  margin: 0;
  color: #94a3b8;
  font-size: 0.86rem;
}

.gallery-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(110px, 1fr));
  gap: 10px;
}

.gallery-item {
  display: block;
  border-radius: 10px;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.1);
  aspect-ratio: 16 / 10;
}

.gallery-item img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
</style>
