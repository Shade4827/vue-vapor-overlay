<script setup lang="ts">
import { ref } from 'vue'
import { VaporOverlay } from '../src'
import type { VaporDirection, VaporMode } from '../src'
import { VaporOverlay as VaporOverlayVapor } from '../src/vapor'
import { demoCards } from './cards'

const mode = ref<VaporMode>('parent')
const direction = ref<VaporDirection>('up')
const density = ref(1)
const opacity = ref(0.85)
const speed = ref(1)
const drift = ref(64)
const blur = ref(2)
const color = ref('#e7eef6')
const paused = ref(false)
const active = ref<number | null>(null)
const build = ref<'standard' | 'vapor'>(location.hash === '#vapor' ? 'vapor' : 'standard')

const presets = [
  { name: '白', value: '#e7eef6' },
  { name: '青', value: '#c9d9f2' },
  { name: '暖色', value: '#e4dcc4' },
]

function selectCard(index: number): void {
  active.value = active.value === index ? null : index
}
</script>

<template>
  <div class="page">
    <header class="header">
      <h1>vue-vapor-overlay</h1>
      <p>
        カードの上を立ち上る湯気です。オーバーレイはクリックを受け取らないので、カードはそのまま選べます。右の「実装」で通常の
        Vue と Vapor Mode を切り替えられます。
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
          <VaporOverlay
            v-if="build === 'standard'"
            :mode="mode"
            :direction="direction"
            :density="density"
            :opacity="opacity"
            :speed="speed"
            :drift="drift"
            :blur="blur"
            :color="color"
            :paused="paused"
          />
          <VaporOverlayVapor
            v-else
            :mode="mode"
            :direction="direction"
            :density="density"
            :opacity="opacity"
            :speed="speed"
            :drift="drift"
            :blur="blur"
            :color="color"
            :paused="paused"
          />
        </section>

        <p class="outside">
          この行は section の外です。mode が parent のときは湯気がかかりません。
          <template v-if="active !== null"> 選択中: {{ demoCards[active]?.title }} </template>
        </p>
      </div>

      <form class="controls" @submit.prevent>
        <label>
          <span>実装</span>
          <select v-model="build">
            <option value="standard">通常</option>
            <option value="vapor">Vapor Mode</option>
          </select>
        </label>
        <label>
          <span>モード</span>
          <select v-model="mode">
            <option value="parent">parent（親を覆う）</option>
            <option value="viewport">viewport（画面全体）</option>
          </select>
        </label>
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
        <label>
          <span>不透明度 <b>{{ opacity.toFixed(2) }}</b></span>
          <input v-model.number="opacity" type="range" min="0" max="1" step="0.02" />
        </label>
        <label>
          <span>速さ <b>{{ speed.toFixed(2) }}</b></span>
          <input v-model.number="speed" type="range" min="0" max="3" step="0.05" />
        </label>
        <label>
          <span>揺れ <b>{{ drift }}</b></span>
          <input v-model.number="drift" type="range" min="0" max="180" step="1" />
        </label>
        <label>
          <span>ぼかし <b>{{ blur }}</b></span>
          <input v-model.number="blur" type="range" min="0" max="24" step="1" />
        </label>
        <label>
          <span>色</span>
          <input v-model="color" type="color" />
        </label>
        <div class="presets">
          <button
            v-for="preset in presets"
            :key="preset.value"
            type="button"
            @click="color = preset.value"
          >
            {{ preset.name }}
          </button>
        </div>
        <div class="toggles">
          <button type="button" :aria-pressed="paused" @click="paused = !paused">
            {{ paused ? '再開' : '一時停止' }}
          </button>
        </div>
        <p class="hint">
          クリックは湯気を通り抜けます。タブを隠すか、この領域が画面外に出ると描画は止まります。Vapor
          Mode は同じ props の Vapor コンポーネントです。
        </p>
      </form>
    </div>
  </div>
</template>
