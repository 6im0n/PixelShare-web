<script setup lang="ts">
import type { NuxtError } from '#app'

const props = defineProps<{ error: NuxtError }>()

const notFound = computed(() => props.error.statusCode === 404)
</script>

<template>
  <div class="error-page">
    <UiMascot mood="oops" :size="180" />
    <h1 class="error-title">{{ notFound ? $t('errorPage.notFound') : $t('errorPage.broke') }}</h1>
    <p>{{ notFound ? $t('errorPage.notFoundText') : $t('errorPage.brokeText') }}</p>
    <UiButton variant="primary" icon="home" @click="clearError({ redirect: '/' })">{{ $t('errorPage.home') }}</UiButton>
  </div>
</template>

<style scoped>
.error-page {
  @apply min-h-screen flex flex-col items-center justify-center gap-4 p-6 text-center;
  @apply bg-surface text-on-surface font-body;
}
.error-title { @apply text-3xl font-headline font-bold; }
</style>
