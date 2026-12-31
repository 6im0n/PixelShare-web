<script setup lang="ts">
definePageMeta({ layout: 'auth', auth: false })

const { t, te } = useI18n()

const { getSession } = useAuth()
const tokenCookie = useCookie('auth.token', {
  path: '/',
  sameSite: 'lax',
  maxAge: 900,
})
const refreshTokenCookie = useCookie('auth.refresh-token', {
  path: '/',
  sameSite: 'lax',
  maxAge: 2592000,
})
const error = ref<string | null>(null)
const needsInvitation = ref(false)

onMounted(async () => {
  const frag = window.location.hash.replace(/^#/, '')
  const params = new URLSearchParams(frag)
  const code = params.get('error')
  if (code) {
    const key = `auth.oauthErrors.${code}`
    needsInvitation.value = code === 'invite_required' || code === 'invite_invalid'
    error.value = te(key) ? t(key) : t('auth.oauthErrors.failed')
    return
  }
  const accessToken = params.get('accessToken')
  const rt = params.get('refreshToken')
  if (!accessToken || !rt) {
    error.value = t('auth.oauthMissing')
    return
  }
  tokenCookie.value = accessToken
  refreshTokenCookie.value = rt
  window.history.replaceState({}, '', '/oauth/callback')
  window.location.assign('/')
})
</script>

<template>
  <UiCard>
    <div v-if="error" class="card-error" role="alert">
      <UiMascot mood="oops" />
      <h1 class="card-title">{{ $t('auth.oauthFailedTitle') }}</h1>
      <p class="card-subtitle">{{ error }}</p>
      <UiButton v-if="needsInvitation" variant="primary" size="lg" full @click="navigateTo('/register')">{{ $t('auth.enterInvitation') }}</UiButton>
      <UiButton :variant="needsInvitation ? 'secondary' : 'primary'" size="lg" full @click="navigateTo('/login')">{{ $t('auth.backToSignIn') }}</UiButton>
    </div>
    <div v-else class="card-header">
      <h1 class="card-title">{{ $t('auth.signingYouIn') }}</h1>
      <p class="card-subtitle">{{ $t('auth.googleWait') }}</p>
    </div>
  </UiCard>
</template>

<style scoped>
.card-header { @apply flex flex-col gap-1; }
.card-error { @apply flex flex-col items-center gap-4 text-center; }
.card-title { @apply text-2xl font-extrabold font-headline tracking-tight; }
.card-subtitle { @apply text-sm text-on-surface-variant; }
</style>
