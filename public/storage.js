import { questions } from './questions.js'
import { modes } from './engine.js'

export const key = 'potatest:v1'
export const empty = () => ({ session: null, history: [] })

function validSession(s) {
  if (
    !s ||
    !Number.isInteger(s.mode) ||
    !modes[s.mode] ||
    !Number.isSafeInteger(s.started)
  )
    return false
  if (s.end !== (s.mode === 3 ? s.started + 900000 : null)) return false
  return (
    Array.isArray(s.items) &&
    s.items.length > 0 &&
    Number.isInteger(s.index) &&
    Boolean(s.items[s.index]) &&
    s.items.every(
      (i) =>
        i &&
        typeof i.id === 'string' &&
        Object.hasOwn(questions, i.id) &&
        Array.isArray(i.order) &&
        i.order.length === 4 &&
        [0, 1, 2, 3].every((n) => i.order.includes(n)) &&
        (i.choice === null ? !i.locked : i.order.includes(i.choice)) &&
        typeof i.locked === 'boolean' &&
        typeof i.marked === 'boolean',
    )
  )
}
export function decode(raw) {
  if (!raw) return empty()
  const data = JSON.parse(raw)
  if (
    !(
      data.session === null ||
      (validSession(data.session) && !data.session.done)
    ) ||
    !Array.isArray(data.history) ||
    !data.history.every((s) => validSession(s) && Number.isSafeInteger(s.done))
  )
    throw Error('Invalid progress')
  return data
}
