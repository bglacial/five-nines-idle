export type Daily = {
  id: string
  name: string
  demand: number
  rate: number
  bonus: number
}

// Pool du rendez-vous quotidien : six clients, tirés de façon déterministe par date.
export const dailies: readonly Daily[] = [
  { id: 'livraison', name: 'Livraison express', demand: 6, rate: 2, bonus: 400 },
  { id: 'sondage', name: 'Sondage national', demand: 10, rate: 1.5, bonus: 600 },
  { id: 'meteo', name: 'Radar météo', demand: 14, rate: 1.2, bonus: 800 },
  { id: 'jeux', name: 'Tournoi de jeux', demand: 20, rate: 1.1, bonus: 1_000 },
  { id: 'sante', name: 'Télémétrie santé', demand: 26, rate: 1, bonus: 1_200 },
  { id: 'culture', name: 'Streaming culture', demand: 34, rate: 0.9, bonus: 1_500 },
]

export function dailyFor(date: string): Daily {
  let hash = 0
  for (const character of date) hash = (hash * 31 + character.charCodeAt(0)) % 1_000_003
  return dailies[hash % dailies.length]!
}
