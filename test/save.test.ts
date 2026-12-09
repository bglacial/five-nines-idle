import assert from 'node:assert/strict'
import { test } from 'node:test'
import { activate, buy, economy, newGame, tick, toggleService } from '../src/game/game.ts'
import type { GameState } from '../src/game/game.ts'
import { brokenKey, exportSave, importSave, loadGame, saveGame, saveKey, backupKey } from '../src/save.ts'

function memory(raw: string | null = null) {
  const items = new Map<string, string | null>([[saveKey, raw]])
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => items.set(key, value),
  }
}

test('absence de sauvegarde et restauration d’une partie active', () => {
  const storage = memory()
  assert.deepEqual(loadGame(storage), { state: newGame() })
  const state = {
    ...newGame(),
    balance: 35_020,
    traffic: 12_550_500,
    inventory: { pc: 6, rack: 1, fan: 2 },
    upgrades: ['cpu'],
    contracts: ['blog', 'shop'],
    roomReady: true,
  }
  assert.equal(saveGame(storage, state), true)
  assert.equal(JSON.parse(storage.getItem(saveKey)!).schemaVersion, 3)
  assert.deepEqual(loadGame(storage), { state })
})

test('une sauvegarde du MVP permet de jouer et de sauvegarder le contenu après certification', () => {
  const storage = memory(
    '{"schemaVersion":1,"balance":4500000,"traffic":12550500,"inventory":{"pc":7,"rack":1,"fan":2},"upgrades":[],"contracts":["blog","shop"],"roomReady":true}',
  )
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
  const legacy =
    '{"schemaVersion":1,"balance":16000000,"traffic":12550500,"inventory":{"pc":7,"rack":1,"fan":2,"eco-server":1,"industrial-cooling":1},"upgrades":[],"contracts":["blog","shop","video"],"roomReady":true}'
  const storage = memory(legacy)
  const loaded = loadGame(storage)
  let { state } = loaded
  assert.equal(loaded.issue, undefined)
  assert.equal(storage.getItem(saveKey), legacy)
  assert.equal(state.balance, 16_000_000)
  assert.equal(state.traffic, 12_550_500)
  assert.equal(economy(state).served, 50)

  state = buy(activate(state, 'backup'), 'uplink')
  state = tick(toggleService(activate(state, 'live'), 'live'), () => 1)
  assert.equal(state.serviceHistory.backup!.length, 1)
  assert.deepEqual(state.pausedContracts, ['live'])
  assert.equal(saveGame(storage, state), true)
  assert.deepEqual(loadGame(storage), { state })
  assert.equal(tick(loadGame(storage).state).serviceHistory.backup!.length, 2)
})

test('une sauvegarde v2 complète migrée vers v3 reçoit les défauts des ères Horizons', () => {
  const legacy = JSON.stringify({
    schemaVersion: 2,
    balance: 4_500_000,
    traffic: 12_550_500,
    inventory: { pc: 7, rack: 1, fan: 2 },
    upgrades: [],
    contracts: ['blog', 'shop', 'video'],
    roomReady: true,
    datacenterReady: false,
    pausedContracts: [],
    awardedContracts: [],
    serviceHistory: {},
  })
  const storage = memory(legacy)
  const { state, issue } = loadGame(storage)
  assert.equal(issue, undefined)
  assert.equal(state.aiReady, false)
  assert.equal(state.victory, false)
  assert.equal(state.parts, 0)
  assert.equal(state.prestiges, 0)
  assert.equal(state.incident, null)
  assert.equal(state.incidentCooldown, 0)
  assert.deepEqual(state.stats, { clicks: 0, earned: 0, seconds: 0, incidents: 0, dailies: 0 })
  assert.deepEqual(state.achievements, [])
  assert.equal(state.lastSeen, null)
  assert.equal(economy(state).demand, 50)
})

test('une sauvegarde v3 avec incidents, succès et parts fait l’aller-retour complet', () => {
  const storage = memory()
  const state = {
    ...newGame(),
    balance: 9_876_543,
    traffic: 400_000_000,
    inventory: { pc: 4, 'gpu-cluster': 3, 'cryo-cooling': 1 },
    upgrades: ['overclock'],
    contracts: ['blog', 'chatbot', 'generative'],
    roomReady: true,
    datacenterReady: true,
    aiReady: true,
    parts: 7,
    prestiges: 2,
    achievements: ['first-pc', 'ai', 'parts-10'],
    lastSeen: 1_760_000_000_000,
    incident: { id: 'canicule', left: 12 },
    incidentCooldown: 0,
    stats: { clicks: 321, earned: 2_500_000, seconds: 9_000, incidents: 4, dailies: 0 },
  }
  assert.equal(saveGame(storage, state), true)
  assert.deepEqual(loadGame(storage), { state })
})

test('les champs Horizons invalides archivent l’original et repartent proprement', () => {
  const base = {
    ...newGame(),
    schemaVersion: 3,
    datacenterReady: false,
    pausedContracts: [],
    awardedContracts: [],
    serviceHistory: {},
  }
  for (const raw of [
    JSON.stringify({ ...base, incident: { id: 'orage', left: 5 } }),
    JSON.stringify({ ...base, incident: { id: 'panne', left: 0 } }),
    JSON.stringify({ ...base, stats: { clicks: 0, earned: -1, seconds: 0, incidents: 0 } }),
    JSON.stringify({ ...base, achievements: ['inconnu'] }),
    JSON.stringify({ ...base, lastSeen: 'maintenant' }),
    JSON.stringify({ ...base, parts: 1.5 }),
    JSON.stringify({ ...base, daily: { date: 'hier', served: 1, done: false } }),
    JSON.stringify({ ...base, talents: { inconnu: 1 } }),
  ]) {
    const storage = memory(raw)
    const { state, issue, blocking } = loadGame(storage)
    assert.deepEqual(state, newGame())
    assert.ok(issue)
    assert.equal(blocking, undefined)
    assert.equal(storage.getItem(brokenKey), raw)
    assert.equal(storage.getItem(saveKey), raw)
  }
})

test('une sauvegarde illisible est archivée, une sauvegarde future intacte', () => {
  const pro = { ...newGame(), schemaVersion: 2, contracts: ['blog', 'shop', 'video', 'backup'] }
  for (const raw of [
    '{',
    '{"schemaVersion":3}',
    '{"schemaVersion":1,"balance":-1}',
    JSON.stringify({ ...newGame(), schemaVersion: 1, contracts: ['blog', 'blog'] }),
    JSON.stringify({ ...newGame(), schemaVersion: 1, inventory: { prototype: 5 } }),
    JSON.stringify({ ...pro, serviceHistory: { backup: Array(61).fill(10_000) } }),
    JSON.stringify({ ...pro, serviceHistory: { backup: [10_001] } }),
    JSON.stringify({ ...pro, pausedContracts: ['video'] }),
    JSON.stringify({ ...pro, awardedContracts: ['live'] }),
  ]) {
    const storage = memory(raw)
    const { state, issue, blocking } = loadGame(storage)
    assert.deepEqual(state, newGame())
    assert.ok(issue)
    assert.equal(blocking, undefined)
    assert.equal(storage.getItem(brokenKey), raw)
    assert.equal(storage.getItem(saveKey), raw)
  }

  const future = JSON.stringify({ ...newGame(), schemaVersion: 99, balance: 42 })
  const storage = memory(future)
  const loaded = loadGame(storage)
  assert.deepEqual(loaded.state, newGame())
  assert.equal(loaded.blocking, true)
  assert.ok(loaded.issue?.includes('récente'))
  assert.equal(storage.getItem(saveKey), future)
  assert.equal(storage.getItem(brokenKey), null)
})

test('une vieille sauvegarde v3 sans les champs récents migre sans perte', () => {
  const storage = memory(
    JSON.stringify({
      schemaVersion: 3,
      balance: 5000,
      traffic: 900,
      inventory: { pc: 2 },
      upgrades: [],
      contracts: ['blog'],
      roomReady: false,
      datacenterReady: false,
      pausedContracts: [],
      awardedContracts: [],
      serviceHistory: {},
      stats: { clicks: 5, earned: 10, seconds: 20, incidents: 1 },
    }),
  )
  const { state, issue, blocking } = loadGame(storage)
  assert.equal(issue, undefined)
  assert.equal(blocking, undefined)
  assert.equal(state.balance, 5000)
  assert.deepEqual(state.stats, { clicks: 5, earned: 10, seconds: 20, incidents: 1, dailies: 0 })
  assert.equal(storage.getItem(brokenKey), null)
})

test('le checksum et la copie de secours protègent la progression', () => {
  const storage = memory()
  const state = { ...newGame(), balance: 123_456 }
  assert.equal(saveGame(storage, state), true)
  const first = storage.getItem(saveKey)!
  assert.equal(saveGame(storage, { ...state, balance: 654_321 }), true)
  assert.equal(storage.getItem(backupKey), first)

  storage.setItem(saveKey, storage.getItem(saveKey)!.replace('"balance":654321', '"balance":1'))
  const loaded = loadGame(storage)
  assert.equal(loaded.state.balance, 123_456)
  assert.ok(loaded.issue?.includes('secours'))
})

test('les codes de sauvegarde font l’aller-retour et rejettent les altérations', () => {
  const state = { ...newGame(), balance: 777_000, traffic: 12_345 }
  const back = importSave(exportSave(state))
  assert.ok(!('issue' in back))
  assert.deepEqual((back as { state: GameState }).state, state)
  const code = exportSave(state)
  const tampered = `${code.slice(0, -4)}${code.endsWith('AAAA') ? 'BBBB' : 'AAAA'}`
  assert.ok('issue' in importSave(tampered))
  assert.ok('issue' in importSave('pas du base64 !!!'))
})

test('le jeu survit à un stockage inaccessible', () => {
  const unavailable = () => {
    throw new Error('storage unavailable')
  }
  const storage = { getItem: unavailable, setItem: unavailable }
  assert.deepEqual(loadGame(storage), { state: newGame(), issue: 'Stockage local inaccessible', blocking: true })
  assert.equal(saveGame(storage, newGame()), false)
})
