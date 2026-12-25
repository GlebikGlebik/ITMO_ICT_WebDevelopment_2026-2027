<script setup>
import { ref, reactive } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowRight } from 'lucide-vue-next'
import { api, profile, me, message, forget, explain } from '../api'

const route = useRoute(),
  router = useRouter()
const register = route.path === '/register'
const mode = ref('email')
const form = reactive({
  username: '',
  password: '',
  confirm: '',
  current: '',
  email: profile.value?.email || '',
})
const busy = ref(false),
  error = ref('')
function change(key) {
  mode.value = key
  error.value = ''
  Object.assign(form, {
    username: '',
    password: '',
    current: '',
    confirm: '',
    email: profile.value.email,
  })
}
async function submit() {
  error.value = ''
  busy.value = true
  const { username, password, email, current, confirm } = form
  try {
    if ((register || mode.value === 'password') && password !== confirm)
      throw new Error('Пароли не совпадают.')
    if (route.meta.guest) {
      if (register) {
        await api.post('/auth/users/', { username, password, email })
        message.value = 'Аккаунт создан. Войдите с новым паролем.'
        return router.replace('/login')
      }
      const result = await api.post('/auth/token/login/', { username, password })
      sessionStorage.setItem('token', result.data.auth_token)
      try {
        await me()
      } catch (e) {
        forget()
        throw e
      }
      return router.replace('/')
    }
    if (mode.value === 'email') {
      profile.value = (await api.patch('/auth/users/me/', { email })).data
    } else if (mode.value === 'username') {
      await api.post('/auth/users/set_username/', { current_password: current, new_username: username })
      await me()
    } else {
      await api.post('/auth/users/set_password/', { current_password: current, new_password: password })
    }
    change('email')
    message.value = 'Данные сохранены'
  } catch (e) {
    error.value = explain(e)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div :class="route.meta.guest ? 'auth' : 'profile'">
    <section v-if="route.meta.guest" class="landscape">
      <div class="brand"><img src="/mark.svg" alt="" />ВЫСОТА</div>
      <div class="caption">
        <small>Альпинистский клуб</small>
        <h1>Журнал<br />восхождений</h1>
      </div>
    </section>
    <div v-else>
      <h1>Мой профиль</h1>
      <p v-if="!profile.is_staff" class="notice">
        Аккаунт зарегистрирован. Данные клуба и практика доступны сотрудникам. Для доступа обратитесь к
        администратору.
      </p>
    </div>
    <div class="account-body">
      <form :class="{ panel: !route.meta.guest }" @submit.prevent="submit">
        <template v-if="route.meta.guest">
          <h1>{{ register ? 'Регистрация' : 'Вход в систему' }}</h1>
          <p>
            {{ register ? 'Создайте личный кабинет клуба' : 'Введите логин и пароль от аккаунта клуба' }}
          </p>
        </template>
        <template v-else>
          <h2>{{ profile.username }}</h2>
          <div class="tabs">
            <button
              type="button"
              v-for="(label, key) in { email: 'Почта', username: 'Логин', password: 'Пароль' }"
              :key="key"
              :class="{ active: key === mode }"
              @click="change(key)"
            >
              {{ label }}
            </button>
          </div>
        </template>
        <label v-if="route.meta.guest || mode === 'username'"
          >{{ route.meta.guest ? 'Логин' : 'Новый логин' }}
          <input v-model.trim="form.username" required autocomplete="username" maxlength="150" />
        </label>
        <label v-if="register || (!route.meta.guest && mode === 'email')"
          >Электронная почта
          <input v-model.trim="form.email" type="email" autocomplete="email" required />
        </label>
        <label v-if="!route.meta.guest && mode !== 'email'"
          >Текущий пароль
          <input v-model="form.current" required type="password" autocomplete="current-password" />
        </label>
        <label v-if="route.meta.guest || mode === 'password'"
          >{{ route.meta.guest ? 'Пароль' : 'Новый пароль' }}
          <input
            v-model="form.password"
            type="password"
            required
            :minlength="register || mode === 'password' ? 8 : 1"
            :autocomplete="register || mode === 'password' ? 'new-password' : 'current-password'"
          />
        </label>
        <label v-if="register || mode === 'password'"
          >Повторите пароль
          <input v-model="form.confirm" required type="password" autocomplete="new-password" />
        </label>
        <div v-if="error" class="error" role="alert">{{ error }}</div>
        <v-btn type="submit" :loading="busy" block height="48">
          {{ register ? 'Зарегистрироваться' : route.meta.guest ? 'Войти' : 'Сохранить' }} <ArrowRight />
        </v-btn>
        <div v-if="route.meta.guest" class="switch">
          {{ register ? 'Есть аккаунт?' : 'Нет аккаунта?' }}
          <router-link :to="register ? '/login' : '/register'">{{
            register ? 'Войти' : 'Зарегистрироваться'
          }}</router-link>
        </div>
      </form>
    </div>
  </div>
</template>
