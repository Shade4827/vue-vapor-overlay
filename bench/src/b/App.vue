<script setup vapor lang="ts">
import { VaporOverlay } from 'vue-vapor-overlay/vapor'
import { installBench } from '../harness'

const bench = installBench()
const color = bench.color
const density = bench.density
const opacity = bench.opacity
const ids = bench.ids
</script>

<template>
  <div class="host" :data-color="color" :data-density="density" :data-opacity="opacity">
    <VaporOverlay
      v-for="id in ids"
      :key="id"
      mode="viewport"
      :color="color"
      :density="density"
      :opacity="opacity"
      :speed="1"
      direction="up"
      :drift="64"
      :blur="2"
      :ignore-reduced-motion="true"
    />
  </div>
</template>
