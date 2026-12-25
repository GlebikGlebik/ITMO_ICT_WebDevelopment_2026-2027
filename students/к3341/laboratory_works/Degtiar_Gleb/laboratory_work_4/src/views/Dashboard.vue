<script setup>
import { computed } from 'vue'
import { Route, Flag, MountainSnow, UsersRound, Plus, ArrowUpRight, ChevronRight } from 'lucide-vue-next'
import { data } from '../api'
import { display } from '../resources'
const cards = [
  ['ascents', 'Восхождения', Route],
  ['climbers', 'Альпинисты', UsersRound],
  ['mountains', 'Вершины', MountainSnow],
  ['clubs', 'Клубы', Flag],
]
const peaks = computed(() => [...data.mountains].sort((a, b) => b.height - a.height).slice(0, 4))
const recent = computed(() =>
  [...data.ascents]
    .sort((a, b) => Date.parse(b.planned_start) - Date.parse(a.planned_start))
    .slice(0, 5),
)
</script>
<template>
  <section class="banner">
    <div>
      <small>Обзор клуба</small>
      <h1>Журнал восхождений</h1>
      <v-btn to="/ascents?new=1" color="white"><Plus />Новое восхождение</v-btn>
    </div>
  </section>
  <div class="cards">
    <router-link v-for="[key, name, icon] in cards" :to="'/' + key" :key="key" class="panel metric">
      <div class="tile"><component :is="icon" /></div>
      <div>
        <strong>{{ data[key].length }}</strong
        ><span>{{ name }}</span>
      </div>
      <ArrowUpRight />
    </router-link>
  </div>
  <div class="overview">
    <section class="panel flush">
      <div class="line">
        <h2>Восхождения</h2>
        <router-link to="/ascents">Все записи <ChevronRight /></router-link>
      </div>
      <div class="scroll">
        <table>
          <thead>
            <tr>
              <th>Группа</th>
              <th>Вершина</th>
              <th>Старт по плану</th>
              <th>Статус</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in recent" :key="row.id">
              <td>
                <router-link :to="'/ascents?view=' + row.id">{{ row.group_name }}</router-link>
              </td>
              <td>{{ display('ascents', row, 'mountain', data) }}</td>
              <td>{{ display('ascents', row, 'planned_start', data).split(',')[0] }}</td>
              <td>
                <span class="badge" :data-state="row.success">{{
                  display('ascents', row, 'status', data)
                }}</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-if="!recent.length" class="empty">Добавьте первое восхождение.</p>
    </section>
    <section class="panel flush">
      <div class="line">
        <h2>Вершины</h2>
        <router-link to="/mountains">Все <ChevronRight /></router-link>
      </div>
      <router-link v-for="item in peaks" :key="item.id" class="peak" :to="'/mountains?view=' + item.id">
        <div class="thumb"></div>
        <div>
          {{ item.name }}<small>{{ item.region }}</small>
        </div>
        <b>{{ item.height }} м</b>
      </router-link>
      <p v-if="!peaks.length" class="empty">Справочник пуст.</p>
    </section>
  </div>
</template>
