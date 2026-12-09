import { pickEn } from './i18n.ts'

export type WeeklyEvent = {
  id: string
  get name(): string
  get description(): string
  weight: number
  demandMultiplier: number
  rateMultiplier: number
  incidentMultiplier: number
}

// Événements seedés : un par semaine ISO, tiré de façon déterministe (hachage de la clé).
export const events: readonly WeeklyEvent[] = [
  {
    id: 'foire',
    get name() {
      return pickEn('Foire aux machines', 'Machine fair')
    },
    get description() {
      return pickEn(
        'Tous les clients sont de sortie : +25 % de demande, +10 % de tarifs.',
        'Every client is out: +25% demand, +10% rates.',
      )
    },
    weight: 3,
    demandMultiplier: 1.25,
    rateMultiplier: 1.1,
    incidentMultiplier: 1,
  },
  {
    id: 'tempête',
    get name() {
      return pickEn('Tempête', 'Storm')
    },
    get description() {
      return pickEn(
        'La météo perturbe le réseau : incidents doublés, +10 % de demande.',
        'Weather disrupts the network: doubled incidents, +10% demand.',
      )
    },
    weight: 2,
    demandMultiplier: 1.1,
    rateMultiplier: 1,
    incidentMultiplier: 2,
  },
  {
    id: 'salon',
    get name() {
      return pickEn('Salon de l’inférence', 'Inference expo')
    },
    get description() {
      return pickEn(
        'Les démos attirent du monde : +20 % de demande, +15 % de tarifs.',
        'Demos draw crowds: +20% demand, +15% rates.',
      )
    },
    weight: 3,
    demandMultiplier: 1.2,
    rateMultiplier: 1.15,
    incidentMultiplier: 1,
  },
  {
    id: 'creux',
    get name() {
      return pickEn('Creux saisonnier', 'Seasonal lull')
    },
    get description() {
      return pickEn(
        'Moins de clients mais des contrats plus généreux : −10 % de demande, +20 % de tarifs.',
        'Fewer clients but kinder contracts: −10% demand, +20% rates.',
      )
    },
    weight: 2,
    demandMultiplier: 0.9,
    rateMultiplier: 1.2,
    incidentMultiplier: 0.5,
  },
]

export function eventForWeek(weekKey: string): WeeklyEvent {
  let hash = 0x811c9dc5
  for (const character of weekKey) {
    hash ^= character.charCodeAt(0)
    hash = Math.imul(hash, 0x01000193) >>> 0
  }
  let roll = hash % events.reduce((total, event) => total + event.weight, 0)
  for (const event of events) {
    roll -= event.weight
    if (roll < 0) return event
  }
  return events[0]!
}

// Clé de semaine ISO : '2026-W50'.
export function isoWeek(date: string): string {
  const target = new Date(`${date}T00:00:00Z`)
  const day = (target.getUTCDay() + 6) % 7
  target.setUTCDate(target.getUTCDate() - day + 3)
  const firstThursday = new Date(Date.UTC(target.getUTCFullYear(), 0, 4))
  const firstDay = (firstThursday.getUTCDay() + 6) % 7
  firstThursday.setUTCDate(firstThursday.getUTCDate() - firstDay + 3)
  const week = 1 + Math.round((target.getTime() - firstThursday.getTime()) / (7 * 24 * 3600 * 1000))
  return `${target.getUTCFullYear()}-W${String(week).padStart(2, '0')}`
}
