<script setup>
import { ref } from 'vue'
import { api, message, explain } from '../api'
defineProps({ choices: Array })
const emit = defineEmits(['created'])
const initial = () => ({ name: '', race: '', level: 1, profession: '', skills: [] })
const draft = ref(initial()),
  busy = ref(false),
  error = ref('')
async function create() {
  busy.value = true
  error.value = ''
  try {
    await api.post('/api/warriors/', draft.value)
    draft.value = initial()
    message.value = 'Воин добавлен'
    emit('created')
  } catch (e) {
    error.value = explain(e)
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <form class="panel" @submit.prevent="create">
    <h2>Новый воин</h2>
    <div class="grid">
      <label>Имя<input v-model.trim="draft.name" required maxlength="100" /></label>
      <label>Раса<input v-model.trim="draft.race" required maxlength="60" /></label>
      <label>Уровень<input type="number" v-model="draft.level" min="1" required /></label>
      <label
        >Профессия<select v-model="draft.profession" required>
          <option value="" disabled>Выберите профессию</option>
          <option v-for="item in choices" :key="item.id" :value="item.id">{{ item.name }}</option>
        </select></label
      >
    </div>
    <p v-if="!choices.length">
      Для создания воина нужна профессия. В чистой учебной базе загрузите фикстуру demo.
    </p>
    <div v-if="error" role="alert" class="error">{{ error }}</div>
    <v-btn type="submit" :loading="busy" :disabled="!choices.length">Создать</v-btn>
  </form>
</template>
