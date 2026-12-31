<script setup lang="ts">
import type { NuxtError } from '#app'

const props = defineProps<{ error: NuxtError }>()

const notFound = computed(() => props.error.statusCode === 404)
</script>

<template>
  <div class="error-page">
    <UiMascot mood="oops" :size="180" />
    <h1 class="error-title">{{ notFound ? 'Page not found' : 'Something broke' }}</h1>
    <p>{{ notFound ? 'This page does not exist or has moved.' : 'Try again in a moment.' }}</p>
    <UiButton variant="primary" icon="home" @click="clearError({ redirect: '/' })">Back to home</UiButton>
  </div>
</template>

<style scoped>
.error-page {
  @apply min-h-screen flex flex-col items-center justify-center gap-4 p-6 text-center;
  @apply bg-surface text-on-surface font-body;
}
.error-title { @apply text-3xl font-headline font-bold; }
</style>
