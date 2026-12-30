<script setup lang="ts">
definePageMeta({ layout: 'auth', auth: false, middleware: ['guest'] })

const apiError = useApiError()

const { signIn } = useAuth()
const authStore = useAuthStore()
const route = useRoute()

const email    = ref('')
const password = ref('')
const loading  = ref(false)
const error    = ref('')

async function handleLogin() {
  if (!email.value || !password.value) return
  loading.value = true
  error.value   = ''
  try {
    await signIn({ email: email.value, password: password.value }, { redirect: false })
    const redirect = (route.query.redirect as string | undefined) ?? '/'
    await navigateTo(redirect)
  } catch (e: any) {
    error.value = apiError(e, 'auth.badLogin')
  } finally {
    loading.value = false
  }
}

function handleGoogle() {
  authStore.startGoogleOAuth()
}
</script>

<template>
  <UiCard>
    <!-- Header -->
    <div class="card-header">
      <h1 class="card-title">{{ $t('auth.welcome') }}</h1>
      <p class="card-subtitle">{{ $t('auth.signInSub') }}</p>
    </div>

    <!-- Google button -->
    <UiButton variant="google" size="lg" full @click="handleGoogle">
      <template #icon>
        <svg width="18" height="18" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
          <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
          <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
          <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
        </svg>
      </template>
      {{ $t('auth.google') }}
    </UiButton>

    <!-- Divider -->
    <UiDivider :label="$t('common.or')" />

    <!-- Form -->
    <form class="form" @submit.prevent="handleLogin">
      <!-- Error -->
      <Transition name="err">
        <UiAlert v-if="error" variant="error">{{ error }}</UiAlert>
      </Transition>

      <!-- Email -->
      <UiInput
        id="email"
        v-model="email"
        :label="$t('common.email')"
        type="email"
        icon="mail"
        placeholder="you@example.com"
        autocomplete="email"
        required
      />

      <!-- Password -->
      <UiInput
        id="password"
        v-model="password"
        :label="$t('common.password')"
        type="password"
        icon="lock"
        placeholder="••••••••"
        autocomplete="current-password"
        required
      >
        <template #labelRight>
          <NuxtLink to="/forgot-password" class="forgot-link">{{ $t('auth.forgot') }}</NuxtLink>
        </template>
      </UiInput>

      <!-- Submit -->
      <UiButton
        variant="primary"
        size="lg"
        type="submit"
        full
        :loading="loading"
        :disabled="!email || !password"
        class="mt-1"
      >
        {{ loading ? $t('auth.signingIn') : $t('auth.signIn') }}
      </UiButton>
    </form>

    <!-- Footer link -->
    <p class="card-footer">
      {{ $t('auth.noAccount') }}
      <NuxtLink to="/register" class="auth-link">{{ $t('auth.createOne') }}</NuxtLink>
    </p>
  </UiCard>
</template>

<style scoped>
.card-header { @apply flex flex-col gap-1; }

.card-title {
  @apply text-2xl font-extrabold font-headline tracking-tight;
  @apply text-on-surface dark:text-white;
}

.card-subtitle {
  @apply text-sm text-on-surface-variant dark:text-white/45;
}

.form { @apply flex flex-col gap-4; }

.forgot-link {
  @apply text-xs text-primary dark:text-primary-fixed-dim;
  @apply hover:underline transition-colors;
}

.card-footer {
  @apply text-center text-xs text-on-surface-variant/60 dark:text-white/35;
}

.auth-link {
  @apply text-primary dark:text-primary-fixed-dim font-semibold;
  @apply hover:underline transition-colors;
}

/* Transitions */
.err-enter-active, .err-leave-active { transition: all 0.2s ease; }
.err-enter-from, .err-leave-to { opacity: 0; transform: translateY(-4px); }
</style>
