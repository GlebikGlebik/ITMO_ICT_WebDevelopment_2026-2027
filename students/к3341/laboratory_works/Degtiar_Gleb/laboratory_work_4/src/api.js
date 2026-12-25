import axios from 'axios'
import { reactive, ref } from 'vue'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000',
  timeout: 12000,
})
export const profile = ref(null)
export const message = ref('')
export const data = reactive({ clubs: [], climbers: [], mountains: [], ascents: [], participations: [] })
export const ready = ref(false)
let version = 0

export function forget() {
  version++
  sessionStorage.removeItem('token')
  profile.value = null
  ready.value = false
  for (const key of Object.keys(data)) data[key] = []
}
api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('token')
  if (token) config.headers.Authorization = 'Token ' + token
  return config
})
api.interceptors.response.use(
  (r) => r,
  (error) => {
    if (error.response?.status === 401 && error.config.headers.Authorization) {
      forget()
      message.value = 'Сеанс истёк. Войдите снова.'
      window.dispatchEvent(new Event('session-expired'))
    }
    return Promise.reject(error)
  },
)
export async function me() {
  profile.value = (await api.get('/auth/users/me/')).data
}
export async function load() {
  const current = ++version
  const keys = Object.keys(data)
  const responses = await Promise.all(keys.map((k) => api.get('/api/' + k + '/')))
  if (current !== version) return
  keys.forEach((key, i) => {
    data[key] = responses[i].data
  })
  ready.value = true
}
export function explain(error) {
  const r = error.response
  if (!r)
    return error.isAxiosError ? 'Сервер недоступен. Проверьте запуск Django и адрес API.' : error.message
  if (r.status === 403) return 'Для этой операции нужны права сотрудника.'
  if (r.status === 404) return 'Запись не найдена. Обновите страницу.'
  if (r.status >= 500) return 'Ошибка сервера. Повторите запрос позже.'
  if (r.data?.non_field_errors?.some?.((s) => s.includes('unique set')))
    return 'Этот участник уже есть в группе.'
  if (r.data?.non_field_errors?.some?.((s) => s.includes('log in'))) return 'Проверьте логин и пароль.'
  if (typeof r.data === 'object') return Object.values(r.data).flat().join(' ')
  return 'Не удалось выполнить запрос.'
}
