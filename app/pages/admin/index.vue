<script setup lang="ts">
import type { Language } from '~/types'
import type { ApiClient } from '~/composables/useModels'
import type { Invitation, InvitationRole } from '~/composables/useInvitations'

definePageMeta({ layout: 'default' })

const { t, locale } = useI18n()
const apiError = useApiError()
const formatDate = useFormatDate()

const { isAdmin } = useRole()
watchEffect(() => { if (!isAdmin.value) navigateTo('/') })

const api = useApi()
const invitationsApi = useInvitations()

// ── Users ─────────────────────────────────────────────────────────────────
interface AdminUser extends ApiClient {
  sharedLibraries?: Array<{ id: string; name: string; grantedAt: string }>
}

const users = ref<AdminUser[]>([])
const loading = ref(true)
const error = ref<string | null>(null)

async function loadUsers() {
  loading.value = true
  error.value = null
  try {
    users.value = await api.get<AdminUser[]>('/account/users')
  } catch (e: any) {
    error.value = apiError(e, 'admin.loadFailed')
  } finally {
    loading.value = false
  }
}

onMounted(loadUsers)

const clients = computed(() => users.value.filter(u => u.role === 'client'))
const staff   = computed(() => users.value.filter(u => u.role !== 'client'))

// ── Detail drawer ─────────────────────────────────────────────────────────
const selected = ref<AdminUser | null>(null)
const detailLoading = ref(false)

async function openDetail(user: AdminUser) {
  selected.value = user
  if (!user.sharedLibraries) {
    detailLoading.value = true
    try {
      const libs = await api.get<Array<{ id: string; name: string; grantedAt: string }>>(`/account/users/${user.id}/libraries`)
      const idx = users.value.findIndex(u => u.id === user.id)
      if (idx !== -1) users.value[idx] = { ...users.value[idx]!, sharedLibraries: libs }
      selected.value = users.value[idx] ?? selected.value
    } catch { /* ignore */ } finally {
      detailLoading.value = false
    }
  }
}

// ── Delete ────────────────────────────────────────────────────────────────
const deleteTarget = ref<AdminUser | null>(null)
const deleting = ref(false)

async function confirmDelete() {
  if (!deleteTarget.value) return
  deleting.value = true
  try {
    await api.delete(`/account/users/${deleteTarget.value.id}`)
    users.value = users.value.filter(u => u.id !== deleteTarget.value!.id)
    if (selected.value?.id === deleteTarget.value.id) selected.value = null
    deleteTarget.value = null
  } catch (e: any) {
    error.value = apiError(e, 'admin.deleteFailed')
  } finally {
    deleting.value = false
  }
}

// ── Invitations ───────────────────────────────────────────────────────────
const invitations = ref<Invitation[]>([])
const invitationsLoading = ref(false)

async function loadInvitations() {
  invitationsLoading.value = true
  try {
    invitations.value = await invitationsApi.list()
  } catch (e: any) {
    error.value = apiError(e, 'admin.invitesFailed')
  } finally {
    invitationsLoading.value = false
  }
}

onMounted(loadInvitations)

const pendingInvitations = computed(() =>
  invitations.value.filter(i => i.status === 'pending' || i.status === 'expired'),
)

const showInvite = ref(false)
const inviteEmail = ref('')
const inviteName  = ref('')
const inviteRole  = ref<InvitationRole>('photographer')
const inviteLanguage = ref<Language>(locale.value)
const inviting    = ref(false)
const inviteFeedback = ref<{ kind: 'success' | 'error'; text: string } | null>(null)

async function sendInvite() {
  if (!inviteEmail.value || inviteName.value.trim().length < 2) return
  inviting.value = true
  inviteFeedback.value = null
  try {
    const inv = await invitationsApi.create({
      email: inviteEmail.value,
      name: inviteName.value,
      role: inviteRole.value,
      language: inviteLanguage.value,
    })
    if (inv.status !== 'granted') invitations.value = [inv, ...invitations.value]
    inviteFeedback.value = { kind: 'success', text: t('admin.sent', { email: inv.email }) }
    inviteEmail.value = ''
    inviteName.value  = ''
  } catch (e: any) {
    inviteFeedback.value = { kind: 'error', text: apiError(e, 'admin.sendFailed') }
  } finally {
    inviting.value = false
  }
}

const busyInvitationId = ref<string | null>(null)

async function resendInvitation(inv: Invitation) {
  busyInvitationId.value = inv.id
  try {
    await invitationsApi.resend(inv.id)
    await loadInvitations()
  } catch (e: any) {
    error.value = apiError(e, 'admin.resendFailed')
  } finally {
    busyInvitationId.value = null
  }
}

async function revokeInvitation(inv: Invitation) {
  if (!confirm(t('admin.confirmRevoke', { email: inv.email }))) return
  busyInvitationId.value = inv.id
  try {
    await invitationsApi.revoke(inv.id)
    invitations.value = invitations.value.filter(i => i.id !== inv.id)
  } catch (e: any) {
    error.value = apiError(e, 'admin.revokeFailed')
  } finally {
    busyInvitationId.value = null
  }
}

function fmt(iso: string | null | undefined) {
  if (!iso) return '—'
  return formatDate(iso, { day: 'numeric', month: 'short', year: 'numeric' })
}
function initials(name: string, email: string) {
  const src = name || email
  return src.split(/\s+/).filter(p => /^[\p{L}\p{N}]/u.test(p)).slice(0, 2).map(p => p[0]!.toUpperCase()).join('')
}
</script>

<template>
  <div class="admin">
    <!-- Header -->
    <header class="page-header">
      <div>
        <h1 class="page-title">{{ $t('admin.title') }}</h1>
        <p class="page-sub">{{ $t('admin.total', users.length) }}</p>
      </div>
      <UiButton variant="primary" icon="mail" @click="showInvite = true">
        {{ $t('admin.invite') }}
      </UiButton>
    </header>

    <UiAlert v-if="error" variant="error" class="mb-4">{{ error }}</UiAlert>

    <!-- Loading -->
    <div v-if="loading" class="hint">{{ $t('common.loading') }}</div>

    <template v-else>
      <!-- Models section -->
      <section class="window">
        <h2 class="window-bar">
          <span class="material-symbols-outlined" style="font-size:18px">person</span>
          {{ $t('admin.myModels', { n: clients.length }) }}
        </h2>

        <div v-if="clients.length === 0" class="hint pad">{{ $t('admin.noModels') }}</div>

        <ul class="user-list">
          <li v-for="u in clients" :key="u.id" class="user-row" @click="openDetail(u)">
            <span class="avatar tex-avatar"><b>{{ initials(u.name, u.email) }}</b></span>
            <div class="user-info">
              <span class="user-name">{{ u.name }}</span>
              <span class="user-email">{{ u.email }}</span>
            </div>
            <div class="user-meta">
              <span class="meta-chip" :class="u.emailVerified ? 'meta-chip--ok' : 'meta-chip--warn'">
                {{ u.emailVerified ? $t('admin.verified') : $t('admin.unverified') }}
              </span>
              <span class="meta-date">{{ $t('admin.joined', { date: fmt(u.createdAt) }) }}</span>
            </div>
            <UiButton
              variant="danger"
              size="sm"
              icon="delete"
              icon-only
              :title="$t('admin.deleteAccount')"
              :aria-label="$t('libraries.deleteNamed', { name: u.name })"
              @click.stop="deleteTarget = u"
            />
          </li>
        </ul>
      </section>

      <!-- Pending invitations section -->
      <section class="window">
        <h2 class="window-bar">
          <span class="material-symbols-outlined" style="font-size:18px">mail</span>
          {{ $t('admin.pendingInvites', { n: pendingInvitations.length }) }}
        </h2>

        <div v-if="invitationsLoading" class="hint pad">{{ $t('common.loading') }}</div>
        <div v-else-if="pendingInvitations.length === 0" class="empty">
          <p>{{ $t('admin.noPending') }}</p>
          <UiMascot mood="sleepy" :size="110" class="mr-2 sm:mr-8" />
        </div>

        <ul v-else class="user-list">
          <li v-for="inv in pendingInvitations" :key="inv.id" class="user-row user-row--staff">
            <span class="avatar avatar--pending tex-avatar"><b>{{ initials(inv.name, inv.email) }}</b></span>
            <div class="user-info">
              <span class="user-name">{{ inv.name }}</span>
              <span class="user-email">{{ inv.email }}</span>
            </div>
            <div class="user-meta">
              <span class="meta-chip" :class="inv.status === 'expired' ? 'meta-chip--warn' : 'meta-chip--pending'">
                {{ inv.status === 'expired' ? $t('admin.expired') : $t('common.pending') }}
              </span>
              <span class="meta-chip meta-chip--role">{{ $t(`roles.${inv.role}`) }}</span>
              <span class="invitation-code">{{ inv.code }}</span>
              <span class="meta-date">{{ $t('admin.expires', { date: fmt(inv.expiresAt) }) }}</span>
            </div>
            <div class="invitation-actions">
              <button
                class="action-btn"
                :title="$t('admin.resend')"
                :disabled="busyInvitationId === inv.id"
                @click.stop="resendInvitation(inv)"
              >
                <span class="material-symbols-outlined" style="font-size:18px">send</span>
              </button>
              <button
                class="action-btn action-btn--danger"
                :title="$t('admin.revoke')"
                :disabled="busyInvitationId === inv.id"
                @click.stop="revokeInvitation(inv)"
              >
                <span class="material-symbols-outlined" style="font-size:18px">close</span>
              </button>
            </div>
          </li>
        </ul>
      </section>

      <!-- Staff section -->
      <section class="window">
        <h2 class="window-bar">
          <span class="material-symbols-outlined" style="font-size:18px">admin_panel_settings</span>
          {{ $t('admin.staff', { n: staff.length }) }}
        </h2>
        <ul class="user-list">
          <li v-for="u in staff" :key="u.id" class="user-row user-row--staff">
            <span class="avatar avatar--staff tex-avatar"><b>{{ initials(u.name, u.email) }}</b></span>
            <div class="user-info">
              <span class="user-name">{{ u.name }}</span>
              <span class="user-email">{{ u.email }}</span>
            </div>
            <div class="user-meta">
              <span class="meta-chip meta-chip--role">{{ $t(`roles.${u.role}`) }}</span>
              <span class="meta-date">{{ $t('admin.joined', { date: fmt(u.createdAt) }) }}</span>
            </div>
          </li>
        </ul>
      </section>
    </template>

    <!-- ── Detail drawer ───────────────────────────────────────────────── -->
    <Transition name="drawer">
      <div v-if="selected" class="drawer-backdrop" @click.self="selected = null">
        <aside class="drawer">
          <button class="drawer-close" :aria-label="$t('common.close')" @click="selected = null">
            <span class="material-symbols-outlined">close</span>
          </button>

          <div class="drawer-avatar tex-avatar"><b>{{ initials(selected.name, selected.email) }}</b></div>
          <h2 class="drawer-name">{{ selected.name }}</h2>
          <p class="drawer-email">{{ selected.email }}</p>

          <dl class="drawer-dl">
            <dt>{{ $t('admin.role') }}</dt>
            <dd><span class="meta-chip meta-chip--role">{{ $t(`roles.${selected.role}`) }}</span></dd>
            <dt>{{ $t('admin.joinedLabel') }}</dt>
            <dd>{{ fmt(selected.createdAt) }}</dd>
            <dt>{{ $t('admin.lastLogin') }}</dt>
            <dd>{{ fmt(selected.lastLoginAt) }}</dd>
            <dt>{{ $t('common.email') }}</dt>
            <dd>
              <span class="meta-chip" :class="selected.emailVerified ? 'meta-chip--ok' : 'meta-chip--warn'">
                {{ selected.emailVerified ? $t('admin.verified') : $t('admin.unverified') }}
              </span>
            </dd>
          </dl>

          <div class="drawer-section">
            <h3 class="drawer-sub">{{ $t('admin.sharedLibraries') }}</h3>
            <div v-if="detailLoading" class="hint">{{ $t('common.loading') }}</div>
            <div v-else-if="!selected.sharedLibraries?.length" class="hint">{{ $t('admin.noShared') }}</div>
            <ul v-else class="lib-list">
              <li v-for="lib in selected.sharedLibraries" :key="lib.id" class="lib-item">
                <span class="material-symbols-outlined" style="font-size:16px;color:inherit">photo_library</span>
                <div>
                  <p class="lib-name">{{ lib.name }}</p>
                  <p class="lib-date">{{ $t('admin.granted', { date: fmt(lib.grantedAt) }) }}</p>
                </div>
              </li>
            </ul>
          </div>

          <UiButton
            variant="danger"
            icon="delete"
            full
            class="mt-auto"
            @click="deleteTarget = selected; selected = null"
          >
            {{ $t('admin.deleteAccount') }}
          </UiButton>
        </aside>
      </div>
    </Transition>

    <!-- ── Delete confirm ──────────────────────────────────────────────── -->
    <Transition name="drawer">
      <div v-if="deleteTarget" class="drawer-backdrop" @click.self="deleteTarget = null">
        <aside class="drawer drawer--sm">
          <h2 class="drawer-name">{{ $t('admin.deleteTitle') }}</h2>
          <p class="hint">
            <i18n-t keypath="admin.deleteText" scope="global">
              <template #name><strong>{{ deleteTarget.name }}</strong></template>
              <template #email>{{ deleteTarget.email }}</template>
            </i18n-t>
          </p>
          <div class="confirm-actions">
            <UiButton variant="ghost" :disabled="deleting" @click="deleteTarget = null">{{ $t('common.cancel') }}</UiButton>
            <UiButton variant="danger" :loading="deleting" @click="confirmDelete">{{ $t('common.delete') }}</UiButton>
          </div>
        </aside>
      </div>
    </Transition>

    <!-- ── Invite modal ────────────────────────────────────────────────── -->
    <Transition name="drawer">
      <div v-if="showInvite" class="drawer-backdrop" @click.self="showInvite = false">
        <aside class="drawer drawer--sm">
          <h2 class="drawer-name">{{ $t(inviteRole === 'client' ? 'admin.inviteModel' : 'admin.invitePhotographer') }}</h2>
          <p class="hint">{{ $t('admin.inviteHint') }}</p>

          <Transition name="fb">
            <UiAlert v-if="inviteFeedback" :variant="inviteFeedback.kind" class="mb-1">
              {{ inviteFeedback.text }}
            </UiAlert>
          </Transition>

          <form class="invite-form" @submit.prevent="sendInvite">
            <div class="role-row" role="group" :aria-label="$t('admin.accountType')">
              <UiButton variant="chip" type="button" icon="photo_camera" :active="inviteRole === 'photographer'" @click="inviteRole = 'photographer'">
                {{ $t('common.photographer') }}
              </UiButton>
              <UiButton variant="chip" type="button" icon="person" :active="inviteRole === 'client'" @click="inviteRole = 'client'">
                {{ $t('common.model') }}
              </UiButton>
            </div>
            <p v-if="inviteRole === 'photographer'" class="hint">
              {{ $t('admin.photographerHint') }}
            </p>
            <UiInput
              v-model="inviteEmail"
              :label="$t('common.emailAddress')"
              type="email"
              icon="mail"
              placeholder="name@example.com"
              required
            />
            <UiInput
              v-model="inviteName"
              :label="$t('common.name')"
              icon="person"
              placeholder="Casey Rivera"
              required
            />
            <UiLanguagePicker v-model="inviteLanguage" />
            <p class="invite-hint">{{ $t('admin.nameHint') }}</p>
            <div class="confirm-actions">
              <UiButton variant="ghost" type="button" @click="showInvite = false">{{ $t('common.cancel') }}</UiButton>
              <UiButton
                variant="primary"
                type="submit"
                icon="send"
                :loading="inviting"
                :disabled="!inviteEmail || inviteName.trim().length < 2"
              >
                {{ $t('admin.send') }}
              </UiButton>
            </div>
          </form>
        </aside>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.admin {
  @apply mx-auto w-full max-w-4xl pt-4 pb-16 flex flex-col gap-8;
}

.page-header {
  @apply flex items-center justify-between gap-4;
}

.page-title {
  @apply text-2xl sm:text-3xl font-headline font-extrabold tracking-tight;
  @apply text-on-surface;
}

.page-sub {
  @apply text-sm text-on-surface-variant mt-0.5;
}

.hint {
  @apply text-sm text-on-surface-variant;
}

.pad { @apply px-5 py-6; }

.empty { @apply flex items-center justify-between gap-4 px-5 bg-surface; min-height: 116px; }

/* User list */
.user-list {
  @apply flex flex-col;
}

.user-row {
  @apply flex items-center gap-4 px-4 sm:px-5 py-3.5 cursor-pointer hover:bg-surface-container;
}

.user-row + .user-row { border-top: var(--line) solid rgb(var(--c-primary)); }

.user-row--staff { @apply cursor-default; }

.avatar {
  @apply w-[52px] h-[52px] text-sm;
}

.avatar--staff {
  --tex: var(--tex-dots);
}

.user-info {
  @apply flex flex-col min-w-0 flex-1;
}

.user-name {
  @apply text-base truncate;
}

.user-email {
  @apply text-sm truncate;
}

.user-meta {
  @apply hidden sm:flex items-center gap-2 flex-shrink-0;
}

.meta-chip {
  @apply inline-block text-xs font-bold uppercase tracking-wide px-2.5 py-0.5 border border-primary;
  border-radius: 6px;
  transform: skewX(-4deg);
}

.meta-chip--ok {
  @apply bg-primary text-on-primary;
}

.meta-chip--warn {
  @apply border-dashed;
}

.meta-chip--role {
  @apply bg-primary-container;
}

.meta-chip--pending {
  @apply border-dashed;
}

.avatar--pending {
  --tex: var(--tex-lines);
}

.invitation-code {
  @apply text-[11px] font-mono font-bold tracking-wider px-2 py-0.5 rounded;
  @apply bg-primary/10 text-on-surface;
}

.invitation-actions {
  @apply flex items-center gap-1 flex-shrink-0;
}

.action-btn {
  @apply p-1.5 rounded-lg;
  @apply text-on-surface-variant hover:text-primary;
  @apply hover:bg-primary/10 transition-colors;
  @apply disabled:opacity-40 disabled:cursor-not-allowed;
}

.action-btn--danger {
  @apply hover:text-red-500 dark:hover:text-red-400;
  @apply hover:bg-red-50 dark:hover:bg-red-900/20;
}

.invite-hint {
  @apply text-xs text-on-surface-variant/70 -mt-2;
}

.meta-date {
  @apply text-sm;
}

/* Drawer */
.drawer-backdrop {
  @apply fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:justify-end;
  background: rgb(5 43 32 / 0.55);
}

.drawer {
  @apply w-full sm:w-96 h-[85vh] sm:h-full flex flex-col gap-5 p-6 overflow-y-auto bg-surface-container-low;
  border: var(--line) solid rgb(var(--c-primary));
  border-left-width: 14px;
  border-radius: 12px 12px 0 0;
}

.drawer--sm {
  @apply sm:w-[440px] sm:h-auto sm:max-h-[80vh] sm:m-auto;
  border-radius: 12px;
}

.drawer-close {
  @apply self-end p-1.5 rounded-lg text-on-surface-variant hover:bg-primary/10;
}

.drawer-avatar {
  @apply w-20 h-20 text-xl mx-auto;
}

.drawer-name {
  @apply text-xl font-headline font-bold text-center text-on-surface;
}

.drawer-email {
  @apply text-sm text-center text-on-surface-variant -mt-3;
}

.drawer-dl {
  @apply grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm;
}

.drawer-dl dt {
  @apply text-on-surface-variant font-medium;
}

.drawer-dl dd {
  @apply text-on-surface;
}

.drawer-section { @apply flex flex-col gap-2; }

.drawer-sub {
  @apply text-sm font-semibold text-on-surface;
}

.lib-list { @apply flex flex-col gap-1.5; }

.lib-item {
  @apply flex items-start gap-2 px-3 py-2 rounded-lg border border-primary;
}

.lib-name {
  @apply text-sm font-medium text-on-surface;
}

.lib-date {
  @apply text-xs text-on-surface-variant;
}

.confirm-actions {
  @apply flex justify-end gap-2 mt-2;
}

.invite-form { @apply flex flex-col gap-4; }
.role-row { @apply flex gap-2; }

/* Transitions */
.drawer-enter-active, .drawer-leave-active { transition: opacity 0.2s ease; }
.drawer-enter-from, .drawer-leave-to { opacity: 0; }
.fb-enter-active, .fb-leave-active { transition: all 0.2s ease; }
.fb-enter-from, .fb-leave-to { opacity: 0; transform: translateY(-4px); }
</style>
