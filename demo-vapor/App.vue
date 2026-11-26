<script setup vapor lang="ts">
import { ref } from 'vue'
import { demoCards } from '../demo/cards'
import { VaporOverlay } from '../src/vapor'
import type { VaporDirection } from '../src/types'

const direction = ref<VaporDirection>('up')
const density = ref(1)
const paused = ref(false)
const active = ref<number | null>(null)

function selectCard(index: number): void {
  active.value = active.value === index ? null : index
}
</script>

<template>
  <div class="page">
    <header class="header">
      <h1>vue-vapor-overlay</h1>
      <p>
        Vapor Mode
        で描いた湯気です。オーバーレイはクリックを受け取らないので、カードはそのまま選べます。
      </p>
    </header>

    <div class="layout">
      <div>
        <section class="stage">
          <div class="grid">
            <button
              v-for="(card, index) in demoCards"
              :key="card.title"
              type="button"
              class="card"
              :class="{ 'is-active': active === index }"
              @click="selectCard(index)"
            >
              <div class="thumb" :style="{ '--a': card.a, '--b': card.b }" />
              <div class="title-row">
                <strong>{{ card.title }}</strong>
                <span class="meta">{{ card.date }}</span>
              </div>
            </button>
          </div>
          <VaporOverlay :direction="direction" :density="density" :paused="paused" />
        </section>

        <p class="outside">
          この行は section の外です。
          <template v-if="active !== null"> 選択中: {{ demoCards[active]?.title }} </template>
        </p>
      </div>

      <form class="controls" @submit.prevent>
        <label>
          <span>向き</span>
          <select v-model="direction">
            <option value="up">上</option>
            <option value="down">下</option>
            <option value="left">左</option>
            <option value="right">右</option>
          </select>
        </label>
        <label>
          <span>濃さ <b>{{ density.toFixed(2) }}</b></span>
          <input v-model.number="density" type="range" min="0" max="2.5" step="0.05" />
        </label>
        <div class="toggles">
          <button type="button" :aria-pressed="paused" @click="paused = !paused">
            {{ paused ? '再開' : '一時停止' }}
          </button>
        </div>
        <p class="hint">
          このページは createVaporApp でマウントした Vapor コンポーネントだけです。
        </p>
      </form>
    </div>
  </div>
</template>
