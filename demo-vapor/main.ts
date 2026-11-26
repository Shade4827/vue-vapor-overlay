import { createVaporApp } from 'vue'
import type { VaporComponent } from 'vue'
import App from './App.vue'
import '../demo/style.css'

// The ambient `*.vue` shim types every SFC as a Virtual DOM component.
// This root is compiled with `<script setup vapor>`.
createVaporApp(App as unknown as VaporComponent).mount('#app')
