import { createRouter, createWebHistory } from 'vue-router'
import { me, profile, forget, message, explain } from './api'
import { resources } from './resources'
import Directory from './views/Directory.vue'
import Account from './views/Account.vue'
import Dashboard from './views/Dashboard.vue'
import Analytics from './views/Analytics.vue'
import Warriors from './views/Warriors.vue'
import Hello from './components/Hello.vue'

const router = createRouter({
  history: createWebHistory(),
  scrollBehavior: () => ({ top: 0 }),
  routes: [
    { path: '/login', component: Account, meta: { guest: true, title: 'Вход' } },
    { path: '/register', component: Account, meta: { guest: true, title: 'Регистрация' } },
    { path: '/profile', component: Account, meta: { title: 'Мой профиль' } },
    { path: '/hi', component: Hello, meta: { title: 'Первый компонент', open: true } },
    { path: '/', component: Dashboard, meta: { title: 'Обзор' } },
    ...Object.entries(resources).map(([key, r]) => ({
      path: '/' + key,
      component: Directory,
      props: { kind: key },
      meta: { title: r.title },
    })),
    { path: '/analytics', component: Analytics, meta: { title: 'Аналитика' } },
    { path: '/warriors', component: Warriors, meta: { title: 'Воины' } },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})
router.beforeEach(async (to) => {
  if (to.meta.open) return
  if (!profile.value && sessionStorage.getItem('token')) {
    try {
      await me()
    } catch (e) {
      forget()
      message.value = explain(e)
    }
  }
  if (!profile.value) return to.meta.guest ? true : '/login'
  if (to.meta.guest) return '/'
  if (!profile.value.is_staff && to.path !== '/profile') return '/profile'
})
router.afterEach((to) => {
  document.title = to.meta.title + ' · Высота'
})
window.addEventListener('session-expired', () => router.replace('/login'))
export default router
