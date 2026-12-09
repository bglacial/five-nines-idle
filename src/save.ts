import { achievements } from './content/achievements.ts'
import { events } from './content/events.ts'
import { contracts, difficulties, equipment, incidents, talents, tuning, upgrades } from './content/catalog.ts'
import type { Difficulty, TalentId } from './content/catalog.ts'
import { newGame, serviceScale } from './game/game.ts'
import type { GameState } from './game/game.ts'

const schemaVersion = 3
export const saveKey = 'racktopia.save'
export const backupKey = 'racktopia.backup'
export const brokenKey = 'racktopia.broken'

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
    event,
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
    (daily !== undefined && daily !== null && !validDaily(daily)) ||
    (event !== undefined &&
      event !== null &&
      (typeof event !== 'string' || !events.some((entry) => entry.id === event)))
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
    // Les compteurs ajoutés après coup (dailies…) restent optionnels : une vieille
    // sauvegarde migrée complète sa progression au lieu d'être jetée.
    if (
      !isRecord(stats) ||
      (stats.clicks !== undefined && !isCounter(stats.clicks)) ||
      (stats.earned !== undefined && !isCounter(stats.earned)) ||
      (stats.seconds !== undefined && !isCounter(stats.seconds)) ||
      (stats.incidents !== undefined && !isCounter(stats.incidents)) ||
      (stats.dailies !== undefined && !isCounter(stats.dailies))
    )
      return undefined
    counter = {
      clicks: stats.clicks ?? 0,
      earned: stats.earned ?? 0,
      seconds: stats.seconds ?? 0,
      incidents: stats.incidents ?? 0,
      dailies: stats.dailies ?? 0,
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
    event: typeof event === 'string' ? event : null,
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

export function loadGame(storage: SaveStorage): {
  state: GameState
  issue?: string
  blocking?: boolean
} {
  let saved: string | null
  try {
    saved = storage.getItem(saveKey)
  } catch {
    return { state: newGame(), issue: 'Stockage local inaccessible', blocking: true }
  }
  if (saved === null) return { state: newGame() }

  let data: unknown
  try {
    data = JSON.parse(saved)
  } catch {
    data = undefined
  }
  if (isRecord(data) && typeof data.schemaVersion === 'number' && data.schemaVersion > schemaVersion) {
    // Une sauvegarde plus récente n'appartient pas à cette version : on n'y touche pas.
    return { state: newGame(), issue: 'Version de sauvegarde plus récente : session temporaire.', blocking: true }
  }
  const state = validateData(data)
  if (state) return { state }

  try {
    const backup = storage.getItem(backupKey)
    const fallback = backup !== null ? readSave(backup) : undefined
    if (fallback) {
      return { state: fallback, issue: 'Sauvegarde principale illisible : copie de secours chargée.' }
    }
  } catch {
    // The backup simply cannot be read.
  }
  // Illisible : on archive l'original sous racktopia.broken pour pouvoir rejouer sans
  // écraser sa mémoire ; la clé principale sera réécrite par le premier persist().
  try {
    storage.setItem(brokenKey, saved)
  } catch {
    // Sans archivage, la session temporaire reste la seule option.
  }
  return { state: newGame(), issue: 'Sauvegarde illisible : original archivé sous racktopia.broken.' }
}

function readSave(raw: string): GameState | undefined {
  try {
    return validateData(JSON.parse(raw))
  } catch {
    return undefined
  }
}

function validateData(data: unknown): GameState | undefined {
  if (!isRecord(data)) return undefined
  const { checksum, ...rest } = data
  if (checksum !== undefined && (typeof checksum !== 'string' || checksum !== fnv1a(JSON.stringify(rest)))) {
    return undefined
  }
  if (data.schemaVersion === 1 || data.schemaVersion === 2 || data.schemaVersion === schemaVersion) {
    return parseState(data)
  }
  return undefined
}

function fnv1a(text: string): string {
  let hash = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193) >>> 0
  }
  return hash.toString(16).padStart(8, '0')
}

function encodeBase64(text: string): string {
  const bytes = new TextEncoder().encode(text)
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
}

function decodeBase64(text: string): string {
  const binary = atob(text)
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}

function serialize(state: GameState): string {
  const payload = JSON.stringify({ schemaVersion, ...state })
  return JSON.stringify({ ...JSON.parse(payload), checksum: fnv1a(payload) })
}

export function exportSave(state: GameState): string {
  return encodeBase64(serialize(state))
}

export function importSave(raw: string): { state: GameState } | { issue: string } {
  try {
    const data: unknown = JSON.parse(decodeBase64(raw.trim()))
    const state = validateData(data)
    if (state) return { state }
  } catch {
    // Any decoding failure lands here.
  }
  return { issue: 'Code de sauvegarde invalide' }
}

export function saveGame(storage: SaveStorage, state: GameState) {
  try {
    const previous = storage.getItem(saveKey)
    storage.setItem(saveKey, serialize(state))
    if (previous !== null) storage.setItem(backupKey, previous)
    return true
  } catch {
    return false
  }
}

export const localeKey = 'racktopia.locale'

export function loadLocale(storage: SaveStorage): 'fr' | 'en' {
  try {
    const raw = storage.getItem(localeKey)
    return raw === 'en' ? 'en' : 'fr'
  } catch {
    return 'fr'
  }
}

export function saveLocale(storage: SaveStorage, locale: 'fr' | 'en') {
  try {
    storage.setItem(localeKey, locale)
  } catch {
    // The preference simply is not kept.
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
