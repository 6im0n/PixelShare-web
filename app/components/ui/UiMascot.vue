<script setup lang="ts">
/**
 * UiMascot — the PixelShare cloud. Decorative: always pair it with text.
 *
 * Moods: happy (welcome) · curious (loading) · sleepy (nothing here)
 *        wow (upload finished) · starstruck (selection sent) · oops (error)
 */
withDefaults(defineProps<{
  mood?: 'happy' | 'curious' | 'sleepy' | 'wow' | 'starstruck' | 'oops'
  size?: number
}>(), {
  mood: 'happy',
  size: 120,
})

const STAR = 'M0-9L2.6-3.3 8.6-2.8 4.1 1.3 5.4 7.3 0 4.1-5.4 7.3-4.1 1.3-8.6-2.8-2.6-3.3Z'
</script>

<template>
  <svg class="mascot" :class="`mascot--${mood}`" viewBox="0 0 120 120" :width="size" :height="size" aria-hidden="true">
    <g class="body">
      <path class="cloud" d="M31 95A22 22 0 0 1 25 53A20 20 0 0 1 43 33A25 25 0 0 1 83 36A20 20 0 0 1 97 55A21 21 0 0 1 90 95Z" />
      <ellipse class="cheek" cx="33" cy="76" rx="5" ry="3.2" />
      <ellipse class="cheek" cx="89" cy="76" rx="5" ry="3.2" />

      <path v-if="mood === 'happy'" class="line" d="M39 68q6-9 12 0M71 68q6-9 12 0" />
      <path v-else-if="mood === 'sleepy'" class="line" d="M39 65q6 7 12 0M71 65q6 7 12 0" />
      <template v-else-if="mood === 'starstruck'">
        <path class="solid" transform="translate(45 65)" :d="STAR" />
        <path class="solid" transform="translate(77 65)" :d="STAR" />
      </template>
      <g v-else class="eyes">
        <circle class="solid" cx="45" cy="66" r="5.5" />
        <circle class="solid" cx="77" cy="66" r="5.5" />
        <circle class="shine" cx="46.8" cy="64" r="1.9" />
        <circle class="shine" cx="78.8" cy="64" r="1.9" />
      </g>

      <path v-if="mood === 'happy'" class="line" d="M54 75q7 8 14 0" />
      <path v-else-if="mood === 'curious'" class="line" d="M55 77q6 5 12 0" />
      <path v-else-if="mood === 'sleepy'" class="line" d="M58 78h6" />
      <ellipse v-else-if="mood === 'wow'" class="solid" cx="61" cy="79" rx="5" ry="6.5" />
      <path v-else-if="mood === 'starstruck'" class="solid" d="M51 75H71Q70 88 61 88Q52 88 51 75Z" />
      <path v-else class="line" d="M54 81q7-7 14 0" />
    </g>

    <path v-if="mood === 'sleepy'" class="line zzz" d="M96 10h11l-11 12h11" />
    <g v-if="mood === 'oops'" class="rain">
      <path d="M40 102q-6 8 0 10.500q6-2.500 0-10.500z" />
      <path d="M61 105q-6 8 0 10.500q6-2.500 0-10.500z" />
      <path d="M82 102q-6 8 0 10.500q6-2.500 0-10.500z" />
    </g>
  </svg>
</template>

<style scoped>
.mascot { flex-shrink: 0; overflow: visible; }
.cloud { fill: rgb(var(--c-surface-low)); stroke: rgb(var(--c-primary)); stroke-width: 6; stroke-linejoin: round; }
.cheek { fill: rgb(var(--c-main)); }
.solid { fill: rgb(var(--c-primary)); }
.shine { fill: rgb(var(--c-surface-low)); }
.line { fill: none; stroke: rgb(var(--c-primary)); stroke-width: 5; stroke-linecap: round; stroke-linejoin: round; }
.rain path { fill: rgb(var(--c-main)); stroke: rgb(var(--c-primary)); stroke-width: 3; stroke-linejoin: round; }

@media (prefers-reduced-motion: no-preference) {
  .mascot--wow .body,
  .mascot--starstruck .body { transform-origin: 61px 95px; animation: hop 0.5s ease-out 2; }
  .mascot--curious .eyes { animation: look 2.4s ease-in-out infinite; }
  .mascot--sleepy .zzz { animation: doze 3s ease-in-out infinite; }
}
@keyframes hop { 40% { transform: translateY(-12px) scaleY(1.04); } 80% { transform: scaleY(0.95); } }
@keyframes look { 0%, 100% { transform: translateX(-3px); } 50% { transform: translateX(3px); } }
@keyframes doze { 50% { transform: translate(3px, -4px); } }
</style>
