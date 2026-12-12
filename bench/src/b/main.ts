import { createVaporApp } from 'vue'
import App from './App.vue'
import { watchFirstPaint } from '../paint'

performance.mark('entry-body')

const app = createVaporApp(App)
const mountCall = performance.now()
performance.mark('mount-call')
app.mount('#app')
const mountReturn = performance.now()
performance.mark('mount-return')
watchFirstPaint(mountCall, mountReturn)
