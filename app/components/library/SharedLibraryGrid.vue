<script setup lang="ts">
import type { Library } from '~/types'
import type { SubmissionStatus } from '~/composables/useSharedLibraries'

const { t } = useI18n()
const formatDate = useFormatDate()

const props = defineProps<{
  libraries: Library[]
  showSubmissionStatus: boolean
  statusOf?: (library: Library) => SubmissionStatus
}>()

function fmtUpdated(iso: string) {
  const date = new Date(iso)
  const diffDays = Math.round((Date.now() - date.getTime()) / 86_400_000)
  if (diffDays <= 0)  return t('libraries.today')
  if (diffDays === 1) return t('libraries.yesterday')
  if (diffDays < 7)   return t('libraries.daysAgo', { n: diffDays })
  return formatDate(iso, { day: 'numeric', month: 'short', year: 'numeric' })
}
</script>

<template>
  <div v-if="libraries.length > 0" class="library-grid">
    <NuxtLink
      v-for="library in libraries"
      :key="library.id"
      :to="`/libraries/${library.id}`"
      class="card group"
    >
      <div class="cover">
        <img
          v-if="library.coverUrl"
          :src="library.coverUrl"
          :alt="library.name"
          class="cover-img"
          loading="lazy"
        />
        <div v-else class="cover-fallback">
          <span class="material-symbols-outlined">photo_library</span>
        </div>

        <SubmissionStatusBadge
          v-if="showSubmissionStatus && statusOf"
          :status="statusOf(library)"
          size="sm"
          class="status-badge"
        />
      </div>

      <div class="body">
        <h3 class="name">{{ library.name }}</h3>
        <p class="meta">
          <span class="meta-item">
            <span class="material-symbols-outlined meta-icon">image</span>
            {{ $t('libraries.photoCount', library.photoCount) }}
          </span>
          <span class="meta-dot">·</span>
          <span class="meta-item">{{ fmtUpdated(library.updatedAt) }}</span>
        </p>
      </div>
    </NuxtLink>
  </div>

  <div v-else class="empty">
    <span class="material-symbols-outlined empty-icon">folder_off</span>
    <p class="empty-title">{{ $t('libraries.noShared') }}</p>
  </div>
</template>

<style scoped>
.library-grid {
  @apply grid gap-4 sm:gap-6;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
}

@media (min-width: 640px) {
  .library-grid { grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); }
}

/* ── Card ─────────────────────────────────────────────────── */
.card {
  @apply block rounded-2xl overflow-hidden;
  @apply bg-surface-container-lowest;
  @apply border border-primary;
  @apply transition-all duration-300;
}
.card:hover {
  transform: translateY(-2px);
}

/* ── Cover ────────────────────────────────────────────────── */
.cover {
  @apply relative aspect-[4/3] overflow-hidden;
  @apply bg-surface-container;
}

.cover-img {
  @apply w-full h-full object-cover;
  @apply transition-transform duration-500;
}
.card:hover .cover-img {
  transform: scale(1.04);
}

.cover-fallback {
  @apply w-full h-full flex items-center justify-center;
  @apply text-on-surface-variant/60;
}
.cover-fallback .material-symbols-outlined { font-size: 40px; }

.status-badge {
  @apply absolute top-3 right-3;
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
}

/* ── Body ─────────────────────────────────────────────────── */
.body {
  @apply px-4 py-3 sm:px-5 sm:py-4 flex flex-col gap-1;
}

.name {
  @apply text-base sm:text-[17px] font-headline font-bold tracking-tight;
  @apply text-on-surface;
  @apply truncate;
}

.meta {
  @apply flex items-center gap-1.5 text-xs;
  @apply text-on-surface-variant;
}

.meta-item {
  @apply inline-flex items-center gap-1;
}

.meta-icon { font-size: 14px !important; }

.meta-dot {
  @apply text-outline-variant;
}

/* ── Empty state ──────────────────────────────────────────── */
.empty {
  @apply flex flex-col items-center gap-3 py-20 text-center;
}

.empty-icon {
  @apply text-on-surface-variant/60;
  font-size: 48px !important;
}

.empty-title {
  @apply text-sm font-semibold text-on-surface-variant;
}
</style>
