import { login, logout, providers } from './cloud.js'
import { decode, key } from './storage.js'

const dialog = document.createElement('dialog')
dialog.className = 'account-panel'
dialog.setAttribute('aria-labelledby', 'account-title')
document.body.append(dialog)

function panel(title, message, actions, required = false) {
  dialog.replaceChildren()
  const logo = new Image(60, 60)
  logo.src = './assets/tato-sprout.png'
  logo.alt = ''
  const heading = document.createElement('h3')
  heading.id = 'account-title'
  heading.textContent = title
  const info = document.createElement('p')
  info.textContent = message
  dialog.append(logo, heading, info)
  dialog.oncancel = required ? (event) => event.preventDefault() : null
  if (!required) actions.push(['Tutup', () => dialog.close()])
  for (const [label, action] of actions) {
    const button = document.createElement('button')
    button.textContent = label
    button.className = label === 'Tutup' ? 'link' : 'btn'
    button.onclick = async () => {
      button.disabled = true
      try {
        await action()
      } catch {
        info.textContent = 'Permintaan gagal. Periksa koneksi dan coba lagi.'
      } finally {
        button.disabled = false
      }
    }
    dialog.append(button)
  }
  if (!dialog.open) dialog.showModal()
  return info
}

export async function account(user, store, state, copy) {
  if (!user) {
    const loading = panel('Masuk ke PotaTest', 'Memeriksa pilihan masuk…', [])
    try {
      const enabled = await providers()
      if (!loading.isConnected || !dialog.open) return
      const actions = []
      if (enabled.google)
        actions.push(['Lanjut dengan Google', () => login('google')])
      if (enabled.github)
        actions.push(['Lanjut dengan GitHub', () => login('github')])
      panel(
        'Masuk ke PotaTest',
        actions.length
          ? 'Simpan jawaban dan lanjutkan latihan di perangkat lain. Progres tamu tetap terpisah.'
          : 'Login belum diaktifkan. Kamu tetap bisa berlatih sebagai tamu.',
        actions,
      )
    } catch {
      loading.textContent = 'Layanan login tidak tersedia. Coba lagi nanti.'
    }
    return
  }
  const actions = []
  if (!state.session && !state.history.length) {
    try {
      const guest = decode(localStorage.getItem(key))
      if (guest.session || guest.history.length) {
        actions.push([
          'Salin progres tamu ke akun',
          () => {
            dialog.close()
            copy(guest)
          },
        ])
      }
    } catch {}
  }
  actions.push([
    'Sinkronkan sekarang',
    () => {
      dialog.close()
      return store.sync()
    },
  ])
  actions.push([
    'Keluar dari akun',
    () => {
      if (store.dirty) {
        dialog.querySelector('p').textContent =
          'Sinkronkan perubahan sebelum keluar.'
        return
      }
      return logout()
    },
  ])
  panel('Akun PotaTest', user.email || 'Sudah masuk', actions)
}

export function dismissAccount() {
  dialog.close()
}

export function resolveConflict(remote, choose) {
  const select = (local) => {
    dialog.close()
    choose(local)
  }
  panel(
    'Progres berbeda',
    'Akun memiliki ' +
      remote.history.length +
      ' hasil dan ' +
      (remote.session ? 'satu latihan aktif' : 'tidak ada latihan aktif') +
      '. Pilih versi yang dipertahankan. Versi lain akan diganti.',
    [
      ['Gunakan versi akun', () => select(false)],
      ['Simpan versi perangkat ini', () => select(true)],
    ],
    true,
  )
}
