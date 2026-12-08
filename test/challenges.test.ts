import assert from 'node:assert/strict'
import { test } from 'node:test'
import { challenges } from '../src/content/challenges.ts'
import { buy, economy, scale, tick } from '../src/game/game.ts'
import type { GameState } from '../src/game/game.ts'

function play(id: string, strategy: (state: GameState, seconds: number) => GameState) {
  const def = challenges.find((challenge) => challenge.id === id)
  assert.ok(def, `défi inconnu : ${id}`)
  let state = def.start()
  for (let seconds = 1; seconds <= def.timeLimit; seconds++) {
    state = strategy(state, seconds)
    state = tick(state, () => 1)
    if (def.succeeded(state, economy(state))) return seconds
  }
  return Number.POSITIVE_INFINITY
}

test('les défis sont bornés, uniques et jamais réussis d’office', () => {
  assert.equal(new Set(challenges.map(({ id }) => id)).size, challenges.length)
  for (const def of challenges) {
    assert.match(def.id, /^[a-z][a-z0-9-]*$/)
    assert.ok(def.name.length > 0 && def.briefing.length > 0)
    assert.ok(Number.isSafeInteger(def.timeLimit) && def.timeLimit > 0)
    const start = def.start()
    assert.equal(start.balance >= 0, true)
    assert.equal(def.succeeded(start, economy(start)), false, def.id)
  }
})

test('Premier pas se gagne au clic sous la limite', (t) => {
  const seconds = play('premier-pas', (state: GameState) => {
    const clicked = { ...state, balance: state.balance + economy(state).manual * scale }
    return clicked
  })
  t.diagnostic(`premier-pas réussi en ${seconds}s`)
  assert.ok(seconds <= 180)
})

test('La grappe stabilise douze requêtes servies', (t) => {
  const seconds = play('la-grappe', (state: GameState) => {
    const stats = economy(state)
    const next = stats.heat > stats.cooling ? buy(state, 'fan') : buy(state, 'pc')
    return next === state ? state : next
  })
  t.diagnostic(`la-grappe réussi en ${seconds}s`)
  assert.ok(seconds <= 480)
})

test('Surchauffe refroidit jusqu’à servir toute la capacité', (t) => {
  const seconds = play('surchauffe', (state: GameState) => {
    const stats = economy(state)
    return stats.heat > stats.cooling ? buy(state, 'fan') : state
  })
  t.diagnostic(`surchauffe réussi en ${seconds}s`)
  assert.ok(seconds <= 360)
})

test('Le grand soir encaisse dix mille crédits', (t) => {
  const seconds = play('grand-soir', (state: GameState) => {
    const stats = economy(state)
    if (stats.heat > stats.cooling) return buy(state, 'fan')
    const owned = state.inventory['eco-server'] ?? 0
    return owned < 2 && stats.heat + 10 <= stats.cooling ? buy(state, 'eco-server') : state
  })
  t.diagnostic(`grand-soir réussi en ${seconds}s`)
  assert.ok(seconds <= 720)
})

test('Marathon SLA conforme trois engagements', (t) => {
  const seconds = play('marathon-sla', (state) => state)
  t.diagnostic(`marathon-sla réussi en ${seconds}s`)
  assert.ok(seconds <= 300)
})
