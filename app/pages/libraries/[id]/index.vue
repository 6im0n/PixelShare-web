<script setup lang="ts">
import AddMemberControls, { type PickedMember, type InvitedMember } from '~/components/collection/AddMemberControls.vue'
import type { ApiLibrary } from '~/composables/useLibraries'
import BulkUpload from "~/components/photo/BulkUpload.vue";

definePageMeta({ layout: 'library' })

const { t } = useI18n()
const apiError = useApiError()
const formatDate = useFormatDate()

const route = useRoute()
const libraryId = route.params.id as string

const { photos, starredPhotos, totalCount, pendingCount, setStars, getPhotoHistory, submitSelection, clearMyStars, deletePhoto, fetchPhotos, loading: photosLoading, error: photosError } = useLibraryPhotos(libraryId)
const { markViewed, isViewed } = useViewedPhotos()
const { filterStars, filterNewOnly, filterUnstarred, filterName, sortBy, sortDir, hasActiveFilters, clearAll: clearFilters } = useLibraryFilters()

// ── Filtered photos ───────────────────────────────────────────────────────
const filteredPhotos = computed(() => {
  const q = filterName.value.trim().toLowerCase()
  const filtered = photos.value.filter(photo => {
    if (filterNewOnly.value   && !(photo.isNew && !isViewed(photo.id))) return false
    if (filterUnstarred.value && photo.myStars > 0)                      return false
    if (filterStars.value !== null && photo.myStars !== filterStars.value) return false
    return !(q && !photo.filename.toLowerCase().includes(q));

  })

  const dir = sortDir.value === 'asc' ? 1 : -1
  const key = sortBy.value
  return [...filtered].sort((a, b) => {
    if (key === 'filename') {
      return a.filename.localeCompare(b.filename) * dir
    }
    const av = a[key] ?? 0
    const bv = b[key] ?? 0
    return (av - bv) * dir
  })
})

const clearingStars = ref(false)
async function handleClearMyStars() {
  if (!confirm(t('photos.confirmClear'))) return
  clearingStars.value = true
  try {
    await clearMyStars()
  } finally {
    clearingStars.value = false
  }
}

// ── Lightbox ──────────────────────────────────────────────────────────────
const lightboxPhotoId = ref<string | null>(null)
const lightboxPhoto   = computed(() => photos.value.find(p => p.id === lightboxPhotoId.value) ?? null)
const lightboxHistory = computed(() => lightboxPhotoId.value ? getPhotoHistory(lightboxPhotoId.value) : [])

function openLightbox(photoId: string) {
  lightboxPhotoId.value = photoId
  markViewed(photoId) // seeing in fullscreen counts as viewed
}
function closeLightbox() { lightboxPhotoId.value = null }

function navigateLightbox(dir: 1 | -1) {
  const list = filteredPhotos.value
  if (!list.length || !lightboxPhotoId.value) return
  const idx = list.findIndex(p => p.id === lightboxPhotoId.value)
  if (idx === -1) return
  const nextIdx = (idx + dir + list.length) % list.length
  const nextId = list[nextIdx]!.id
  lightboxPhotoId.value = nextId
  markViewed(nextId)
}

async function handleSetStars(id: string, stars: number) {
  markViewed(id) // starring also counts as viewed
  const error = await setStars(id, stars)
  selectionFeedback.value = error ? { kind: 'error', text: error } : null
}

const selectionFeedback = ref<{ kind: 'success' | 'error', text: string } | null>(null)
const selectionSent = ref(false)
const submittingSelection = ref(false)
let sentTimer: ReturnType<typeof setTimeout> | undefined
onBeforeUnmount(() => clearTimeout(sentTimer))

async function handleSubmitSelection() {
  if (submittingSelection.value) return
  selectionFeedback.value = null
  selectionSent.value = false
  clearTimeout(sentTimer)
  if (starredPhotos.value.length === 0) {
    selectionFeedback.value = { kind: 'error', text: t('photos.nothingSelected') }
    return
  }
  submittingSelection.value = true
  try {
    await submitSelection()
    selectionSent.value = true
    sentTimer = setTimeout(() => { selectionSent.value = false }, 6000)
  } catch (e: any) {
    selectionFeedback.value = { kind: 'error', text: apiError(e, 'photos.submitFailed') }
  } finally {
    submittingSelection.value = false
  }
}

const { trigger: submitTrigger } = useSubmitTrigger()
watch(submitTrigger, handleSubmitSelection)

const deleteError = ref<string | null>(null)
async function handleDeletePhoto(id: string) {
  try {
    await deletePhoto(id)
    if (lightboxPhotoId.value === id) lightboxPhotoId.value = null
  } catch (err: any) {
    deleteError.value = apiError(err, 'common.deleteFailed')
  }
}

// ── Upload ────────────────────────────────────────────────────────────────
const { trigger: uploadTrigger } = useUploadTrigger()
const { signOut } = useAuth()
const bulkUploadRef = ref<{ pickFiles: () => void; addFiles: (files: File[]) => void } | null>(null)
const dupePickerRef = ref<HTMLInputElement | null>(null)
const showUploadPanel = ref(false)

const duplicateQueue = ref<File[]>([])
const pendingFiles   = ref<File[]>([])
const showDuplicateModal = ref(false)

watch(uploadTrigger, () => {
  showUploadPanel.value = true
  dupePickerRef.value?.click()
})

function handlePicked(e: Event) {
  const input = e.target as HTMLInputElement
  const files = Array.from(input.files ?? [])
  if (dupePickerRef.value) dupePickerRef.value.value = ''
  if (!files.length) return
  routeFiles(files)
}

function routeFiles(files: File[]) {
  const existingNames = new Set(photos.value.map(p => p.filename))
  const dupes = files.filter(f => existingNames.has(f.name))
  const fresh = files.filter(f => !existingNames.has(f.name))
  if (dupes.length > 0) {
    duplicateQueue.value = dupes
    pendingFiles.value   = fresh
    showDuplicateModal.value = true
    return
  }
  bulkUploadRef.value?.addFiles(files)
}

function confirmDuplicates(replaceAll: boolean) {
  showDuplicateModal.value = false
  const toUpload = replaceAll
    ? [...pendingFiles.value, ...duplicateQueue.value]
    : pendingFiles.value
  duplicateQueue.value = []
  pendingFiles.value   = []
  if (toUpload.length) bulkUploadRef.value?.addFiles(toUpload)
}

async function onUploadComplete(_ids: string[]) {
  await fetchPhotos()
}

function onUploadUnauthorized() {
  signOut({ callbackUrl: '/login' })
}

// ── Library meta ──────────────────────────────────────────────────────────
const { get: getLibrary, update: updateLibrary, listClients, revokeClient } = useLibraries()

type DisplayedMember =
  | { kind: 'registered'; id: string; email: string; name: string }
  | { kind: 'pending'; invitationId: string; email: string; name: string }

const members = ref<DisplayedMember[]>([])
const { revoke: revokeInvitation } = useInvitations()

async function loadMembers() {
  try {
    const res = await listClients(libraryId)
    members.value = [
      ...res.members.map(m => ({ kind: 'registered' as const, id: m.id, email: m.email, name: m.name })),
      ...res.pending.map(p => ({ kind: 'pending' as const, invitationId: p.invitationId, email: p.email, name: p.name })),
    ]
  } catch {
    members.value = []
  }
}

const memberUserIds = computed(() =>
  members.value.filter((m): m is Extract<DisplayedMember, { kind: 'registered' }> => m.kind === 'registered').map(m => m.id),
)
const memberInvitationIds = computed(() =>
  members.value.filter((m): m is Extract<DisplayedMember, { kind: 'pending' }> => m.kind === 'pending').map(m => m.invitationId),
)

async function handleRevokePending(invitationId: string, name: string) {
  if (!confirm(t('members.confirmRevoke', { name }))) return
  try {
    await revokeInvitation(invitationId)
    members.value = members.value.filter(m => m.kind === 'registered' || m.invitationId !== invitationId)
    addMemberFeedback.value = { kind: 'success', text: t('members.revoked', { name }) }
  } catch (err: unknown) {
    addMemberFeedback.value = { kind: 'error', text: apiError(err, 'members.revokeFailed') }
  }
}

async function handleRemoveMember(id: string, name: string) {
  if (!confirm(t('members.confirmRemove', { name }))) return
  try {
    const res = await revokeClient(libraryId, id)
    members.value = members.value.filter(m => m.kind === 'pending' || m.id !== id)
    await fetchPhotos()
    const cleared = res?.clearedStars ?? 0
    addMemberFeedback.value = {
      kind: 'success',
      text: cleared > 0
        ? t('members.removedStars', { name, n: cleared }, cleared)
        : t('members.removed', { name }),
    }
  } catch (err: unknown) {
    addMemberFeedback.value = { kind: 'error', text: apiError(err, 'members.removeFailed') }
  }
}
const selectionLimit = ref<number | null>(null)
const loadedLibrary = ref<ApiLibrary | null>(null)
const libraryFailed = ref(false)
const library = computed(() => {
  if (libraryFailed.value) return { name: t('common.library'), description: t('photos.notFound') }
  const lib = loadedLibrary.value
  if (!lib) return { name: t('common.loading'), description: '' }
  return {
    name: lib.name,
    description: lib.shootDate
      ? t('photos.session', { date: formatDate(lib.shootDate) })
      : t('photos.rate'),
  }
})
if (import.meta.client) {
  loadMembers()
  getLibrary(libraryId)
    .then((lib) => {
      selectionLimit.value = lib.selectionLimit
      loadedLibrary.value = lib
    })
    .catch(() => {
      libraryFailed.value = true
    })
}

// ── Selection limit ───────────────────────────────────────────────────────
const showLimitModal = ref(false)
const limitInput = ref('')
const limitError = ref('')
const savingLimit = ref(false)

function openLimitModal() {
  limitInput.value = selectionLimit.value?.toString() ?? ''
  limitError.value = ''
  showLimitModal.value = true
}

async function saveLimit() {
  const limit = parseSelectionLimit(limitInput.value)
  if (limit === undefined) {
    limitError.value = t('limit.invalid')
    return
  }
  savingLimit.value = true
  try {
    const lib = await updateLibrary(libraryId, { selectionLimit: limit })
    selectionLimit.value = lib.selectionLimit
    showLimitModal.value = false
  } catch (e: any) {
    limitError.value = apiError(e, 'limit.saveFailed')
  } finally {
    savingLimit.value = false
  }
}

// ── Add-a-model modal (photographer only) ─────────────────────────────────
const { isPhotographer } = useRole()
const { addMember } = useCollections()
const showAddMember = ref(false)
const addMemberFeedback = ref<{ kind: 'success' | 'error', text: string } | null>(null)

async function handlePickMember(payload: PickedMember) {
  try {
    await addMember(libraryId, {
      userId: payload.userId,
      invitationId: payload.invitationId,
      name: payload.name,
      readyToShare: false,
    })
    addMemberFeedback.value = { kind: 'success', text: t(payload.invitationId ? 'members.relinked' : 'members.added', { name: payload.name }) }
    showAddMember.value = false
    await loadMembers()
  } catch (err: any) {
    addMemberFeedback.value = { kind: 'error', text: apiError(err, 'members.addFailed') }
  }
}

async function handleInviteMember(payload: InvitedMember) {
  // AddMemberControls already created the invitation server-side because libraryId is passed.
  addMemberFeedback.value = {
    kind: 'success',
    text: payload.alreadyRegistered
      ? t('members.alreadyRegistered', { email: payload.email })
      : t('members.emailSent', { email: payload.email }),
  }
  showAddMember.value = false
  await loadMembers()
}
</script>

<template>
  <!-- Hidden picker for duplicate-detected file flow -->
  <input
    ref="dupePickerRef"
    type="file"
    accept="image/*"
    multiple
    style="display:none"
    @change="handlePicked"
  />

  <!-- Duplicate confirmation modal -->
  <Transition name="lightbox">
    <div
      v-if="showDuplicateModal"
      class="modal-backdrop"
      role="dialog"
      aria-modal="true"
    >
      <div class="modal-card">
        <header class="modal-head">
          <div>
            <h2 class="modal-title">{{ $t('photos.dupTitle') }}</h2>
            <p class="modal-sub">
              {{ $t('photos.dupSub', duplicateQueue.length) }}
            </p>
          </div>
        </header>
        <ul class="dupe-list">
          <li v-for="f in duplicateQueue" :key="f.name" class="dupe-item">
            <span class="material-symbols-outlined dupe-icon" aria-hidden="true">image</span>
            <span class="dupe-name">{{ f.name }}</span>
          </li>
        </ul>
        <div class="confirm-actions">
          <UiButton variant="ghost" size="md" @click="confirmDuplicates(false)">
            {{ $t('photos.dupSkip') }}
          </UiButton>
          <UiButton variant="primary" size="md" icon="upload" @click="confirmDuplicates(true)">
            {{ $t('photos.dupReplace') }}
          </UiButton>
        </div>
      </div>
    </div>
  </Transition>

  <!-- Bulk upload panel -->
  <section v-if="showUploadPanel" class="upload-panel">
    <header class="upload-panel-head">
      <div>
        <h2 class="upload-panel-title">{{ $t('photos.uploadTitle') }}</h2>
        <p class="upload-panel-sub">{{ $t('photos.uploadSub') }}</p>
      </div>
      <UiButton
        variant="ghost"
        size="sm"
        icon="close"
        icon-only
        :aria-label="$t('photos.closeUpload')"
        @click="showUploadPanel = false"
      />
    </header>
    <BulkUpload
      ref="bulkUploadRef"
      :library-id="libraryId"
      @complete="onUploadComplete"
      @unauthorized="onUploadUnauthorized"
    />
  </section>

  <!-- Page header -->
  <header class="page-header">
    <div>
      <h1 class="page-title">{{ library.name }}</h1>
      <p class="page-desc">{{ library.description }}</p>
      <p v-if="!isPhotographer && selectionLimit" class="page-desc">
        {{ $t('limit.upTo', selectionLimit) }}
      </p>
    </div>

    <div class="stats-wrap">
      <UiButton
        v-if="starredPhotos.length > 0"
        variant="ghost"
        size="sm"
        icon="clear_all"
        class="add-model-btn"
        :loading="clearingStars"
        @click="handleClearMyStars"
      >
        {{ $t('photos.clearMine') }}
      </UiButton>

      <UiButton
        v-if="isPhotographer"
        variant="ghost"
        size="sm"
        icon="filter_9_plus"
        class="add-model-btn"
        @click="openLimitModal"
      >
        {{ selectionLimit ? $t('limit.current', { n: selectionLimit }) : $t('limit.set') }}
      </UiButton>

      <UiButton
        v-if="isPhotographer"
        variant="secondary"
        size="sm"
        icon="person_add"
        class="add-model-btn"
        @click="showAddMember = true"
      >
        {{ $t('collection.addModel') }}
      </UiButton>

      <div v-if="isPhotographer" class="members-field" :aria-label="$t('members.inCollection')">
        <span class="members-label">
          <span class="material-symbols-outlined" style="font-size:14px">groups</span>
          {{ $t('common.models') }}
        </span>
        <ul v-if="members.length > 0" class="members-list">
          <li
            v-for="m in members"
            :key="m.kind === 'registered' ? m.id : m.invitationId"
            class="member-chip"
            :class="m.kind === 'pending' ? 'member-chip--pending' : 'member-chip--registered'"
            :title="m.kind === 'pending' ? $t('members.pendingTitle', { email: m.email }) : m.email"
          >
            <span
              v-if="m.kind === 'pending'"
              class="material-symbols-outlined member-dot"
              aria-hidden="true"
              style="font-size:12px"
            >hourglass_empty</span>
            <span class="member-name">{{ m.name || m.email }}</span>
            <button
              v-if="m.kind === 'registered'"
              type="button"
              class="member-remove"
              :aria-label="$t('members.removeNamed', { name: m.name || m.email })"
              @click="handleRemoveMember(m.id, m.name || m.email)"
            >
              <span class="material-symbols-outlined" style="font-size:13px">close</span>
            </button>
            <button
              v-else
              type="button"
              class="member-remove"
              :aria-label="$t('members.revokeNamed', { name: m.name || m.email })"
              @click="handleRevokePending(m.invitationId, m.name || m.email)"
            >
              <span class="material-symbols-outlined" style="font-size:13px">close</span>
            </button>
          </li>
        </ul>
        <span v-else class="members-empty">{{ $t('common.none') }}</span>
      </div>

      <LibraryStats
        :total="totalCount"
        :starred="starredPhotos.length"
        :pending="pendingCount"
      />
    </div>
  </header>

  <!-- Add-a-model toast -->
  <Transition name="lightbox">
    <div v-if="addMemberFeedback" class="member-toast">
      <UiAlert :variant="addMemberFeedback.kind">{{ addMemberFeedback.text }}</UiAlert>
      <button class="toast-close" :aria-label="$t('common.dismiss')" @click="addMemberFeedback = null">
        <span class="material-symbols-outlined" style="font-size:16px">close</span>
      </button>
    </div>
  </Transition>

  <!-- Rating / submit feedback: fixed so it stays visible while scrolling or in the lightbox -->
  <Transition name="lightbox">
    <div v-if="selectionFeedback" class="selection-toast" role="alert">
      <UiAlert :variant="selectionFeedback.kind">{{ selectionFeedback.text }}</UiAlert>
      <button class="toast-close" :aria-label="$t('common.dismiss')" @click="selectionFeedback = null">
        <span class="material-symbols-outlined" style="font-size:16px">close</span>
      </button>
    </div>
  </Transition>

  <Transition name="lightbox">
    <div v-if="selectionSent" class="selection-toast selection-toast--sent" role="status">
      <UiMascot mood="starstruck" :size="72" />
      <p>{{ $t('photos.submitSent') }}</p>
      <button class="toast-close" :aria-label="$t('common.dismiss')" @click="selectionSent = false">
        <span class="material-symbols-outlined" style="font-size:16px">close</span>
      </button>
    </div>
  </Transition>

  <!-- Selection limit modal -->
  <Transition name="lightbox">
    <div
      v-if="showLimitModal"
      class="modal-backdrop"
      role="dialog"
      aria-modal="true"
      @click.self="showLimitModal = false"
    >
      <form class="modal-card" @submit.prevent="saveLimit">
        <div>
          <h2 class="modal-title">{{ $t('limit.title') }}</h2>
          <p class="modal-sub">{{ $t('limit.modalSub') }}</p>
        </div>
        <UiInput
          id="selection-limit"
          v-model="limitInput"
          :label="$t('limit.count')"
          type="number"
          :placeholder="$t('limit.none')"
          min="1"
          max="5000"
          :error="limitError"
        />
        <div class="confirm-actions">
          <UiButton variant="ghost" size="md" type="button" @click="showLimitModal = false">{{ $t('common.cancel') }}</UiButton>
          <UiButton variant="primary" size="md" type="submit" :loading="savingLimit">{{ $t('common.save') }}</UiButton>
        </div>
      </form>
    </div>
  </Transition>

  <!-- Add-a-model modal -->
  <Transition name="lightbox">
    <div
      v-if="showAddMember"
      class="modal-backdrop"
      role="dialog"
      aria-modal="true"
      @click.self="showAddMember = false"
    >
      <div class="modal-card">
        <header class="modal-head">
          <div>
            <h2 class="modal-title">{{ $t('collection.addModel') }}</h2>
            <p class="modal-sub">{{ $t('members.modalSub') }}</p>
          </div>
          <UiButton
            variant="ghost"
            size="sm"
            icon="close"
            icon-only
            :aria-label="$t('common.close')"
            @click="showAddMember = false"
          />
        </header>

        <AddMemberControls
          compact
          :library-id="libraryId"
          :exclude-user-ids="memberUserIds"
          :exclude-invitation-ids="memberInvitationIds"
          @pick="handlePickMember"
          @invite="handleInviteMember"
          @skip="showAddMember = false"
        />
      </div>
    </div>
  </Transition>

  <!-- Filters -->
  <LibraryFilters
    :total-count="totalCount"
    :filtered-count="filteredPhotos.length"
  />

  <!-- Masonry grid / empty state -->
  <PhotoMasonryGrid
    v-if="filteredPhotos.length > 0"
    :photos="filteredPhotos"
    @set-stars="handleSetStars"
    @open="openLightbox"
    @delete="handleDeletePhoto"
  />
  <div v-else-if="photosLoading" class="empty-state">
    <UiMascot mood="curious" />
    <p class="empty-title">{{ $t('common.loading') }}</p>
  </div>
  <div v-else-if="photosError" class="empty-state" role="alert">
    <UiMascot mood="oops" />
    <p class="empty-title">{{ photosError }}</p>
    <button class="empty-clear" @click="fetchPhotos">{{ $t('common.retry') }}</button>
  </div>
  <div v-else-if="!photos.length" class="empty-state">
    <UiMascot mood="sleepy" />
    <p class="empty-title">{{ $t('photos.empty') }}</p>
  </div>
  <div v-else class="empty-state">
    <UiMascot mood="curious" />
    <p class="empty-title">{{ $t('photos.noMatch') }}</p>
    <button class="empty-clear" @click="clearFilters">{{ $t('photos.clearFilters') }}</button>
  </div>

  <!-- Floating selection bar -->
  <LibraryFloatingSelectionBar
    :starred-photos="starredPhotos"
    :limit="isPhotographer ? null : selectionLimit"
    @submit="handleSubmitSelection"
  />

  <!-- Lightbox -->
  <Transition name="lightbox">
    <PhotoLightbox
      v-if="lightboxPhoto"
      :photo="lightboxPhoto"
      :history="lightboxHistory"
      @close="closeLightbox"
      @set-stars="handleSetStars"
      @next="navigateLightbox(1)"
      @prev="navigateLightbox(-1)"
    />
  </Transition>
</template>

<style scoped>
.page-header {
  @apply mb-6 sm:mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4 sm:gap-6;
}

.stats-wrap {
  @apply flex flex-wrap items-center justify-center sm:justify-end gap-3 min-w-0;
}

.page-title {
  @apply text-2xl sm:text-4xl font-extrabold font-headline tracking-tight mb-1.5 sm:mb-2;
  @apply text-on-surface;
}

.page-desc {
  @apply text-sm sm:text-base font-body;
  @apply text-on-surface-variant;
}

/* Empty state */
.empty-state {
  @apply flex flex-col items-center gap-3 py-24 text-center;
}

.empty-title {
  @apply text-sm font-semibold text-on-surface-variant;
}

.empty-clear {
  @apply px-4 py-2 rounded-full text-sm font-semibold;
  @apply text-primary border border-primary;
  @apply hover:bg-primary/5 transition-colors;
}

/* Lightbox transition */
.lightbox-enter-active,
.lightbox-leave-active {
  transition: opacity 0.2s ease;
}
.lightbox-enter-from,
.lightbox-leave-to {
  opacity: 0;
}

/* Add-a-model action */
.add-model-btn { @apply flex-shrink-0; }

/* Members field next to add-model button */
.members-field {
  @apply flex items-center gap-2 flex-wrap min-w-0;
  @apply px-3 py-1.5 rounded-xl;
  @apply bg-surface-container-low;
  @apply border border-primary;
  max-width: 100%;
}
@media (min-width: 640px) {
  .members-field { max-width: 320px; }
}

.members-label {
  @apply flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider;
  @apply text-on-surface-variant;
}

.members-list {
  @apply flex items-center gap-1.5 flex-wrap;
}

.member-chip {
  @apply flex items-center gap-1 pl-2.5 pr-1 py-0.5 rounded-full;
  @apply text-xs font-medium;
}

.member-chip--registered {
  @apply bg-primary-container text-primary;
}

.member-chip--pending {
  @apply bg-primary-container text-on-surface;
}

.member-name {
  @apply max-w-[120px] truncate;
}

.member-dot {
  @apply opacity-80;
}

.member-remove {
  @apply p-0.5 rounded-full transition-colors;
  @apply hover:bg-red-500/15 hover:text-red-500;
}

.member-chip--registered .member-remove {
  @apply text-primary/70;
}
.member-chip--pending .member-remove {
  @apply text-on-surface;
}

.members-empty {
  @apply text-xs italic text-on-surface-variant/60;
}

/* Toast */
.member-toast {
  @apply flex items-start gap-2 mb-4 max-w-xl;
}
.selection-toast {
  @apply fixed top-20 left-1/2 -translate-x-1/2 z-[110] flex items-start gap-2;
  @apply p-2 rounded-2xl border border-primary bg-surface-container-low;
  @apply max-w-[calc(100vw-2rem)];
}
.selection-toast--sent { @apply items-center gap-3 pr-3 text-base; }
.toast-close {
  @apply p-1 rounded-full text-on-surface-variant/70 hover:bg-primary/10;
  @apply transition-colors;
}

/* Add-a-model modal */
.modal-backdrop {
  @apply fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-6;
  background: rgb(5 43 32 / 0.55);
}

.modal-card {
  @apply w-full sm:max-w-lg flex flex-col gap-5 p-5 sm:p-6 bg-surface-container-low;
  border: var(--line) solid rgb(var(--c-primary));
  border-left-width: 14px;
  border-radius: 12px;
}

.modal-head {
  @apply flex items-start justify-between gap-3;
}

.modal-title {
  @apply text-lg sm:text-xl font-headline font-bold;
  @apply text-on-surface;
}

.modal-sub {
  @apply text-xs sm:text-sm mt-0.5;
  @apply text-on-surface-variant/85;
}

.dupe-list {
  @apply flex flex-col gap-1.5 max-h-48 overflow-y-auto;
}

.dupe-item {
  @apply flex items-center gap-2.5 px-3 py-2 rounded-xl;
  @apply bg-primary-container;
  @apply border border-primary;
}

.dupe-icon {
  @apply text-on-surface flex-shrink-0;
  font-size: 16px !important;
}

.dupe-name {
  @apply text-xs font-mono truncate text-on-surface;
}

.confirm-actions {
  @apply flex justify-end gap-2 pt-1;
}

/* Upload panel */
.upload-panel {
  @apply mb-6 p-4 sm:p-5 rounded-2xl;
  @apply bg-surface-container-low;
  @apply border border-primary;
  @apply flex flex-col gap-4;
}
.upload-panel-head {
  @apply flex items-start justify-between gap-3;
}
.upload-panel-title {
  @apply text-base sm:text-lg font-headline font-bold;
  @apply text-on-surface;
}
.upload-panel-sub {
  @apply text-xs text-on-surface-variant mt-0.5;
}
</style>
