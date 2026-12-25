// У каждого поля заданы ключ сериализатора, подпись, тип и необязательность.
const result = ['success', 'Результат', 'result', true]
const details = ['details', 'Подробности', 'textarea', true]
const country = ['country', 'Страна']
export const resources = {
  ascents: {
    title: 'Восхождения',
    add: 'Новое восхождение',
    fields: [
      ['group_name', 'Название группы'],
      ['organizer', 'Клуб-организатор', 'clubs'],
      ['mountain', 'Вершина', 'mountains'],
      ['route', 'Маршрут'],
      ['planned_start', 'Начало по плану', 'datetime-local'],
      ['planned_end', 'Окончание по плану', 'datetime-local'],
      ['planned_duration', 'Длительность по плану', 'duration'],
      ['actual_start', 'Фактическое начало', 'datetime-local', true],
      ['actual_end', 'Фактическое окончание', 'datetime-local', true],
      result,
      details,
    ],
    columns: ['group_name', 'mountain', 'planned_start', 'members', 'status'],
  },
  participations: {
    title: 'Участие в группах',
    add: 'Добавить участника',
    fields: [
      ['ascent', 'Восхождение', 'ascents'],
      ['climber', 'Альпинист', 'climbers'],
      result,
      ['incident', 'Происшествие', 'text', true],
      details,
    ],
    columns: ['ascent', 'climber', 'success', 'incident'],
  },
  climbers: {
    title: 'Альпинисты',
    add: 'Добавить альпиниста',
    fields: [
      ['name', 'ФИО'],
      ['club', 'Клуб', 'clubs'],
      ['address', 'Адрес'],
    ],
    columns: ['name', 'club', 'address'],
  },
  mountains: {
    title: 'Вершины',
    add: 'Добавить вершину',
    fields: [['name', 'Название'], ['height', 'Высота, м', 'number'], country, ['region', 'Район']],
    columns: ['name', 'height', 'country', 'region'],
  },
  clubs: {
    title: 'Клубы',
    add: 'Добавить клуб',
    fields: [
      ['name', 'Название'],
      country,
      ['city', 'Город'],
      ['contact', 'Контактное лицо'],
      ['email', 'Электронная почта', 'email'],
      ['phone', 'Телефон', 'tel'],
    ],
    columns: ['name', 'country', 'city', 'contact', 'phone'],
  },
}
export function label(kind, key) {
  return (
    resources[kind].fields.find((f) => f[0] === key)?.[1] ||
    { members: 'Участники', status: 'Статус', climbers: 'Альпинисты' }[key]
  )
}
export function stamp(value) {
  return value
    ? new Date(value).toLocaleString('ru-RU', {
        timeZone: 'UTC',
        dateStyle: 'short',
        timeStyle: 'short',
      })
    : '—'
}
export function status(row) {
  if (row.success === true) return 'Успешно'
  if (row.success === false) return 'Без успеха'
  if (row.actual_end) return 'Завершено'
  return row.actual_start ? 'В пути' : 'В плане'
}
export function nameOf(kind, item) {
  return kind === 'ascents' ? item.group_name + ' · ' + stamp(item.planned_start) : item.name
}
export function display(kind, row, key, data) {
  const v = row[key]
  if (key === 'status') return status(row)
  if (key === 'success') return v == null ? 'Не определён' : status(row)
  if (Array.isArray(v)) return v.map((item) => item.name).join(', ') || '—'
  if (v == null || v === '') return '—'
  const type = resources[kind].fields.find((f) => f[0] === key)?.[2]
  if (type === 'datetime-local') return stamp(v)
  if (type in resources) {
    const item = data[type].find((x) => x.id === v)
    return item ? nameOf(type, item) : '#' + v
  }
  return v
}
export function editData(kind, row) {
  return Object.fromEntries(
    resources[kind].fields.map(([key, , type]) => {
      let v = row?.[key]
      if (type === 'datetime-local' && v) v = new Date(v).toISOString().slice(0, 19)
      return [key, v ?? (type === 'result' ? null : '')]
    }),
  )
}
export function payload(kind, draft) {
  const body = { ...draft }
  for (const [k, , type] of resources[kind].fields) {
    if (type === 'datetime-local') body[k] = body[k] ? body[k] + 'Z' : null
    if (typeof body[k] === 'string') body[k] = body[k].trim()
  }
  if (kind === 'ascents') {
    for (const k of ['planned', 'actual']) {
      const start = body[k + '_start'],
        end = body[k + '_end']
      if (end && (!start || Date.parse(end) <= Date.parse(start))) {
        throw new Error('Проверьте даты. Окончание должно быть позже начала.')
      }
    }
    if (body.success !== null && !body.actual_end)
      throw new Error('Укажите фактическое окончание восхождения.')
  }
  return body
}
