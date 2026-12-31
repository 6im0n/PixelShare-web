<script setup lang="ts">
/**
 * UiCard — window-style card container.
 *
 * The default slot is the card body.
 * Named slots: header, footer
 *
 * Props:
 *   maxWidth — Tailwind max-width class suffix, e.g. 'sm' → max-w-sm (default 'sm')
 *   padding  — Tailwind padding class, e.g. 'p-8' (default 'p-8')
 */
withDefaults(defineProps<{
  maxWidth?: string
  padding?:  string
}>(), {
  maxWidth: 'sm',
  padding:  'p-8',
})
</script>

<template>
  <div class="ui-card window" :class="[`max-w-${maxWidth}`, padding]">
    <slot />
  </div>
</template>

<style scoped>
.ui-card {
  @apply w-full flex flex-col gap-5;
}
</style>
