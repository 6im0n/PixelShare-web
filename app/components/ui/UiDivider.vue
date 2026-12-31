<script setup lang="ts">
/**
 * UiDivider — horizontal rule with optional centred label.
 *
 * Usage:
 *   <UiDivider />           — plain line
 *   <UiDivider label="or" /> — line with text
 */
defineProps<{ label?: string }>()
</script>

<template>
  <div class="divider">
    <span class="divider-line" />
    <span v-if="label" class="divider-text">{{ label }}</span>
    <span v-if="label" class="divider-line" />
  </div>
</template>

<style scoped>
.divider {
  @apply flex items-center gap-3;
}

.divider-line {
  @apply flex-1 bg-primary;
  height: 2px;
}


.divider-text {
  @apply text-xs font-medium flex-shrink-0;
  @apply text-on-surface-variant/60;
}
</style>
