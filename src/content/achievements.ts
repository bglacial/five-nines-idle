import { contracts } from './catalog.ts'
import type { GameState } from '../game/game.ts'
import type { economy } from '../game/game.ts'

export type Stats = ReturnType<typeof economy>

export type Achievement = {
  id: string
  name: string
  hint: string
  /** Les succès secrets ne montrent ni nom ni état tant qu'ils sont verrouillés. */
  secret?: boolean
  check: (state: GameState, stats: Stats) => boolean
}

// Les montants d'état sont en millièmes de crédit (scale) et le trafic en millièmes de requêtes.
export const achievements: readonly Achievement[] = [
  {
    id: 'first-click',
    name: 'Premier pas',
    hint: 'Traite ta première requête à la main.',
    check: (state) => state.stats.clicks >= 1,
  },
  {
    id: 'clicks-100',
    name: 'Doigt agile',
    hint: 'Traite 100 requêtes à la main.',
    check: (state) => state.stats.clicks >= 100,
  },
  {
    id: 'clicks-10k',
    name: 'Tendinite honorée',
    hint: 'Traite 10 000 requêtes à la main.',
    check: (state) => state.stats.clicks >= 10_000,
  },
  {
    id: 'first-pc',
    name: 'Premier PC',
    hint: 'Achète ton premier PC reconditionné.',
    check: (state) => (state.inventory.pc ?? 0) >= 1,
  },
  {
    id: 'pc-10',
    name: 'Petit atelier',
    hint: 'Installe 10 PC reconditionnés.',
    check: (state) => (state.inventory.pc ?? 0) >= 10,
  },
  {
    id: 'first-rack',
    name: 'Premier rack',
    hint: 'Installe ton premier rack de serveurs.',
    check: (state) => (state.inventory.rack ?? 0) >= 1,
  },
  {
    id: 'room',
    name: 'Salle serveur opérationnelle',
    hint: 'Certifie ta salle serveur.',
    check: (state) => state.roomReady,
  },
  {
    id: 'datacenter',
    name: 'Datacenter certifié',
    hint: 'Certifie ton datacenter.',
    check: (state) => state.datacenterReady,
  },
  { id: 'ai', name: 'Empire de l’IA', hint: 'Certifie l’ère de l’inférence.', check: (state) => state.aiReady },
  { id: 'victory', name: 'Cloud orbital', hint: 'Pose le premier nuage orbital.', check: (state) => state.victory },
  {
    id: 'balance-1k',
    name: 'Premier millier',
    hint: 'Atteins 1 000 CR de solde.',
    check: (state) => state.balance >= 1_000_000,
  },
  {
    id: 'balance-100k',
    name: 'Cent mille',
    hint: 'Atteins 100 000 CR de solde.',
    check: (state) => state.balance >= 100_000_000,
  },
  {
    id: 'balance-1m',
    name: 'Millionnaire',
    hint: 'Atteins 1 000 000 CR de solde.',
    check: (state) => state.balance >= 1_000_000_000,
  },
  {
    id: 'traffic-10k',
    name: 'Échauffement',
    hint: 'Sers 10 000 requêtes au total.',
    check: (state) => state.traffic >= 10_000_000,
  },
  {
    id: 'traffic-1m',
    name: 'Rythme soutenu',
    hint: 'Sers un million de requêtes au total.',
    check: (state) => state.traffic >= 1_000_000_000,
  },
  {
    id: 'traffic-100m',
    name: 'Flux colossal',
    hint: 'Sers 100 millions de requêtes au total.',
    check: (state) => state.traffic >= 100_000_000_000,
  },
  {
    id: 'all-contracts',
    name: 'Portefeuille complet',
    hint: 'Signe tous les contrats du catalogue.',
    check: (state) => state.contracts.length === Object.keys(contracts).length,
  },
  {
    id: 'first-bonus',
    name: 'Première prime',
    hint: 'Encaisse ta première prime de contrat.',
    check: (state) => state.awardedContracts.length >= 1,
  },
  {
    id: 'all-bonuses',
    name: 'Prime totale',
    hint: 'Encaisse toutes les primes de contrat.',
    check: (state) =>
      Object.entries(contracts)
        .filter(([, contract]) => contract.sla)
        .every(([id]) => state.awardedContracts.includes(id)),
  },
  {
    id: 'incident-survive',
    name: 'Incident de travers',
    hint: 'Subis ton premier incident.',
    check: (state) => state.stats.incidents >= 1,
  },
  {
    id: 'incidents-10',
    name: 'Tempête parfaite',
    hint: 'Subis dix incidents.',
    check: (state) => state.stats.incidents >= 10,
  },
  {
    id: 'prestige-1',
    name: 'Introduction en bourse',
    hint: 'Passe une carrière en bourse.',
    check: (state) => state.prestiges >= 1,
  },
  {
    id: 'prestige-3',
    name: 'Trois introductions',
    hint: 'Passe trois carrières en bourse.',
    check: (state) => state.prestiges >= 3,
  },
  {
    id: 'parts-10',
    name: 'Investisseur',
    hint: 'Détiens dix parts de la maison.',
    check: (state) => state.parts >= 10,
  },
  { id: 'challenge-1', name: 'Premier défi', hint: 'Termine un défi chronométré.', check: () => false },
  { id: 'challenge-all', name: 'Challenger', hint: 'Termine tous les défis chronométrés.', check: () => false },
  { id: 'offline', name: 'Retour de vacation', hint: 'Récupère de la production hors-ligne.', check: () => false },
  {
    id: 'saturated',
    name: 'Réserve saturée',
    hint: 'Sers 180 requêtes par seconde d’un seul souffle.',
    check: (_state, stats) => stats.served >= 180,
  },
  {
    id: 'quotidien',
    name: 'Rendez-vous tenu',
    hint: 'Servir intégralement le contrat quotidien du jour.',
    check: (state) => state.stats.dailies >= 1,
  },
  {
    id: 'pur-clic',
    name: 'La main du fondateur',
    hint: 'Certifier la salle serveur avec trois cents clics à la main.',
    secret: true,
    check: (state) => state.roomReady && state.stats.clicks >= 300,
  },
  {
    id: 'endurant',
    name: 'Vétéran des pannes',
    hint: 'Subir vingt-cinq incidents sans abandonner.',
    secret: true,
    check: (state) => state.stats.incidents >= 25,
  },
  {
    id: 'rapid',
    name: 'Éclair de génie',
    hint: 'Atteindre le cloud orbital en moins de deux heures de jeu visible.',
    secret: true,
    check: (state) => state.victory && state.stats.seconds <= 7_200,
  },
]
