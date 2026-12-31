<script setup lang="ts">
const { locale, locales, setLocale } = useI18n()
</script>

<template>
  <div class="locale-group" role="group" :aria-label="$t('common.language')">
    <button
      v-for="l in locales"
      :key="l.code"
      type="button"
      class="locale-btn"
      :class="l.code === locale && 'locale-btn--active'"
      :aria-pressed="l.code === locale"
      :aria-label="l.name"
      :lang="l.code"
      @click="setLocale(l.code)"
    >
      {{ l.code.toUpperCase() }}
    </button>
  </div>
</template>

<style scoped>
.locale-group {
  @apply inline-flex items-center gap-0.5 p-0.5 rounded-full;
  @apply bg-black/5 dark:bg-white/10;
}

.locale-btn {
  @apply px-2.5 py-1 rounded-full text-xs font-bold transition-colors;
  @apply text-on-surface-variant dark:text-white/50;
}

.locale-btn--active {
  @apply bg-white dark:bg-white/20 text-primary dark:text-white shadow-sm;
}
</style>
