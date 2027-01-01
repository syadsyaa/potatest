import { test, expect } from '@playwright/test'

test.skip(Boolean(process.env.TEST_URL), 'OAuth simulation is local only')
const host = 'https://fixture.supabase.co'
const button = (page, name) => page.getByRole('button', { name, exact: true })

test('OAuth redirects, guest import, autosave, resume, conflict and logout', async ({
  browser,
  page,
  baseURL,
}) => {
  let row,
    offline = false
  async function setup(tab) {
    await tab.route('**/config.js', (route) =>
      route.fulfill({
        contentType: 'text/javascript',
        body: `export default {url:'${host}',key:'sb_publishable_test'}`,
      }),
    )
    await tab.route(host + '/**', async (route) => {
      const request = route.request()
      const url = new URL(request.url())
      const reply = (json, status = 200) => route.fulfill({ json, status })
      switch (url.pathname) {
        case '/auth/v1/settings':
          return reply({ external: { github: true, google: true } })
        case '/auth/v1/authorize':
          expect(url.searchParams.get('redirect_to')).toBe(
            new URL('./', baseURL).href,
          )
          expect(url.searchParams.get('code_challenge_method')).toBe('s256')
          return route.fulfill({
            status: 302,
            headers: { location: new URL('/?code=fixture', baseURL).href },
          })
        case '/auth/v1/token':
          return reply({
            access_token: 'fixture',
            refresh_token: 'fixture',
            expires_in: 3600,
            token_type: 'bearer',
            user: { id: 'test-id', email: 'test@example.org' },
          })
        case '/auth/v1/logout':
          return route.fulfill({ status: 204 })
        case '/rest/v1/potatest_progress':
          if (request.method() === 'GET') return reply(row ? [row] : [])
          if (offline) return reply({ message: 'unavailable' }, 400)
          if (
            request.method() === 'PATCH' &&
            url.searchParams.get('revision') !== 'eq.' + row.revision
          )
            return reply([])
          row = { ...row, ...request.postDataJSON() }
          return reply([row])
        default:
          return route.abort()
      }
    })
    await tab.goto('./')
  }
  async function enter(tab, provider) {
    await button(tab, 'Masuk').click()
    await button(tab, 'Lanjut dengan ' + provider).click()
    await expect(button(tab, 'Akun')).toBeVisible()
    await expect(tab.locator('.sync-state')).toHaveText('Tersimpan di akun')
    expect(
      await tab.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true)
  }
  await setup(page)
  await button(page, 'Mulai tantangan').click()
  await button(page, 'Mulai').click()
  await page.locator('.option').first().click()
  await enter(page, 'Google')
  await button(page, 'Akun').click()
  await button(page, 'Salin progres tamu ke akun').click()
  await expect
    .poll(() => row?.progress.session.items[0].choice)
    .not.toBeUndefined()
  offline = true
  await page.locator('.option').nth(1).click()
  await expect(page.locator('.sync-state')).toContainText('Belum tersinkron')
  offline = false
  await page.locator('.sync-state').click()
  await expect(page.locator('.sync-state')).toHaveText('Tersimpan di akun')
  const other = await browser.newPage({ baseURL })
  await setup(other)
  await enter(other, 'GitHub')
  await expect(other.locator('.option').nth(1)).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await other.locator('.option').nth(2).click()
  await expect(other.locator('.sync-state')).toHaveText('Tersimpan di akun')
  await page.locator('.option').last().click()
  await button(page, 'Gunakan versi akun').click()
  await expect(page.locator('.option').nth(2)).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await button(page, 'Akun').click()
  await button(page, 'Keluar dari akun').click()
  await expect(button(page, 'Masuk')).toBeVisible()
  await expect(page.locator('.option').first()).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await other.close()
})
