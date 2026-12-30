<script setup lang="ts">
import type { Language, User } from '~/types'

type Mode = 'pick' | 'invite' | 'skip'

export interface PickedMember {
  /** Set for registered users. */
  userId?: string
  /** Set for pending invitations (re-attach existing pending). */
  invitationId?: string
  name:   string
  email:  string
  avatarUrl?: string
}

export interface InvitedMember {
  email: string
  name:  string
  /** Set if invitation was created immediately (existing library); empty during draft flow. */
  invitationId?: string
  code?: string
  language?: Language
  /** The model already had an account and was given access straight away. */
  alreadyRegistered?: boolean
}

const { t, locale } = useI18n()
const apiError = useApiError()

const props = defineProps<{
  /** User ids already added to the collection (hidden from the picker). */
  excludeUserIds?: string[]
  /** Invitation ids already attached to this library (hidden from picker). */
  excludeInvitationIds?: string[]
  /** Library id — when set, invitations are created immediately bound to this library. */
  libraryId?: string
  /** Compact layout for use inside modals / popovers. */
  compact?: boolean
}>()

const emit = defineEmits<{
  'pick':   [member: PickedMember]
  'invite': [member: InvitedMember]
  'skip':   []
}>()

const { listKnownModels } = useModels()
const { create: createInvitation, list: listInvitations } = useInvitations()

interface PendingPickRow {
  invitationId: string
  name: string
  email: string
}

const mode  = ref<Mode>('pick')
const error = ref('')

const knownModels = ref<User[]>([])
const pendingInvites = ref<PendingPickRow[]>([])
const loadingKnown = ref(false)
const search = ref('')

const RENDER_CAP = 50

const filteredModelsAll = computed(() => {
  const exclude = new Set(props.excludeUserIds ?? [])
  const q = search.value.trim().toLowerCase()
  return knownModels.value
    .filter(m => !exclude.has(m.id))
    .filter(m => !q || m.name.toLowerCase().includes(q) || m.email.toLowerCase().includes(q))
})

const filteredPendingAll = computed(() => {
  const exclude = new Set(props.excludeInvitationIds ?? [])
  const q = search.value.trim().toLowerCase()
  return pendingInvites.value
    .filter(p => !exclude.has(p.invitationId))
    .filter(p => !q || p.name.toLowerCase().includes(q) || p.email.toLowerCase().includes(q))
})

const filteredModels = computed(() => filteredModelsAll.value.slice(0, RENDER_CAP))
const filteredPending = computed(() => filteredPendingAll.value.slice(0, RENDER_CAP))

const hiddenCount = computed(() =>
  Math.max(0, filteredModelsAll.value.length - filteredModels.value.length)
  + Math.max(0, filteredPendingAll.value.length - filteredPending.value.length),
)

async function loadKnownModels() {
  loadingKnown.value = true
  try {
    const [models, invites] = await Promise.all([
      listKnownModels(),
      listInvitations().catch(() => []),
    ])
    knownModels.value = models
    pendingInvites.value = invites
      .filter(i => i.status === 'pending' && i.role === 'client')
      .map(i => ({ invitationId: i.id, name: i.name, email: i.email }))
  } catch (err: unknown) {
    error.value = apiError(err, 'members.loadFailed')
  } finally {
    loadingKnown.value = false
  }
}
onMounted(loadKnownModels)

function pick(model: User) {
  emit('pick', {
    userId: model.id,
    name:   model.name,
    email:  model.email,
    avatarUrl: model.avatarUrl,
  })
}

function pickPending(row: PendingPickRow) {
  emit('pick', {
    invitationId: row.invitationId,
    name: row.name,
    email: row.email,
  })
}

// ─── Invite flow ──────────────────────────────────────────────────────────
const inviteEmail = ref('')
const inviteName  = ref('')
const inviteLanguage = ref<Language>(locale.value)
const inviting    = ref(false)
const inviteSent  = ref(false)

async function submitInvite() {
  error.value = ''
  if (!inviteEmail.value) {
    error.value = t('members.needEmail')
    return
  }
  if (inviteName.value.trim().length < 2) {
    error.value = t('members.needName')
    return
  }
  inviting.value = true
  try {
    const email = inviteEmail.value.trim()
    const name = inviteName.value.trim()
    if (props.libraryId) {
      const inv = await createInvitation({ email, name, language: inviteLanguage.value, libraryIds: [props.libraryId] })
      if (inv.status === 'granted') {
        emit('invite', { email: inv.email, name: inv.name, alreadyRegistered: true })
      } else {
        emit('invite', { email: inv.email, name: inv.name, invitationId: inv.id, code: inv.code })
      }
    } else {
      emit('invite', { email, name, language: inviteLanguage.value })
    }
    inviteSent.value = true
    inviteEmail.value = ''
    inviteName.value  = ''
  } catch (err: any) {
    error.value = apiError(err, 'members.inviteFailed')
  } finally {
    inviting.value = false
  }
}

function chooseMode(next: Mode) {
  error.value = ''
  mode.value = next
  if (next === 'skip') emit('skip')
}
</script>

<template>
  <div class="add-controls" :class="compact && 'add-controls--compact'">
    <!-- Mode selector -->
    <div class="mode-row" role="tablist">
      <UiButton
        variant="chip"
        :active="mode === 'pick'"
        icon="person_search"
        @click="chooseMode('pick')"
      >
        {{ $t('members.pick') }}
      </UiButton>
      <UiButton
        variant="chip"
        :active="mode === 'invite'"
        icon="mail"
        @click="chooseMode('invite')"
      >
        {{ $t('members.invite') }}
      </UiButton>
      <UiButton
        variant="chip"
        :active="mode === 'skip'"
        icon="block"
        @click="chooseMode('skip')"
      >
        {{ $t('members.skip') }}
      </UiButton>
    </div>

    <Transition name="add-err">
      <UiAlert v-if="error" variant="error">{{ error }}</UiAlert>
    </Transition>

    <!-- Pick existing model -->
    <div v-if="mode === 'pick'" class="pane">
      <UiInput
        v-model="search"
        icon="search"
        :placeholder="$t('members.search')"
      />

      <div v-if="loadingKnown" class="hint">{{ $t('members.loading') }}</div>

      <div v-else-if="filteredModels.length === 0 && filteredPending.length === 0" class="hint">
        {{ $t('members.noMatch') }}
      </div>

      <ul v-else class="model-list">
        <li v-for="model in filteredModels" :key="model.id">
          <button type="button" class="model-btn" @click="pick(model)">
            <span class="model-avatar">
              <img v-if="model.avatarUrl" :src="model.avatarUrl" :alt="model.name" />
              <span v-else>{{ model.name.charAt(0).toUpperCase() }}</span>
            </span>
            <span class="model-text">
              <span class="model-name">{{ model.name }}</span>
              <span class="model-email">{{ model.email }}</span>
            </span>
            <span class="material-symbols-outlined model-add" aria-hidden="true">add</span>
          </button>
        </li>
        <li v-for="row in filteredPending" :key="row.invitationId">
          <button type="button" class="model-btn model-btn--pending" @click="pickPending(row)">
            <span class="model-avatar model-avatar--pending">
              <span class="material-symbols-outlined" style="font-size:18px">hourglass_empty</span>
            </span>
            <span class="model-text">
              <span class="model-name">{{ row.name }}</span>
              <span class="model-email">{{ row.email }}</span>
            </span>
            <span class="pending-badge">{{ $t('common.pending') }}</span>
            <span class="material-symbols-outlined model-add" aria-hidden="true">add</span>
          </button>
        </li>
      </ul>

      <p v-if="hiddenCount > 0" class="hint">
        {{ $t('members.more', { n: hiddenCount }) }}
      </p>
    </div>

    <!-- Invite new model -->
    <form v-else-if="mode === 'invite'" class="pane" @submit.prevent="submitInvite">
      <UiAlert v-if="inviteSent" variant="success">{{ $t('members.sent') }}</UiAlert>
      <UiInput
        v-model="inviteEmail"
        :label="$t('common.emailAddress')"
        type="email"
        icon="mail"
        placeholder="model@example.com"
        autocomplete="email"
        required
      />
      <UiInput
        v-model="inviteName"
        :label="$t('common.name')"
        icon="person_add"
        placeholder="Casey Rivera"
        autocomplete="off"
      />
      <UiLanguagePicker v-model="inviteLanguage" />
      <UiButton
        type="submit"
        variant="primary"
        size="md"
        icon="send"
        :loading="inviting"
        :disabled="!inviteEmail"
      >
        {{ $t('members.sendEmail') }}
      </UiButton>
      <p class="hint">{{ $t('members.linkHint') }}</p>
    </form>

    <!-- Skip -->
    <div v-else class="pane">
      <p class="hint">{{ $t('members.skipHint') }}</p>
    </div>
  </div>
</template>

<style scoped>
.add-controls {
  @apply flex flex-col gap-4;
}
.add-controls--compact { @apply gap-3; }

.mode-row {
  @apply flex flex-wrap gap-2;
}

.pane {
  @apply flex flex-col gap-3;
}

.hint {
  @apply text-xs text-on-surface-variant/80 dark:text-slate-400;
}

/* Model list */
.model-list {
  @apply flex flex-col gap-1.5 max-h-72 overflow-y-auto pr-1;
}

.model-btn {
  @apply w-full flex items-center gap-3 px-2.5 py-2 rounded-2xl text-left;
  @apply bg-surface-container-low/60 dark:bg-white/5;
  @apply border border-outline-variant/15 dark:border-white/10;
  @apply hover:bg-surface-container dark:hover:bg-white/10;
  @apply transition-colors;
}

.model-avatar {
  @apply w-9 h-9 rounded-full flex items-center justify-center overflow-hidden flex-shrink-0;
  @apply bg-primary-container/40 dark:bg-primary/30;
  @apply text-on-primary-container dark:text-on-primary text-sm font-bold font-headline;
}
.model-avatar img { @apply w-full h-full object-cover; }

.model-text { @apply flex flex-col min-w-0 flex-1; }

.model-name {
  @apply text-sm font-semibold truncate text-on-surface dark:text-slate-100;
}

.model-email {
  @apply text-xs truncate text-on-surface-variant/80 dark:text-slate-400;
}

.model-add {
  @apply text-on-surface-variant/60 dark:text-slate-500;
  font-size: 18px !important;
}

.model-btn:hover .model-add {
  @apply text-primary dark:text-primary-fixed-dim;
}

.model-btn--pending {
  @apply border-amber-300/40 dark:border-amber-500/30;
}
.model-avatar--pending {
  @apply bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400;
}
.pending-badge {
  @apply text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full flex-shrink-0;
  @apply bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400;
}

/* Transitions */
.add-err-enter-active, .add-err-leave-active { transition: all 0.2s ease; }
.add-err-enter-from, .add-err-leave-to { opacity: 0; transform: translateY(-4px); }
</style>
