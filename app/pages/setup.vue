<script setup lang="ts">
definePageMeta({ layout: 'auth', auth: false })

const apiError = useApiError()

const api = useApi()
const { signIn } = useAuth()
const { locale } = useI18n()

const status = ref<'checking' | 'ready' | 'done'>('checking')
const key = ref('')
const name = ref('')
const email = ref('')
const password = ref('')
const loading = ref(false)
const error = ref<string | null>(null)

onMounted(async () => {
  try {
    const s = await api.get<{ required: boolean }>('/onboarding/status')
    status.value = s.required ? 'ready' : 'done'
  } catch {
    status.value = 'ready'
  }
})

async function submit() {
  error.value = null
  loading.value = true
  try {
    await api.post('/onboarding/setup', {
      key: key.value,
      name: name.value,
      email: email.value,
      password: password.value,
      language: locale.value,
    })
    await signIn({ email: email.value, password: password.value }, { redirect: false })
    // Full reload — clears module-level onboardingRequired flag in middleware
    window.location.href = '/'
  } catch (err: any) {
    error.value = apiError(err, 'setup.failed')
    loading.value = false
  }
}
</script>

<template>
  <UiCard>
    <!-- Already done -->
    <template v-if="status === 'done'">
      <div class="card-header">
        <h1 class="card-title">{{ $t('setup.done') }}</h1>
        <p class="card-subtitle">{{ $t('setup.exists') }}</p>
      </div>
      <NuxtLink to="/login" class="login-link">{{ $t('setup.goSignIn') }}</NuxtLink>
    </template>

    <!-- Loading -->
    <template v-else-if="status === 'checking'">
      <p class="card-subtitle">{{ $t('setup.checking') }}</p>
    </template>

    <!-- Setup form -->
    <template v-else>
      <div class="card-header">
        <h1 class="card-title">{{ $t('setup.title') }}</h1>
        <p class="card-subtitle">{{ $t('setup.sub') }}</p>
      </div>

      <UiAlert v-if="error" variant="error">{{ error }}</UiAlert>

      <form class="form" @submit.prevent="submit">
        <UiInput
          id="setup-key"
          v-model="key"
          :label="$t('setup.key')"
          icon="key"
          :placeholder="$t('setup.keyHint')"
          required
        />
        <UiInput
          id="setup-name"
          v-model="name"
          :label="$t('setup.yourName')"
          icon="person"
          :placeholder="$t('common.fullNamePlaceholder')"
          autocomplete="name"
          required
        />
        <UiInput
          id="setup-email"
          v-model="email"
          :label="$t('common.email')"
          type="email"
          icon="mail"
          placeholder="admin@example.com"
          autocomplete="email"
          required
        />
        <UiInput
          id="setup-password"
          v-model="password"
          :label="$t('common.password')"
          type="password"
          icon="lock"
          :placeholder="$t('common.min8')"
          autocomplete="new-password"
          minlength="8"
          required
        />
        <UiButton variant="primary" type="submit" :loading="loading" class="w-full justify-center">
          {{ loading ? $t('setup.creating') : $t('setup.create') }}
        </UiButton>
      </form>
    </template>
  </UiCard>
</template>

<style scoped>
.card-header { @apply flex flex-col gap-1 mb-4; }
.card-title { @apply text-2xl font-extrabold font-headline tracking-tight; }
.card-subtitle { @apply text-sm text-on-surface-variant dark:text-white/45; }
.form { @apply flex flex-col gap-4; }
.login-link { @apply text-sm font-semibold text-primary hover:underline; }
</style>
