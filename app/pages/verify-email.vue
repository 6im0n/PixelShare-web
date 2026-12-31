<script setup lang="ts">
definePageMeta({ layout: 'auth', auth: false })

const { t } = useI18n()
const apiError = useApiError()

const route = useRoute()
const api = useApi()

const status = ref<'loading' | 'success' | 'error'>('loading')
const message = ref('')

const mood = computed(() => ({ loading: 'curious', success: 'happy', error: 'oops' } as const)[status.value])
const title = computed(() => {
  if (status.value === 'success') return t('auth.verified')
  if (status.value === 'error') return t('auth.verifyFailed')
  return t('auth.verifying')
})

onMounted(async () => {
  const token = route.query.token as string | undefined
  if (!token) {
    status.value = 'error'
    message.value = t('auth.noToken')
    return
  }
  try {
    await api.post('/auth/verify-email', { token })
    status.value = 'success'
    message.value = t('auth.verifiedText')
  } catch (err: any) {
    status.value = 'error'
    message.value = apiError(err, 'auth.badVerifyLink')
  }
})
</script>

<template>
  <UiCard>
    <div class="card-body">
      <UiMascot :mood="mood" />
      <h1 class="title">{{ title }}</h1>
      <p class="sub">{{ message || $t('auth.verifyingEmail') }}</p>
      <NuxtLink v-if="status !== 'loading'" to="/login" class="login-link">
        {{ $t('auth.backToSignIn') }}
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
