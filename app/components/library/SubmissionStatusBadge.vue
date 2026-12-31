<script setup lang="ts">
import type { SubmissionStatus } from '~/composables/useSharedLibraries'

const props = defineProps<{
  status: SubmissionStatus
  size?: 'sm' | 'md'
}>()

const LABEL_KEY: Record<SubmissionStatus, string> = {
  'not-started': 'libraries.notStarted',
  'in-progress': 'libraries.inProgress',
  'submitted':   'libraries.submitted',
}

const ICON: Record<SubmissionStatus, string> = {
  'not-started': 'radio_button_unchecked',
  'in-progress': 'pending',
  'submitted':   'check_circle',
}
</script>

<template>
  <span class="badge" :class="[`badge--${status}`, `badge--${size ?? 'md'}`]">
    <span class="material-symbols-outlined badge-icon" :class="status === 'submitted' ? 'filled-icon' : ''">
      {{ ICON[status] }}
    </span>
    {{ $t(LABEL_KEY[status]) }}
  </span>
</template>

<style scoped>
.badge {
  @apply inline-flex items-center gap-1 font-headline font-semibold;
  @apply rounded-full border;
  @apply whitespace-nowrap;
}

.badge--sm { @apply text-[10px] px-2 py-0.5; }
.badge--md { @apply text-xs    px-2.5 py-1; }

.badge--sm .badge-icon { font-size: 12px !important; }
.badge--md .badge-icon { font-size: 14px !important; }

/* Submitted — primary */
.badge--submitted {
  @apply text-primary border-primary;
  background-color: rgb(var(--c-primary) / 0.1);
}

/* In progress — tertiary (warm orange) */
.badge--in-progress {
  @apply text-tertiary border-tertiary/25;
  background-color: rgb(var(--c-primary) / 0.1);
}

/* Not started — neutral outline */
.badge--not-started {
  @apply text-on-surface-variant;
  @apply border-primary;
  @apply bg-surface-container-low;
}
</style>
