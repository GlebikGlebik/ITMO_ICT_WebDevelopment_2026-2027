<script setup>
import { ref, onMounted } from 'vue'
import { api, explain } from '../api'
import WarriorForm from '../components/WarriorForm.vue'
import WarriorList from '../components/WarriorList.vue'

const warriors = ref([]),
  choices = ref([]),
  error = ref(''),
  busy = ref(false)
async function fetchWarriors() {
  busy.value = true
  error.value = ''
  try {
    const [list, options] = await Promise.all([
      api.get('/api/warriors/professions/'),
      api.get('/api/warriors/choices/'),
    ])
    warriors.value = list.data
    choices.value = options.data
  } catch (e) {
    error.value = explain(e)
  } finally {
    busy.value = false
  }
}
onMounted(fetchWarriors)
</script>
<template>
  <div class="topline">
    <h1>Воины</h1>
    <router-link to="/hi">Первый компонент →</router-link>
  </div>
  <WarriorForm :choices="choices" @created="fetchWarriors" />
  <section class="panel flush">
    <div class="line">
      <h2>Список воинов</h2>
      <v-btn @click="fetchWarriors" :loading="busy">Обновить</v-btn>
    </div>
    <div v-if="error" class="error">{{ error }}</div>
    <WarriorList v-else :warriors="warriors" />
  </section>
</template>
