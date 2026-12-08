import { contracts, equipment, tuning, upgrades } from './content/catalog.ts'
import { newGame, serviceScale } from './game/game.ts'
import type { GameState } from './game/game.ts'

const schemaVersion = 2
export const saveKey = 'racktopia.save'

type SaveStorage = Pick<Storage, 'getItem' | 'setItem'>

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isCounter(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

function isKnownList(value: unknown, catalog: object): value is string[] {
  return Array.isArray(value)
    && value.every((id) => typeof id === 'string' && Object.hasOwn(catalog, id))
    && new Set(value).size === value.length
}

function parseState(data: Record<string, unknown>): GameState | undefined {
  const { balance, traffic, inventory, upgrades: bought, contracts: active, roomReady } = data
  if (!isCounter(balance) || !isCounter(traffic) || !isRecord(inventory)
    || !isKnownList(bought, upgrades) || !isKnownList(active, contracts) || typeof roomReady !== 'boolean') {
    return undefined
  }

  const counts: Record<string, number> = {}
  for (const [id, quantity] of Object.entries(inventory)) {
    if (!Object.hasOwn(equipment, id) || !isCounter(quantity)) return undefined
    counts[id] = quantity
  }
  const legacy = { balance, traffic, inventory: counts, upgrades: bought, contracts: active, roomReady }
  if (data.schemaVersion === 1) return { ...newGame(), ...legacy }

  const { datacenterReady, pausedContracts, awardedContracts, serviceHistory } = data
  if (typeof datacenterReady !== 'boolean' || !isKnownList(pausedContracts, contracts) || !isRecord(serviceHistory)
    || !isKnownList(awardedContracts, contracts)
    || ![...pausedContracts, ...awardedContracts].every((id) => active.includes(id) && contracts[id]?.sla)) return undefined

  const windows: Record<string, number[]> = {}
  for (const [id, samples] of Object.entries(serviceHistory)) {
    if (!active.includes(id) || !contracts[id]?.sla || pausedContracts.includes(id)
      || !Array.isArray(samples) || samples.length === 0 || samples.length > tuning.serviceWindow
      || !samples.every((sample) => isCounter(sample) && sample <= serviceScale)) return undefined
    windows[id] = samples
  }
  return { ...newGame(), ...legacy, datacenterReady, pausedContracts, awardedContracts, serviceHistory: windows }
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
      if (data.schemaVersion === 1 || data.schemaVersion === schemaVersion) {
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
