import { test, expect } from '@playwright/test'
const byName = (page, name) => page.getByRole('button', { name, exact: true })
async function start(page, name) {
  await page.getByRole('button', { name }).first().click()
  await byName(page, 'Mulai').click()
}
test.beforeEach(async ({ page }) => {
  await page.goto('./')
  await expect(byName(page, 'Mulai tantangan')).toBeVisible()
})
test('daily practice, persistence, history and reset', async ({ page }) => {
  await page.evaluate(() => document.fonts.ready)
  await expect(page.locator('.card img')).toHaveCount(3)
  for (const image of await page
    .locator('.brand img, .hero img, .card img')
    .all()) {
    await expect
      .poll(() => image.evaluate((img) => img.naturalWidth))
      .toBeGreaterThan(0)
  }
  await expect(page.locator('body')).toBeVisible()
  await page.screenshot({
    path: 'test-results/home-' + test.info().project.name + '.png',
  })
  await start(page, /Mulai tantangan/)
  await expect(byName(page, 'Periksa')).toBeDisabled()
  for (let i = 0; i < 5; i++) {
    const first = page.locator('.option').first()
    await first.click()
    if (!i) {
      const answer = await first.textContent()
      await byName(page, 'Simpan & keluar').click()
      await byName(page, 'Lanjutkan').click()
      await page.reload()
      await expect(first).toHaveText(answer)
      await expect(first).toHaveAttribute('aria-pressed', 'true')
    }
    await byName(page, 'Periksa').click()
    await expect(first).toBeDisabled()
    await expect(page.locator('.feedback')).toBeVisible()
    await byName(page, i === 4 ? 'Lihat hasil' : 'Berikutnya').click()
  }
  await expect(page.locator('details')).toHaveCount(5)
  await byName(page, 'Lihat progres').click()
  await expect(page.getByText('Akurasi per topik')).toBeVisible()
  await page.getByRole('button', { name: /Tantangan Harian/ }).click()
  await expect(page.locator('details')).toHaveCount(5)
  await byName(page, 'Progres').click()
  await byName(page, 'Hapus progres lokal').click()
  await byName(page, 'Hapus').click()
  await page.reload()
  await expect(byName(page, '0 XP')).toBeVisible()
  await expect(byName(page, 'Mulai tantangan')).toBeVisible()
})
test('exam flags, saves and auto-submits after deadline even away', async ({
  page,
}) => {
  await page.clock.install()
  await start(page, /Simulasi Ujian/)
  await byName(page, 'Tandai').click()
  await page.locator('.option').first().click()
  await byName(page, 'Berikutnya').click()
  await page.reload()
  await expect(
    page.getByRole('button', { name: 'Soal 1, terjawab, ditandai' }),
  ).toBeVisible()
  await expect(page.locator('.feedback')).toHaveCount(0)
  await byName(page, 'Kumpulkan sekarang').click()
  await expect(page.getByRole('dialog')).toContainText(
    '11 soal kosong dan 1 ditandai',
  )
  await byName(page, 'Batal').click()
  await byName(page, 'Simpan & keluar').click()
  await page.clock.fastForward(901000)
  await expect(page.getByText(/Waktu habis/)).toBeVisible()
  await expect(page.locator('details')).toHaveCount(12)
  await page.reload()
  await byName(page, 'Progres').click()
  await expect(
    page.getByRole('button', { name: /Simulasi Ujian/ }),
  ).toHaveCount(1)
})
test('bug and topic modes confirm session replacement, no horizontal overflow', async ({
  page,
}) => {
  await start(page, /Cari Bug/)
  await expect(page.getByText('Soal 1 dari 4')).toBeVisible()
  await byName(page, 'Bank Soal').click()
  await page.getByRole('button', { name: /Array & Objek/ }).click()
  await expect(page.getByRole('dialog')).toContainText('Cari Bug')
  await byName(page, 'Batal').click()
  await start(page, /Array & Objek/)
  for (let i = 0; i < 4; i++) {
    await page.locator('.option').first().click()
    await byName(page, 'Periksa').click()
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true)
    await byName(page, i === 3 ? 'Lihat hasil' : 'Berikutnya').click()
  }
  await expect(page.getByRole('heading', { name: 'Pembahasan' })).toBeVisible()
})
test('quick test lets the user change an answer before locking, then go back', async ({
  page,
}) => {
  await start(page, /Tes Kilat/)
  const options = page.locator('.option')
  await options.first().click()
  await options.nth(2).click()
  await byName(page, 'Periksa').click()
  await byName(page, 'Berikutnya').click()
  await byName(page, 'Sebelumnya').click()
  await expect(options.nth(2)).toHaveAttribute('aria-pressed', 'true')
  await expect(options.nth(2)).toBeDisabled()
})
test('exam submit keeps blanks and the latest choice in the review', async ({
  page,
}) => {
  await start(page, /Simulasi Ujian/)
  await page.locator('.option').first().click()
  await page.locator('.option').nth(2).click()
  await byName(page, 'Kumpulkan sekarang').click()
  await byName(page, 'Kumpulkan').click()
  await expect(
    page.locator('details summary').filter({ hasText: 'Kosong' }),
  ).toHaveCount(11)
  await expect(page.locator('details').first()).not.toContainText(
    'Jawabanmu · —',
  )
})

test('configured site offers only enabled providers and keeps guest mode available', async ({
  page,
}) => {
  const signIn = byName(page, 'Masuk')
  test.skip(!process.env.TEST_URL && !process.env.SUPABASE_URL, 'Guest-only build')
  await expect(signIn).toBeVisible()
  const settings = page.waitForResponse((r) =>
    r.url().endsWith('/auth/v1/settings'),
  )
  await signIn.click()
  const response = await settings
  expect(response.ok()).toBe(true)
  const { external } = await response.json()
  const panel = page.getByRole('dialog')
  await expect(panel).not.toContainText('Memeriksa pilihan')
  for (const provider of ['Google', 'GitHub']) {
    await expect(byName(page, 'Lanjut dengan ' + provider)).toHaveCount(
      external[provider.toLowerCase()] ? 1 : 0,
    )
  }
  if (!external.google && !external.github)
    await expect(panel).toContainText('Login belum diaktifkan')
  await byName(page, 'Tutup').click()
  await expect(byName(page, 'Mulai tantangan')).toBeVisible()
})
