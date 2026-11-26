# vue-vapor-overlay

親要素の上に、立ち上る湯気・霧を重ねる Vue 3 コンポーネントです。Canvas 2D の柔らかい粒子で描き、操作は下の要素に通ります。既定の入口は通常の Vue コンポーネントで、Vue 3.6 の Vapor Mode 版は [`vue-vapor-overlay/vapor`](#vapor-mode) です。

## 名前について

名前は Vue の **Vapor Mode** にちなんでいます。既定の import は通常のコンポーネントのままです。同じ湯気を Vapor Mode で描くビルドを、サブパス `vue-vapor-overlay/vapor` で配っています。

## インストール

npm レジストリには公開していません。GitHub から入れます。

```bash
npm install github:Shade4827/vue-vapor-overlay
```

ブランチ、タグ、コミットを固定するとき:

```bash
npm install github:Shade4827/vue-vapor-overlay#v0.1.0
npm install github:Shade4827/vue-vapor-overlay#<commit-sha>
```

pnpm / Yarn でも同じ URL を依存に追加できます。

```bash
pnpm add github:Shade4827/vue-vapor-overlay
yarn add github:Shade4827/vue-vapor-overlay
```

peer dependency は `vue@^3.4.0 || ^3.6.0-0` です。下限は `3.4.0` のままなので、Vue 3.4 / 3.5 のプロジェクトに今までどおり入ります。`^3.6.0-0` は Vue 3.6 の RC などプレリリースが peer 警告にならないように足した範囲で、必須バージョンを上げていません。`/vapor` だけ Vue 3.6 以上が必要です。この条件は export ごとに書けないので、peer を分けるのではなく README に書いています（`peerDependenciesMeta` は依存を省略できるかどうかの印で、サブパスのバージョン差は表せません）。配布物は ESM です。

### なぜ `dist` をコミットしているか

GitHub インストールを `prepare` のビルドだけに頼ると、次の環境で中身が空になります。

- pnpm 10 以降は、依存パッケージの lifecycle script を許可リストに無い限り実行しない
- `npm install --ignore-scripts` や CI の同等設定

そこでビルド済みの `dist`（通常ビルドと `/vapor` の ESM、それぞれの型定義）をリポジトリに入れています。script が走らなくても、その `dist` がそのまま使われます。script の実行が許されている環境（npm の git 依存など）では `prepare` が `dist` を再ビルドします。再ビルドに失敗しても、コミット済みの `dist` が残っていればそのビルドでインストールを続けます。

## Vue

`mode="parent"`（既定）は、いちばん近い位置指定された祖先を埋めます。祖先に `position: relative`（または `absolute` / `fixed` / `sticky`）が必要です。

```vue
<script setup lang="ts">
import { VaporOverlay } from 'vue-vapor-overlay'
</script>

<template>
  <section class="relative">
    <div class="grid">
      <!-- カードなど -->
    </div>
    <VaporOverlay />
  </section>
</template>
```

クラスで位置を足しても同じです。既定の `mode` が自分で `absolute` / `inset: 0` を付けるので、クラスはなくても覆えます。

```vue
<VaporOverlay class="absolute inset-0" />
```

画面全体に固定するとき:

```vue
<VaporOverlay mode="viewport" />
```

ルートは `pointer-events: none` かつ `aria-hidden="true"` です。下のリンクやボタンはそのまま押せます。

## Vapor Mode

`vue-vapor-overlay/vapor` は、同じオーバーレイを `<script setup vapor>` でコンパイルした入口です。props（`mode`、`density`、`opacity`、`speed`、`color`、`direction`、`drift`、`blur`、`paused`、`zIndex`、`ignoreReducedMotion`）と動きは通常の `VaporOverlay` と同じです。粒子、リサイズ、タブの可視性、`IntersectionObserver`、`prefers-reduced-motion` はフレームワークに依存しないコアが両方で使います。

**Vue 3.6 以上が必要です。** 2026-11 時点の最新は `3.6.0-rc.16` で、安定版ではありません。通常の `vue-vapor-overlay` は Vue 3.4 / 3.5 のまま使えます。コンパイル結果は `defineVaporComponent` や `template` を `vue` から読みます。Vue 3.5 にはこれらの export が無いので、`/vapor` を import すると実行時に失敗します。

```vue
<script setup lang="ts">
import { VaporOverlay } from 'vue-vapor-overlay/vapor'
</script>
```

### Vapor だけのアプリ

コンポーネント側にも `vapor` を付け、`createVaporApp` でマウントします。Virtual DOM のランタイムはバンドルに入りません。

```ts
import { createVaporApp } from 'vue'
import App from './App.vue'

createVaporApp(App).mount('#app')
```

```vue
<script setup vapor lang="ts">
import { VaporOverlay } from 'vue-vapor-overlay/vapor'
</script>

<template>
  <section class="relative">
    <VaporOverlay />
  </section>
</template>
```

### 通常のアプリに混ぜる

`createApp()` のアプリでは `vaporInteropPlugin` を入れてから、Vapor コンポーネントを子として置きます。

```ts
import { createApp, vaporInteropPlugin } from 'vue'
import App from './App.vue'

createApp(App).use(vaporInteropPlugin).mount('#app')
```

```vue
<script setup lang="ts">
import { VaporOverlay } from 'vue-vapor-overlay/vapor'
</script>

<template>
  <section class="relative">
    <VaporOverlay mode="parent" />
  </section>
</template>
```

配布物はコンパイル済みの JS です。利用側で `.vue` を再コンパイルする必要はありません。

## Nuxt

`window` と `document` には `onMounted` 以降でしか触れません。セットアップ中には触らないので、Nuxt の SSR でもエラーになりません。サーバは空のオーバーレイ要素だけを出し、クライアントで湯気が動き始めます。アンマウント時に `requestAnimationFrame`、`ResizeObserver`、`IntersectionObserver`、`visibilitychange`、`prefers-reduced-motion` の監視を外します。

カード一覧の section に載せる例:

```vue
<script setup lang="ts">
import { VaporOverlay } from 'vue-vapor-overlay'
</script>

<template>
  <section class="relative">
    <div class="grid">
      <!-- カードなど -->
    </div>
    <VaporOverlay />
  </section>
</template>
```

クライアントだけでマウントしたいときは `<ClientOnly>` で包めます。必須ではありません。

```vue
<ClientOnly>
  <VaporOverlay mode="viewport" />
</ClientOnly>
```

ビルド済みの JS を配っているので、通常は `build.transpile` は不要です。

### Vapor Mode と Nuxt

Nuxt 4.6 以降は、実験的に Vapor を interop で使えます。アプリのルートは Virtual DOM のままで、`vue.vapor: true` にすると Nuxt が `vaporInteropPlugin` を入れます。Vue は `^3.6.0-rc.2` 以上が必要です。完全に Vapor だけの Nuxt（`createVaporApp` 相当）は、Suspense などが interop 前提のため、まだ公式の形ではありません。

```ts
export default defineNuxtConfig({
  vue: {
    vapor: true,
  },
})
```

```vue
<script setup lang="ts">
import { VaporOverlay } from 'vue-vapor-overlay/vapor'
</script>

<template>
  <section class="relative">
    <VaporOverlay />
  </section>
</template>
```

Vue 3.6.0-rc.16 の `node` 条件（Node の SSR が読むビルド）には Vapor ランタイムが無く、`/vapor` をサーバで import すると `vue` に `setStaticTemplateRef` などの export が無いというエラーになります。Nuxt の `vaporInteropPlugin` もクライアント専用です。`/vapor` は `<ClientOnly>` で包んでください。通常の `vue-vapor-overlay` はこれまでどおり SSR できます。

## Props

| Prop                  | 型                                    | 既定値      | 説明                                                                       |
| --------------------- | ------------------------------------- | ----------- | -------------------------------------------------------------------------- |
| `mode`                | `'parent' \| 'viewport'`              | `'parent'`  | `parent` は位置指定された親を埋める。`viewport` は画面全体に固定する       |
| `density`             | `number`                              | `1`         | 面積に対する粒子の量。`0` で消える。`1` が標準。`4` を超える値は丸められる |
| `opacity`             | `number`                              | `0.85`      | オーバーレイ全体の不透明度（0–1）                                          |
| `speed`               | `number`                              | `1`         | 流れる速さの倍率。`0` でその場に留まる                                     |
| `color`               | `string`                              | `'#e7eef6'` | 湯気の色。CSS カラーなら何でもよい                                         |
| `direction`           | `'up' \| 'down' \| 'left' \| 'right'` | `'up'`      | 流れる向き                                                                 |
| `drift`               | `number`                              | `64`        | 横揺れの幅（px）                                                           |
| `blur`                | `number`                              | `2`         | 追加の CSS ぼかし（px）。粒子自体もすでに柔らかい                          |
| `paused`              | `boolean`                             | `false`     | 今のフレームで止める                                                       |
| `zIndex`              | `number \| string`                    | `1`         | 重ね順                                                                     |
| `ignoreReducedMotion` | `boolean`                             | `false`     | `true` にすると reduced motion でも動かす                                  |

`prefers-reduced-motion: reduce` のときはアニメーションせず、静止した霧を 1 枚描いて止めます。タブが隠れているあいだ、およびオーバーレイが画面外のあいだは描画ループを止めます。大きさは `ResizeObserver` で追います。

名前付き export と default export の両方があります。型は `VaporOverlayProps`、`VaporMode`、`VaporDirection` です。

## 開発

```bash
npm install
npm run dev
npm run check
npm run build
npm run smoke
```

開発ツールは Vite+（`vp`）です。`npm run dev` はサンプルカードの上に湯気を乗せたデモを開きます。右の「実装」で通常のコンポーネントと Vapor コンポーネント（`vaporInteropPlugin` 経由）を切り替えられます。`npm run dev:vapor` は `createVaporApp` だけのデモで、色を含む同じ操作パネルがあります。`npm run check` は整形・lint・型チェックです。`npm run build` は通常入口と `/vapor` の両方を出します。Node.js は 26 系（`.node-version` は 26.13.1）を使います。ビルドとデモの開発依存は Vue `3.6.0-rc.16` です。

## English

`VaporOverlay` paints drifting steam above its parent. The default import is an ordinary Vue component. `vue-vapor-overlay/vapor` is the same overlay compiled as a Vue 3.6 Vapor Mode component.

This package is not published to npm. Install it from GitHub, and pin a tag or commit when you want a fixed build:

```bash
npm install github:Shade4827/vue-vapor-overlay
npm install github:Shade4827/vue-vapor-overlay#v0.1.0
npm install github:Shade4827/vue-vapor-overlay#<commit-sha>
```

`dist/` is committed on purpose, including both the default bundle and the `/vapor` bundle. pnpm 10 and later does not run dependency lifecycle scripts unless the package is allowed, and `ignore-scripts` skips them too. The committed ESM bundles and type declarations still install in those cases. When scripts are allowed, `prepare` rebuilds `dist`. If that rebuild fails and a committed `dist` is already present, the install keeps it.

The peer dependency stays `vue@^3.4.0 || ^3.6.0-0`. The minimum for the default entry is still 3.4. The extra clause only lets Vue 3.6 prereleases satisfy the peer check. `/vapor` needs Vue >= 3.6. npm cannot express a different peer per export, and `peerDependenciesMeta` only marks a peer optional, so the requirement is documented here instead of raising the floor.

```vue
<script setup lang="ts">
import { VaporOverlay } from 'vue-vapor-overlay'
</script>

<template>
  <section class="relative">
    <VaporOverlay />
  </section>

  <!-- or the whole screen -->
  <VaporOverlay mode="viewport" />
</template>
```

`mode="parent"` (the default) fills the nearest positioned ancestor, so that ancestor needs `position: relative` or another non-static position. `<VaporOverlay class="absolute inset-0" />` also works. The root sets `pointer-events: none`, so content underneath stays clickable.

### Vapor Mode

Import the Vapor build from the subpath. Props and behavior match the default component. It needs Vue >= 3.6. As of November 2026 the latest Vue 3.6 release is `3.6.0-rc.16`, which is still a release candidate. The compiled file imports Vapor runtime helpers (`defineVaporComponent`, `template`, and others) from `vue`. Vue 3.5 does not export them, so importing `/vapor` there fails at runtime.

```vue
<script setup lang="ts">
import { VaporOverlay } from 'vue-vapor-overlay/vapor'
</script>
```

Pure Vapor app:

```ts
import { createVaporApp } from 'vue'
import App from './App.vue'

createVaporApp(App).mount('#app')
```

```vue
<script setup vapor lang="ts">
import { VaporOverlay } from 'vue-vapor-overlay/vapor'
</script>

<template>
  <section class="relative">
    <VaporOverlay />
  </section>
</template>
```

Inside a normal `createApp()` app, install `vaporInteropPlugin` first:

```ts
import { createApp, vaporInteropPlugin } from 'vue'
import App from './App.vue'

createApp(App).use(vaporInteropPlugin).mount('#app')
```

The published file is already Vapor-compiled. Consumers do not recompile an SFC. Particle motion, resize, visibility, `IntersectionObserver`, and `prefers-reduced-motion` live in a shared framework-agnostic core.

Nuxt 4.6 and later can host this build in interop mode. The app root stays on the virtual DOM. Set `vue.vapor: true` (this installs `vaporInteropPlugin`) and use Vue `^3.6.0-rc.2` or newer. A fully Vapor Nuxt app is not an official setup yet, because features such as Suspense still expect interop. In Vue 3.6.0-rc.16 the `node` export condition does not include the Vapor runtime, so loading `/vapor` during SSR fails (missing exports such as `setStaticTemplateRef`). Nuxt's interop plugin is client-only. Wrap `/vapor` in `<ClientOnly>`. The default entry stays SSR-safe without that.

The default entry is SSR-safe in Nuxt: nothing reads `window` or `document` during setup. Animation starts in `onMounted` and the animation frame, resize observer, intersection observer, and media listeners are removed on unmount. Wrap it in `<ClientOnly>` only if you would rather not render the empty shell on the server. `prefers-reduced-motion: reduce` draws one static frame. The loop also pauses while the tab is hidden or the overlay is off screen.

| Prop                  | Type                                  | Default     |                                               |
| --------------------- | ------------------------------------- | ----------- | --------------------------------------------- |
| `mode`                | `'parent' \| 'viewport'`              | `'parent'`  | Fill the positioned parent, or the viewport   |
| `density`             | `number`                              | `1`         | Particle amount. `0` hides it                 |
| `opacity`             | `number`                              | `0.85`      | Overlay opacity, 0–1                          |
| `speed`               | `number`                              | `1`         | Travel-speed multiplier                       |
| `color`               | `string`                              | `'#e7eef6'` | Any CSS color                                 |
| `direction`           | `'up' \| 'down' \| 'left' \| 'right'` | `'up'`      | Travel direction                              |
| `drift`               | `number`                              | `64`        | Lateral sway in pixels                        |
| `blur`                | `number`                              | `2`         | Extra CSS blur in pixels                      |
| `paused`              | `boolean`                             | `false`     | Freeze the current frame                      |
| `zIndex`              | `number \| string`                    | `1`         | Stacking order                                |
| `ignoreReducedMotion` | `boolean`                             | `false`     | Animate even when reduced motion is requested |

Development uses Vite+ (`vp`) and Node.js 26 (`.node-version` is 26.13.1). `npm run dev` opens a playground with placeholder cards. The 「実装」 control switches between the normal component and the Vapor component through `vaporInteropPlugin`. `npm run dev:vapor` opens a `createVaporApp` playground with the same controls, including color. `npm run build` emits both entries. `npm run check` formats, lints, and typechecks. The dev dependency used to compile and run the demos is Vue `3.6.0-rc.16`.

## License

[MIT](./LICENSE) © 2026 Yuito Saito
