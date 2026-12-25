<script setup>
import { ref, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Plus, Search, Pencil, Trash2, X, UsersRound } from 'lucide-vue-next'
import { data, load, api, explain, message } from '../api'
import { resources, display, label, nameOf, editData, payload } from '../resources'

const { kind } = defineProps({ kind: String })
const config = resources[kind]
const route = useRoute(),
  router = useRouter()
const search = ref(''),
  mode = ref(''),
  selected = ref(null),
  draft = ref({})
const error = ref(''),
  refreshError = ref(''),
  busy = ref(false)
const group = ref('')
const related = { ascents: 'members', clubs: 'climbers' }[kind]
const fields = [...config.fields.map((f) => f[0]), ...(related ? [related] : [])]
const cell = (row, key) => display(kind, row, key, data)
const rows = computed(() =>
  data[kind]
    .filter((row) => {
      if (group.value && row.ascent !== group.value) return false
      return fields.some((key) =>
        String(cell(row, key)).toLowerCase().includes(search.value.trim().toLowerCase()),
      )
    })
    .sort((a, b) => b.id - a.id),
)
const heading = computed(
  () =>
    ({
      view: selected.value && cell(selected.value, config.columns[0]),
      edit: selected.value ? 'Редактирование' : config.add,
      remove: 'Удалить запись?',
    })[mode.value],
)

function open(action, row = null) {
  error.value = ''
  selected.value = row
  draft.value = editData(kind, row)
  if (group.value && !row) draft.value.ascent = group.value
  mode.value = action
}
watch(
  () => route.query,
  (q) => {
    if (kind === 'participations') group.value = Number(q.group) || ''
    if (q.new) open('edit')
    if (q.view) {
      const row = data[kind].find((x) => x.id === Number(q.view))
      if (row) open('view', row)
    }
  },
  { immediate: true },
)
function close() {
  mode.value = ''
  if (route.query.view || route.query.new) router.replace(route.path)
}
async function reload() {
  refreshError.value = ''
  try {
    await load()
  } catch (e) {
    refreshError.value = explain(e)
  }
}
async function apply() {
  busy.value = true
  error.value = ''
  try {
    const url = '/api/' + kind + '/'
    const detail = url + selected.value?.id + '/'
    if (mode.value === 'remove') await api.delete(detail)
    else if (selected.value) await api.patch(detail, payload(kind, draft.value))
    else await api.post(url, payload(kind, draft.value))
    message.value = mode.value === 'remove' ? 'Запись удалена' : 'Запись сохранена'
    close()
    await reload()
  } catch (e) {
    error.value = explain(e)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="topline">
    <h1>{{ config.title }}</h1>
    <v-btn :disabled="busy || !!refreshError" @click="open('edit')"><Plus />{{ config.add }}</v-btn>
  </div>
  <div v-if="refreshError" class="error">
    Изменения отправлены, список устарел. {{ refreshError }}
    <button @click="reload">Обновить</button>
  </div>
  <section v-else class="panel flush">
    <div class="tools">
      <div class="search">
        <Search /><input
          v-model="search"
          aria-label="Поиск"
          type="search"
          placeholder="Поиск по записям"
        />
      </div>
      <select v-if="kind === 'participations'" v-model="group" aria-label="Фильтр по группе">
        <option value="">Все группы</option>
        <option v-for="row in data.ascents" :value="row.id" :key="row.id">
          {{ nameOf('ascents', row) }}
        </option>
      </select>
      <span>Записей — {{ rows.length }}</span>
    </div>
    <div class="scroll">
      <table>
        <thead>
          <tr>
            <th v-for="k in config.columns" :key="k">{{ label(kind, k) }}</th>
            <th>Действия</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in rows" :key="row.id">
            <td v-for="(k, i) in config.columns" :key="k">
              <button v-if="i === 0" class="link" @click="open('view', row)">{{ cell(row, k) }}</button>
              <span
                v-else-if="k === 'status' || k === 'success'"
                class="badge"
                :data-state="row.success"
                >{{ cell(row, k) }}</span
              >
              <template v-else>{{ cell(row, k) }}</template>
            </td>
            <td>
              <div class="actions">
                <router-link
                  v-if="kind === 'ascents'"
                  :to="'/participations?group=' + row.id"
                  aria-label="Состав группы"
                  title="Состав группы"
                  ><UsersRound
                /></router-link>
                <button aria-label="Изменить" title="Изменить" @click="open('edit', row)">
                  <Pencil />
                </button>
                <button aria-label="Удалить" title="Удалить" @click="open('remove', row)">
                  <Trash2 />
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <p v-if="!rows.length" class="empty">
      {{ search ? 'По запросу ничего не найдено.' : 'Записей пока нет.' }}
    </p>
  </section>
  <v-dialog
    :model-value="!!mode"
    :persistent="busy"
    max-width="680"
    scrollable
    @update:model-value="(v) => !v && close()"
  >
    <v-card rounded="xl" class="modal" aria-labelledby="modal-heading">
      <div class="line">
        <h2 id="modal-heading">{{ heading }}</h2>
        <button aria-label="Закрыть" :disabled="busy" @click="close"><X /></button>
      </div>
      <v-card-text>
        <dl v-if="mode === 'view' && selected">
          <template v-for="key in fields" :key="key"
            ><dt>{{ label(kind, key) }}</dt>
            <dd>{{ cell(selected, key) }}</dd></template
          >
        </dl>
        <p v-else-if="mode === 'remove' && selected">
          Запись «{{ cell(selected, config.columns[0]) }}» будет удалена.
          <span v-if="kind === 'ascents'">Также удалятся записи об участии в этой группе.</span>
        </p>
        <form v-else-if="mode === 'edit'" class="grid" id="entry" @submit.prevent="apply">
          <p v-if="kind === 'ascents'" class="wide">
            Время указано в UTC. Для запланированного выхода оставьте фактические даты пустыми.
          </p>
          <label
            v-for="[key, title, type, optional] in config.fields"
            :key="key"
            :class="{ wide: type === 'textarea' }"
          >
            {{ title }}{{ optional ? '' : ' *' }}
            <select v-if="resources[type]" v-model="draft[key]" required>
              <option value="" disabled>
                {{
                  data[type].length
                    ? 'Выберите из списка'
                    : 'Сначала заполните раздел «' + resources[type].title + '»'
                }}
              </option>
              <option v-for="x in data[type]" :key="x.id" :value="x.id">
                {{ nameOf(type, x) }} · №{{ x.id }}
              </option>
            </select>
            <select v-else-if="type === 'result'" v-model="draft[key]">
              <option :value="null">Не определён</option>
              <option :value="true">Успешно</option>
              <option :value="false">Без успеха</option>
            </select>
            <textarea v-else-if="type === 'textarea'" v-model="draft[key]" rows="3"></textarea>
            <input
              v-else
              v-model="draft[key]"
              :type="type === 'duration' ? 'text' : type || 'text'"
              :required="!optional"
              :step="type === 'datetime-local' ? 1 : undefined"
              :min="type === 'number' ? 1 : undefined"
              :placeholder="type === 'duration' ? 'Например, 2 00:00:00' : ''"
            />
            <small v-if="type === 'duration'">Дни и время в формате Д ЧЧ:ММ:СС</small>
          </label>
        </form>
        <div v-if="error" class="error" role="alert">{{ error }}</div>
      </v-card-text>
      <div class="buttons">
        <v-btn color="#eef3f3" :disabled="busy" @click="close">{{
          mode === 'view' ? 'Закрыть' : 'Отмена'
        }}</v-btn>
        <v-btn v-if="mode === 'view'" @click="open('edit', selected)">Изменить</v-btn>
        <v-btn v-if="mode === 'edit'" type="submit" form="entry" :loading="busy">Сохранить</v-btn>
        <v-btn v-if="mode === 'remove'" color="error" :loading="busy" @click="apply">Удалить</v-btn>
      </div>
    </v-card>
  </v-dialog>
</template>
