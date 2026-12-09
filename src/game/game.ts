import { achievements } from '../content/achievements.ts'
import { dailyFor } from '../content/dailies.ts'
import { contracts, difficulties, equipment, incidents, talents, tuning, upgrades } from '../content/catalog.ts'
import { eventForWeek, events } from '../content/events.ts'
import type { Contract, Difficulty, Requirement, TalentId } from '../content/catalog.ts'

export const scale = 1_000
export const serviceScale = 10_000

export type GameState = Readonly<{
  balance: number
  traffic: number
  inventory: Readonly<Partial<Record<string, number>>>
  upgrades: readonly string[]
  contracts: readonly string[]
  roomReady: boolean
  pausedContracts: readonly string[]
  awardedContracts: readonly string[]
  serviceHistory: Readonly<Partial<Record<string, readonly number[]>>>
  datacenterReady: boolean
  aiReady: boolean
  victory: boolean
  parts: number
  prestiges: number
  incident: Readonly<{ id: string; left: number }> | null
  incidentCooldown: number
  event: string | null
  stats: Readonly<{ clicks: number; earned: number; seconds: number; incidents: number; dailies: number }>
  achievements: readonly string[]
  lastSeen: number | null
  difficulty: Difficulty
  sparks: number
  talents: Readonly<Partial<Record<TalentId, number>>>
  daily: Readonly<{ date: string; served: number; done: boolean }> | null
}>

export function newGame(): GameState {
  return {
    balance: 0,
    traffic: 0,
    inventory: {},
    upgrades: [],
    contracts: [],
    roomReady: false,
    pausedContracts: [],
    awardedContracts: [],
    serviceHistory: {},
    datacenterReady: false,
    aiReady: false,
    victory: false,
    parts: 0,
    prestiges: 0,
    incident: null,
    incidentCooldown: 0,
    event: null,
    stats: { clicks: 0, earned: 0, seconds: 0, incidents: 0, dailies: 0 },
    achievements: [],
    lastSeen: null,
    difficulty: 'standard',
    sparks: 0,
    talents: {},
    daily: null,
  }
}

export function startDaily(state: GameState, date: string): GameState {
  if (state.daily?.date === date) return state
  return { ...state, daily: { date, served: 0, done: false } }
}

export function rolloverDaily(state: GameState, date: string): GameState {
  return state.daily && state.daily.date !== date ? { ...state, daily: null } : state
}

export function rolloverEvent(state: GameState, weekKey: string): GameState {
  const id = eventForWeek(weekKey).id
  return state.event === id ? state : { ...state, event: id }
}

function talentLevel(state: GameState, id: TalentId) {
  return state.talents[id] ?? 0
}

export function buyTalent(state: GameState, id: TalentId): GameState {
  const talent = Object.hasOwn(talents, id) ? talents[id] : undefined
  if (!talent) return state
  const level = talentLevel(state, id)
  const cost = talent.costs[level]
  if (cost === undefined || state.sparks < cost) return state
  return { ...state, sparks: state.sparks - cost, talents: { ...state.talents, [id]: level + 1 } }
}

export function checkAchievements(state: GameState, stats = economy(state)): string[] {
  return achievements
    .filter((achievement) => !state.achievements.includes(achievement.id) && achievement.check(state, stats))
    .map(({ id }) => id)
}

export function grantAchievements(state: GameState, stats = economy(state)): GameState {
  const gained = checkAchievements(state, stats)
  return gained.length > 0 ? { ...state, achievements: [...state.achievements, ...gained] } : state
}

export function unlockAchievement(state: GameState, id: string): GameState {
  if (!achievements.some((achievement) => achievement.id === id) || state.achievements.includes(id)) return state
  return { ...state, achievements: [...state.achievements, id] }
}

export function missingRequirement(state: GameState, requirements: readonly Requirement[] = []) {
  return requirements.find((rule) => {
    if ('roomReady' in rule) return !state.roomReady
    if ('datacenterReady' in rule) return !state.datacenterReady
    if ('aiReady' in rule) return !state.aiReady
    if ('contract' in rule) return !state.contracts.includes(rule.contract)
    if ('traffic' in rule) return state.traffic < rule.traffic * scale
    return (state.inventory[rule.purchase] ?? 0) < rule.quantity
  })
}

export function getOffer(state: GameState, id: string) {
  const machine = Object.hasOwn(equipment, id) ? equipment[id] : undefined
  const upgrade = Object.hasOwn(upgrades, id) ? upgrades[id] : undefined
  const purchase = machine ?? upgrade
  if (!purchase) return undefined

  const owned = machine ? (state.inventory[id] ?? 0) : Number(state.upgrades.includes(id))
  const difficulty = difficulties[state.difficulty]
  const price = machine
    ? Math.ceil(machine.price * machine.growth ** owned * difficulty.price)
    : Math.ceil(purchase.price * difficulty.price)
  const requirement = missingRequirement(state, purchase.requirements)
  const sold = Boolean(upgrade && owned)
  const affordable = state.balance >= price * scale
  return { price, owned, requirement, sold, affordable }
}

export function economy(state: GameState, sampleService = false) {
  let capacity = 0
  let inferenceCapacity = 0
  let cooling: number = tuning.baseCooling
  let heat = 0
  let machineElectricity = 0
  let otherElectricity = 0
  let manual: number = tuning.manualCredits
  let bandwidth: number = tuning.baseBandwidth

  for (const [id, item] of Object.entries(equipment)) {
    const quantity = state.inventory[id] ?? 0
    capacity += quantity * item.capacity
    inferenceCapacity += quantity * (item.inference ?? 0)
    heat += quantity * item.heat
    cooling += quantity * item.cooling
    bandwidth += quantity * (item.bandwidth ?? 0)
    if (item.capacity > 0 || (item.inference ?? 0) > 0) machineElectricity += quantity * item.electricity
    else otherElectricity += quantity * item.electricity
  }

  for (const id of state.upgrades) {
    const effect = upgrades[id]?.effect
    if (!effect) continue
    if ('manual' in effect) manual += effect.manual
    if ('capacityMultiplier' in effect) {
      capacity *= effect.capacityMultiplier
      inferenceCapacity *= effect.capacityMultiplier
    }
    if ('electricityMultiplier' in effect) machineElectricity *= effect.electricityMultiplier
  }
  cooling *= 1 + 0.08 * talentLevel(state, 'thermique')
  machineElectricity *= 1 - 0.06 * talentLevel(state, 'isolation')

  const incident = state.incident ? incidents[state.incident.id] : undefined
  if (incident?.capacityMultiplier) capacity *= incident.capacityMultiplier
  if (incident?.coolingMultiplier) cooling *= incident.coolingMultiplier
  if (incident?.electricityMultiplier) {
    machineElectricity *= incident.electricityMultiplier
    otherElectricity *= incident.electricityMultiplier
  }

  const dailyPool = state.daily && !state.daily.done ? dailyFor(state.daily.date) : undefined
  const dailyDef: Contract | undefined = dailyPool
    ? { name: dailyPool.name, demand: dailyPool.demand, rate: dailyPool.rate }
    : undefined
  const contractOf = (id: string) => (id === 'daily' ? dailyDef : contracts[id])
  const active = state.contracts
    .filter((id) => Object.hasOwn(contracts, id) && !state.pausedContracts.includes(id))
    .concat(dailyDef ? ['daily'] : [])
  const event = state.event ? events.find((entry) => entry.id === state.event) : undefined
  const trafficBoost = (incident?.demandMultiplier ?? 1) * (event?.demandMultiplier ?? 1)
  const demand = active.reduce((total, id) => total + (contractOf(id)?.demand ?? 0), 0) * trafficBoost
  const inferenceDemand = active.reduce((total, id) => total + (contractOf(id)?.inference ?? 0), 0) * trafficBoost
  const thermal = heat > cooling ? cooling / heat : 1
  const effective = capacity * thermal
  const inferenceEffective = inferenceCapacity * thermal
  const limit = Math.min(effective, bandwidth)
  const served = Math.min(demand, limit)
  const share = demand > 0 ? served / demand : 0
  const inferenceServed = Math.min(inferenceDemand, inferenceEffective)
  const shareInference = inferenceDemand > 0 ? inferenceServed / inferenceDemand : 0
  const sample = Math.floor(share * serviceScale)
  const revenueMultiplier = 1 + tuning.prestigeBonus * state.parts
  // Un pic de trafic augmente la demande engagée mais pas le débit servi : le trafic
  // supplémentaire n'est facturé qu'autant qu'il est réellement livré.
  const baseDemand = demand / trafficBoost
  const baseInference = inferenceDemand / trafficBoost
  const services = active.map((id) => {
    const contract = contractOf(id)!
    const inference = contract.inference ?? 0
    const delivered =
      inference > 0
        ? inference * (baseInference > 0 ? inferenceServed / baseInference : 0)
        : (contract.demand ?? 0) * (baseDemand > 0 ? served / baseDemand : 0)
    const revenue =
      Math.round(
        delivered *
          (contract.rate ?? tuning.creditsPerRequest) *
          (event?.rateMultiplier ?? 1) *
          revenueMultiplier *
          10_000,
      ) / 10_000
    const contractSample = inference > 0 ? Math.floor(shareInference * serviceScale) : sample
    let history = state.serviceHistory[id] ?? []
    if (contract.sla && sampleService) history = [...history.slice(-(tuning.serviceWindow - 1)), contractSample]
    const quality = history.length
      ? Math.floor(history.reduce((total, rate) => total + rate, 0) / history.length)
      : contractSample
    const penalty = contract.sla && quality < contract.sla.target * 100 ? contract.sla.penalty : 0
    const qualified = history.length === tuning.serviceWindow && penalty === 0
    const bonus = qualified && !state.awardedContracts.includes(id) ? (contract.sla?.bonus ?? 0) : 0
    return { id, delivered, revenue, history, quality, penalty, qualified, bonus }
  })
  const revenue = services.reduce((total, service) => total + service.revenue, 0)
  const penalties = Math.round(
    services.reduce((total, service) => total + service.penalty, 0) *
      difficulties[state.difficulty].penalty *
      (1 - 0.1 * talentLevel(state, 'diplomatie')),
  )
  const electricity = machineElectricity + otherElectricity
  const profit = Math.round((revenue - electricity - penalties) * scale) / scale

  return {
    capacity,
    inferenceCapacity,
    cooling,
    heat,
    manual,
    demand,
    inferenceDemand,
    effective,
    bandwidth,
    limit,
    served,
    inferenceServed,
    electricity,
    profit,
    penalties,
    services,
    revenueMultiplier,
  }
}

export function signedShare(stats: ReturnType<typeof economy>, contract: { demand?: number; inference?: number }) {
  const thermal = stats.heat > stats.cooling ? stats.cooling / stats.heat : 1
  if (contract.inference) {
    const total = stats.inferenceDemand + contract.inference
    return total > 0 ? Math.min(stats.inferenceCapacity * thermal, total) / total : 1
  }
  const total = stats.demand + (contract.demand ?? 0)
  return total > 0 ? Math.min(Math.min(stats.effective, stats.bandwidth), total) / total : 1
}

export function certifiedServices(stats: ReturnType<typeof economy>) {
  return tuning.datacenterContracts.filter((id) =>
    stats.services.some((service) => service.id === id && service.qualified),
  ).length
}

export function aiConditions(state: GameState, stats = economy(state)) {
  return {
    clusters: (state.inventory[tuning.aiEquipment] ?? 0) >= tuning.aiQuantity,
    contracts: tuning.aiContracts.every((id) => state.contracts.includes(id)),
    served: stats.inferenceDemand > 0 && stats.inferenceServed === stats.inferenceDemand,
    profitable: stats.profit > 0,
  }
}

export function victoryConditions(state: GameState, stats = economy(state)) {
  return {
    contract: state.contracts.includes(tuning.victoryContract),
    served: stats.demand > 0 && stats.served === stats.demand,
    profitable: stats.profit > 0,
  }
}

export function roomConditions(state: GameState, stats = economy(state)) {
  return {
    rack: Boolean(state.inventory[tuning.roomEquipment]),
    contracts: tuning.roomContracts.every((id) => state.contracts.includes(id)),
    served: stats.demand > 0 && stats.served === stats.demand,
    profitable: stats.profit > 0,
  }
}

function checkRoom(state: GameState) {
  return !state.roomReady && Object.values(roomConditions(state)).every(Boolean) ? { ...state, roomReady: true } : state
}

function add(base: number, delta: number) {
  return Math.min(Number.MAX_SAFE_INTEGER, Math.max(0, base + Math.round(delta * scale)))
}

export function clickRequest(state: GameState): GameState {
  const next = {
    ...state,
    balance: add(state.balance, economy(state).manual),
    stats: { ...state.stats, clicks: state.stats.clicks + 1 },
  }
  return grantAchievements(next)
}

export function buy(state: GameState, id: string): GameState {
  const offer = getOffer(state, id)
  if (!offer || offer.sold || offer.requirement || !offer.affordable) return state

  const balance = state.balance - offer.price * scale
  const next = checkRoom(
    Object.hasOwn(equipment, id)
      ? { ...state, balance, inventory: { ...state.inventory, [id]: offer.owned + 1 } }
      : { ...state, balance, upgrades: [...state.upgrades, id] },
  )
  return grantAchievements(next)
}

function bulkTotal(state: GameState, id: string, count: number): number {
  const machine = Object.hasOwn(equipment, id) ? equipment[id] : undefined
  if (!machine) return 0
  const owned = state.inventory[id] ?? 0
  const difficulty = difficulties[state.difficulty]
  let total = 0
  for (let i = 0; i < count; i++) {
    total += Math.ceil(machine.price * machine.growth ** (owned + i) * difficulty.price)
  }
  return total
}

export function bulkPrice(state: GameState, id: string, count: number): number {
  return bulkTotal(state, id, count)
}

export function bulkMax(state: GameState, id: string): number {
  const machine = Object.hasOwn(equipment, id) ? equipment[id] : undefined
  if (!machine) return 0
  const owned = state.inventory[id] ?? 0
  const difficulty = difficulties[state.difficulty]
  let total = 0
  let count = 0
  while (count < 500) {
    const price = Math.ceil(machine.price * machine.growth ** (owned + count) * difficulty.price)
    if (total + price > state.balance / scale) break
    total += price
    count++
  }
  return count
}

export function buyMany(state: GameState, id: string, count: number): { state: GameState; bought: number } {
  let next = state
  let bought = 0
  for (let i = 0; i < count; i++) {
    const offer = getOffer(next, id)
    if (!offer || offer.sold || offer.requirement || !offer.affordable) break
    next = buy(next, id)
    bought++
  }
  return { state: next, bought }
}

export function activate(state: GameState, id: string): GameState {
  const contract = Object.hasOwn(contracts, id) ? contracts[id] : undefined
  if (!contract || state.contracts.includes(id) || missingRequirement(state, contract.requirements)) return state

  return grantAchievements(checkRoom({ ...state, contracts: [...state.contracts, id] }))
}

export function catchUp(state: GameState, seconds: number): { state: GameState; earned: number; seconds: number } {
  const capped = Math.min(Math.floor(seconds), tuning.offlineCap + 1800 * talentLevel(state, 'reprise'))
  if (capped <= 0) return { state, earned: 0, seconds: 0 }

  let next = state
  let served = 0
  let profit = 0
  for (let i = 0; i < capped; i++) {
    const stats = economy(next)
    served += stats.served
    profit += Math.max(0, stats.profit)
    next = { ...next, balance: add(next.balance, stats.profit * tuning.offlineEfficiency) }
  }
  const earned = Math.round(profit * tuning.offlineEfficiency)
  next = {
    ...next,
    traffic: add(next.traffic, served),
    stats: { ...next.stats, earned: next.stats.earned + Math.round(profit * tuning.offlineEfficiency * scale) },
  }
  return { state: grantAchievements(next), earned, seconds: capped }
}

export function prestigeParts(state: GameState) {
  // stats.earned est tenu en millièmes de crédit comme le solde.
  return Math.floor(Math.cbrt(state.stats.earned / 20_000_000))
}

export function prestigeGain(state: GameState) {
  return Math.max(0, prestigeParts(state) - state.parts)
}

export function doPrestige(state: GameState): GameState {
  if (!state.datacenterReady || prestigeGain(state) === 0) return state

  const next: GameState = {
    ...newGame(),
    parts: prestigeParts(state),
    prestiges: state.prestiges + 1,
    stats: state.stats,
    achievements: state.achievements,
    sparks: state.sparks + prestigeGain(state),
    talents: state.talents,
  }
  return grantAchievements(next)
}

export function resolveIncident(state: GameState): GameState {
  const incident = state.incident
  if (!incident) return state
  const choice = incidents[incident.id]?.choice
  if (!choice || state.balance < choice.cost * scale) return state
  return {
    ...state,
    balance: state.balance - choice.cost * scale,
    incident: null,
    incidentCooldown: tuning.incidentCooldown,
  }
}

export function toggleService(state: GameState, id: string): GameState {
  if (!state.contracts.includes(id) || !contracts[id]?.sla) return state
  if (state.pausedContracts.includes(id)) {
    return { ...state, pausedContracts: state.pausedContracts.filter((paused) => paused !== id) }
  }

  const { [id]: _previousWindow, ...serviceHistory } = state.serviceHistory
  return { ...state, pausedContracts: [...state.pausedContracts, id], serviceHistory }
}

function advanceIncident(state: GameState, rng: () => number, demand: number, inferenceDemand: number) {
  if (state.incident) {
    return state.incident.left > 1
      ? {
          incident: { ...state.incident, left: state.incident.left - 1 },
          incidentCooldown: state.incidentCooldown,
          incidents: state.stats.incidents,
        }
      : { incident: null, incidentCooldown: tuning.incidentCooldown, incidents: state.stats.incidents }
  }
  if (state.incidentCooldown > 0) {
    return { incident: null, incidentCooldown: state.incidentCooldown - 1, incidents: state.stats.incidents }
  }
  const chance =
    tuning.incidentChance *
    difficulties[state.difficulty].incident *
    (1 - 0.2 * talentLevel(state, 'prudence')) *
    (state.event ? (events.find((entry) => entry.id === state.event)?.incidentMultiplier ?? 1) : 1)
  if (state.contracts.length < 2 || demand + inferenceDemand === 0 || rng() >= chance) {
    return { incident: null, incidentCooldown: 0, incidents: state.stats.incidents }
  }
  const pool = Object.entries(incidents)
  let roll = rng() * pool.reduce((total, [, incident]) => total + incident.weight, 0)
  for (const [id, incident] of pool) {
    roll -= incident.weight
    if (roll < 0)
      return { incident: { id, left: incident.duration }, incidentCooldown: 0, incidents: state.stats.incidents + 1 }
  }
  return { incident: null, incidentCooldown: 0, incidents: state.stats.incidents }
}

export function tick(state: GameState, rng: () => number = Math.random): GameState {
  const stats = economy(state, true)
  const flow = advanceIncident(state, rng, stats.demand, stats.inferenceDemand)
  const serviceHistory = Object.fromEntries(
    stats.services.filter(({ history }) => history.length > 0).map(({ id, history }) => [id, history]),
  )
  const certify =
    !state.datacenterReady &&
    state.roomReady &&
    stats.served === stats.demand &&
    stats.profit > 0 &&
    certifiedServices(stats) === tuning.datacenterContracts.length
  const aiNow = state.datacenterReady && !state.aiReady && Object.values(aiConditions(state, stats)).every(Boolean)
  const victoryNow =
    (state.aiReady || aiNow) && !state.victory && Object.values(victoryConditions(state, stats)).every(Boolean)
  let daily = state.daily
  let dailyBonus = 0
  if (daily && !daily.done) {
    const service = stats.services.find(({ id }) => id === 'daily')
    if (service) {
      const servedTotal = daily.served + service.delivered
      daily = { ...daily, served: servedTotal }
      if (servedTotal >= dailyFor(daily.date).demand) {
        daily = { ...daily, done: true }
        dailyBonus = dailyFor(daily.date).bonus
      }
    }
  }
  const rewards = stats.services.filter(({ bonus }) => bonus > 0)
  const bonus = rewards.reduce(
    (total, service) => total + service.bonus,
    dailyBonus +
      (certify ? tuning.datacenterReward : 0) +
      (aiNow ? tuning.aiReward : 0) +
      (victoryNow ? tuning.victoryReward : 0),
  )
  const balance = add(state.balance, stats.profit + bonus)
  const traffic = add(state.traffic, stats.served)
  const next: GameState = {
    ...state,
    balance,
    traffic,
    serviceHistory,
    datacenterReady: state.datacenterReady || certify,
    aiReady: state.aiReady || aiNow,
    victory: state.victory || victoryNow,
    awardedContracts:
      rewards.length > 0 ? [...state.awardedContracts, ...rewards.map(({ id }) => id)] : state.awardedContracts,
    incident: flow.incident,
    incidentCooldown: flow.incidentCooldown,
    daily,
    stats: {
      ...state.stats,
      seconds: state.stats.seconds + 1,
      incidents: flow.incidents,
      dailies: state.stats.dailies + (daily?.done && !state.daily?.done ? 1 : 0),
      earned: state.stats.earned + Math.round(Math.max(0, stats.profit) * scale) + bonus,
    },
  }
  return grantAchievements(next, stats)
}
