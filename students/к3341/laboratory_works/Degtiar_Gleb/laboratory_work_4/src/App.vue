<script setup>
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  LayoutDashboard,
  Route,
  UsersRound,
  MountainSnow,
  Flag,
  ChartNoAxesCombined,
  PanelLeft,
  LogOut,
  UserRound,
  Swords,
  ListChecks,
  X,
} from 'lucide-vue-next'
import { api, profile, forget, message, ready, load, explain } from './api'

const route = useRoute(),
  router = useRouter()
const drawer = ref(false),
  failure = ref(''),
  busy = ref(false)
const nav = [
  ['/', 'Обзор', LayoutDashboard],
  ['/ascents', 'Восхождения', Route],
  ['/participations', 'Участие в группах', ListChecks],
  ['/climbers', 'Альпинисты', UsersRound],
  ['/mountains', 'Вершины', MountainSnow],
  ['/clubs', 'Клубы', Flag],
  ['/analytics', 'Аналитика', ChartNoAxesCombined],
]
async function refresh() {
  busy.value = true
  failure.value = ''
  try {
    await load()
  } catch (e) {
    failure.value = explain(e)
  } finally {
    busy.value = false
  }
}
watch(
  () => route.path,
  () => {
    drawer.value = false
    if (profile.value?.is_staff && !ready.value && !busy.value) refresh()
  },
  { immediate: true },
)
async function logout() {
  try {
    await api.post('/auth/token/logout/')
  } catch {
    message.value = 'Локальный выход выполнен. Сервер не подтвердил отзыв токена.'
  }
  forget()
  router.replace('/login')
}
</script>

<template>
  <v-app>
    <router-view v-if="route.meta.guest || route.meta.open" :key="route.path" />
    <div v-else-if="profile" class="shell">
      <button v-if="drawer" class="veil" aria-label="Закрыть меню" @click="drawer = false"></button>
      <aside :class="{ shown: drawer }">
        <div class="brand">
          <img src="/mark.svg" alt="" />ВЫСОТА
          <button class="mobile" aria-label="Закрыть" @click="drawer = false"><X /></button>
        </div>
        <nav v-if="profile.is_staff">
          <small>Клуб</small>
          <router-link v-for="[path, title, icon] in nav" :key="path" :to="path">
            <component :is="icon" />{{ title }}
          </router-link>
          <small>Практика 4.2</small>
          <router-link to="/warriors"><Swords />Воины</router-link>
        </nav>
        <div class="account">
          <router-link to="/profile"><UserRound />Мой профиль</router-link>
          <button @click="logout"><LogOut />Выйти</button>
        </div>
      </aside>
      <div class="workspace">
        <header>
          <button class="mobile" aria-label="Меню" @click="drawer = true"><PanelLeft /></button>
          <span>Альпинистский клуб</span>
          <router-link to="/profile" class="user"
            ><b>{{ profile.username[0].toUpperCase() }}</b>
            <div>
              {{ profile.username }}<small>{{ profile.is_staff ? 'Сотрудник' : 'Пользователь' }}</small>
            </div>
          </router-link>
        </header>
        <main>
          <router-view
            v-if="ready || route.path === '/profile' || route.path === '/warriors'"
            :key="route.path"
          />
          <div v-else-if="failure" class="panel">
            <p class="error">{{ failure }}</p>
            <v-btn @click="refresh">Повторить</v-btn>
          </div>
          <v-progress-linear v-else indeterminate color="primary" aria-label="Загрузка" />
        </main>
      </div>
    </div>
    <v-snackbar :model-value="!!message" :timeout="3500" @update:model-value="message = ''">{{
      message
    }}</v-snackbar>
  </v-app>
</template>
