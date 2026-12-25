import { createApp } from 'vue'
import { createVuetify } from 'vuetify'
import { ru } from 'vuetify/locale'
import 'vuetify/styles'
import '@fontsource-variable/manrope'
import './style.css'
import App from './App.vue'
import router from './router'

const ui = createVuetify({
  locale: { locale: 'ru', messages: { ru } },
  theme: { themes: { light: { colors: { primary: '#087568', error: '#ac3727' } } } },
  defaults: { VBtn: { variant: 'flat', color: 'primary', height: 42, rounded: 'lg' } },
})
const app = createApp(App).use(ui).use(router)
router.isReady().then(() => app.mount('#app'))
