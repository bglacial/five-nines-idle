import { pickEn } from './i18n.ts'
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
    get name() {
      return pickEn('Premier pas', 'First step')
    },
    get briefing() {
      return pickEn(
        'Centre le garage sur la manivelle : encaisse 100 CR rien qu’au clic.',
        'Center the garage on the hand crank: cash 100 CR with clicks alone.',
      )
    },
    timeLimit: 180,
    start: () => at({}),
    succeeded: (state) => state.balance >= 100 * scale,
  },
  {
    id: 'la-grappe',
    get name() {
      return pickEn('La grappe', 'The cluster')
    },
    get briefing() {
      return pickEn(
        '300 CR et deux contrats en poche : stabilise douze requêtes servies par seconde.',
        '300 CR and two contracts in pocket: stabilize twelve served requests per second.',
      )
    },
    timeLimit: 480,
    start: () => at({ balance: 300 * scale, contracts: ['blog', 'shop'] }),
    succeeded: (_state, stats) => stats.served >= 12,
  },
  {
    id: 'surchauffe',
    get name() {
      return pickEn('Surchauffe', 'Overheating')
    },
    get briefing() {
      return pickEn(
        'Une installation qui cuit : refroidis jusqu’à servir toute ta capacité, 36 req/s.',
        'A setup that is cooking: cool down until you serve your whole capacity, 36 req/s.',
      )
    },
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
    get name() {
      return pickEn('Le grand soir', 'The big night')
    },
    get briefing() {
      return pickEn(
        'La salle tourne déjà : encaisse 10 000 CR de plus avant la cloche.',
        'The room already runs: cash 10,000 more CR before the bell.',
      )
    },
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
    get name() {
      return pickEn('Marathon SLA', 'SLA marathon')
    },
    get briefing() {
      return pickEn(
        'Cent quatre-vingts requêtes par seconde et trois engagements pro : tiens la fenêtre pleine.',
        'One hundred eighty requests per second and three pro commitments: hold the full window.',
      )
    },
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
