<template>
  <div class="gallery">
    <p v-if="images.length === 0" class="empty-gallery">Aucune capture associée.</p>
    <div v-if="images.length" class="gallery-actions">
      <span class="image-count">{{ images.length }} capture{{ images.length === 1 ? '' : 's' }}</span>
      <button
        v-if="editable && images.length > 0"
        type="button"
        class="remove-all"
        :disabled="deletingAll || deletingUrl !== null"
        @click="pendingAction = { kind: 'all' }"
      >
        {{ deletingAll ? 'Suppression…' : 'Tout supprimer' }}
      </button>
    </div>
    <div v-if="images.length" class="gallery-grid">
      <article v-for="image in images" :key="`${image.secureUrl}-${image.publicId ?? ''}`" class="gallery-item">
        <button
          v-if="!unavailableUrls.has(image.secureUrl)"
          type="button"
          class="preview-button"
          :aria-label="`Agrandir la capture ${image.secureUrl}`"
          @click="previewImage = image"
        >
          <img
            :src="image.secureUrl"
            :alt="`Capture du trade ${images.indexOf(image) + 1}`"
            loading="lazy"
            @error="markUnavailable(image.secureUrl)"
          />
        </button>
        <div v-else class="unavailable-image" role="status">Image indisponible</div>
        <button
          v-if="editable"
          type="button"
          class="remove-image"
          :disabled="deletingAll || (deletingUrl !== null && deletingUrl !== image.secureUrl)"
          :aria-label="`Supprimer la capture ${images.indexOf(image) + 1}`"
          @click="pendingAction = { kind: 'one', secureUrl: image.secureUrl }"
        >
          {{ deletingUrl === image.secureUrl ? 'Suppression…' : 'Supprimer' }}
        </button>
      </article>
    </div>

    <ion-alert
      :is-open="pendingAction !== null"
      :header="confirmationTitle"
      :message="confirmationMessage"
      :buttons="confirmationButtons"
      @did-dismiss="pendingAction = null"
    />

    <ion-modal :is-open="previewImage !== null" @did-dismiss="previewImage = null">
      <ion-content class="preview-content">
        <ion-button class="close-preview" fill="clear" @click="previewImage = null">Fermer</ion-button>
        <img v-if="previewImage" :src="previewImage.secureUrl" alt="Aperçu de la capture" />
      </ion-content>
    </ion-modal>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { IonAlert, IonButton, IonContent, IonModal } from '@ionic/vue';

import type { TradeImage } from '@/types/trades/trade.types';

withDefaults(
  defineProps<{
    images: TradeImage[];
    editable?: boolean;
    deletingUrl?: string | null;
    deletingAll?: boolean;
  }>(),
  {
    editable: false,
    deletingUrl: null,
    deletingAll: false,
  },
);

const emit = defineEmits<{
  remove: [secureUrl: string];
  removeAll: [];
}>();

const previewImage = ref<TradeImage | null>(null);
const unavailableUrls = ref(new Set<string>());
const pendingAction = ref<{ kind: 'one'; secureUrl: string } | { kind: 'all' } | null>(null);

const confirmationTitle = computed(() =>
  pendingAction.value?.kind === 'all' ? 'Supprimer toutes les captures ?' : 'Supprimer cette capture ?',
);
const confirmationMessage = computed(() =>
  pendingAction.value?.kind === 'all'
    ? 'Les références seront retirées du trade. Les fichiers déjà envoyés resteront dans Cloudinary.'
    : 'La référence sera retirée du trade. Le fichier déjà envoyé restera dans Cloudinary.',
);

function confirmRemoval(): void {
  const action = pendingAction.value;
  pendingAction.value = null;
  if (action?.kind === 'all') {
    emit('removeAll');
  } else if (action) {
    emit('remove', action.secureUrl);
  }
}

const confirmationButtons = [
  {
    text: 'Annuler',
    role: 'cancel',
    handler: () => {
      pendingAction.value = null;
    },
  },
  {
    text: 'Supprimer',
    role: 'destructive',
    handler: confirmRemoval,
  },
];

function markUnavailable(secureUrl: string): void {
  unavailableUrls.value = new Set(unavailableUrls.value).add(secureUrl);
}
</script>

<style scoped>
.empty-gallery,
.image-count {
  margin: 0;
  color: var(--jt-text-secondary);
  font-size: 0.82rem;
}

.gallery-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 10px;
}

.remove-all {
  padding: 5px 8px;
  border: 1px solid rgba(239, 68, 68, 0.35);
  border-radius: 8px;
  background: transparent;
  color: #fca5a5;
  font: inherit;
  font-size: 0.74rem;
}

.gallery-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(110px, 1fr));
  gap: 10px;
}

.gallery-item {
  min-width: 0;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 10px;
}

.preview-button {
  display: block;
  width: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: zoom-in;
  aspect-ratio: 16 / 10;
}

.gallery-item img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.unavailable-image {
  display: grid;
  aspect-ratio: 16 / 10;
  place-items: center;
  padding: 8px;
  color: var(--jt-text-secondary);
  font-size: 0.75rem;
  text-align: center;
}

.remove-image {
  width: 100%;
  padding: 6px 8px;
  border: 0;
  border-top: 1px solid var(--jt-border);
  background: var(--jt-surface);
  color: #fca5a5;
  font: inherit;
  font-size: 0.72rem;
  cursor: pointer;
}

.remove-image:disabled,
.remove-all:disabled {
  cursor: not-allowed;
  opacity: 0.6;
}

.preview-content {
  --background: var(--jt-background);
  display: grid;
  place-items: center;
}

.preview-content img {
  display: block;
  max-width: 100%;
  max-height: calc(100% - 56px);
  margin: 0 auto;
  object-fit: contain;
}

.close-preview {
  position: absolute;
  z-index: 1;
  top: 8px;
  right: 8px;
  --color: var(--jt-text-primary);
}
</style>
