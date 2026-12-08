import { expect, test } from 'vitest'
import { newGame } from '../../src/game/game.ts'
import { mountGameHtml } from './setup'

mountGameHtml()
const { createDialogs } = await import('../../src/ui/dialogs.ts')

const calls: string[] = []
const dialogs = createDialogs({
  onChallenge: (id) => calls.push(`challenge:${id}`),
  onAbandon: () => calls.push('abandon'),
  onPrestige: () => calls.push('prestige'),
  onTalent: (id) => calls.push(`talent:${id}`),
})

test('la liste des défis porte les records et lance les scénarios', () => {
  dialogs.showChallenges({ 'premier-pas': 100 })
  const buttons = [...document.querySelectorAll('#challenge-list .offer-button')] as HTMLButtonElement[]
  expect(buttons[0]?.textContent).toBe('Record 1:40')
  expect(buttons[1]?.textContent).toBe('Lancer')
  expect((document.getElementById('challenges-dialog') as HTMLDialogElement).open).toBe(true)
  buttons[1]?.click()
  expect(calls).toContain('challenge:la-grappe')
})

test('le prestige détaille les talents, les étincelles et les coûts', () => {
  dialogs.showPrestige({ ...newGame(), datacenterReady: true, sparks: 1 })
  const names = [...document.querySelectorAll('#talent-list .offer-name')].map((node) => node.textContent)
  expect(names).toContain('Thermique avancé')
  expect(document.getElementById('prestige-gain')?.textContent).toContain('1 ✦')
  const buttons = [...document.querySelectorAll('#talent-list .offer-button')] as HTMLButtonElement[]
  expect(buttons[0]?.disabled).toBe(false)
  expect(buttons[0]?.textContent).toBe('Acheter (1 ✦)')
  buttons[0]?.click()
  expect(calls).toContain('talent:thermique')
})

test('les succès secrets restent masqués et les compteurs suivent la carrière', () => {
  dialogs.showAchievements({
    ...newGame(),
    stats: { clicks: 12, earned: 0, seconds: 60, incidents: 0, dailies: 0 },
  })
  const names = [...document.querySelectorAll('#achievement-list .offer-name')].map((node) => node.textContent)
  expect(names.filter((name) => name === '???').length).toBe(3)
  expect(document.getElementById('achievements-count')?.textContent).toContain('0 /')
  expect(document.getElementById('achievement-counters')?.textContent).toContain('12')
})
