<script setup lang="ts">
defineProps<{
  libraryName?: string
}>()

const { sidebarOpen, showPhotographerStars } = useLayoutState()
const { isDark, toggle: toggleDark } = useColorMode()
const { isPhotographer, isAdmin } = useRole()
const route = useRoute()

const { data } = useAuth()
const initials = computed(() => {
  const name = data.value?.name ?? data.value?.email ?? '?'
  return name.split(/\s+/).slice(0, 2).map(p => p[0]?.toUpperCase() ?? '').join('')
})

const { requestUpload } = useUploadTrigger()
const { requestSubmit } = useSubmitTrigger()

// Upload button only relevant when inside a library
const inLibrary = computed(() => route.path.startsWith('/libraries/'))
</script>

<template>
  <header class="app-header">
    <!-- Left: sidebar toggle + brand + nav -->
    <div class="header-left">
      <UiButton
        :icon="sidebarOpen ? 'menu_open' : 'menu'"
        icon-only
        :aria-label="sidebarOpen ? $t('layout.closeSidebar') : $t('layout.openSidebar')"
        @click="sidebarOpen = !sidebarOpen"
      />

      <NuxtLink to="/" class="brand-link" :aria-label="$t('layout.home')">
        <img src="/pixelshare_logo.svg" alt="" class="brand-logo">
        <span class="brand">PixelShare</span>
      </NuxtLink>

      <nav class="header-nav">
        <NuxtLink to="/" class="nav-btn" active-class="nav-btn--active">{{ $t('layout.libraries') }}</NuxtLink>
        <NuxtLink v-if="isAdmin" to="/admin" class="nav-btn" active-class="nav-btn--active">{{ $t('layout.users') }}</NuxtLink>
      </nav>
    </div>

    <!-- Right: controls -->
    <div class="header-right">
      <!-- Photographer stars toggle (both roles) -->
      <UiButton
        :variant="showPhotographerStars ? 'tint' : 'secondary'"
        :icon="showPhotographerStars ? 'visibility' : 'visibility_off'"
        :aria-label="showPhotographerStars ? $t('layout.hidePhotographerStars') : $t('layout.showPhotographerStars')"
        :aria-pressed="showPhotographerStars"
        class="compact"
        @click="showPhotographerStars = !showPhotographerStars"
      >
        <span class="wide-label">{{ isPhotographer ? $t('layout.modelStars') : $t('layout.photographerStars') }}</span>
      </UiButton>

      <!-- Dark mode toggle -->
      <UiButton
        :icon="isDark ? 'light_mode' : 'dark_mode'"
        icon-only
        :aria-label="isDark ? $t('layout.toLight') : $t('layout.toDark')"
        @click="toggleDark"
      />

      <!-- Photographer: Upload button — only when inside a library -->
      <UiButton v-if="isPhotographer && inLibrary" variant="primary" class="compact" icon="upload" :aria-label="$t('layout.uploadPhotos')" @click="requestUpload">
        <span class="wide-label">{{ $t('layout.uploadPhotos') }}</span>
      </UiButton>

      <!-- Model: Submit Selection button — only when inside a library -->
      <UiButton v-else-if="!isPhotographer && inLibrary" variant="primary" class="compact" icon="check_circle" :aria-label="$t('layout.submitSelection')" @click="requestSubmit">
        <span class="wide-label">{{ $t('layout.submitSelection') }}</span>
      </UiButton>

      <!-- Avatar — links to account settings -->
      <NuxtLink to="/account" class="avatar" :aria-label="$t('layout.accountSettings')">
        {{ initials }}
      </NuxtLink>
    </div>
  </header>
</template>

<style scoped>
.app-header {
  @apply fixed top-0 w-full z-50 flex justify-between items-center;
  @apply bg-surface-container-low px-3 h-14;
  border-bottom: var(--line) solid rgb(var(--c-primary));
}

@media (min-width: 640px) {
  .app-header { padding-inline: 1.5rem; height: 4rem; }
}

.header-left { @apply flex items-center gap-3 sm:gap-5; }
.header-right { @apply flex items-center gap-2 sm:gap-3; }

.brand-link { @apply flex items-center gap-2.5; }
.brand-logo { @apply w-11 h-11 object-contain hidden xs:block; }
.brand { @apply text-xl font-bold tracking-wider font-headline hidden lg:inline; }

.header-nav { @apply hidden md:flex items-center gap-1; }

.nav-btn {
  @apply font-headline text-base px-3.5 py-1;
  border: var(--line) solid transparent;
  border-radius: 9px;
  transform: skewX(-4deg);
}
.nav-btn:hover { border-color: rgb(var(--c-primary)); }
.nav-btn--active { @apply bg-primary text-on-primary; }

@media (max-width: 1023px) {
  .header-right .compact { --edge: 6px; --px: 9px; }
}

.wide-label { @apply hidden lg:inline; }

.avatar {
  @apply h-[46px] w-[46px] flex items-center justify-center select-none;
  @apply bg-primary text-on-primary font-bold text-sm font-headline;
  border: var(--line) solid rgb(var(--c-primary));
  border-radius: 11px;
  transform: skewX(-4deg);
}
.avatar:hover { @apply bg-primary-container text-on-surface; }
.avatar:focus-visible,
.nav-btn:focus-visible,
.brand-link:focus-visible {
  outline: var(--line) dashed rgb(var(--c-primary));
  outline-offset: 3px;
}

@media (max-width: 639px) {
  .avatar { width: 40px; height: 40px; }
}
</style>
