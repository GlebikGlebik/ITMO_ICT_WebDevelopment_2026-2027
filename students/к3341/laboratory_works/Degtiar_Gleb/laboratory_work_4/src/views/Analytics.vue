<script setup>
import { ref, watch } from 'vue'
import { api, data, explain } from '../api'
import { stamp, status } from '../resources'
const reports = {
  report: ['Хронология по вершинам', ['Вершина', 'Группа', 'Фактический старт', 'Участники']],
  groups: ['Группы за период', ['Группа', 'Вершина', 'Старт', 'Окончание', 'Участники', 'Статус']],
  climbers: ['Альпинисты за период', ['Альпинист', 'Клуб', 'Адрес']],
  visitors: ['Посещаемость вершин', ['Вершина', 'Уникальные альпинисты']],
  unvisited: ['Непосещённые вершины', ['Вершина', 'Страна', 'Район', 'Высота, м']],
  counts: ['Восхождения каждого альпиниста', ['Альпинист', 'Вершина', 'Восхождения']],
}
const type = ref('report'),
  start = ref('2026-01-01'),
  end = ref('2026-12-31')
const result = ref(null),
  total = ref(null),
  busy = ref(false),
  error = ref('')
const dated = () => ['report', 'groups', 'climbers'].includes(type.value)
const name = (list, id) => data[list].find((x) => x.id === id)?.name || '#' + id
function rows(key, items) {
  if (key === 'report')
    return items.mountains.flatMap((m) =>
      m.groups.length
        ? m.groups.map((g) => [m.mountain, g.group, stamp(g.start), g.members])
        : [[m.mountain, '—', '—', 0]],
    )
  return items.map((x) => {
    switch (key) {
      case 'groups':
        return [
          x.group_name,
          name('mountains', x.mountain),
          stamp(x.actual_start),
          stamp(x.actual_end),
          x.members.map((c) => c.name).join(', ') || '—',
          status(x),
        ]
      case 'climbers':
        return [x.name, name('clubs', x.club), x.address]
      case 'visitors':
        return [x.name, x.visitors]
      case 'unvisited':
        return [x.name, x.country, x.region, x.height]
      case 'counts':
        return [x.climber.name, x.mountain.name, x.count]
    }
  })
}
function clear() {
  result.value = null
  total.value = null
  error.value = ''
}
watch([type, start, end], clear)
async function run() {
  clear()
  if (dated() && end.value < start.value) {
    error.value = 'Окончание периода раньше начала.'
    return
  }
  busy.value = true
  try {
    const params = dated() ? { start: start.value, end: end.value } : {}
    const r = await api.get('/api/analytics/' + type.value + '/', { params })
    total.value = r.data.total_participations ?? null
    result.value = rows(type.value, r.data)
  } catch (e) {
    error.value = explain(e)
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <h1>Аналитика</h1>
  <form class="panel" @submit.prevent="run">
    <div class="filters">
      <label
        >Отчёт<select v-model="type" :disabled="busy">
          <option v-for="([title], key) in reports" :key="key" :value="key">{{ title }}</option>
        </select></label
      >
      <template v-if="dated()">
        <label>С<input type="date" v-model="start" required :disabled="busy" /></label>
        <label>По<input type="date" v-model="end" required :disabled="busy" /></label>
      </template>
      <v-btn type="submit" :loading="busy">Сформировать</v-btn>
    </div>
    <p>
      {{
        dated()
          ? 'Учитываются выходы, пересекающие выбранный период. Обе даты включены, время в UTC.'
          : 'Учитываются все фактически начатые восхождения за всё время.'
      }}
    </p>
    <div v-if="error" role="alert" class="error">{{ error }}</div>
  </form>
  <section v-if="result" class="panel flush">
    <div class="line">
      <h2>{{ reports[type][0] }}</h2>
      <b v-if="total !== null">Всего участий — {{ total }}</b>
    </div>
    <div v-if="result.length" class="scroll">
      <table>
        <thead>
          <tr>
            <th v-for="title in reports[type][1]" :key="title">{{ title }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, i) in result" :key="i">
            <td v-for="(cell, j) in row" :key="j">{{ cell }}</td>
          </tr>
        </tbody>
      </table>
    </div>
    <p v-else class="empty">Нет подходящих записей.</p>
  </section>
</template>
