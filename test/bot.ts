import { activate, buy, clickRequest, economy, getOffer, newGame, scale, tick, toggleService } from '../src/game/game.ts'
import type { GameState } from '../src/game/game.ts'
import { difficulties, talents } from '../src/content/catalog.ts'
import type { Difficulty, TalentId } from '../src/content/catalog.ts'

export type BotOptions = {
  parts?: number
  difficulty?: Difficulty
  talents?: Partial<Record<TalentId, number>>
}

export type BotResult = {
  roomAt: number
  datacenterAt: number
  aiAt: number
  victoryAt: number
  state: GameState
}

// Bot scripté qui mène une carrière de zéro à la victoire : sert de test de non-régression
// d'équilibrage et de base au harnais d'équilibrage (scripts/balance.mjs).
export function playToVictory(options: BotOptions = {}): BotResult {
  const { parts = 0, difficulty = 'standard', talents: talentsState = {} } = options
  let state: GameState = activate({ ...newGame(), parts, difficulty, talents: talentsState }, 'blog')
  let seconds = 0
  const step = () => {
    if (++seconds > 10_800) throw new Error('La victoire dépasse les 3 h simulées')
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
  until((current) => current.traffic >= 11_000 * scale)
  buyTo('rack', 1)
  buyTo('fan', 2)
  until((current) => current.roomReady)
  const roomAt = seconds

  state = activate(state, 'video')
  buyTo('eco-server', 1)
  buyTo('industrial-cooling', 1)
  until((current) => economy(current).served === 50)
  buyTo('uplink', 1)
  buyTo('eco-server', 3)
  buyTo('rack', 2)
  buyTo('industrial-cooling', 2)
  buyTo('fan', 4)
  state = activate(state, 'backup')
  until((current) => economy(current).served === 80)
  state = toggleService(activate(state, 'live'), 'live')
  buyTo('fiber', 1)
  buyTo('dense-server', 1)
  buyTo('liquid-cooling', 1)
  state = toggleService(state, 'live')
  until((current) => economy(current).served === 125)
  buyTo('eco-server', 4)
  buyTo('rack', 3)
  state = activate(state, 'payments')
  until((current) => economy(current).served === 180)
  until((current) => current.datacenterReady)
  const datacenterAt = seconds

  buyTo('cryo-cooling', 2)
  buyTo('gpu-cluster', 3)
  state = activate(activate(state, 'chatbot'), 'generative')
  until((current) => current.aiReady)
  const aiAt = seconds

  buyTo('orbital-module', 2)
  buyTo('laser-link', 1)
  state = activate(state, 'deepspace')
  until((current) => economy(current).served === 480)
  until((current) => current.victory)
  return { roomAt, datacenterAt, aiAt, victoryAt: seconds, state }
}

export const difficultyNames = Object.keys(difficulties) as Difficulty[]
export const talentIds = Object.keys(talents) as TalentId[]