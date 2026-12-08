import assert from 'node:assert/strict'
import { test } from 'node:test'
import { contracts, equipment, incidents, tuning, upgrades } from '../src/content/catalog.ts'
import type { Requirement } from '../src/content/catalog.ts'
import { createClock } from '../src/game/clock.ts'
import { achievements } from '../src/content/achievements.ts'
import { dailies, dailyFor } from '../src/content/dailies.ts'
import { journal } from '../src/content/journal.ts'
import type { GameState } from '../src/game/game.ts'
import {
  activate,
  buy,
  bulkMax,
  bulkPrice,
  buyMany,
  buyTalent,
  catchUp,
  rolloverDaily,
  startDaily,
  checkAchievements,
  clickRequest,
  doPrestige,
  economy,
  getOffer,
  grantAchievements,
  newGame,
  prestigeGain,
  resolveIncident,
  prestigeParts,
  roomConditions,
  scale,
  signedShare,
  tick,
  toggleService,
  unlockAchievement,
} from '../src/game/game.ts'

test('le clic finance le premier PC, le contrat met la production en route', () => {
  let state = newGame()
  assert.equal(buy(state, 'pc'), state)
  assert.equal(buy(state, 'inconnu'), state)
  assert.equal(activate(state, 'shop'), state)
  for (let clicks = 0; clicks < 30; clicks++) state = clickRequest(state)
  state = buy(state, 'pc')
  assert.equal(state.inventory.pc, 1)
  assert.equal(state.balance, 0)
  assert.equal(getOffer(state, 'pc')!.price, 60)
  assert.equal(tick(state, () => 1).balance, 0)
  state = activate(state, 'blog')
  assert.equal(activate(state, 'blog'), state)
  assert.equal(economy(state).profit, 1.2)
  assert.equal(tick(state, () => 1).balance, 1_200)
  assert.equal(tick(state, () => 1).traffic, 2_000)
})

test('la demande plafonne le revenu et la ventilation restaure la capacité', () => {
  const state = { ...newGame(), balance: 230 * scale, contracts: ['blog'], inventory: { pc: 4 } }
  const hot = economy(state)
  assert.ok(hot.heat > hot.cooling)
  assert.ok(hot.effective < hot.capacity)
  assert.equal(hot.served, 5)
  const cooled = buy(state, 'fan')
  assert.equal(economy(cooled).effective, hot.capacity)
  assert.equal(economy(cooled).served, hot.served)
  assert.ok(economy(cooled).profit < hot.profit)
})

test('le déficit est signé, le solde est borné et le clic reste utilisable', () => {
  const state = { ...newGame(), balance: 400, inventory: { pc: 1 }, upgrades: ['click'] }
  assert.equal(economy(state).profit, -0.8)
  assert.equal(tick(state, () => 1).balance, 0)
  assert.equal(clickRequest(tick(state, () => 1)).balance, 2_000)
})

test('le jalon exige un rack, les contrats, la demande servie et un profit positif', () => {
  const start = { ...newGame(), balance: 2_000 * scale, traffic: 11_000 * scale, inventory: { pc: 7, fan: 1 } }
  const hot = buy(activate(activate(start, 'blog'), 'shop'), 'rack')
  assert.deepEqual(roomConditions(hot), { rack: true, contracts: true, served: false, profitable: true })
  assert.equal(hot.roomReady, false)
  const ready = buy(hot, 'fan')
  assert.equal(ready.roomReady, true)
  assert.equal(economy(ready).served, economy(ready).demand)
  assert.equal(tick({ ...ready, inventory: { ...ready.inventory, fan: 0 } }, () => 1).roomReady, true)
})

test('la certification déverrouille le nouveau matériel et le troisième contrat', () => {
  const uncertified = { ...newGame(), balance: 10_000 * scale, traffic: 50_000 * scale }
  for (const id of ['eco-server', 'industrial-cooling']) {
    assert.deepEqual(getOffer(uncertified, id)!.requirement, { roomReady: true })
    assert.equal(buy(uncertified, id), uncertified)
  }
  assert.equal(activate(uncertified, 'video'), uncertified)

  const certified = { ...uncertified, roomReady: true, contracts: ['blog', 'shop'] }
  const active = activate(certified, 'video')
  assert.equal(activate(active, 'video'), active)
  assert.equal(economy(active).demand, 50)
  const equipped = buy(buy(active, 'eco-server'), 'industrial-cooling')
  assert.equal(equipped.balance, 6_100 * scale)
  assert.equal(getOffer(equipped, 'eco-server')!.price, 4_800)
  assert.equal(getOffer(equipped, 'industrial-cooling')!.price, 3_000)
  assert.equal(economy(equipped).served, 24)
  assert.equal(economy(equipped).profit, 19)
})

test('le réseau répartit le débit au prorata et le contrat sort de pénalité avec la fenêtre glissante', () => {
  let state: GameState = {
    ...newGame(),
    roomReady: true,
    balance: 30_000 * scale,
    traffic: 100_000 * scale,
    inventory: { pc: 7, rack: 1, fan: 2, 'eco-server': 3, 'industrial-cooling': 3 },
    contracts: ['blog', 'shop'],
  }
  assert.equal(buy(state, 'uplink'), state)
  assert.equal(activate(state, 'backup'), state)
  state = activate(activate(state, 'video'), 'backup')
  assert.equal(activate(state, 'payments'), state)
  assert.equal(toggleService(state, 'video'), state)
  const saturated = economy(state)
  assert.equal(saturated.demand, 80)
  assert.equal(saturated.bandwidth, 50)
  assert.equal(saturated.served, 50)
  assert.equal(saturated.penalties, 22)
  assert.deepEqual(
    saturated.services.map(({ delivered }) => delivered),
    [3.125, 8.125, 20, 18.75],
  )
  assert.equal(saturated.services.find(({ id }) => id === 'backup')!.revenue, 23.4375)

  for (let i = 0; i < 60; i++) state = tick(state, () => 1)
  const paused = toggleService(state, 'backup')
  assert.equal(economy(paused).demand, 50)
  assert.equal(economy(paused).penalties, 0)
  assert.deepEqual(paused.serviceHistory, {})
  assert.equal(economy(toggleService(paused, 'backup')).penalties, 22)

  state = buy(state, 'uplink')
  assert.equal(economy(state).served, 80)
  for (let i = 0; i < 51; i++) state = tick(state, () => 1)
  assert.equal(economy(state).penalties, 22)
  const recovered = tick(state, () => 1)
  assert.equal(economy(recovered).penalties, 0)
  assert.equal(recovered.serviceHistory.backup!.length, 60)
  assert.deepEqual(recovered.awardedContracts, ['backup'])
  assert.equal(recovered.balance - state.balance, (economy(recovered).profit + 5_000) * scale)
  assert.equal(tick(recovered, () => 1).balance - recovered.balance, economy(recovered).profit * scale)
})

test('la capacité d’inférence sert les contrats IA et les parts majorent les recettes', () => {
  const state = {
    ...newGame(),
    roomReady: true,
    datacenterReady: true,
    balance: 10_000_000 * scale,
    traffic: 500_000 * scale,
    inventory: {
      pc: 7,
      rack: 3,
      fan: 2,
      'eco-server': 3,
      'industrial-cooling': 3,
      'dense-server': 2,
      'liquid-cooling': 2,
      uplink: 1,
      fiber: 1,
      'gpu-cluster': 3,
      'cryo-cooling': 1,
    },
    contracts: ['blog', 'shop', 'video', 'backup', 'live', 'payments', 'chatbot', 'generative'],
  }
  const stats = economy(state)
  assert.equal(stats.inferenceDemand, 85)
  assert.equal(stats.inferenceCapacity, 120)
  assert.equal(stats.inferenceServed, 85)
  assert.equal(stats.served, 180)
  assert.equal(stats.revenueMultiplier, 1)
  const revenueOf = (id: string) => stats.services.find(({ id: service }) => service === id)!.revenue
  assert.equal(revenueOf('chatbot'), 75)
  assert.equal(revenueOf('generative'), 270)
  assert.equal(revenueOf('payments'), 121)

  const boosted = economy({ ...state, parts: 4 })
  assert.equal(boosted.revenueMultiplier, 1.2)
  assert.equal(boosted.services.find(({ id }) => id === 'chatbot')!.revenue, 90)
  assert.equal(boosted.services.find(({ id }) => id === 'payments')!.revenue, 145.2)

  const bare = economy({ ...state, inventory: { ...state.inventory, 'gpu-cluster': 0, 'cryo-cooling': 0 } })
  assert.equal(bare.inferenceCapacity, 0)
  assert.equal(bare.inferenceServed, 0)
  assert.equal(bare.services.find(({ id }) => id === 'chatbot')!.revenue, 0)
  assert.equal(bare.served, 180)
})

test('les jalons Empire de l’IA et Cloud orbital se déclenchent une seule fois avec prime', () => {
  const base = {
    ...newGame(),
    roomReady: true,
    datacenterReady: true,
    balance: 1_000_000 * scale,
    inventory: {
      pc: 7,
      rack: 3,
      fan: 2,
      'eco-server': 3,
      'industrial-cooling': 3,
      'dense-server': 2,
      'liquid-cooling': 2,
      uplink: 1,
      fiber: 1,
      'gpu-cluster': 3,
      'cryo-cooling': 2,
    },
    contracts: ['blog', 'shop', 'video', 'backup', 'live', 'payments', 'chatbot', 'generative'],
  }
  const gated = { ...base, datacenterReady: false }
  assert.equal(tick(gated, () => 1).aiReady, false)

  const certified = tick(base, () => 1)
  assert.equal(certified.aiReady, true)
  const milli = (value: number) => Math.round(value * scale)
  const profit = milli(economy(certified).profit)
  assert.equal(certified.balance - base.balance, profit + 50_000 * scale)
  const again = tick(certified, () => 1)
  assert.equal(again.aiReady, true)
  assert.equal(again.balance - certified.balance, profit)

  const orbital = {
    ...certified,
    inventory: { ...certified.inventory, 'orbital-module': 2, 'laser-link': 1 },
    contracts: [...certified.contracts, 'deepspace'],
  }
  assert.equal(economy(orbital).served, 480)
  const crowned = tick(orbital, () => 1)
  assert.equal(crowned.victory, true)
  assert.equal(crowned.balance - orbital.balance, milli(economy(crowned).profit) + 100_000 * scale)
  assert.equal(tick(crowned, () => 1).victory, true)
})

test('les succès se déclenchent par progression et se débloquent à la demande', () => {
  const state = newGame()
  assert.deepEqual(checkAchievements(state), [])
  const clicked = clickRequest(state)
  assert.deepEqual(clicked.achievements, ['first-click'])
  assert.deepEqual(checkAchievements(clicked), [])

  const rich = buy({ ...newGame(), balance: 30 * scale }, 'pc')
  assert.deepEqual(rich.achievements, ['first-pc'])

  const hand = { ...newGame(), inventory: { pc: 1 }, stats: { ...newGame().stats, clicks: 100 } }
  assert.deepEqual(checkAchievements(hand), ['first-click', 'clicks-100', 'first-pc'])
  const granted = grantAchievements(hand)
  assert.deepEqual(granted.achievements, ['first-click', 'clicks-100', 'first-pc'])
  assert.deepEqual(grantAchievements(granted).achievements, granted.achievements)
  assert.deepEqual(unlockAchievement(granted, 'challenge-1').achievements, [...granted.achievements, 'challenge-1'])
  assert.equal(unlockAchievement(granted, 'inconnu'), granted)

  const ids = achievements.map(({ id }) => id)
  assert.equal(new Set(ids).size, ids.length)
  for (const achievement of achievements) {
    assert.match(achievement.id, /^[a-z][a-z0-9-]*$/)
    assert.ok(achievement.name.length > 0 && achievement.hint.length > 0)
  }
})

test('le rattrapage hors-ligne est plafonné et ne verse pas de perte', () => {
  const state = { ...newGame(), inventory: { pc: 3 }, contracts: ['blog'] }
  assert.equal(economy(state).profit, 2.6)
  const caught = catchUp(state, 120)
  assert.equal(caught.seconds, 120)
  assert.equal(caught.earned, 187)
  assert.equal(caught.state.balance, 187_200)
  assert.equal(caught.state.traffic, 600 * scale)
  assert.equal(catchUp(state, 10_000).seconds, 3_600)
  const broke = catchUp({ ...newGame(), inventory: { pc: 1 } }, 100)
  assert.equal(broke.earned, 0)
  assert.equal(broke.state.balance, 0)
  assert.equal(catchUp(state, 0).state, state)
})

test('le prestige redistribue les parts et relance une carrière propre', () => {
  const locked = { ...newGame(), stats: { ...newGame().stats, earned: 1_000_000_000 } }
  assert.equal(doPrestige(locked), locked)

  const rich = {
    ...newGame(),
    roomReady: true,
    datacenterReady: true,
    balance: 500_000 * scale,
    traffic: 50_000 * scale,
    inventory: { pc: 3, rack: 1, fan: 2 },
    contracts: ['blog', 'shop'],
    upgrades: ['cpu'],
    achievements: ['first-pc'],
    stats: { clicks: 10, earned: 1_000_000_000, seconds: 500, incidents: 0, dailies: 0 },
  }
  assert.equal(prestigeParts(rich), 3)
  assert.equal(prestigeGain(rich), 3)
  const reborn = doPrestige(rich)
  assert.equal(reborn.parts, 3)
  assert.equal(reborn.prestiges, 1)
  assert.equal(reborn.balance, 0)
  assert.deepEqual(reborn.inventory, {})
  assert.deepEqual(reborn.contracts, [])
  assert.equal(reborn.roomReady, false)
  assert.equal(reborn.datacenterReady, false)
  assert.equal(reborn.aiReady, false)
  assert.deepEqual(reborn.achievements, ['first-pc', 'first-click', 'prestige-1'])
  assert.deepEqual(reborn.stats, rich.stats)
  assert.equal(economy(reborn).revenueMultiplier, 1.15)
  assert.equal(doPrestige(reborn), reborn)
})

test('une carrière repart plus vite grâce aux parts', (t) => {
  const run = (parts: number) => {
    let state = activate({ ...newGame(), parts }, 'blog')
    const targets: Array<[string, number]> = [
      ['pc', 3],
      ['fan', 1],
      ['pc', 7],
      ['rack', 1],
      ['fan', 2],
    ]
    let stage = 0
    for (let seconds = 1; seconds <= 1_200; seconds++) {
      if (!state.inventory.pc) state = clickRequest(state)
      state = activate(state, 'shop')
      const goal = targets[stage]
      if (goal) {
        const [id, target] = goal
        state = buy(state, id)
        if ((state.inventory[id] ?? 0) >= target) stage++
      }
      if (state.roomReady) return seconds
      state = tick(state, () => 1)
    }
    return Number.POSITIVE_INFINITY
  }
  const fresh = run(0)
  const boosted = run(6)
  t.diagnostic(`salle serveur en ${fresh}s sans parts, ${boosted}s avec 6 parts`)
  assert.ok(Number.isFinite(fresh))
  assert.ok(boosted <= fresh)
})

test('les incidents modifient l’économie, se déclenchent via le RNG et se replient', () => {
  const state = { ...newGame(), balance: 10_000 * scale, inventory: { pc: 1 }, contracts: ['blog', 'shop'] }
  assert.equal(economy(state).effective, 2)
  assert.equal(tick(state, () => 1).incident, null)

  const hot = tick(state, () => 0)
  assert.equal(hot.incident?.id, 'panne')
  assert.equal(hot.stats.incidents, 1)
  const affected = economy(hot)
  assert.ok(Math.abs(affected.effective - 1.4) < 1e-9)
  assert.equal(affected.served, 1.4)

  let ended = hot
  for (let i = 0; i < 25; i++) ended = tick(ended, () => 1)
  assert.equal(ended.incident, null)
  assert.equal(ended.incidentCooldown, 45)
  const blocked = tick(ended, () => 0)
  assert.equal(blocked.incident, null)
  assert.equal(blocked.stats.incidents, 1)

  const canicule = { ...newGame(), inventory: { pc: 4 }, contracts: ['blog', 'shop'] }
  assert.ok(Math.abs(economy(canicule).effective - 20 / 3) < 1e-9)
  const cooled = economy({ ...canicule, incident: { id: 'canicule', left: 10 } })
  assert.ok(Math.abs(cooled.effective - (8 * 2.6) / 4.8) < 1e-9)
  const surge = economy({ ...state, incident: { id: 'surge', left: 10 } })
  assert.ok(Math.abs(surge.electricity - 0.8 * 1.6) < 1e-9)
  const pic = economy({ ...state, incident: { id: 'pic', left: 10 } })
  assert.ok(Math.abs(pic.demand - 18 * 1.3) < 1e-9)
})

test('la certification Datacenter exige trois fenêtres conformes et verse une seule prime', () => {
  let state: GameState = {
    ...newGame(),
    roomReady: true,
    inventory: {
      pc: 7,
      rack: 3,
      fan: 2,
      'eco-server': 3,
      'industrial-cooling': 2,
      'dense-server': 1,
      'liquid-cooling': 1,
      uplink: 1,
      fiber: 1,
    },
    contracts: ['blog', 'shop', 'video', 'backup', 'live', 'payments'],
  }
  assert.equal(economy(state).served, 180)
  for (let i = 0; i < 59; i++) state = tick(state, () => 1)
  assert.equal(state.datacenterReady, false)
  assert.equal(tick(toggleService(state, 'payments'), () => 1).datacenterReady, false)
  const certified = tick(state, () => 1)
  const bonus = 5_000 + 9_000 + 14_000 + 20_000
  const profit = economy(certified).profit * scale
  assert.equal(certified.datacenterReady, true)
  assert.equal(certified.balance - state.balance, profit + bonus * scale)
  assert.equal(tick(certified, () => 1).balance - certified.balance, profit)
  assert.ok(toggleService(certified, 'backup').datacenterReady)
})

const paths: Record<string, { garage: Array<[string, number]>; backup: string[]; live: string[]; payments: string[] }> =
  {
    matériel: {
      garage: [
        ['pc', 3],
        ['fan', 1],
        ['pc', 7],
        ['rack', 1],
        ['fan', 2],
      ],
      backup: ['uplink', 'eco-server', 'rack', 'industrial-cooling'],
      live: ['fiber', 'dense-server', 'liquid-cooling'],
      payments: ['eco-server', 'rack'],
    },
    efficacité: {
      garage: [
        ['click', 1],
        ['pc', 3],
        ['energy', 1],
        ['cpu', 1],
        ['fan', 1],
        ['pc', 6],
        ['rack', 1],
      ],
      backup: ['uplink', 'eco-server', 'industrial-cooling'],
      live: ['uplink', 'dense-server', 'liquid-cooling'],
      payments: ['fiber', 'eco-server'],
    },
  }

for (const [name, path] of Object.entries(paths)) {
  test(`partie de zéro à la certification Datacenter · ${name}`, (t) => {
    let state = activate(newGame(), 'blog')
    let stage = 0
    let certifiedAt = 0
    for (let seconds = 1; seconds <= 1_200; seconds++) {
      if (!state.inventory.pc) state = clickRequest(state)
      state = activate(state, 'shop')
      const goal = path.garage[stage]
      if (goal) {
        const [id, target] = goal
        state = buy(state, id)
        if ((state.inventory[id] ?? Number(state.upgrades.includes(id))) >= target) stage++
      }
      if (state.roomReady) {
        assert.ok(seconds >= 900)
        t.diagnostic(`Salle serveur en ${Math.floor(seconds / 60)} min ${seconds % 60} s de simulation`)
        certifiedAt = seconds
        break
      }
      state = tick(state, () => 1)
    }
    assert.ok(certifiedAt, 'Salle serveur non certifiée dans la fenêtre cible')

    state = activate(state, 'video')
    assert.ok(economy(state).served < 50)
    let extensionSeconds = 0
    function step() {
      assert.ok(++extensionSeconds <= 1_500, 'La progression après certification dépasse 25 min')
      state = tick(state, () => 1)
    }
    function equip(ids: string[]) {
      for (const id of ids) {
        while (!getOffer(state, id)!.affordable) step()
        const next = buy(state, id)
        assert.notEqual(next, state, `${id} devrait être achetable`)
        state = next
      }
    }
    equip(['eco-server', 'industrial-cooling'])
    assert.equal(economy(state).served, 50)

    equip(path.backup)
    state = activate(state, 'backup')
    assert.equal(economy(state).served, 80)

    if (name === 'matériel') state = toggleService(activate(state, 'live'), 'live')
    equip(path.live)
    state = name === 'matériel' ? toggleService(state, 'live') : activate(state, 'live')
    assert.equal(economy(state).served, 125)

    equip(path.payments)
    state = activate(state, 'payments')
    assert.equal(economy(state).served, 180)
    while (!state.datacenterReady) step()
    assert.ok(extensionSeconds >= 600, 'L’extension doit proposer au moins 10 min de jeu')
    const total = certifiedAt + extensionSeconds
    t.diagnostic(
      `Datacenter en ${Math.floor(total / 60)} min ${total % 60} s dont ${Math.floor(extensionSeconds / 60)} min après la salle`,
    )
  })
}

test('partie de zéro à la victoire Orbitale', (t) => {
  let state = activate(newGame(), 'blog')
  let seconds = 0
  const step = () => {
    assert.ok(++seconds <= 10_800, 'La victoire dépasse les 3 h simulées')
    if ((state.inventory.pc ?? 0) === 0) state = clickRequest(state)
    state = activate(state, 'shop')
    state = tick(state, () => 1)
  }
  const until = (predicate: (current: GameState) => boolean) => {
    while (!predicate(state)) step()
  }
  const buyTo = (id: string, quantity: number) => {
    while ((state.inventory[id] ?? 0) < quantity) {
      while (!getOffer(state, id)!.affordable) step()
      state = buy(state, id)
    }
  }

  buyTo('pc', 3)
  buyTo('fan', 1)
  buyTo('pc', 7)
  until((current: GameState) => current.traffic >= 11_000 * scale)
  buyTo('rack', 1)
  buyTo('fan', 2)
  until((current: GameState) => current.roomReady)
  const roomAt = seconds

  state = activate(state, 'video')
  buyTo('eco-server', 1)
  buyTo('industrial-cooling', 1)
  until((current: GameState) => economy(current).served === 50)
  buyTo('uplink', 1)
  buyTo('eco-server', 3)
  buyTo('rack', 2)
  buyTo('industrial-cooling', 2)
  buyTo('fan', 4)
  state = activate(state, 'backup')
  until((current: GameState) => economy(current).served === 80)
  state = toggleService(activate(state, 'live'), 'live')
  buyTo('fiber', 1)
  buyTo('dense-server', 1)
  buyTo('liquid-cooling', 1)
  state = toggleService(state, 'live')
  until((current: GameState) => economy(current).served === 125)
  buyTo('eco-server', 4)
  buyTo('rack', 3)
  state = activate(state, 'payments')
  until((current: GameState) => economy(current).served === 180)
  until((current: GameState) => current.datacenterReady)
  const datacenterAt = seconds

  buyTo('cryo-cooling', 2)
  buyTo('gpu-cluster', 3)
  state = activate(activate(state, 'chatbot'), 'generative')
  until((current: GameState) => current.aiReady)
  const aiAt = seconds

  buyTo('orbital-module', 2)
  buyTo('laser-link', 1)
  state = activate(state, 'deepspace')
  until((current: GameState) => economy(current).served === 480)
  until((current: GameState) => current.victory)
  const minutes = (value: number) => `${Math.floor(value / 60)} min ${value % 60} s`
  t.diagnostic(
    `Salle ${minutes(roomAt)} · Datacenter ${minutes(datacenterAt)} · IA ${minutes(aiAt)} · Victoire ${minutes(seconds)}`,
  )
  assert.equal(state.victory, true)
})

test('le catalogue est cohérent et les prérequis matériels sont acycliques', () => {
  type CatalogEntry = {
    name: string
    requirements?: readonly Requirement[]
    price?: number
    growth?: number
    demand?: number
    inference?: number
    rate?: number
    sla?: { target: number; penalty: number; bonus: number }
    effect?: Record<string, unknown>
  }
  const entries: Array<[string, CatalogEntry]> = [equipment, upgrades, contracts].flatMap(
    (catalog) => Object.entries(catalog) as Array<[string, CatalogEntry]>,
  )
  assert.equal(new Set(entries.map(([id]) => id)).size, entries.length)
  assert.ok(Object.hasOwn(equipment, tuning.roomEquipment))
  assert.ok(tuning.roomContracts.every((id) => Object.hasOwn(contracts, id)))

  function visit(id: string, item: CatalogEntry, ancestors: string[] = []) {
    assert.ok(!ancestors.includes(id), `Cycle dans les prérequis de ${id}`)
    for (const requirement of item.requirements ?? []) {
      if ('traffic' in requirement) {
        assert.ok(Number.isSafeInteger(requirement.traffic) && requirement.traffic > 0)
      } else if ('purchase' in requirement) {
        assert.ok(Number.isSafeInteger(requirement.quantity) && requirement.quantity > 0)
        assert.ok(Object.hasOwn(equipment, requirement.purchase), `Équipement manquant : ${requirement.purchase}`)
        visit(requirement.purchase, equipment[requirement.purchase]!, [...ancestors, id])
      } else if ('contract' in requirement) {
        assert.ok(Object.hasOwn(contracts, requirement.contract), `Contrat manquant : ${requirement.contract}`)
        visit(requirement.contract, contracts[requirement.contract]!, [...ancestors, id])
      } else if ('datacenterReady' in requirement) {
        assert.equal(requirement.datacenterReady, true)
        assert.ok(
          !(tuning.datacenterContracts as readonly string[]).includes(id),
          `Cycle de certification datacenter : ${id}`,
        )
      } else if ('aiReady' in requirement) {
        assert.equal(requirement.aiReady, true)
        assert.ok(!(tuning.aiContracts as readonly string[]).includes(id), `Cycle de certification IA : ${id}`)
      } else {
        assert.equal(requirement.roomReady, true)
        assert.ok(
          id !== tuning.roomEquipment && !(tuning.roomContracts as readonly string[]).includes(id),
          `Cycle de certification : ${id}`,
        )
      }
    }
  }

  for (const [id, item] of entries) {
    assert.match(id, /^[a-z][a-z0-9-]*$/)
    assert.ok(item.name.length > 0)
    for (const value of Object.values(item.effect ?? item)) {
      if (typeof value === 'number') assert.ok(Number.isFinite(value) && value >= 0, id)
    }
    if ('price' in item) assert.ok(Number.isSafeInteger(item.price) && item.price! > 0, id)
    if ('growth' in item) assert.ok(item.growth! > 1, id)
    if ('demand' in item) assert.ok(item.demand! > 0, id)
    if ('inference' in item) assert.ok(Number.isSafeInteger(item.inference) && item.inference! > 0, id)
    if (item.sla) {
      assert.ok(Number.isInteger(item.sla.target) && item.sla.target > 0 && item.sla.target <= 100, id)
      assert.ok(Number.isSafeInteger(item.sla.penalty) && item.sla.penalty > 0, id)
      assert.ok(Number.isSafeInteger(item.sla.bonus) && item.sla.bonus > 0, id)
      assert.ok(item.rate! > 0, id)
    }
    visit(id, item)
  }
})

test('la prévision avant signature distingue les bassins classique et inférence', () => {
  const base = { ...newGame(), inventory: { pc: 7, rack: 1, fan: 2 }, contracts: ['blog', 'shop'] }
  const stats = economy(base)
  const classical = signedShare(stats, contracts.video!)
  assert.ok(Math.abs(classical - Math.min(stats.effective, stats.bandwidth) / (stats.demand + 32)) < 1e-9)
  assert.equal(signedShare(stats, contracts.generative!), 0)

  const cooled = economy({
    ...base,
    inventory: { ...base.inventory, 'gpu-cluster': 2, 'industrial-cooling': 3, 'liquid-cooling': 2 },
    contracts: ['blog', 'shop', 'chatbot'],
  })
  const partial = signedShare(cooled, contracts.generative!)
  assert.ok(Math.abs(partial - 80 / 85) < 1e-9)
})

test('stats.earned cumule les millièmes sans dérive', () => {
  const state = { ...newGame(), inventory: { pc: 3 }, contracts: ['blog'] }
  const start = state.stats.earned
  let next: GameState = state
  for (let i = 0; i < 100; i++) next = tick(next, () => 1)
  assert.equal(next.stats.earned - start, 260_000)
})

test('un pic de trafic facture le trafic supplémentaire quand la capacité suit', () => {
  const state = { ...newGame(), inventory: { pc: 12, fan: 3 }, contracts: ['blog', 'shop'] }
  const calm = economy(state)
  const peak = economy({ ...state, incident: { id: 'pic', left: 10 } })
  assert.equal(calm.served, 18)
  assert.ok(Math.abs(peak.served - 23.4) < 1e-9)
  assert.ok(Math.abs(peak.services.find(({ id }) => id === 'blog')!.revenue - 6.5) < 1e-9)
  assert.equal(calm.services.find(({ id }) => id === 'blog')!.revenue, 5)
})

test('un incident pendant une fenêtre SLA échantillonne quand même et pénalise si le seuil tombe', () => {
  const state = {
    ...newGame(),
    roomReady: true,
    datacenterReady: true,
    inventory: {
      pc: 7,
      rack: 3,
      fan: 2,
      'eco-server': 3,
      'industrial-cooling': 2,
      'dense-server': 1,
      'liquid-cooling': 1,
      uplink: 1,
      fiber: 1,
    },
    contracts: ['blog', 'shop', 'video', 'backup', 'live', 'payments'],
  }
  const calm = tick(state, () => 1)
  assert.equal(calm.serviceHistory.backup?.length, 1)
  assert.equal(economy(calm).penalties, 0)
  // Un pic de trafic pendant la fenêtre : l'échantillonnage continue, la qualité chute et la pénalité s'applique.
  let sampled = tick({ ...state, incident: { id: 'pic', left: 120 } }, () => 1)
  assert.equal(sampled.serviceHistory.backup?.length, 1)
  for (let i = 1; i < tuning.serviceWindow; i++) {
    sampled = tick({ ...sampled, incident: { id: 'pic', left: 120 } }, () => 1)
  }
  const backup = sampled.serviceHistory.backup!
  assert.equal(backup.length, tuning.serviceWindow)
  assert.ok(backup.every((sample) => sample < 10_000))
  assert.ok(economy(sampled).penalties > 0)
})

test('le prestige après victoire remet les ères à zéro mais garde succès, parts et records', () => {
  const crowned = {
    ...newGame(),
    roomReady: true,
    datacenterReady: true,
    aiReady: true,
    victory: true,
    balance: 900_000 * scale,
    parts: 9,
    prestiges: 2,
    achievements: ['victory', 'parts-10'],
    stats: { clicks: 400, earned: 40_000_000_000, seconds: 20_000, incidents: 11, dailies: 0 },
  }
  const reborn = doPrestige(crowned)
  assert.equal(reborn.victory, false)
  assert.equal(reborn.aiReady, false)
  assert.equal(reborn.datacenterReady, false)
  assert.equal(reborn.roomReady, false)
  assert.equal(reborn.balance, 0)
  assert.equal(reborn.prestiges, 3)
  assert.ok(reborn.parts >= 9)
  for (const id of crowned.achievements) assert.ok(reborn.achievements.includes(id), id)
  assert.deepEqual(reborn.stats, crowned.stats)
})

test('bulkPrice somme la hausse et bulkMax borde au solde', () => {
  const state = { ...newGame(), balance: 210 * scale }
  assert.equal(bulkPrice(state, 'pc', 3), 210)
  assert.equal(bulkPrice(state, 'fan', 1), 90)
  assert.equal(bulkPrice(state, 'click', 2), 0)
  assert.equal(bulkMax(state, 'pc'), 3)
  assert.equal(bulkMax({ ...newGame(), balance: 91 * scale }, 'pc'), 2)
  assert.equal(bulkMax(state, 'cpu'), 0)
})

test('un incident à décision se paie pour être coupé court', () => {
  const state = { ...newGame(), balance: 5_000 * scale, incident: { id: 'panne', left: 10 } }
  const fixed = resolveIncident(state)
  assert.equal(fixed.incident, null)
  assert.equal(fixed.balance, 3_500 * scale)
  assert.equal(fixed.incidentCooldown, 45)
  assert.equal(resolveIncident(fixed), fixed)
  const poorState = { ...state, balance: 100 * scale }
  assert.equal(resolveIncident(poorState), poorState)
  const noChoiceState = { ...state, incident: { id: 'pic', left: 10 } }
  assert.equal(resolveIncident(noChoiceState), noChoiceState)
  const fresh = newGame()
  assert.equal(resolveIncident(fresh), fresh)
})

test('le contrat quotidien récompense le rendez-vous servi une seule fois', () => {
  const date = '2026-12-08'
  const daily = dailyFor(date)
  assert.equal(dailyFor(date).id, daily.id)
  assert.ok(dailies.some((entry) => entry.id === daily.id))

  const base = { ...newGame(), inventory: { pc: 20, fan: 4 }, contracts: ['blog'] }
  const started = startDaily(base, date)
  assert.equal(started.daily?.date, date)
  assert.equal(startDaily(started, date), started)
  const done = tick(started, () => 1)
  assert.equal(done.daily?.done, true)
  assert.equal(done.stats.dailies, 1)
  assert.equal(done.balance - started.balance, Math.round((economy(started).profit + daily.bonus) * scale))
  const after = tick(done, () => 1)
  assert.equal(after.balance - done.balance, Math.round(economy(done).profit * scale))
  assert.ok(done.achievements.includes('quotidien'))
  assert.equal(rolloverDaily(done, '2026-12-09').daily, null)
  assert.equal(rolloverDaily(done, date), done)
})

test('les talents dépensent des étincelles et modifient l’économie', () => {
  const state = { ...newGame(), inventory: { pc: 1 }, contracts: ['blog'] }
  assert.equal(economy(state).cooling, 4)
  const cooled = economy({ ...state, talents: { thermique: 1 } })
  assert.ok(Math.abs(cooled.cooling - 4.32) < 1e-9)
  const isolated = economy({ ...state, talents: { isolation: 1 } })
  assert.ok(Math.abs(isolated.electricity - 0.752) < 1e-9)

  const sla = {
    ...newGame(),
    roomReady: true,
    datacenterReady: true,
    inventory: {
      pc: 7,
      rack: 3,
      fan: 2,
      'eco-server': 3,
      'industrial-cooling': 2,
      'dense-server': 1,
      'liquid-cooling': 1,
      uplink: 1,
      fiber: 1,
    },
    contracts: ['blog', 'shop', 'video', 'backup', 'live', 'payments'],
    incident: { id: 'pic', left: 10 },
  }
  assert.equal(economy({ ...sla, talents: { diplomatie: 1 } }).penalties, 159)

  let bought = buyTalent({ ...newGame(), sparks: 2 }, 'thermique')
  assert.equal(bought.talents.thermique, 1)
  assert.equal(bought.sparks, 1)
  assert.equal(buyTalent(bought, 'thermique'), bought)
  bought = buyTalent({ ...newGame(), sparks: 3 }, 'thermique')
  assert.equal(bought.talents.thermique, 1)
  assert.equal(bought.sparks, 2)
  const rich = buyTalent(buyTalent(buyTalent({ ...newGame(), sparks: 6 }, 'thermique'), 'thermique'), 'thermique')
  assert.equal(rich.talents.thermique, 3)
  assert.equal(rich.sparks, 0)
  assert.equal(buyTalent(rich, 'thermique'), rich)

  const capped = catchUp({ ...newGame(), inventory: { pc: 3 }, contracts: ['blog'], talents: { reprise: 1 } }, 10_000)
  assert.equal(capped.seconds, 5_400)
})

test('le prestige verse des étincelles et conserve les talents', () => {
  const crowned = {
    ...newGame(),
    datacenterReady: true,
    parts: 9,
    sparks: 2,
    talents: { prudence: 2 },
    stats: { clicks: 0, earned: 40_000_000_000, seconds: 0, incidents: 0, dailies: 0 },
  }
  const reborn = doPrestige(crowned)
  assert.equal(reborn.sparks, 5)
  assert.deepEqual(reborn.talents, { prudence: 2 })
  assert.equal(reborn.parts, 12)
})

test('les difficultés recolorent prix, pénalités et chance d’incident', () => {
  const standard = { ...newGame(), balance: 100_000 * scale }
  assert.equal(getOffer(standard, 'pc')!.price, 30)
  const expert = { ...standard, difficulty: 'expert' as const }
  assert.equal(getOffer(expert, 'pc')!.price, 38)
  const detente = { ...standard, difficulty: 'detente' as const }
  assert.equal(getOffer(detente, 'pc')!.price, 26)
  assert.equal(getOffer(detente, 'fan')!.price, 77)

  const sla = {
    ...newGame(),
    roomReady: true,
    datacenterReady: true,
    inventory: {
      pc: 7,
      rack: 3,
      fan: 2,
      'eco-server': 3,
      'industrial-cooling': 2,
      'dense-server': 1,
      'liquid-cooling': 1,
      uplink: 1,
      fiber: 1,
    },
    contracts: ['blog', 'shop', 'video', 'backup', 'live', 'payments'],
  }
  assert.equal(economy(sla).penalties, 0)
  const stressed = { ...sla, incident: { id: 'pic', left: 10 } }
  assert.equal(economy({ ...stressed, difficulty: 'standard' as const }).penalties, 177)
  assert.equal(economy({ ...stressed, difficulty: 'detente' as const }).penalties, 89)
  assert.equal(economy({ ...stressed, difficulty: 'expert' as const }).penalties, 266)
})

test('buyMany achète jusqu’à épuisement du solde sans muter l’inventaire refusé', () => {
  const state = { ...newGame(), balance: 30 * scale + 60 * scale }
  const ten = buyMany(state, 'pc', 10)
  assert.equal(ten.bought, 2)
  assert.equal(ten.state.inventory.pc, 2)
  assert.equal(ten.state.balance, 0)
  const poorState = { ...newGame(), balance: 10 * scale }
  const poor = buyMany(poorState, 'pc', 5)
  assert.equal(poor.bought, 0)
  assert.equal(poor.state, poorState)
  assert.equal(buyMany(state, 'inconnu', 3).bought, 0)
  const capped = buyMany({ ...newGame(), balance: 10_000_000 * scale }, 'fan', 3)
  assert.equal(capped.bought, 3)
})

test('le journal couvre chaque jalon dans l’ordre', () => {
  assert.deepEqual(
    journal.map(({ step }) => step),
    [1, 2, 3, 4],
  )
  for (const entry of journal) {
    assert.ok(entry.title.length > 0 && entry.text.length > 40)
  }
})

test('les succès secrets se débloquent avec discrétion et restent comptés', () => {
  const secrets = achievements.filter(({ secret }) => secret)
  assert.equal(secrets.length, 3)
  const clicker = { ...newGame(), roomReady: true, stats: { ...newGame().stats, clicks: 300 } }
  assert.ok(checkAchievements(clicker).includes('pur-clic'))
  const endure = { ...newGame(), stats: { ...newGame().stats, incidents: 25 } }
  assert.ok(checkAchievements(endure).includes('endurant'))
  const fast = { ...newGame(), victory: true, stats: { ...newGame().stats, seconds: 7_199 } }
  assert.ok(checkAchievements(fast).includes('rapid'))
  const slow = { ...newGame(), victory: true, stats: { ...newGame().stats, seconds: 7_201 } }
  assert.ok(!checkAchievements(slow).includes('rapid'))
  for (const secret of secrets) assert.ok(secret.hint.length > 0 && secret.name.length > 0)
})

test('les incidents sont bornés, pesés et porteurs d’au moins un multiplicateur', () => {
  const entries = Object.entries(incidents)
  assert.ok(entries.length > 0)
  for (const [id, incident] of entries) {
    assert.match(id, /^[a-z][a-z0-9-]*$/)
    assert.ok(incident.name.length > 0 && incident.message.length > 0, id)
    assert.ok(Number.isSafeInteger(incident.duration) && incident.duration > 0, id)
    assert.ok(incident.weight > 0, id)
    const multipliers = (
      ['capacityMultiplier', 'coolingMultiplier', 'demandMultiplier', 'electricityMultiplier'] as const
    )
      .map((key) => incident[key])
      .filter((value) => value !== undefined)
    assert.ok(multipliers.length > 0, id)
    for (const value of multipliers) assert.ok(value > 0 && value <= 2, id)
  }
})

test('l’horloge conserve les fractions visibles, ignore les absences et borne les gels', () => {
  let steps = 0
  const clock = createClock(() => steps++)
  clock.update(0)
  clock.update(600)
  clock.suspend()
  clock.update(60_000)
  assert.equal(steps, 0)
  clock.update(60_400)
  assert.equal(steps, 1)
  clock.update(91_000)
  assert.equal(steps, 6)
  clock.update(91_800)
  clock.reset()
  clock.update(92_400)
  clock.update(92_600)
  assert.equal(steps, 6)
})
