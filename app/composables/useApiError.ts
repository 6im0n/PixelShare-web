/** Message keys are the backend's English text in snake_case, with every number replaced by "n". */
function messageKey(message: string): string {
  const slug = message
    .toLowerCase()
    .replace(/\d+/g, 'n')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
  return `api.${slug}`
}

/** Translates a backend message. Returns null when it is unknown and the UI is not in English. */
export function useApiMessage() {
  const { t, te, locale } = useI18n()

  return (message: string): string | null => {
    const key = messageKey(message)
    if (te(key)) {
      const [a, b] = message.match(/\d+/g) ?? []
      return t(key, { a, b })
    }
    return locale.value === 'en' ? message : null
  }
}

/** Turns any thrown error into text for the user, using `fallbackKey` when nothing better is known. */
export function useApiError() {
  const { t } = useI18n()
  const translate = useApiMessage()

  return (err: unknown, fallbackKey: string): string => {
    const message = (err as { data?: { message?: unknown } } | null)?.data?.message
    // class-validator errors arrive as an array of messages
    const text = Array.isArray(message) ? message.join(', ') : message
    if (typeof text === 'string' && text) return translate(text) ?? t(fallbackKey)
    // Errors thrown by our own composables are already translated; request errors are technical.
    if (err instanceof Error && err.name === 'Error') return err.message
    return t(fallbackKey)
  }
}
