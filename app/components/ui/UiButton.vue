<script setup lang="ts">
/**
 * UiButton — universal button component.
 *
 * Variants:
 *   primary   — solid ink CTA (submit, main actions)
 *   secondary — cream face (secondary actions)
 *   tint      — mint face (toggles, row actions)
 *   ghost     — transparent with hover bg (icon buttons, nav)
 *   danger    — red label, fills red on hover (destructive actions)
 *   google    — cream face (OAuth button)
 *   chip      — filter pill / toggle chip
 *
 * Use `icon-only` when the button has no visible text (adjusts padding).
 * Use `color="emerald"` (or amber / red) to tint chip/ghost variants.
 */
withDefaults(defineProps<{
  variant?:  'primary' | 'secondary' | 'tint' | 'ghost' | 'danger' | 'google' | 'chip'
  color?:    'blue' | 'emerald' | 'amber' | 'red'
  size?:     'sm' | 'md' | 'lg'
  icon?:     string    // Material Symbol name — rendered on the left
  iconOnly?: boolean   // removes horizontal text padding (square button)
  loading?:  boolean
  active?:   boolean   // toggled appearance for ghost / chip
  full?:     boolean   // w-full
  type?:     'button' | 'submit' | 'reset'
}>(), {
  variant:  'secondary',
  color:    'blue',
  size:     'md',
  type:     'button',
})
</script>

<template>
  <button
    :type="type"
    :disabled="loading || $attrs.disabled as boolean"
    :class="[
      'btn',
      `btn--${variant}`,
      `btn--${size}`,
      active   && 'btn--active',
      iconOnly && 'btn--icon-only',
      full     && 'w-full',
      color !== 'blue' && variant === 'chip'  && `btn--chip-${color}`,
      color !== 'blue' && variant === 'ghost' && `btn--ghost-${color}`,
    ]"
    v-bind="$attrs"
  >
    <span class="btn-face">
      <!-- Spinner -->
      <span v-if="loading" class="btn-spinner" aria-hidden="true" />

      <!-- Leading Material Symbol icon -->
      <span
        v-if="icon && !loading"
        class="material-symbols-outlined btn-icon"
        aria-hidden="true"
      >{{ icon }}</span>

      <!-- Slot for custom leading icon (Google SVG, etc.) -->
      <span v-if="$slots.icon && !loading" class="btn-icon" aria-hidden="true">
        <slot name="icon" />
      </span>

      <!-- Button text / content -->
      <slot />
    </span>
  </button>
</template>

<style scoped>
/* The button is the speckled side; .btn-face is the front. Pressing slides the
   face back over the side: padding and translate change together so the
   surrounding layout never moves. */
.btn {
  --edge: 9px;
  --face: rgb(var(--c-surface-low));
  --ink: rgb(var(--c-on-surface));
  --side: var(--tex-side), rgb(var(--c-primary));
  @apply inline-flex font-headline font-bold uppercase tracking-wide leading-tight whitespace-nowrap;
  @apply select-none cursor-pointer;
  padding-left: var(--edge);
  color: var(--ink);
  background: var(--side);
  border: var(--line) solid rgb(var(--c-primary));
  border-radius: 11px;
  transform: skewX(-4deg);
}
.btn-face {
  @apply flex-1 inline-flex items-center justify-center gap-2;
  background: var(--face);
  border-radius: 7px;
  transition: margin 0.09s, background-color 0.15s;
}
.btn:not(:disabled):active .btn-face,
.btn--active .btn-face {
  margin-left: calc(var(--edge) * -1);
  padding-right: calc(var(--px) + var(--edge)) !important;
}
.btn:not(:disabled):hover { --face: rgb(var(--c-main)); }
.btn:focus-visible {
  outline: var(--line) dashed rgb(var(--c-primary));
  outline-offset: 3px;
}
.btn:disabled {
  @apply cursor-not-allowed;
  --face: transparent;
  --ink: rgb(var(--c-on-surface) / 0.65);
  background: none;
  border-style: dashed;
}

/* ── Sizes ─────────────────────────────────────────────────── */
.btn--sm { --edge: 6px; --px: 10px; @apply text-xs; }
.btn--md { --px: 18px; @apply text-sm; }
.btn--lg { --px: 22px; @apply text-base; }
.btn-face { padding: 0 var(--px); }
.btn--sm .btn-face { min-height: 30px; }
.btn--md .btn-face { min-height: 40px; }
.btn--lg .btn-face { min-height: 48px; }
.btn--sm .btn-icon { font-size: 17px !important; }
.btn--md .btn-icon,
.btn--lg .btn-icon { font-size: 20px !important; }

.btn--icon-only { --px: 6px; }
.btn--md.btn--icon-only { --edge: 6px; --px: 9px; }

/* ── Primary ───────────────────────────────────────────────── */
.btn--primary:not(:disabled) {
  --side: var(--tex-grain), rgb(var(--c-surface-low));
  --face: rgb(var(--c-primary));
  --ink: rgb(var(--c-on-primary));
}
.btn--primary:not(:disabled):hover { --face: color-mix(in srgb, rgb(var(--c-primary)) 88%, rgb(var(--c-on-primary))); }

/* ── Tint ──────────────────────────────────────────────────── */
.btn--tint:not(:disabled) { --face: rgb(var(--c-main)); }
.btn--tint:not(:disabled):hover { --face: rgb(var(--c-surface-low)); }

/* ── Ghost ─────────────────────────────────────────────────── */
.btn--ghost {
  --edge: 0px;
  --face: transparent;
  background: none;
  border-color: transparent;
}
.btn--ghost:not(:disabled):hover,
.btn--ghost.btn--active { border-color: rgb(var(--c-primary)); }

/* ── Danger: red stays outside the palette so it reads as a warning ── */
.btn--danger:not(:disabled) { --ink: #b3261e; }
.dark .btn--danger:not(:disabled) { --ink: #ffb4ab; }
.btn--danger:not(:disabled):hover,
.dark .btn--danger:not(:disabled):hover { --face: #b3261e; --ink: #faf0e4; }

/* ── Chip (filter pill) ────────────────────────────────────── */
.btn--chip { --edge: 0px; --px: 12px; @apply text-xs; border-width: 2px; border-radius: 8px; }
.btn--chip .btn-face { min-height: 30px; border-radius: 5px; }
.btn--chip.btn--active { --face: rgb(var(--c-primary)); --ink: rgb(var(--c-on-primary)); }
.btn--chip.btn--active:hover { --face: rgb(var(--c-primary)); }

/* ── Spinner ───────────────────────────────────────────────── */
.btn-spinner {
  @apply w-4 h-4 rounded-full border-2 flex-shrink-0;
  border-color: color-mix(in srgb, currentColor 30%, transparent);
  border-top-color: currentColor;
  animation: btn-spin 0.7s linear infinite;
}
@keyframes btn-spin { to { transform: rotate(360deg); } }

@media (prefers-reduced-motion: reduce) {
  .btn-face { transition: none; }
}
</style>
