import { expect, test } from '@playwright/test'

test('un garage neuf démarre, produit et survit à un rechargement', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('#room-title')).toHaveText('Le garage')
  for (let i = 0; i < 30; i++) await page.click('#process')
  await expect(page.locator('#balance')).toHaveText('30')
  await page.click('#equipment .offer-button')
  await expect(page.locator('.scene-inventory dd').first()).toHaveText('1')
  await page.click('#contracts .offer-button >> nth=1')
  await expect(page.locator('#served')).not.toHaveText('0')
  await page.reload()
  await expect(page.locator('#balance')).not.toHaveText('0')
  await expect(page.locator('.scene-inventory dd').first()).toHaveText('1')
})

test('un défi se lance, se joue et garde son record', async ({ page }) => {
  await page.goto('/')
  await page.click('#btn-challenges')
  await expect(page.locator('#challenge-list .offer')).toHaveCount(5)
  await page.click('#challenge-list .offer-button >> nth=0')
  await expect(page.locator('#challenge-hud')).toBeVisible()
  for (let i = 0; i < 100; i++) await page.click('#process')
  await expect(page.locator('#challenge-hud')).toBeHidden()
  await page.click('#btn-challenges')
  await expect(page.locator('#challenge-list .offer-button >> nth=0')).toContainText('Record')
})

test('la scène du garage reste stable pixel par pixel', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await page.setViewportSize({ width: 1280, height: 900 })
  // Tolérance au-delà de l'anti-aliasing : toute bannière au-dessus de la scène décale le
  // canvas d'une fraction de pixel et redessine les bords. 3 % attrape une régression réelle.
  await expect(page.locator('#scene')).toHaveScreenshot('scene-garage.png', {
    maxDiffPixelRatio: 0.03,
  })
})
