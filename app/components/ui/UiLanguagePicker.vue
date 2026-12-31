<script setup lang="ts">
import type { Language } from '~/types'

const model = defineModel<Language>({ required: true })
const { locales } = useI18n()
</script>

<template>
  <div class="language-picker">
    <span class="language-label">{{ $t('members.emailLanguage') }}</span>
    <div class="language-options" role="group" :aria-label="$t('members.emailLanguage')">
      <UiButton
        v-for="l in locales"
        :key="l.code"
        variant="chip"
        type="button"
        :active="model === l.code"
        :aria-pressed="model === l.code"
        @click="model = l.code"
      >
        {{ l.name }}
      </UiButton>
    </div>
  </div>
</template>

<style scoped>
.language-picker { @apply flex flex-col gap-1.5; }
.language-label { @apply text-xs font-semibold tracking-wide text-on-surface dark:text-white/70; }
.language-options { @apply flex gap-2; }
</style>
