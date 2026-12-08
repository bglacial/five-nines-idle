import { achievements } from './content/achievements.ts'
import { contracts, difficulties, equipment, incidents, talents, tuning, upgrades } from './content/catalog.ts'
import type { Difficulty, TalentId } from './content/catalog.ts'
import { newGame, serviceScale } from './game/game.ts'
import type { GameState } from './game/game.ts'

const schemaVersion = 3
export const saveKey = 'racktopia.save'

const achievementIds = Object.fromEntries(achievements.map(({ id }) => [id, true]))

type SaveStorage = Pick<Storage, 'getItem' | 'setItem'>

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isCounter(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

function isKnownList(value: unknown, catalog: object): value is string[] {
  return (
    Array.isArray(value) &&
    value.every((id) => typeof id === 'string' && Object.hasOwn(catalog, id)) &&
    new Set(value).size === value.length
  )
}

function parseState(data: Record<string, unknown>): GameState | undefined {
  const { balance, traffic, inventory, upgrades: bought, contracts: active, roomReady } = data
  if (
    !isCounter(balance) ||
    !isCounter(traffic) ||
    !isRecord(inventory) ||
    !isKnownList(bought, upgrades) ||
    !isKnownList(active, contracts) ||
    typeof roomReady !== 'boolean'
  ) {
    return undefined
  }

  const counts: Record<string, number> = {}
  for (const [id, quantity] of Object.entries(inventory)) {
    if (!Object.hasOwn(equipment, id) || !isCounter(quantity)) return undefined
    counts[id] = quantity
  }
  const legacy = { balance, traffic, inventory: counts, upgrades: bought, contracts: active, roomReady }
  if (data.schemaVersion === 1) return withHorizons({ ...newGame(), ...legacy }, data)

  const { datacenterReady, pausedContracts, awardedContracts, serviceHistory } = data
  if (
    typeof datacenterReady !== 'boolean' ||
    !isKnownList(pausedContracts, contracts) ||
    !isRecord(serviceHistory) ||
    !isKnownList(awardedContracts, contracts) ||
    ![...pausedContracts, ...awardedContracts].every((id) => active.includes(id) && contracts[id]?.sla)
  )
    return undefined

  const windows: Record<string, number[]> = {}
  for (const [id, samples] of Object.entries(serviceHistory)) {
    if (
      !active.includes(id) ||
      !contracts[id]?.sla ||
      pausedContracts.includes(id) ||
      !Array.isArray(samples) ||
      samples.length === 0 ||
      samples.length > tuning.serviceWindow ||
      !samples.every((sample) => isCounter(sample) && sample <= serviceScale)
    )
      return undefined
    windows[id] = samples
  }
  return withHorizons(
    { ...newGame(), ...legacy, datacenterReady, pausedContracts, awardedContracts, serviceHistory: windows },
    data,
  )
}

function withHorizons(base: GameState, data: Record<string, unknown>): GameState | undefined {
  const {
    aiReady,
    victory,
    parts,
    prestiges,
    incident,
    incidentCooldown,
    stats,
    achievements: earned,
    lastSeen,
    difficulty,
    sparks,
    talents: talentLevels,
    daily,
  } = data
  if (
    (aiReady !== undefined && typeof aiReady !== 'boolean') ||
    (lastSeen !== undefined && lastSeen !== null && !isCounter(lastSeen)) ||
    (victory !== undefined && typeof victory !== 'boolean') ||
    (parts !== undefined && !isCounter(parts)) ||
    (prestiges !== undefined && !isCounter(prestiges)) ||
    (incidentCooldown !== undefined && !isCounter(incidentCooldown)) ||
    (earned !== undefined && !isKnownList(earned, achievementIds)) ||
    (difficulty !== undefined && (typeof difficulty !== 'string' || !Object.hasOwn(difficulties, difficulty))) ||
    (sparks !== undefined && !isCounter(sparks)) ||
    (talentLevels !== undefined && !validTalents(talentLevels)) ||
    (daily !== undefined && daily !== null && !validDaily(daily))
  )
    return undefined
  if (incident !== undefined && incident !== null) {
    if (
      !isRecord(incident) ||
      typeof incident.id !== 'string' ||
      !Object.hasOwn(incidents, incident.id) ||
      !isCounter(incident.left) ||
      incident.left === 0
    )
      return undefined
  }
  let counter: GameState['stats'] | undefined
  if (stats !== undefined) {
    if (
      !isRecord(stats) ||
      !isCounter(stats.clicks) ||
      !isCounter(stats.earned) ||
      !isCounter(stats.seconds) ||
      !isCounter(stats.incidents) ||
      !isCounter(stats.dailies)
    )
      return undefined
    counter = {
      clicks: stats.clicks,
      earned: stats.earned,
      seconds: stats.seconds,
      incidents: stats.incidents,
      dailies: stats.dailies,
    }
  }
  return {
    ...base,
    aiReady: aiReady ?? base.aiReady,
    victory: victory ?? base.victory,
    parts: parts ?? base.parts,
    prestiges: prestiges ?? base.prestiges,
    incident:
      incident === null || incident === undefined
        ? null
        : { id: (incident as { id: string }).id, left: (incident as { left: number }).left },
    incidentCooldown: incidentCooldown ?? base.incidentCooldown,
    stats: counter ?? base.stats,
    achievements: earned ?? base.achievements,
    lastSeen: lastSeen ?? base.lastSeen,
    difficulty: (difficulty as Difficulty | undefined) ?? base.difficulty,
    sparks: sparks ?? base.sparks,
    talents: validTalents(talentLevels) ? talentLevels : base.talents,
    daily: validDaily(daily) ? daily : base.daily,
  }
}

function validDaily(value: unknown): value is { date: string; served: number; done: boolean } {
  if (!isRecord(value)) return false
  return (
    typeof value.date === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(value.date) &&
    isCounter(value.served) &&
    typeof value.done === 'boolean'
  )
}

function validTalents(value: unknown): value is Record<string, number> {
  if (!isRecord(value)) return false
  return Object.entries(value).every(
    ([id, level]) => Object.hasOwn(talents, id) && isCounter(level) && level <= talents[id as TalentId].costs.length,
  )
}

export function loadGame(storage: SaveStorage): { state: GameState; issue?: string } {
  let saved: string | null
  try {
    saved = storage.getItem(saveKey)
  } catch {
    return { state: newGame(), issue: 'Stockage local inaccessible' }
  }
  if (saved === null) return { state: newGame() }

  try {
    const data: unknown = JSON.parse(saved)
    if (isRecord(data)) {
      if (data.schemaVersion === 1 || data.schemaVersion === 2 || data.schemaVersion === schemaVersion) {
        const state = parseState(data)
        if (state) return { state }
      } else if (isCounter(data.schemaVersion)) {
        return { state: newGame(), issue: 'Version de sauvegarde incompatible' }
      }
    }
  } catch {
    // The original is kept until the player confirms a reset.
  }
  return { state: newGame(), issue: 'Sauvegarde illisible' }
}

export function saveGame(storage: SaveStorage, state: GameState) {
  try {
    storage.setItem(saveKey, JSON.stringify({ schemaVersion, ...state }))
    return true
  } catch {
    return false
  }
}

export const settingsKey = 'racktopia.settings'
export const recordsKey = 'racktopia.records'

export function loadMuted(storage: SaveStorage): boolean {
  try {
    const raw = storage.getItem(settingsKey)
    return raw !== null && (JSON.parse(raw) as { muted?: boolean }).muted === true
  } catch {
    return false
  }
}

export function saveMuted(storage: SaveStorage, muted: boolean) {
  try {
    storage.setItem(settingsKey, JSON.stringify({ muted }))
  } catch {
    // The preference simply is not kept.
  }
}

export function loadRecords(storage: SaveStorage): Record<string, number> {
  try {
    const raw = storage.getItem(recordsKey)
    if (raw === null) return {}
    const data: unknown = JSON.parse(raw)
    if (!isRecord(data)) return {}
    const records: Record<string, number> = {}
    for (const [key, value] of Object.entries(data)) {
      if (typeof value === 'number' && value >= 0) records[key] = value
    }
    return records
  } catch {
    return {}
  }
}

export function saveRecords(storage: SaveStorage, records: Record<string, number>) {
  try {
    storage.setItem(recordsKey, JSON.stringify(records))
  } catch {
    // Records are a bonus, never a blocker.
  }
}
