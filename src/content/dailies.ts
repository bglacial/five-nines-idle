import { pickEn } from './i18n.ts'
export type Daily = {
  id: string
  name: string
  demand: number
  rate: number
  bonus: number
}

// Pool du rendez-vous quotidien : six clients, tirés de façon déterministe par date.
export const dailies: readonly Daily[] = [
  {
    id: 'livraison',
    get name() {
      return pickEn('Livraison express', 'Express delivery')
    },
    demand: 6,
    rate: 2,
    bonus: 400,
  },
  {
    id: 'sondage',
    get name() {
      return pickEn('Sondage national', 'National poll')
    },
    demand: 10,
    rate: 1.5,
    bonus: 600,
  },
  {
    id: 'meteo',
    get name() {
      return pickEn('Radar météo', 'Weather radar')
    },
    demand: 14,
    rate: 1.2,
    bonus: 800,
  },
  {
    id: 'jeux',
    get name() {
      return pickEn('Tournoi de jeux', 'Gaming tournament')
    },
    demand: 20,
    rate: 1.1,
    bonus: 1_000,
  },
  {
    id: 'sante',
    get name() {
      return pickEn('Télémétrie santé', 'Health telemetry')
    },
    demand: 26,
    rate: 1,
    bonus: 1_200,
  },
  {
    id: 'culture',
    get name() {
      return pickEn('Streaming culture', 'Culture streaming')
    },
    demand: 34,
    rate: 0.9,
    bonus: 1_500,
  },
]

export function dailyFor(date: string): Daily {
  let hash = 0
  for (const character of date) hash = (hash * 31 + character.charCodeAt(0)) % 1_000_003
  return dailies[hash % dailies.length]!
}
