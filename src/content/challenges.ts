import { newGame, scale } from '../game/game.ts'
import type { GameState } from '../game/game.ts'
import type { Stats } from './achievements.ts'
import { tuning } from './catalog.ts'

export type Challenge = {
  id: string
  name: string
  briefing: string
  timeLimit: number
  start: () => GameState
  succeeded: (state: GameState, stats: Stats) => boolean
}

const at = (patch: Partial<GameState>): GameState => ({ ...newGame(), ...patch })

export const challenges: readonly Challenge[] = [
  {
    id: 'premier-pas',
    name: 'Premier pas',
    briefing: 'Centre le garage sur la manivelle : encaisse 100 CR rien qu’au clic.',
    timeLimit: 180,
    start: () => at({}),
    succeeded: (state) => state.balance >= 100 * scale,
  },
  {
    id: 'la-grappe',
    name: 'La grappe',
    briefing: '300 CR et deux contrats en poche : stabilise douze requêtes servies par seconde.',
    timeLimit: 480,
    start: () => at({ balance: 300 * scale, contracts: ['blog', 'shop'] }),
    succeeded: (_state, stats) => stats.served >= 12,
  },
  {
    id: 'surchauffe',
    name: 'Surchauffe',
    briefing: 'Une installation qui cuit : refroidis jusqu’à servir toute ta capacité, 36 req/s.',
    timeLimit: 360,
    start: () =>
      at({
        balance: 2_000 * scale,
        roomReady: true,
        inventory: { pc: 6, rack: 2 },
        contracts: ['blog', 'shop', 'video'],
      }),
    succeeded: (_state, stats) => stats.served >= 36,
  },
  {
    id: 'grand-soir',
    name: 'Le grand soir',
    briefing: 'La salle tourne déjà : encaisse 10 000 CR de plus avant la cloche.',
    timeLimit: 720,
    start: () =>
      at({
        balance: 2_000 * scale,
        roomReady: true,
        inventory: { pc: 7, rack: 1, fan: 2 },
        contracts: ['blog', 'shop', 'video'],
      }),
    succeeded: (state) => state.balance >= 12_000 * scale,
  },
  {
    id: 'marathon-sla',
    name: 'Marathon SLA',
    briefing: 'Cent quatre-vingts requêtes par seconde et trois engagements pro : tiens la fenêtre pleine.',
    timeLimit: 300,
    start: () =>
      at({
        balance: 500_000 * scale,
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
      }),
    succeeded: (state) => tuning.datacenterContracts.every((id) => state.awardedContracts.includes(id)),
  },
]
