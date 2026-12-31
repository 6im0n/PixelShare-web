<script setup lang="ts">
import type { LibraryPhoto } from '~/composables/useLibraryPhotos'

const props = defineProps<{
  starredPhotos: LibraryPhoto[]
  limit?: number | null
}>()

const emit = defineEmits<{
  submit: []
}>()

const previewPhotos = computed(() => props.starredPhotos.slice(0, 3))
const countLabel    = computed(() =>
  props.limit ? `${props.starredPhotos.length} / ${props.limit}` : `${props.starredPhotos.length}`,
)
const overflow      = computed(() => Math.max(0, props.starredPhotos.length - 3))
</script>

<template>
  <Transition name="slide-up">
    <div v-if="starredPhotos.length > 0" class="bar-wrap">
      <div class="bar">
        <!-- Thumbnails + label -->
        <div class="bar-info">
          <div class="thumbnails">
            <div
              v-for="photo in previewPhotos"
              :key="photo.id"
              class="thumbnail"
            >
              <UiAuthedImg :path="photo.thumbnailUrl" :alt="photo.filename" :width="photo.width" :height="photo.height" eager class="thumbnail-img" />
            </div>
            <div v-if="overflow > 0" class="thumbnail thumbnail--overflow">
              +{{ overflow }}
            </div>
          </div>

          <!-- Desktop label -->
          <div class="bar-label">
            <p class="bar-label-top">{{ $t('layout.mySelection') }}</p>
            <p class="bar-label-count">{{ $t('photos.starredCount', { count: countLabel }) }}</p>
          </div>

          <!-- Mobile count badge -->
          <span class="bar-count-mobile">
            {{ countLabel }}<span class="material-symbols-outlined filled-icon text-on-surface ml-0.5" style="font-size:14px">star</span>
          </span>
        </div>

        <!-- Submit -->
        <button class="submit-btn" @click="emit('submit')">
          <span class="submit-full">{{ $t('layout.submitSelection') }}</span>
          <span class="submit-short">
            <span class="material-symbols-outlined" style="font-size:16px">check_circle</span>
            {{ $t('photos.submit') }}
          </span>
        </button>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.bar-wrap {
  @apply fixed bottom-6 sm:bottom-8 left-1/2 -translate-x-1/2 z-50 pointer-events-none;
  @apply w-[calc(100%-2rem)] sm:w-auto;
}

.bar {
  @apply bg-surface-container-low rounded-2xl pointer-events-auto;
  @apply px-4 sm:px-6 py-3 flex items-center justify-between sm:justify-start gap-4 sm:gap-10;
  border: var(--line) solid rgb(var(--c-primary));
  border-left-width: 14px;
}

/* Thumbnails */
.bar-info {
  @apply flex items-center gap-3 sm:gap-4;
}

.thumbnails {
  @apply flex -space-x-2 sm:-space-x-3;
}

.thumbnail {
  @apply w-8 h-8 sm:w-10 sm:h-10 rounded-full flex-shrink-0;
  @apply border-2 border-white;
  @apply overflow-hidden bg-surface-container-high;
}

.thumbnail-img {
  @apply w-full h-full object-cover;
}

.thumbnail--overflow {
  @apply bg-surface-container-high;
  @apply flex items-center justify-center;
  @apply text-[10px] font-bold text-on-surface-variant;
}

/* Labels */
.bar-label {
  @apply hidden sm:block;
}

.bar-label-top {
  @apply text-[10px] font-bold uppercase tracking-widest;
  @apply text-on-surface-variant leading-none mb-0.5;
}

.bar-label-count {
  @apply text-sm font-headline font-bold text-primary leading-none;
}

.bar-count-mobile {
  @apply flex items-center text-sm font-headline font-bold text-primary sm:hidden;
}

/* Submit button */
.submit-btn {
  @apply bg-primary text-on-primary px-5 sm:px-8 py-2.5 rounded-xl;
  @apply font-headline font-bold text-sm uppercase tracking-wide hover:opacity-90;
  transform: skewX(-4deg);
}

.submit-full {
  @apply hidden sm:inline;
}

.submit-short {
  @apply flex items-center gap-1 sm:hidden;
}

/* Transition */
.slide-up-enter-active,
.slide-up-leave-active {
  transition: all 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.slide-up-enter-from,
.slide-up-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(1.5rem);
}
</style>
