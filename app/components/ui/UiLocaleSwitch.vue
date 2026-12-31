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
.locale-group { @apply inline-flex overflow-hidden rounded-lg border border-primary bg-surface-container-low; }
.locale-btn { @apply px-2.5 py-1 text-xs font-bold hover:bg-primary-container; }
.locale-btn--active { @apply bg-primary text-on-primary hover:bg-primary; }
.locale-btn:focus-visible { outline: 2px dashed currentColor; outline-offset: -4px; }
</style>
