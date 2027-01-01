import test from 'node:test'
import assert from 'node:assert/strict'
import {
  createSession,
  complete,
  change,
  stats,
  summarize,
  modes,
  day,
} from '../public/engine.js'
import { questions } from '../public/questions.js'
import { decode } from '../public/storage.js'
const time = new Date(2026, 7, 8, 12).getTime()
const ids = (s) => s.items.map((i) => i.id)
test('valid question data and shuffled choices in all eight modes', () => {
  for (const q of Object.values(questions)) {
    assert.equal(new Set(q.choices).size, 4)
    assert.ok(q.choices[q.answer] && q.prompt && q.why && q.code)
  }
  modes.forEach((mode, i) => {
    const s = createSession(i, time)
    assert.equal(new Set(ids(s)).size, [5, 5, 4, 12, 4, 4, 4, 4][i])
    for (const item of s.items) {
      assert.deepEqual([...item.order].sort(), [0, 1, 2, 3])
      if (i >= 4) assert.equal(questions[item.id].topic, i - 4)
      if (i === 2) assert.ok(questions[item.id].bug)
    }
  })
})
test('daily selection stable within local day, rotates tomorrow', () => {
  const daily = (t) => ids(createSession(0, t))
  assert.deepEqual(daily(time), daily(time + 1000))
  assert.notDeepEqual(daily(time), daily(time + 86400000))
})
test('practice requires checking, prevents answer changes and skips, grants XP once', () => {
  const s = createSession(1, time),
    state = { session: s, history: [] }
  assert.equal(change(s, 'check'), false)
  assert.equal(change(s, 'jump', 1), false)
  assert.equal(complete(state), false)
  for (const [i, item] of s.items.entries()) {
    assert.ok(change(s, 'jump', i))
    assert.ok(change(s, 'choose', questions[item.id].answer))
    assert.ok(change(s, 'check'))
    assert.equal(change(s, 'choose', 1), false)
  }
  assert.ok(complete(state, time))
  assert.equal(complete(state, time), false)
  assert.equal(summarize(state.history, time).xp, 50)
})
test('exam permits review and edits, not early feedback or late answers', () => {
  const s = createSession(3, time),
    state = { session: s, history: [] }
  assert.equal(s.end, time + 900000)
  assert.ok(change(s, 'jump', 9, time))
  assert.ok(change(s, 'mark', null, time))
  assert.ok(change(s, 'choose', 1, time))
  assert.ok(change(s, 'choose', questions[s.items[9].id].answer, s.end - 1))
  assert.equal(change(s, 'check', null, time), false)
  assert.equal(change(s, 'choose', 2, s.end), false)
  assert.ok(complete(state, s.end + 10000000))
  assert.equal(s.done, s.end)
  assert.ok(s.expired)
  assert.deepEqual(stats(s.items), {
    hits: 1,
    total: 12,
    answered: 1,
    marked: 1,
    percent: 8,
    xp: 10,
  })
})
test('streak counts consecutive days, accuracy and topic coverage differ', () => {
  const item = { id: 'concat', choice: questions.concat.answer }
  const h = [time, time, time - 86400000].map((done) => ({
    items: [item],
    done,
  }))
  h[0].items.push({ ...item, choice: null })
  const summary = summarize(h, time)
  assert.equal(summary.streak, 2)
  assert.equal(summary.percent, 75)
  assert.equal(summary.byTopic[0].unique, 1)
  assert.equal(summarize(h, time + 2 * 86400000).streak, 0)
  assert.equal(day(time), day(time + 60000))
})
test('restore keeps exact choice order, rejects incompatible data', () => {
  const data = { session: createSession(3, time), history: [] }
  assert.deepEqual(decode(JSON.stringify(data)), data)
  data.session.items[0].id = 'missing'
  assert.throws(() => decode(JSON.stringify(data)))
  assert.throws(() => decode('bad json'))
})
