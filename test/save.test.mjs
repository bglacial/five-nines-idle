import assert from 'node:assert/strict'
import { test } from 'node:test'
import { activate, buy, economy, newGame, tick, toggleService } from '../src/game/game.ts'
import { loadGame, saveGame, saveKey } from '../src/save.ts'

function memory(raw = null) {
  const items = new Map([[saveKey, raw]])
  return {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => items.set(key, value),
  }
}

test('absence de sauvegarde et restauration d’une partie active', () => {
  const storage = memory()
  assert.deepEqual(loadGame(storage), { state: newGame() })
  const state = { ...newGame(), balance: 35_020, traffic: 12_550_500, inventory: { pc: 6, rack: 1, fan: 2 }, upgrades: ['cpu'], contracts: ['blog', 'shop'], roomReady: true }
  assert.equal(saveGame(storage, state), true)
  assert.equal(JSON.parse(storage.getItem(saveKey)).schemaVersion, 3)
  assert.deepEqual(loadGame(storage), { state })
})

test('une sauvegarde du MVP permet de jouer et de sauvegarder le contenu après certification', () => {
  const storage = memory('{"schemaVersion":1,"balance":4500000,"traffic":12550500,"inventory":{"pc":7,"rack":1,"fan":2},"upgrades":[],"contracts":["blog","shop"],"roomReady":true}')
  const loaded = loadGame(storage)
  assert.equal(loaded.issue, undefined)
  assert.equal(loaded.state.roomReady, true)
  assert.equal(economy(loaded.state).demand, 18)

  let state = activate(loaded.state, 'video')
  state = buy(buy(state, 'eco-server'), 'industrial-cooling')
  assert.equal(economy(state).served, 50)
  assert.equal(saveGame(storage, state), true)
  assert.deepEqual(loadGame(storage), { state })
})

test('une salle vidéo en version 1 conserve sa progression et peut reprendre les mesures Datacenter', () => {
  const legacy = '{"schemaVersion":1,"balance":16000000,"traffic":12550500,"inventory":{"pc":7,"rack":1,"fan":2,"eco-server":1,"industrial-cooling":1},"upgrades":[],"contracts":["blog","shop","video"],"roomReady":true}'
  const storage = memory(legacy)
  let { state, issue } = loadGame(storage)
  assert.equal(issue, undefined)
  assert.equal(storage.getItem(saveKey), legacy)
  assert.equal(state.balance, 16_000_000)
  assert.equal(state.traffic, 12_550_500)
  assert.equal(economy(state).served, 50)

  state = buy(activate(state, 'backup'), 'uplink')
  state = tick(toggleService(activate(state, 'live'), 'live'), () => 1)
  assert.equal(state.serviceHistory.backup.length, 1)
  assert.deepEqual(state.pausedContracts, ['live'])
  assert.equal(saveGame(storage, state), true)
  assert.deepEqual(loadGame(storage), { state })
  assert.equal(tick(loadGame(storage).state).serviceHistory.backup.length, 2)
})

test('sauvegarde illisible ou future conservée intacte', () => {
  const pro = { ...newGame(), schemaVersion: 2, contracts: ['blog', 'shop', 'video', 'backup'] }
  for (const raw of ['{', '{"schemaVersion":3}', '{"schemaVersion":1,"balance":-1}',
    JSON.stringify({ ...newGame(), schemaVersion: 1, contracts: ['blog', 'blog'] }),
    JSON.stringify({ ...newGame(), schemaVersion: 1, inventory: { prototype: 5 } }),
    JSON.stringify({ ...pro, serviceHistory: { backup: Array(61).fill(10_000) } }),
    JSON.stringify({ ...pro, serviceHistory: { backup: [10_001] } }),
    JSON.stringify({ ...pro, pausedContracts: ['video'] }),
    JSON.stringify({ ...pro, awardedContracts: ['live'] })]) {
    const storage = memory(raw)
    const { state, issue } = loadGame(storage)
    assert.deepEqual(state, newGame())
    assert.ok(issue)
    assert.equal(storage.getItem(saveKey), raw)
  }
})

test('le jeu survit à un stockage inaccessible', () => {
  const unavailable = () => { throw new Error('storage unavailable') }
  const storage = { getItem: unavailable, setItem: unavailable }
  assert.deepEqual(loadGame(storage), { state: newGame(), issue: 'Stockage local inaccessible' })
  assert.equal(saveGame(storage, newGame()), false)
})
