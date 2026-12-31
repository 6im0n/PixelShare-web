<script setup lang="ts">
defineProps<{
  libraryName: string
  libraryId: string
  photographerName: string
}>()

const { sidebarOpen } = useLayoutState()
const { isPhotographer } = useRole()
</script>

<template>
  <!-- Mobile backdrop — tap to close -->
  <Transition name="fade-bg">
    <div
      v-if="sidebarOpen"
      class="mobile-backdrop"
      @click="sidebarOpen = false"
    />
  </Transition>

  <!-- Sidebar panel -->
  <aside class="sidebar" :class="sidebarOpen ? 'sidebar--open' : 'sidebar--closed'">
    <!-- Collapse button -->
    <button
      class="collapse-btn"
      :aria-label="$t('layout.collapseSidebar')"
      @click="sidebarOpen = false"
    >
      <span class="material-symbols-outlined" style="font-size:16px">chevron_left</span>
    </button>

    <!-- Library identity -->
    <div class="sidebar-body">
      <div class="library-identity">
        <div class="library-icon">
          <span class="material-symbols-outlined filled-icon">photo_library</span>
        </div>
        <div class="library-info">
          <h2 class="library-name">{{ libraryName }}</h2>
          <p class="library-by">
            <template v-if="isPhotographer">
              <span class="font-semibold text-primary">{{ $t('layout.yourLibrary') }}</span>
            </template>
            <template v-else>
              {{ $t('layout.by') }} <span class="font-semibold">{{ photographerName }}</span>
            </template>
          </p>
        </div>
      </div>

      <!-- ── Model navigation ── -->
      <nav v-if="!isPhotographer" class="sidebar-nav">
        <NuxtLink :to="`/libraries/${libraryId}`" class="nav-item" active-class="nav-item--active">
          <span class="material-symbols-outlined filled-icon">star</span>
          {{ $t('layout.mySelection') }}
        </NuxtLink>
        <NuxtLink to="/" class="nav-item nav-item--plain">
          <span class="material-symbols-outlined">photo_library</span>
          {{ $t('layout.allLibraries') }}
        </NuxtLink>
      </nav>

      <!-- ── Photographer navigation ── -->
      <nav v-if="isPhotographer" class="sidebar-nav">
        <NuxtLink :to="`/libraries/${libraryId}`" class="nav-item" active-class="nav-item--active">
          <span class="material-symbols-outlined filled-icon">photo_library</span>
          {{ $t('layout.allPhotos') }}
        </NuxtLink>
        <NuxtLink to="/" class="nav-item nav-item--plain">
          <span class="material-symbols-outlined">apps</span>
          {{ $t('layout.allLibraries') }}
        </NuxtLink>
      </nav>
    </div>

    <!-- ── Photographer: New collection button at the bottom ── -->
    <div v-if="isPhotographer" class="sidebar-footer">
      <UiButton variant="primary" icon="add_circle" full @click="navigateTo('/collections/new')">
        {{ $t('layout.newCollection') }}
      </UiButton>
    </div>
  </aside>
</template>

<style scoped>
/* Mobile backdrop */
.mobile-backdrop {
  @apply fixed inset-0 z-30 bg-black/40 md:hidden;
}

/* Sidebar */
.sidebar {
  @apply fixed left-0 top-0 h-full w-64 z-40 bg-surface-container-low flex flex-col;
  @apply transition-transform duration-300 ease-in-out -translate-x-full;
  border-right: var(--line) solid rgb(var(--c-primary));
}

.sidebar--open {
  @apply translate-x-0;
}

/* The collapse button overhangs the panel, so hide it with the panel */
.sidebar--closed { visibility: hidden; transition: transform 0.3s ease-in-out, visibility 0s 0.3s; }

/* Collapse button */
.collapse-btn {
  @apply absolute -right-3.5 top-16 sm:top-20 w-7 h-7 z-10;
  @apply bg-surface-container-low rounded-full flex items-center justify-center;
  @apply border border-primary hover:bg-surface-container;
}

/* Body */
.sidebar-body {
  @apply mt-14 sm:mt-20 flex-1 overflow-y-auto p-6;
  -ms-overflow-style: none;
  scrollbar-width: none;
}

.sidebar-body::-webkit-scrollbar { display: none; }

.library-identity {
  @apply flex items-center gap-3 mb-6;
}

.library-icon {
  @apply w-10 h-10 bg-primary rounded-xl flex items-center justify-center;
  @apply text-on-primary flex-shrink-0;
}

.library-info {
  @apply min-w-0;
}

.library-name {
  @apply text-base font-black text-on-surface;
  @apply font-headline leading-normal truncate;
}

.library-by {
  @apply text-[11px] text-on-surface-variant truncate;
}

/* Navigation */
.sidebar-nav {
  @apply space-y-1 mb-6;
}

.nav-item {
  @apply flex items-center gap-3 px-4 py-3;
  @apply font-headline font-medium text-sm rounded-xl;
  @apply transition-transform;
}

.nav-item--active {
  @apply bg-primary text-on-primary;
}

.nav-item--plain {
  @apply text-on-surface-variant;
  @apply hover:translate-x-1;
}

/* Footer */
.sidebar-footer {
  @apply p-4;
  border-top: var(--line) solid rgb(var(--c-primary));
}

/* Transitions */
.fade-bg-enter-active, .fade-bg-leave-active { transition: opacity 0.25s ease; }
.fade-bg-enter-from, .fade-bg-leave-to { opacity: 0; }
</style>
