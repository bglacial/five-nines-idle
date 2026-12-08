import { expect, test } from 'vitest'
import { newGame } from '../../src/game/game.ts'
import type { GameState } from '../../src/game/game.ts'
import { mountGameHtml } from './setup'

mountGameHtml()
const { createView } = await import('../../src/ui/view.ts')

const clicks: string[] = []
const view = createView(
  (id) => {
    clicks.push(id)
    return true
  },
  (id) => {
    clicks.push(id)
    return true
  },
  (id) => {
    clicks.push(id)
    return true
  },
)

test('un garage neuf expose l’action, les rangées et le rendez-vous du jour', () => {
  view.render(newGame())
  expect(document.getElementById('balance')?.textContent).toBe('0')
  expect(document.getElementById('objective')?.textContent).toContain('premier PC')
  expect(document.querySelectorAll('#equipment .offer').length).toBeGreaterThanOrEqual(10)
  expect(document.querySelector('#contracts .offer .offer-button')?.textContent).toBe('Activer')
  expect(document.querySelectorAll('#era-ribbon li').length).toBe(5)
})

test('le rendu ×10 affiche un prix cumulé et non l’unité', () => {
  const state = { ...newGame(), balance: 100_000_000 }
  view.render(state, false, 10)
  const unit = document.querySelector('#equipment .offer .offer-price')?.textContent
  expect(unit).toContain('×10')
  expect(unit).not.toBe('30 CR')
})

test('un état certifié bascule la frise, le titre et le jalon', () => {
  const state: GameState = { ...newGame(), roomReady: true, balance: 5_000 }
  view.render(state)
  expect(document.getElementById('milestone')?.hidden).toBe(false)
  expect(document.getElementById('room-title')?.textContent).toBe('La salle serveur')
  const current = [...document.querySelectorAll('#era-ribbon li')].findIndex((li) => li.hasAttribute('aria-current'))
  expect(current).toBe(1)
})

test('le catalogue i18n couvre les deux langues et l’anglais rend le chrome', async () => {
  const { getLocale, localeKeys, setLocale, t } = await import('../../src/content/i18n.ts')
  expect(localeKeys.en).toEqual(localeKeys.fr)
  setLocale('en')
  view.render(newGame())
  expect(document.getElementById('room-state-text')?.textContent).toBe('Idle')
  expect(t('btn.activate')).toBe('Activate')
  setLocale('fr')
  expect(getLocale()).toBe('fr')
  view.render(newGame())
  expect(document.getElementById('room-state-text')?.textContent).toBe('En veille')
})

test('un incident à décision propose son bouton tant que le solde suit', () => {
  const state: GameState = { ...newGame(), balance: 5_000_000, incident: { id: 'panne', left: 10 } }
  view.render(state)
  const button = document.getElementById('incident-choice') as HTMLButtonElement
  expect(button.hidden).toBe(false)
  expect(button.textContent).toContain('Réparation express')
  view.render({ ...state, balance: 0 })
  expect(button.hidden).toBe(true)
})
