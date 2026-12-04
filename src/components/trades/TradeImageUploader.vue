<template>
  <div class="uploader">
    <label class="field">
      <span>Ajouter des captures</span>
      <input
        type="file"
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        multiple
        :disabled="disabled || uploading"
        @change="handleSelection"
      />
      <small>JPG, JPEG, PNG ou WEBP · 5 Mo maximum par image · 10 images maximum par trade.</small>
    </label>

    <p v-if="errorMessage" class="upload-error" role="alert">{{ errorMessage }}</p>

    <div v-if="images.length || drafts.length" class="image-grid">
      <article v-for="image in images" :key="image.secureUrl" class="image-card">
        <img :src="image.secureUrl" alt="Capture du trade" loading="lazy" />
        <div class="image-details">
          <span class="image-name">{{ image.secureUrl.split('/').pop() }}</span>
          <button type="button" class="image-action" :disabled="disabled" @click="removeImage(image)">Retirer</button>
        </div>
      </article>

      <article v-for="draft in drafts" :key="draft.id" class="image-card">
        <img :src="draft.previewUrl" :alt="draft.file.name" />
        <div class="image-details">
          <span class="image-name">{{ draft.file.name }}</span>
          <template v-if="draft.uploading">
            <span class="progress-label">Envoi : {{ draft.progress }} %</span>
            <div
              class="progress"
              role="progressbar"
              :aria-valuenow="draft.progress"
              aria-valuemin="0"
              aria-valuemax="100"
            >
              <span :style="{ width: `${draft.progress}%` }" />
            </div>
          </template>
          <p v-if="draft.error" class="upload-error" role="alert">{{ draft.error }}</p>
          <div class="draft-actions">
            <button
              v-if="draft.error"
              type="button"
              class="image-action"
              :disabled="draft.uploading"
              @click="uploadDraft(draft)"
            >
              Réessayer
            </button>
            <button type="button" class="image-action" :disabled="draft.uploading" @click="discardDraft(draft)">
              Retirer
            </button>
          </div>
        </div>
      </article>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';

import { uploadTradeImage, validateTradeImage } from '@/services/cloudinary/cloudinaryService';
import type { TradeImage } from '@/types/trades/trade.types';

interface UploadDraft {
  id: string;
  file: File;
  previewUrl: string;
  progress: number;
  uploading: boolean;
  error: string;
}

const props = withDefaults(
  defineProps<{
    images: TradeImage[];
    reservedCount?: number;
    disabled?: boolean;
  }>(),
  {
    reservedCount: 0,
    disabled: false,
  },
);

const emit = defineEmits<{
  uploaded: [image: TradeImage];
  remove: [image: TradeImage];
  uploadState: [state: { uploading: boolean; failed: number }];
}>();

const MAX_TRADE_IMAGES = 10;
const drafts = ref<UploadDraft[]>([]);
const errorMessage = ref('');
let draftSequence = 0;

const uploading = computed(() => drafts.value.some((draft) => draft.uploading));

function emitState(): void {
  emit('uploadState', {
    uploading: uploading.value,
    failed: drafts.value.filter((draft) => Boolean(draft.error)).length,
  });
}

function errorText(error: unknown): string {
  const code = error instanceof Error ? error.message : '';
  if (code === 'cloudinary/unsupported-image-type') {
    return 'Format non autorisé. Choisissez un fichier JPG, JPEG, PNG ou WEBP.';
  }
  if (code === 'cloudinary/image-size-limit') {
    return 'Chaque image doit peser au maximum 5 Mo.';
  }
  if (code === 'cloudinary/not-configured') {
    return 'Cloudinary n’est pas configuré. Renseignez le nom du cloud et le preset unsigned.';
  }
  if (code === 'cloudinary/timeout') {
    return 'Le téléversement a expiré. Vérifiez votre connexion puis réessayez.';
  }
  if (code === 'cloudinary/network-error') {
    return 'Échec réseau. Vérifiez votre connexion puis réessayez.';
  }
  return 'Impossible de terminer cette opération. Réessayez.';
}

async function uploadDraft(draft: UploadDraft): Promise<void> {
  if (draft.uploading) {
    return;
  }
  draft.uploading = true;
  draft.error = '';
  draft.progress = 0;
  emitState();
  try {
    const image = await uploadTradeImage(draft.file, (progress) => {
      draft.progress = progress;
    });
    emit('uploaded', image);
    URL.revokeObjectURL(draft.previewUrl);
    drafts.value = drafts.value.filter((entry) => entry.id !== draft.id);
  } catch (error) {
    draft.error = errorText(error);
  } finally {
    draft.uploading = false;
    emitState();
  }
}

async function handleSelection(event: Event): Promise<void> {
  const target = event.target;
  if (!(target instanceof HTMLInputElement)) {
    return;
  }

  const files = Array.from(target.files ?? []);
  target.value = '';
  errorMessage.value = '';
  let remaining = MAX_TRADE_IMAGES - props.images.length - props.reservedCount - drafts.value.length;
  const selected: UploadDraft[] = [];

  for (const file of files) {
    if (remaining <= 0) {
      errorMessage.value = `Un trade ne peut pas contenir plus de ${MAX_TRADE_IMAGES} images.`;
      break;
    }
    try {
      validateTradeImage(file);
      const draft: UploadDraft = {
        id: `upload-${Date.now()}-${draftSequence++}`,
        file,
        previewUrl: URL.createObjectURL(file),
        progress: 0,
        uploading: false,
        error: '',
      };
      drafts.value.push(draft);
      const reactiveDraft = drafts.value[drafts.value.length - 1];
      if (reactiveDraft) {
        selected.push(reactiveDraft);
      }
      remaining -= 1;
    } catch (error) {
      errorMessage.value = errorText(error);
    }
  }

  emitState();
  for (const draft of selected) {
    await uploadDraft(draft);
  }
}

function discardDraft(draft: UploadDraft): void {
  if (draft.uploading) {
    return;
  }
  URL.revokeObjectURL(draft.previewUrl);
  drafts.value = drafts.value.filter((entry) => entry.id !== draft.id);
  emitState();
}

function removeImage(image: TradeImage): void {
  emit('remove', image);
}

watch(
  () => drafts.value.length,
  () => emitState(),
);

onBeforeUnmount(() => {
  for (const draft of drafts.value) {
    URL.revokeObjectURL(draft.previewUrl);
  }
});
</script>

<style scoped>
.uploader {
  display: grid;
  gap: 10px;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  color: var(--jt-text-secondary);
  font-size: 0.82rem;
}

.field input {
  padding: 9px;
  border: 1px solid var(--jt-border);
  border-radius: 10px;
  background: var(--jt-surface-elevated);
  color: var(--jt-text-primary);
}

.field small {
  color: var(--jt-text-muted);
  font-size: 0.72rem;
  line-height: 1.4;
}

.image-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  gap: 10px;
}

.image-card {
  min-width: 0;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 12px;
}

.image-card img {
  display: block;
  width: 100%;
  aspect-ratio: 16 / 10;
  object-fit: cover;
  background: #111827;
}

.image-details {
  display: grid;
  gap: 7px;
  padding: 9px;
}

.image-name,
.progress-label {
  overflow: hidden;
  color: var(--jt-text-secondary);
  font-size: 0.72rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.progress {
  overflow: hidden;
  height: 5px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.12);
}

.progress span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--jt-accent);
}

.upload-error {
  margin: 0;
  color: var(--jt-loss);
  font-size: 0.72rem;
}

.draft-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

.image-action {
  border: 0;
  background: transparent;
  color: #fca5a5;
  font: inherit;
  font-size: 0.72rem;
  cursor: pointer;
}

.image-action:disabled {
  cursor: not-allowed;
  opacity: 0.6;
}
</style>
