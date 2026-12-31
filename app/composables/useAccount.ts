const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export interface PasswordChange {
  current: string
  next: string
  confirm: string
}

export function useAccount() {
  const api = useApi()
  const { t } = useI18n()
  const { getSession } = useAuth()

  async function updateName(name: string): Promise<void> {
    const trimmed = name.trim()
    if (trimmed.length < 2) throw new Error(t('account.nameShort'))
    if (trimmed.length > 80) throw new Error(t('account.nameLong'))
    await api.patch('/account/me', { name: trimmed })
    await getSession()
  }

  async function updateEmail(email: string): Promise<void> {
    const trimmed = email.trim()
    if (!EMAIL_RE.test(trimmed)) throw new Error(t('account.badEmail'))
    await api.post('/account/me/email-change', { email: trimmed })
  }

  async function updatePassword({ current, next, confirm }: PasswordChange): Promise<void> {
    if (!current) throw new Error(t('account.needCurrent'))
    if (next.length < 8) throw new Error(t('account.newShort'))
    if (next === current) throw new Error(t('account.newSame'))
    if (next !== confirm) throw new Error(t('account.noMatch'))
    await api.patch('/account/me', { currentPassword: current, password: next })
  }

  return { updateName, updateEmail, updatePassword }
}
