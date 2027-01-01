import { topics, questions } from './questions.js'
import { modes, correct, stats, day } from './engine.js'

const colors = ['#ffcf45', '#89e1c5', '#ff98a8', '#bfaffc']
const icons = ['braces', 'layers', 'code-xml', 'clock-3']
const date = (t) =>
  new Date(t).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
const escape = (text) =>
  String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
const icon = (name) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24"><use href="./assets/icons.svg#${name}"></use></svg>`
const arrow = icon('arrow-right')
const art = (name, i) =>
  `<span class="art" style="--c:${colors[i]}">${icon(name)}</span>`
const bar = (count, max) =>
  `<div class="track" aria-hidden="true"><b style="width:${(100 * count) / max}%"></b></div>`
export const button = (label, action, cls = 'btn', disabled = false) =>
  `<button data-action="${action}" class="${cls}" ${disabled ? 'disabled' : ''}>${label}</button>`

export function header(page, summary, account) {
  const tabs = [
    ['home', 'house', 'Beranda'],
    ['bank', 'library', 'Bank Soal'],
    ['progress', 'chart-no-axes-column', 'Progres'],
  ]
  return `<div class="wrap">
 <button class="brand" data-action="home"><img src="./assets/tato-sprout.png" alt=""><b>Pota<span>Test</span></b></button>
 <nav aria-label="Menu utama">${tabs.map(([id, image, title]) => `<button data-action="${id}" ${page === id ? 'aria-current="page" class="on"' : ''}>${icon(image)}${title}</button>`).join('')}${account ? button(account, 'account', 'account-btn') : ''}</nav>
 <div class="legend">${button(icon('flame') + summary.streak + ' hari', 'progress', 'stat')}${button(icon('star') + summary.xp + ' XP', 'progress', 'stat')}</div></div>`
}
function resume(s) {
  if (!s) return ''
  return button(
    `${icon('play')}${modes[s.mode].name} · ${stats(s.items).answered}/${s.items.length} dijawab<span class="grow"></span>Lanjut ${arrow}`,
    'quiz',
    'line',
  )
}
function topicRows(rows) {
  return rows
    .map(({ name, index, unique }) => {
      const total = modes[index + 4].count
      return button(
        `${art(icons[index], index)}<span class="grow">${name}</span>${bar(unique, total)}<span class="sub">${unique}/${total} benar</span>${icon('chevron-right')}`,
        'start:' + (index + 4),
        'line',
      )
    })
    .join('')
}
export function home({ history, session }, summary) {
  const today = Date.now()
  const daily = history.findIndex(
    (s) => s.mode === 0 && day(s.started) === day(today),
  )
  const ongoing = session?.mode === 0
  const message = ongoing
    ? stats(session.items).answered +
      ' dari 5 soal dijawab. Lanjutkan bersama Tato!'
    : daily >= 0
      ? 'Tuntas! Kamu menjawab ' +
        stats(history[daily].items).hits +
        ' dari 5 soal dengan benar.'
      : 'Uji logika JavaScript kamu lewat 5 soal pilihan Tato.'
  const action = ongoing ? 'quiz' : daily >= 0 ? 'review:' + daily : 'start:0'
  const label = ongoing
    ? 'Lanjutkan'
    : daily >= 0
      ? 'Lihat hasil'
      : 'Mulai tantangan'
  return `<section class="hero">
 <img src="./assets/tato-coding.webp" alt="Tato memakai headphone sambil menulis kode di laptop">
 <div class="eyebrow">${icon('calendar-days')}${new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' })}</div>
 <h1>Tantangan <span>Harian</span></h1><p>${message}</p>
 <div class="legend">${button(label + arrow, action, 'btn yellow')}<span>${icon('clock-3')} ± 5 menit</span></div>
 </section>
 <div class="row section"><h2>Mode latihan</h2></div>${ongoing ? '' : resume(session)}
 <div class="grid">${modes
   .slice(1, 4)
   .map(
     (mode, i) => `<button class="card" data-action="start:${i + 1}">
 <span class="row"><img src="./assets/tato-${mode.mascot}.webp" alt=""><span class="arr">${icon('arrow-up-right')}</span></span>
 <h3>${mode.name}</h3><span class="sub">${mode.count} soal · ${mode.hint}</span></button>`,
   )
   .join('')}</div>
 <div class="row section"><h2>Latihan per topik</h2>${button('Lihat semua' + arrow, 'bank', 'link')}</div>
 ${topicRows(summary.byTopic.slice(0, 2))}`
}
export function bank({ session }, summary) {
  return `<div class="intro"><h1>Bank Soal</h1><p>${Object.keys(questions).length} soal dalam ${topics.length} topik. Pilih topik untuk berlatih tanpa batas waktu.</p></div>
 ${resume(session)}${topicRows(summary.byTopic)}<p class="small">Progres menghitung soal unik yang pernah kamu jawab benar.</p>`
}
function numbers(s) {
  const buttons = s.items.map((item, i) => {
    const active = i === s.index,
      answered = item.choice !== null
    return `<button data-action="jump:${i}" class="${active ? 'active' : ''} ${answered ? 'right' : ''} ${item.marked ? 'marked' : ''}" aria-label="Soal ${i + 1}, ${answered ? 'terjawab' : 'kosong'}${item.marked ? ', ditandai' : ''}" ${active ? 'aria-current="step"' : ''}>${i + 1}</button>`
  })
  return `<div class="numbers">${buttons.join('')}</div>
 <div class="row"><small>✓ Terjawab · ⚑ Ditandai</small>${button('Kumpulkan sekarang', 'submit', 'link')}</div>`
}
export function quiz(s) {
  const item = s.items[s.index],
    q = questions[item.id],
    exam = !!s.end,
    last = s.index === s.items.length - 1
  const count = exam
    ? stats(s.items).answered
    : s.items.filter((x) => x.locked).length
  const options = item.order
    .map((option, j) => {
      const chosen = item.choice === option,
        right = option === q.answer
      const cls = item.locked
        ? right
          ? 'right'
          : chosen
            ? 'wrong'
            : ''
        : chosen
          ? 'chosen'
          : ''
      return `<button aria-pressed="${chosen}" ${item.locked ? 'disabled' : ''} class="option ${cls}" data-action="choose:${option}"><b>${'ABCD'[j]}</b>${escape(q.choices[option])}${item.locked && (right || chosen) ? icon(right ? 'check' : 'x') : ''}</button>`
    })
    .join('')
  const feedback = correct(item)
    ? 'Tepat!'
    : 'Jawaban benar · ' + escape(q.choices[q.answer])
  const previous = exam
    ? button(
        icon('flag') + (item.marked ? 'Ditandai' : 'Tandai'),
        'mark',
        item.marked ? 'tag' : 'link',
      )
    : button('Sebelumnya', 'jump:' + (s.index - 1), 'link', !s.index)
  const next =
    !exam && !item.locked
      ? button('Periksa', 'check', 'btn', item.choice === null)
      : last
        ? button(exam ? 'Kumpulkan' : 'Lihat hasil', 'submit')
        : button('Berikutnya' + arrow, 'jump:' + (s.index + 1))
  return `<div class="quiz"><div class="row">${button(icon('arrow-left') + 'Simpan & keluar', 'home', 'link')}<b>${modes[s.mode].name}</b>
 ${exam ? '<span class="tag">' + icon('clock-3') + '<span id="time" role="timer"></span></span>' : '<span class="sub">Tanpa timer</span>'}</div>
 ${bar(count, s.items.length)}
 <div class="panel"><div class="row"><span class="eyebrow">Soal ${s.index + 1} dari ${s.items.length}</span><span class="tag">${topics[q.topic]}</span></div>
 <h2>${escape(q.prompt)}</h2><pre><code>${escape(q.code)}</code></pre>${options}
 ${item.locked ? `<div role="status" tabindex="-1" class="feedback ${correct(item) ? 'right' : 'wrong'}"><b>${feedback}</b><p>${escape(q.why)}</p></div>` : ''}</div>
 <div class="row">${previous}${next}</div>${exam ? numbers(s) : ''}</div>`
}
export function result(s) {
  const { hits, total, percent, xp } = stats(s.items)
  return `<div class="quiz">${button(icon('arrow-left') + 'Beranda', 'home', 'link')}
 <section class="panel summary"><img src="./assets/tato-sprout.png" alt="Tato"><p>${modes[s.mode].name} · ${date(s.done)}</p>
 <h1>${hits} / ${total} benar</h1><p>${s.expired ? 'Waktu habis. ' : ''}Skor ${percent}% · +${xp} XP</p>
 <div class="legend">${button('Coba lagi', 'start:' + s.mode)}${button('Lihat progres' + arrow, 'progress', 'link')}</div></section>
 <h2>Pembahasan</h2>${s.items
   .map((item, j) => {
     const q = questions[item.id]
     return `<details ${correct(item) ? '' : 'open'}><summary>${j + 1}. ${topics[q.topic]} · ${correct(item) ? 'Benar' : item.choice === null ? 'Kosong' : 'Salah'}</summary>
 <p>${escape(q.prompt)}</p><pre>${escape(q.code)}</pre>Jawabanmu · ${escape(q.choices[item.choice] ?? '—')}<br><b>Jawaban benar · ${escape(q.choices[q.answer])}</b><p>${escape(q.why)}</p></details>`
   })
   .join('')}</div>`
}
export function progress({ session, history }, summary, signedIn) {
  const rows = summary.byTopic
    .filter((r) => r.total)
    .sort((a, b) => a.hits / a.total - b.hits / b.total)
  const metrics = [
    ['Sesi selesai', history.length],
    ['Akurasi', summary.total ? summary.percent + '%' : '—'],
    ['Total XP', summary.xp],
  ]
  const attempts = history
    .map((s, i) =>
      button(
        `<span class="grow">${modes[s.mode].name}<br><small>${date(s.done)}</small></span>${stats(s.items).hits}/${s.items.length}${icon('chevron-right')}`,
        'review:' + i,
        'line',
      ),
    )
    .join('')
  return `<div class="intro"><h1>Progres belajar</h1><p>Setiap jawaban benar memberi 10 XP. Selesaikan satu sesi per hari untuk menjaga rentetan harimu.</p></div>
 ${resume(session)}
 <div class="grid">${metrics.map(([title, value]) => `<div class="panel"><div class="small">${title}</div><div class="num">${value}</div></div>`).join('')}</div>
 ${
   rows.length
     ? `<div class="row section"><h2>Akurasi per topik</h2></div><p class="small">Topik dengan akurasi terendah muncul dulu. Pilih untuk berlatih lagi.</p>
 ${rows.map((r) => button(`${art(icons[r.index], r.index)}<span class="grow">${r.name}</span>${bar(r.hits, r.total)}<span class="sub">${r.hits}/${r.total} · ${r.percent}%</span>${icon('chevron-right')}`, 'start:' + (4 + r.index), 'line')).join('')}`
     : ''
 }
 <h2 class="section">Riwayat tes</h2>
 ${attempts || `<div class="panel empty">Hasil pertamamu akan muncul di sini.<br>${button('Coba Tes Kilat', 'start:1')}</div>`}
 ${!signedIn && (history.length || session) ? button('Hapus progres lokal', 'reset', 'danger') : ''}`
}
