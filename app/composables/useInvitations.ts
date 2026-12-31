import type { Language } from '~/types'

export type InvitationStatus = 'pending' | 'consumed' | 'revoked' | 'expired'

export type InvitationRole = 'photographer' | 'client'

export interface Invitation {
  id: string
  email: string
  name: string
  role: InvitationRole
  code: string
  invitedByUserId: string
  invitedByName?: string
  createdAt: string
  expiresAt: string
  consumedAt: string | null
  consumedByUserId: string | null
  revokedAt: string | null
  status: InvitationStatus
}

export interface InvitationLookup {
  email: string
  name: string
  role: InvitationRole
}

/** Returned instead of an invitation when the model already had an account and got direct access. */
export interface GrantedAccess {
  status: 'granted'
  email: string
  name: string
}

export interface CreateInvitationInput {
  email: string
  name: string
  role?: InvitationRole
  language?: Language
  libraryIds?: string[]
}

export function useInvitations() {
  const api = useApi()
  const { t } = useI18n()

  async function create(input: CreateInvitationInput): Promise<Invitation | GrantedAccess> {
    const email = input.email.trim().toLowerCase()
    const name = input.name.trim()
    if (!email) throw new Error(t('members.needEmail'))
    if (name.length < 2) throw new Error(t('account.nameShort'))
    return api.post<Invitation | GrantedAccess>('/invitations', {
      email,
      name,
      role: input.role,
      language: input.language,
      libraryIds: input.libraryIds,
    })
  }

  async function list(): Promise<Invitation[]> {
    return api.get<Invitation[]>('/invitations')
  }

  async function resend(id: string): Promise<void> {
    await api.post(`/invitations/${id}/resend`)
  }

  async function revoke(id: string): Promise<void> {
    await api.delete(`/invitations/${id}`)
  }

  async function lookup(code: string): Promise<InvitationLookup> {
    return api.get<InvitationLookup>(`/invitations/lookup/${encodeURIComponent(code.toUpperCase())}`)
  }

  async function addLibrary(invitationId: string, libraryId: string): Promise<void> {
    await api.post(`/invitations/${invitationId}/libraries`, { libraryId })
  }

  return { create, list, resend, revoke, lookup, addLibrary }
}
