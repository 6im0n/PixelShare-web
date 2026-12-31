<script setup lang="ts">
const { isDark, toggle: toggleDark } = useColorMode()
const year = new Date().getFullYear()
</script>

<template>
  <div class="auth-root">
    <!-- Flat page colour -->
    <div class="auth-bg" />

    <UiLocaleSwitch class="locale-switch" />

    <!-- Dark mode toggle -->
    <button class="dark-toggle" :aria-label="isDark ? $t('layout.lightMode') : $t('layout.darkMode')" @click="toggleDark">
      <span class="material-symbols-outlined" style="font-size:18px">
        {{ isDark ? 'light_mode' : 'dark_mode' }}
      </span>
    </button>

    <!-- Centered content -->
    <div class="auth-center">
      <!-- Brand -->
      <div class="brand-block">
        <img src="/pixelshare_logo.svg" alt="" class="brand-icon-img">
        <span class="brand-name">PixelShare</span>
      </div>

      <!-- Page content (login or register card) -->
      <slot />

      <!-- Footer -->
      <p class="auth-footer">
        © {{ year }} PixelShare · <a href="#" class="footer-link">{{ $t('layout.privacy') }}</a> · <a href="#" class="footer-link">{{ $t('layout.terms') }}</a>
      </p>
    </div>
  </div>
</template>

<style scoped>
.locale-switch {
  @apply absolute top-5 right-16 z-10;
}

.auth-root {
  @apply relative min-h-screen flex flex-col font-body;
  @apply text-on-surface;
  @apply transition-colors duration-300;
}

/* Page background */
.auth-bg {
  @apply fixed inset-0 -z-10 bg-surface;
}


/* Dark mode toggle */
.dark-toggle {
  @apply absolute top-5 right-5 z-10;
  @apply p-2 rounded-full transition-colors duration-200;
  @apply text-on-surface-variant/60;
  @apply hover:bg-primary/10;
}

/* Center column */
.auth-center {
  @apply flex flex-col items-center justify-center flex-1 px-4 py-12;
  @apply gap-6;
}

/* Brand above card */
.brand-block {
  @apply flex items-center gap-2.5;
}

.brand-icon-img {
  @apply w-16 h-16 object-contain;
}

.brand-name {
  @apply text-xl font-bold tracking-widest font-headline text-on-surface;
}

/* Footer */
.auth-footer {
  @apply text-[11px] text-on-surface-variant/60 text-center;
}

.footer-link {
  @apply hover:text-on-surface-variant/70 transition-colors;
}
</style>
