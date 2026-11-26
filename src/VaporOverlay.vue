<script setup lang="ts">
// Virtual DOM build. The Vapor Mode build is VaporOverlayVapor.vue (`vue-vapor-overlay/vapor`).
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import type { CSSProperties } from 'vue'
import { createMist, mistOverlayStyle, vaporOverlayDefaults } from './mist'
import type { VaporOverlayProps } from './types'

defineOptions({
  name: 'VaporOverlay',
})

const props = withDefaults(defineProps<VaporOverlayProps>(), vaporOverlayDefaults)

const rootEl = ref<HTMLElement | null>(null)
const canvasEl = ref<HTMLCanvasElement | null>(null)
const rootStyle = computed((): CSSProperties => mistOverlayStyle(props) as CSSProperties)

const mist = createMist({
  getRoot: () => rootEl.value,
  getCanvas: () => canvasEl.value,
  getSettings: () => props,
})

watch(
  () =>
    [
      props.density,
      props.speed,
      props.color,
      props.direction,
      props.drift,
      props.paused,
      props.ignoreReducedMotion,
      props.mode,
    ] as const,
  () => {
    mist.sync()
  },
)

onMounted(() => {
  mist.start()
})

onUnmounted(() => {
  mist.stop()
})
</script>

<template>
  <div ref="rootEl" data-vapor-overlay aria-hidden="true" :style="rootStyle">
    <canvas
      ref="canvasEl"
      aria-hidden="true"
      style="display: block; width: 100%; height: 100%; pointer-events: none"
    />
  </div>
</template>
