import type { Language } from '~/types'

/** Saves the language in use on the account, so emails are sent in the same one. */
export default defineNuxtPlugin((nuxtApp) => {
  const { data } = useAuth()
  const api = useApi()
  const { locale } = nuxtApp.$i18n as { locale: Ref<Language> }

  // Reloading the session here would redirect the user during startup, so remember saves locally
  let lastSaved: { userId: string, language: Language } | null = null

  watch(
    () => [data.value?.id, locale.value] as const,
    async ([userId, language]) => {
      const saved = lastSaved?.userId === userId ? lastSaved?.language : data.value?.language
      // An older backend does not return a language and would reject it
      if (!userId || !saved || saved === language) return
      try {
        await api.patch('/account/me', { language })
        lastSaved = { userId, language }
      } catch {
        // Only affects the language of emails; retried on the next load
      }
    },
    { immediate: true },
  )
})
