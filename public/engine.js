import { questions, topics } from './questions.js'

const ids = Object.keys(questions)
export const modes = [
  { name: 'Tantangan Harian', count: 5 },
  { name: 'Tes Kilat', count: 5, icon: 'zap', hint: 'Tanpa batas waktu' },
  {
    name: 'Cari Bug',
    count: 4,
    icon: 'bug',
    hint: 'Perbaiki kode',
    pool: ids.filter((id) => questions[id].bug),
  },
  {
    name: 'Simulasi Ujian',
    count: 12,
    icon: 'clipboard-check',
    hint: 'Batas 15 menit',
    minutes: 15,
  },
  ...topics.map((name, i) => {
    const pool = ids.filter((id) => questions[id].topic === i)
    return { name, pool, count: pool.length }
  }),
]
export function day(time) {
  const d = new Date(time)
  // Use local calendar boundaries even on days with a clock change.
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000
}
function shuffle(input) {
  const a = input.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
export function createSession(mode, time = Date.now()) {
  const { pool = ids, count, minutes } = modes[mode]
  const selected =
    mode === 0
      ? Array.from(
          { length: count },
          (_, i) => pool[(day(time) * count + i) % pool.length],
        )
      : shuffle(pool).slice(0, count)
  return {
    mode,
    started: time,
    end: minutes ? time + minutes * 60000 : null,
    index: 0,
    items: selected.map((id) => ({
      id,
      order: shuffle(questions[id].choices.map((_, i) => i)),
      choice: null,
      locked: false,
      marked: false,
    })),
  }
}
export const expired = (s, time) => Boolean(s?.end && s.end <= time)
export const correct = (item) => item.choice === questions[item.id].answer
export function stats(items) {
  const hits = items.filter(correct).length
  return {
    hits,
    total: items.length,
    answered: items.filter((i) => i.choice !== null).length,
    marked: items.filter((i) => i.marked).length,
    percent: items.length ? Math.round((100 * hits) / items.length) : 0,
    xp: hits * 10,
  }
}
export function change(session, action, value, time = Date.now()) {
  if (!session || session.done || expired(session, time)) return false
  const item = session.items[session.index]
  switch (action) {
    case 'choose':
      if (item.locked || !item.order.includes(value)) return false
      item.choice = value
      break
    case 'check':
      if (session.end || item.choice === null || item.locked) return false
      item.locked = true
      break
    case 'mark':
      if (!session.end) return false
      item.marked = !item.marked
      break
    case 'jump':
      if (!Number.isInteger(value) || !session.items[value]) return false
      if (
        !session.end &&
        value > session.index &&
        (!item.locked || value !== session.index + 1)
      )
        return false
      session.index = value
      break
    default:
      return false
  }
  return true
}
export function complete(state, time = Date.now()) {
  const s = state.session
  if (!s || (!s.end && !s.items.every((i) => i.locked))) return false
  s.expired = expired(s, time)
  s.done = s.expired ? s.end : time
  state.history.unshift(s)
  state.session = null
  return true
}
export function summarize(history, time = Date.now()) {
  const items = history.flatMap((s) => s.items)
  const dates = new Set(history.map((s) => day(s.done)))
  let streak = 0,
    cursor = day(time)
  if (!dates.has(cursor)) cursor--
  while (dates.has(cursor--)) streak++
  const byTopic = topics.map((name, index) => {
    const attempts = items.filter((i) => questions[i.id].topic === index)
    return {
      name,
      index,
      ...stats(attempts),
      unique: new Set(attempts.filter(correct).map((i) => i.id)).size,
    }
  })
  return { ...stats(items), streak, byTopic }
}
