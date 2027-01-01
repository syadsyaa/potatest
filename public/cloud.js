import config from './config.js'
import { decode, empty } from './storage.js'

export const configured = Boolean(config)
let client

export async function connect() {
  const { createClient } = await import('./supabase.js')
  client = createClient(config.url, config.key, {
    auth: {
      flowType: 'pkce',
      storageKey: 'potatest-auth-' + new URL(config.url).hostname,
    },
  })
  const { data, error } = await client.auth.getSession()
  if (error) throw error
  const id = data.session?.user.id
  client.auth.onAuthStateChange((event, session) => {
    if (event !== 'INITIAL_SESSION' && session?.user.id !== id)
      location.reload()
  })
  return data.session?.user
}

export async function login(provider) {
  const { error } = await client.auth.signInWithOAuth({
    provider,
    options: { redirectTo: location.origin + location.pathname },
  })
  if (error) throw error
}
export async function logout() {
  const { error } = await client.auth.signOut({ scope: 'local' })
  if (error) throw error
}

export async function providers() {
  const response = await fetch(config.url + '/auth/v1/settings', {
    headers: { apikey: config.key },
    signal: AbortSignal.timeout(8000),
  })
  if (!response.ok) throw Error('Settings unavailable')
  return (await response.json()).external
}

// One revision per snapshot. A stale device cannot replace newer answers.
export function progressStore(userId, report, apply, conflict) {
  const key = 'potatest:draft:' + userId
  let revision = null,
    pending,
    busy = false,
    blocked = false,
    ready = false
  const table = () => client.from('potatest_progress')
  const status = (message) => report(message)
  function remember() {
    try {
      if (pending)
        sessionStorage.setItem(key, JSON.stringify({ revision, pending }))
      else sessionStorage.removeItem(key)
    } catch {
      /* The in-memory queue can still sync. */
    }
  }

  async function sync() {
    if (busy || blocked || !ready || (document.hidden && !pending)) return
    busy = true
    try {
      if (!pending) {
        const { data, error } = await table()
          .select('revision')
          .eq('user_id', userId)
          .maybeSingle()
        if (error) throw error
        if (!pending && data && data.revision !== revision) await pull()
      }
      while (pending && !blocked) {
        status('Menyimpan…')
        const sent = pending
        const result = await (
          revision
            ? table()
                .update(sent)
                .eq('user_id', userId)
                .eq('revision', revision)
            : table().insert({ ...sent, user_id: userId })
        )
          .select('revision')
          .maybeSingle()
        if (result.error && result.error.code !== '23505') throw result.error
        if (!result.data) {
          await pull()
          if (!blocked && sent === pending)
            throw Error('Write not acknowledged')
          continue
        }
        acknowledge(sent.revision)
      }
      if (!blocked) status('Tersimpan di akun')
    } catch {
      status(
        pending
          ? 'Belum tersinkron · Coba lagi'
          : 'Sinkronisasi tertunda · Coba lagi',
      )
    } finally {
      busy = false
    }
  }
  function acknowledge(id) {
    revision = id
    if (pending?.revision === id) pending = null
    remember()
  }
  async function pull() {
    const { data, error } = await table()
      .select('revision,progress')
      .eq('user_id', userId)
      .maybeSingle()
    if (error) throw error
    const remote = data ? decode(JSON.stringify(data.progress)) : empty()
    const current = data?.revision ?? null
    if (pending && pending.revision === current) acknowledge(current)
    if (pending && revision !== current) {
      blocked = true
      status('Versi berbeda')
      conflict(remote, (keepLocal) => {
        blocked = false
        revision = current
        if (!keepLocal) {
          pending = null
          apply(remote)
        }
        remember()
        queueMicrotask(sync)
      })
    } else if (!pending && (!ready || revision !== current)) {
      revision = current
      apply(remote)
    }
  }
  return {
    get dirty() {
      return Boolean(pending)
    },
    async start() {
      let draft
      try {
        draft = sessionStorage.getItem(key)
      } catch {}
      if (draft) {
        const saved = JSON.parse(draft)
        revision = saved.revision
        pending = saved.pending
        apply(decode(JSON.stringify(pending.progress)))
      }
      await pull()
      ready = true
      if (pending) void sync()
      else status('Tersimpan di akun')
    },
    save(state) {
      pending = {
        revision: crypto.randomUUID(),
        progress: structuredClone(state),
      }
      remember()
      void sync()
    },
    sync,
  }
}
