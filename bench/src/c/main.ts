import { createApp, vaporInteropPlugin } from 'vue'
import App from './App.vue'
import { watchFirstPaint } from '../paint'

performance.mark('entry-body')

const app = createApp(App)
app.use(vaporInteropPlugin)
const mountCall = performance.now()
performance.mark('mount-call')
app.mount('#app')
const mountReturn = performance.now()
performance.mark('mount-return')
watchFirstPaint(mountCall, mountReturn)
