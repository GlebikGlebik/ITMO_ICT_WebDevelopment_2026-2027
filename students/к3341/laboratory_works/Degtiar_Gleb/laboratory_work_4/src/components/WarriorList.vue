<script setup>
defineProps({ warriors: { type: Array, required: true } })
</script>
<template>
  <div class="scroll">
    <table>
      <thead>
        <tr>
          <th>Имя</th>
          <th>Раса</th>
          <th>Уровень</th>
          <th>Профессия</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in warriors" :key="row.id">
          <td>{{ row.name }}</td>
          <td>{{ row.race }}</td>
          <td>{{ row.level }}</td>
          <td>{{ row.profession.name }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
