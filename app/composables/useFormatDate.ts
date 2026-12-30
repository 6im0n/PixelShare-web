export function useFormatDate() {
  const { locale } = useI18n()

  return (iso: string, options?: Intl.DateTimeFormatOptions): string => {
    // Keep the browser's regional format (en-US, fr-CA…) when it matches the chosen language.
    const region = navigator.languages.find(l => l.split('-')[0] === locale.value)
    const date = new Date(iso)
    return options?.hour
      ? date.toLocaleString(region ?? locale.value, options)
      : date.toLocaleDateString(region ?? locale.value, options)
  }
}
