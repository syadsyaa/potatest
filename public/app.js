import {
  change,
  complete,
  createSession,
  expired,
  modes,
  stats,
  summarize,
} from './engine.js'
import { key, empty, decode } from './storage.js'
import * as views from './views.js'

const main = document.querySelector('main')
const dialog = document.querySelector('dialog')
const notice = document.querySelector('#notice')
let state = empty(),
  page = 'home',
  persistent = true
function warn(message) {
  notice.textContent = message
}
function unavailable() {
  persistent = false
  warn(
    'Penyimpanan tidak tersedia. Progres baru hanya bertahan selama halaman ini terbuka.',
  )
}
function load() {
  try {
    state = decode(localStorage.getItem(key))
  } catch (error) {
    if (error.name === 'SecurityError') {
      unavailable()
      return
    }
    warn(
      'Progres lama tidak dapat dibaca. Sesi baru akan menggunakan data kosong.',
    )
    state = empty()
  }
}
function save() {
  if (!persistent) return
  try {
    localStorage.setItem(key, JSON.stringify(state))
  } catch {
    unavailable()
  }
}
function render(next, reviewIndex = 0) {
  page = next
  const summary = summarize(state.history)
  document.querySelector('header').innerHTML = views.header(page, summary)
  if (page === 'quiz') {
    main.innerHTML = views.quiz(state.session)
    updateClock()
  } else {
    main.innerHTML =
      (page === 'result'
        ? views.result(state.history[reviewIndex])
        : views[page](state, summary)) +
      '<div class="foot">' +
      (persistent
        ? 'Progres tersimpan di browser ini.'
        : 'Progres hanya tersedia selama halaman ini terbuka.') +
      '</div>'
  }
  main.focus({ preventScroll: true })
  window.scrollTo(0, 0)
}
function ask(title, text, label, confirm) {
  dialog.innerHTML =
    '<h3 id="prompt"></h3><p id="info"></p><div class="row">' +
    views.button('Batal', 'cancel', 'link') +
    views.button(label, 'confirm') +
    '</div>'
  dialog.querySelector('h3').textContent = title
  dialog.querySelector('p').textContent = text
  dialog.querySelector('[data-action="confirm"]').onclick = () => {
    dialog.close()
    if (!checkDeadline()) confirm()
  }
  dialog.querySelector('[data-action="cancel"]').onclick = () => dialog.close()
  dialog.showModal()
}
function start(mode) {
  if (state.session?.mode === mode) return render('quiz')
  const { name, count, minutes } = modes[mode]
  const warning = state.session
    ? 'Sesi ' +
      modes[state.session.mode].name +
      ' yang belum selesai akan diganti. '
    : ''
  const rules = minutes
    ? `Waktu ${minutes} menit terus berjalan meski kamu keluar. Tandai soal untuk ditinjau. Jawaban dikumpulkan otomatis saat waktu habis.`
    : 'Tanpa batas waktu. Setelah memilih, tekan Periksa untuk membaca pembahasan. Setiap jawaban benar bernilai 10 XP.'
  ask(name, warning + count + ' soal. ' + rules, 'Mulai', () => {
    state.session = createSession(mode)
    save()
    render('quiz')
  })
}
function finish(time = Date.now()) {
  if (!complete(state, time)) return
  save()
  render('result')
}
function submit() {
  const s = state.session
  if (!s.end) return finish()
  const { answered, total, marked } = stats(s.items)
  ask(
    'Kumpulkan ujian?',
    `${total - answered} soal kosong dan ${marked} ditandai. Soal kosong dihitung salah.`,
    'Kumpulkan',
    () => finish(),
  )
}
function updateClock() {
  const clock = document.querySelector('#time')
  if (!clock || !state.session?.end) return
  const seconds = Math.max(
    0,
    Math.ceil((state.session.end - Date.now()) / 1000),
  )
  clock.textContent =
    Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
}
function checkDeadline() {
  const time = Date.now()
  if (!expired(state.session, time)) return false
  dialog.close()
  finish(time)
  return true
}
function reset() {
  ask(
    'Hapus progres lokal?',
    'Semua hasil, XP dan sesi aktif di browser ini akan hilang. Tindakan ini tidak bisa dibatalkan.',
    'Hapus',
    () => {
      try {
        localStorage.removeItem(key)
        persistent = true
        warn('')
      } catch {
        unavailable()
      }
      state = empty()
      render('progress')
    },
  )
}
document.addEventListener('click', (event) => {
  const el = event.target.closest('button[data-action]')
  if (!el || el.closest('dialog') || checkDeadline()) return
  const [action, raw] = el.dataset.action.split(':')
  const value = Number(raw)
  switch (action) {
    case 'home':
    case 'bank':
    case 'progress':
    case 'quiz':
      return render(action)
    case 'review':
      return render('result', value)
    case 'start':
      return start(value)
    case 'reset':
      return reset()
    case 'submit':
      return submit()
  }
  if (!change(state.session, action, value)) return
  save()
  if (action === 'jump') return render('quiz')
  main.innerHTML = views.quiz(state.session)
  updateClock()
  const focus =
    action === 'check'
      ? '.feedback'
      : action === 'mark'
        ? '[data-action="mark"]'
        : '.option[aria-pressed="true"]'
  const target = main.querySelector(focus)
  target.focus({ preventScroll: true })
  if (action === 'check') target.scrollIntoView({ block: 'nearest' })
})
function restore() {
  load()
  dialog.close()
  if (!checkDeadline()) render(state.session ? 'quiz' : 'home')
}
window.addEventListener('storage', (event) => {
  if (persistent && (event.key === key || event.key === null)) restore()
})
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && !checkDeadline()) updateClock()
})
restore()
setInterval(() => {
  if (state.session?.end && !checkDeadline()) updateClock()
}, 500)
