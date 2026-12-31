<script setup lang="ts">
definePageMeta({ layout: 'auth', auth: false })

const route = useRoute()
const api = useApi()

const status = ref<'loading' | 'success' | 'error'>('loading')
const message = ref('')

const mood = computed(() => ({ loading: 'curious', success: 'happy', error: 'oops' } as const)[status.value])
const title = computed(() => {
  if (status.value === 'success') return 'Email verified!'
  if (status.value === 'error') return 'Verification failed'
  return 'Verifying…'
})

onMounted(async () => {
  const token = route.query.token as string | undefined
  if (!token) {
    status.value = 'error'
    message.value = 'No verification token found in the URL.'
    return
  }
  try {
    await api.post('/auth/verify-email', { token })
    status.value = 'success'
    message.value = 'Your email has been verified. You can now sign in.'
  } catch (err: any) {
    status.value = 'error'
    message.value = err?.data?.message ?? 'Invalid or expired verification link.'
  }
})
</script>

<template>
  <UiCard>
    <div class="card-body">
      <UiMascot :mood="mood" />
      <h1 class="title">{{ title }}</h1>
      <p class="sub">{{ message || 'Verifying your email…' }}</p>
      <NuxtLink v-if="status !== 'loading'" to="/login" class="login-link">
        Back to sign in
      </NuxtLink>
    </div>
  </UiCard>
</template>

<style scoped>
.card-body { @apply flex flex-col items-center gap-4 py-4 text-center; }
.title { @apply text-2xl font-extrabold font-headline; }
.sub { @apply text-sm text-on-surface-variant max-w-xs; }
.login-link { @apply text-sm font-semibold text-primary hover:underline mt-2; }
</style>
