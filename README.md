# vue-vapor-overlay

親要素の上に、立ち上る湯気・霧を重ねる Vue 3 コンポーネントです。Canvas 2D の柔らかい粒子で描き、操作は下の要素に通ります。

## 名前について

名前は Vue の **Vapor Mode** にちなんだ冗談です。このコンポーネントは Vapor Mode とは無関係で、描いているのはただの湯気です。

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

peer dependency は `vue@^3.4.0` だけです。配布物は ESM です。

### なぜ `dist` をコミットしているか

GitHub インストールを `prepare` のビルドだけに頼ると、次の環境で中身が空になります。

- pnpm 10 以降は、依存パッケージの lifecycle script を許可リストに無い限り実行しない
- `npm install --ignore-scripts` や CI の同等設定

そこでビルド済みの `dist`（ESM と型定義）をリポジトリに入れています。script が走らなくても、その `dist` がそのまま使われます。script の実行が許されている環境（npm の git 依存など）では `prepare` が `dist` を再ビルドします。再ビルドに失敗しても、コミット済みの `dist` が残っていればそのビルドでインストールを続けます。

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

開発ツールは Vite+（`vp`）です。`npm run dev` はサンプルカードの上に湯気を乗せたデモを開きます。`npm run check` は整形・lint・型チェックです。Node.js は 26 系（`.node-version` は 26.13.1）を使います。

## English

`VaporOverlay` paints drifting steam above its parent. The name winks at Vue's Vapor Mode. The component does not use or implement Vapor Mode.

This package is not published to npm. Install it from GitHub, and pin a tag or commit when you want a fixed build:

```bash
npm install github:Shade4827/vue-vapor-overlay
npm install github:Shade4827/vue-vapor-overlay#v0.1.0
npm install github:Shade4827/vue-vapor-overlay#<commit-sha>
```

`dist/` is committed on purpose. pnpm 10 and later does not run dependency lifecycle scripts unless the package is allowed, and `ignore-scripts` skips them too. The committed ESM bundle and type declarations still install in those cases. When scripts are allowed, `prepare` rebuilds `dist`. If that rebuild fails and a committed `dist` is already present, the install keeps it.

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

It is SSR-safe in Nuxt: nothing reads `window` or `document` during setup. Animation starts in `onMounted` and the animation frame, resize observer, intersection observer, and media listeners are removed on unmount. Wrap it in `<ClientOnly>` only if you would rather not render the empty shell on the server. `prefers-reduced-motion: reduce` draws one static frame. The loop also pauses while the tab is hidden or the overlay is off screen.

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

Development uses Vite+ (`vp`). `npm run dev` opens a playground with placeholder cards under the mist. `npm run check` formats, lints, and typechecks. Use Node.js 26 (`.node-version` is 26.13.1).

## License

[MIT](./LICENSE) © 2026 Yuito Saito
