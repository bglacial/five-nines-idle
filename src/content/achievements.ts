import { pickEn } from './i18n.ts'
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
    get name() {
      return pickEn('Premier pas', 'First step')
    },
    get hint() {
      return pickEn('Traite ta première requête à la main.', 'Process your first request by hand.')
    },
    check: (state) => state.stats.clicks >= 1,
  },
  {
    id: 'clicks-100',
    get name() {
      return pickEn('Doigt agile', 'Nimble finger')
    },
    get hint() {
      return pickEn('Traite 100 requêtes à la main.', 'Process 100 requests by hand.')
    },
    check: (state) => state.stats.clicks >= 100,
  },
  {
    id: 'clicks-10k',
    get name() {
      return pickEn('Tendinite honorée', 'Honored tendinitis')
    },
    get hint() {
      return pickEn('Traite 10 000 requêtes à la main.', 'Process 10,000 requests by hand.')
    },
    check: (state) => state.stats.clicks >= 10_000,
  },
  {
    id: 'first-pc',
    get name() {
      return pickEn('Premier PC', 'First PC')
    },
    get hint() {
      return pickEn('Achète ton premier PC reconditionné.', 'Buy your first refurbished PC.')
    },
    check: (state) => (state.inventory.pc ?? 0) >= 1,
  },
  {
    id: 'pc-10',
    get name() {
      return pickEn('Petit atelier', 'Small workshop')
    },
    get hint() {
      return pickEn('Installe 10 PC reconditionnés.', 'Install 10 refurbished PCs.')
    },
    check: (state) => (state.inventory.pc ?? 0) >= 10,
  },
  {
    id: 'first-rack',
    get name() {
      return pickEn('Premier rack', 'First rack')
    },
    get hint() {
      return pickEn('Installe ton premier rack de serveurs.', 'Install your first server rack.')
    },
    check: (state) => (state.inventory.rack ?? 0) >= 1,
  },
  {
    id: 'room',
    get name() {
      return pickEn('Salle serveur opérationnelle', 'Server room operational')
    },
    get hint() {
      return pickEn('Certifie ta salle serveur.', 'Certify your server room.')
    },
    check: (state) => state.roomReady,
  },
  {
    id: 'datacenter',
    get name() {
      return pickEn('Datacenter certifié', 'Certified datacenter')
    },
    get hint() {
      return pickEn('Certifie ton datacenter.', 'Certify your datacenter.')
    },
    check: (state) => state.datacenterReady,
  },
  {
    id: 'ai',
    get name() {
      return pickEn('Empire de l’IA', 'AI empire')
    },
    get hint() {
      return pickEn('Certifie l’ère de l’inférence.', 'Certify the inference era.')
    },
    check: (state) => state.aiReady,
  },
  {
    id: 'victory',
    get name() {
      return pickEn('Cloud orbital', 'Orbital cloud')
    },
    get hint() {
      return pickEn('Pose le premier nuage orbital.', 'Deploy the first orbital cloud.')
    },
    check: (state) => state.victory,
  },
  {
    id: 'balance-1k',
    get name() {
      return pickEn('Premier millier', 'First thousand')
    },
    get hint() {
      return pickEn('Atteins 1 000 CR de solde.', 'Reach a 1,000 CR balance.')
    },
    check: (state) => state.balance >= 1_000_000,
  },
  {
    id: 'balance-100k',
    get name() {
      return pickEn('Cent mille', 'One hundred thousand')
    },
    get hint() {
      return pickEn('Atteins 100 000 CR de solde.', 'Reach a 100,000 CR balance.')
    },
    check: (state) => state.balance >= 100_000_000,
  },
  {
    id: 'balance-1m',
    get name() {
      return pickEn('Millionnaire', 'Millionaire')
    },
    get hint() {
      return pickEn('Atteins 1 000 000 CR de solde.', 'Reach a 1,000,000 CR balance.')
    },
    check: (state) => state.balance >= 1_000_000_000,
  },
  {
    id: 'traffic-10k',
    get name() {
      return pickEn('Échauffement', 'Warm-up')
    },
    get hint() {
      return pickEn('Sers 10 000 requêtes au total.', 'Serve 10,000 requests in total.')
    },
    check: (state) => state.traffic >= 10_000_000,
  },
  {
    id: 'traffic-1m',
    get name() {
      return pickEn('Rythme soutenu', 'Steady rhythm')
    },
    get hint() {
      return pickEn('Sers un million de requêtes au total.', 'Serve one million requests in total.')
    },
    check: (state) => state.traffic >= 1_000_000_000,
  },
  {
    id: 'traffic-100m',
    get name() {
      return pickEn('Flux colossal', 'Colossal flow')
    },
    get hint() {
      return pickEn('Sers 100 millions de requêtes au total.', 'Serve 100 million requests in total.')
    },
    check: (state) => state.traffic >= 100_000_000_000,
  },
  {
    id: 'all-contracts',
    get name() {
      return pickEn('Portefeuille complet', 'Full portfolio')
    },
    get hint() {
      return pickEn('Signe tous les contrats du catalogue.', 'Sign every contract in the catalog.')
    },
    check: (state) => state.contracts.length === Object.keys(contracts).length,
  },
  {
    id: 'first-bonus',
    get name() {
      return pickEn('Première prime', 'First bonus')
    },
    get hint() {
      return pickEn('Encaisse ta première prime de contrat.', 'Collect your first contract bonus.')
    },
    check: (state) => state.awardedContracts.length >= 1,
  },
  {
    id: 'all-bonuses',
    get name() {
      return pickEn('Prime totale', 'Total bonus')
    },
    get hint() {
      return pickEn('Encaisse toutes les primes de contrat.', 'Collect every contract bonus.')
    },
    check: (state) =>
      Object.entries(contracts)
        .filter(([, contract]) => contract.sla)
        .every(([id]) => state.awardedContracts.includes(id)),
  },
  {
    id: 'incident-survive',
    get name() {
      return pickEn('Incident de travers', 'Trouble in the wires')
    },
    get hint() {
      return pickEn('Subis ton premier incident.', 'Survive your first incident.')
    },
    check: (state) => state.stats.incidents >= 1,
  },
  {
    id: 'incidents-10',
    get name() {
      return pickEn('Tempête parfaite', 'Perfect storm')
    },
    get hint() {
      return pickEn('Subis dix incidents.', 'Survive ten incidents.')
    },
    check: (state) => state.stats.incidents >= 10,
  },
  {
    id: 'prestige-1',
    get name() {
      return pickEn('Introduction en bourse', 'Stock-market launch')
    },
    get hint() {
      return pickEn('Passe une carrière en bourse.', 'Launch your first stock-market career.')
    },
    check: (state) => state.prestiges >= 1,
  },
  {
    id: 'prestige-3',
    get name() {
      return pickEn('Trois introductions', 'Three launches')
    },
    get hint() {
      return pickEn('Passe trois carrières en bourse.', 'Launch three stock-market careers.')
    },
    check: (state) => state.prestiges >= 3,
  },
  {
    id: 'parts-10',
    get name() {
      return pickEn('Investisseur', 'Investor')
    },
    get hint() {
      return pickEn('Détiens dix parts de la maison.', 'Hold ten prestige parts.')
    },
    check: (state) => state.parts >= 10,
  },
  {
    id: 'challenge-1',
    get name() {
      return pickEn('Premier défi', 'First challenge')
    },
    get hint() {
      return pickEn('Termine un défi chronométré.', 'Complete one timed challenge.')
    },
    check: () => false,
  },
  {
    id: 'challenge-all',
    get name() {
      return pickEn('Challenger', 'Challenger')
    },
    get hint() {
      return pickEn('Termine tous les défis chronométrés.', 'Complete every timed challenge.')
    },
    check: () => false,
  },
  {
    id: 'offline',
    get name() {
      return pickEn('Retour de vacation', 'Back from vacation')
    },
    get hint() {
      return pickEn('Récupère de la production hors-ligne.', 'Collect offline production.')
    },
    check: () => false,
  },
  {
    id: 'saturated',
    get name() {
      return pickEn('Réserve saturée', 'Saturated reserve')
    },
    get hint() {
      return pickEn('Sers 180 requêtes par seconde d’un seul souffle.', 'Serve 180 requests per second in one breath.')
    },
    check: (_state, stats) => stats.served >= 180,
  },
  {
    id: 'quotidien',
    get name() {
      return pickEn('Rendez-vous tenu', 'Kept appointment')
    },
    get hint() {
      return pickEn('Servir intégralement le contrat quotidien du jour.', 'Serve the whole daily appointment.')
    },
    check: (state) => state.stats.dailies >= 1,
  },
  {
    id: 'pur-clic',
    get name() {
      return pickEn('La main du fondateur', 'The founder’s hand')
    },
    get hint() {
      return pickEn(
        'Certifier la salle serveur avec trois cents clics à la main.',
        'Certify the server room with three hundred hand clicks.',
      )
    },
    secret: true,
    check: (state) => state.roomReady && state.stats.clicks >= 300,
  },
  {
    id: 'endurant',
    get name() {
      return pickEn('Vétéran des pannes', 'Veteran of failures')
    },
    get hint() {
      return pickEn('Subir vingt-cinq incidents sans abandonner.', 'Suffer twenty-five incidents without giving up.')
    },
    secret: true,
    check: (state) => state.stats.incidents >= 25,
  },
  {
    id: 'rapid',
    get name() {
      return pickEn('Éclair de génie', 'Flash of genius')
    },
    get hint() {
      return pickEn(
        'Atteindre le cloud orbital en moins de deux heures de jeu visible.',
        'Reach the orbital cloud in under two hours of visible play.',
      )
    },
    secret: true,
    check: (state) => state.victory && state.stats.seconds <= 7_200,
  },
]
