import { pickEn } from './i18n.ts'
export type Requirement =
  | { traffic: number }
  | { purchase: string; quantity: number }
  | { roomReady: true }
  | { datacenterReady: true }
  | { aiReady: true }
  | { contract: string }

type Purchase = {
  name: string
  price: number
  requirements?: readonly Requirement[]
}

export type Equipment = Purchase & {
  growth: number
  capacity: number
  heat: number
  electricity: number
  cooling: number
  bandwidth?: number
  inference?: number
  icon: 'pc' | 'rack' | 'fan' | 'network' | 'gpu' | 'orbital'
}

export type Upgrade = Purchase & {
  icon: 'click' | 'chip' | 'energy'
  effect: { manual: number } | { capacityMultiplier: number } | { electricityMultiplier: number }
}

export type Contract = {
  name: string
  demand?: number
  inference?: number
  rate?: number
  sla?: { target: number; penalty: number; bonus: number }
  requirements?: readonly Requirement[]
}

export type Incident = {
  name: string
  message: string
  duration: number
  weight: number
  capacityMultiplier?: number
  coolingMultiplier?: number
  demandMultiplier?: number
  electricityMultiplier?: number
  /** Décision possible tant que l'incident court : payer coupe l'incident court. */
  choice?: { label: string; cost: number }
}

export const equipment: Readonly<Record<string, Equipment>> = {
  pc: {
    get name() {
      return pickEn('PC reconditionné', 'Refurbished PC')
    },
    price: 30,
    growth: 2,
    capacity: 2,
    heat: 1.2,
    electricity: 0.8,
    cooling: 0,
    icon: 'pc',
  },
  rack: {
    get name() {
      return pickEn('Rack de serveurs', 'Server rack')
    },
    price: 180,
    growth: 2,
    capacity: 12,
    heat: 7.5,
    electricity: 3.4,
    cooling: 0,
    icon: 'rack',
    requirements: [{ traffic: 11_000 }],
  },
  fan: {
    get name() {
      return pickEn('Ventilation', 'Ventilation')
    },
    price: 90,
    growth: 2,
    capacity: 0,
    heat: 0,
    electricity: 0.35,
    cooling: 5,
    icon: 'fan',
  },
  'eco-server': {
    get name() {
      return pickEn('Serveur économe', 'Eco server')
    },
    price: 2_400,
    growth: 2,
    capacity: 24,
    heat: 10,
    electricity: 4.2,
    cooling: 0,
    icon: 'rack',
    requirements: [{ roomReady: true }],
  },
  'industrial-cooling': {
    get name() {
      return pickEn('Refroidissement industriel', 'Industrial cooling')
    },
    price: 1_500,
    growth: 2,
    capacity: 0,
    heat: 0,
    electricity: 0.8,
    cooling: 16,
    icon: 'fan',
    requirements: [{ roomReady: true }],
  },
  uplink: {
    get name() {
      return pickEn('Liaison professionnelle', 'Pro link')
    },
    price: 6_000,
    growth: 1.8,
    capacity: 0,
    heat: 0,
    electricity: 1.2,
    cooling: 0,
    bandwidth: 40,
    icon: 'network',
    requirements: [{ contract: 'video' }],
  },
  fiber: {
    get name() {
      return pickEn('Fibre dédiée', 'Dedicated fiber')
    },
    price: 29_000,
    growth: 2,
    capacity: 0,
    heat: 0,
    electricity: 2.5,
    cooling: 0,
    bandwidth: 100,
    icon: 'network',
    requirements: [{ contract: 'live' }],
  },
  'dense-server': {
    get name() {
      return pickEn('Serveur haute densité', 'High-density server')
    },
    price: 14_000,
    growth: 1.7,
    capacity: 68,
    heat: 29,
    electricity: 13,
    cooling: 0,
    icon: 'rack',
    requirements: [{ contract: 'backup' }],
  },
  'liquid-cooling': {
    get name() {
      return pickEn('Boucle de refroidissement liquide', 'Liquid cooling loop')
    },
    price: 8_000,
    growth: 1.7,
    capacity: 0,
    heat: 0,
    electricity: 2.3,
    cooling: 52,
    icon: 'fan',
    requirements: [{ contract: 'backup' }],
  },
  'gpu-cluster': {
    get name() {
      return pickEn('Grappe GPU', 'GPU cluster')
    },
    price: 45_000,
    growth: 1.8,
    capacity: 0,
    inference: 40,
    heat: 26,
    electricity: 11,
    cooling: 0,
    icon: 'gpu',
    requirements: [{ datacenterReady: true }],
  },
  'cryo-cooling': {
    get name() {
      return pickEn('Refroidissement cryogénique', 'Cryogenic cooling')
    },
    price: 20_000,
    growth: 1.7,
    capacity: 0,
    heat: 0,
    electricity: 4.5,
    cooling: 90,
    icon: 'fan',
    requirements: [{ datacenterReady: true }],
  },
  'orbital-module': {
    get name() {
      return pickEn('Module orbital', 'Orbital module')
    },
    price: 120_000,
    growth: 2,
    capacity: 200,
    inference: 60,
    heat: 0,
    electricity: 25,
    cooling: 0,
    icon: 'orbital',
    requirements: [{ aiReady: true }],
  },
  'laser-link': {
    get name() {
      return pickEn('Liaison laser orbitale', 'Orbital laser link')
    },
    price: 60_000,
    growth: 1.9,
    capacity: 0,
    heat: 0,
    electricity: 6,
    cooling: 0,
    bandwidth: 400,
    icon: 'network',
    requirements: [{ aiReady: true }],
  },
}

export const incidents: Readonly<Record<string, Incident>> = {
  panne: {
    get name() {
      return pickEn('Panne matérielle', 'Hardware failure')
    },
    get message() {
      return pickEn('Des cartes hors service réduisent la capacité utile.', 'Failed cards cut usable capacity.')
    },
    duration: 25,
    weight: 3,
    capacityMultiplier: 0.7,
    choice: {
      get label() {
        return pickEn('Réparation express', 'Express repair')
      },
      cost: 1_500,
    },
  },
  canicule: {
    get name() {
      return pickEn('Canicule', 'Heatwave')
    },
    get message() {
      return pickEn('La chaleur extérieure noie les refroidisseurs.', 'Outdoor heat overwhelms the coolers.')
    },
    duration: 30,
    weight: 2,
    coolingMultiplier: 0.65,
    choice: {
      get label() {
        return pickEn('Coupure partielle', 'Partial shutdown')
      },
      cost: 900,
    },
  },
  pic: {
    get name() {
      return pickEn('Pic de trafic', 'Traffic spike')
    },
    get message() {
      return pickEn('Un événement en ligne envoie une vague de requêtes.', 'An online event sends a wave of requests.')
    },
    duration: 20,
    weight: 3,
    demandMultiplier: 1.3,
  },
  surge: {
    get name() {
      return pickEn('Surge électrique', 'Power surge')
    },
    get message() {
      return pickEn(
        'Le tarif dépasse le cadre : l’électricité coûte plus cher.',
        'The tariff breaks its cap: electricity costs more.',
      )
    },
    duration: 20,
    weight: 2,
    electricityMultiplier: 1.6,
  },
}

export const upgrades: Readonly<Record<string, Upgrade>> = {
  click: {
    get name() {
      return pickEn('Clic optimisé', 'Optimized click')
    },
    price: 20,
    effect: { manual: 1 },
    icon: 'click',
  },
  cpu: {
    get name() {
      return pickEn('Mise à niveau CPU', 'CPU upgrade')
    },
    price: 270,
    effect: { capacityMultiplier: 1.25 },
    icon: 'chip',
    requirements: [{ purchase: 'pc', quantity: 2 }],
  },
  energy: {
    get name() {
      return pickEn('Mode éco', 'Eco mode')
    },
    price: 230,
    effect: { electricityMultiplier: 0.75 },
    icon: 'energy',
    requirements: [{ purchase: 'pc', quantity: 2 }],
  },
  overclock: {
    get name() {
      return pickEn('Overclocking', 'Overclocking')
    },
    price: 80_000,
    effect: { capacityMultiplier: 1.35 },
    icon: 'chip',
    requirements: [{ purchase: 'gpu-cluster', quantity: 2 }],
  },
}

export const contracts: Readonly<Record<string, Contract>> = {
  blog: {
    get name() {
      return pickEn('Blog personnel', 'Personal blog')
    },
    demand: 5,
  },
  shop: {
    get name() {
      return pickEn('Boutique en ligne', 'Online shop')
    },
    demand: 13,
    requirements: [{ traffic: 1_600 }],
  },
  video: {
    get name() {
      return pickEn('Vidéo à la demande', 'Video on demand')
    },
    demand: 32,
    requirements: [{ roomReady: true }],
  },
  backup: {
    get name() {
      return pickEn('Sauvegarde cloud', 'Cloud backup')
    },
    demand: 30,
    rate: 1.25,
    sla: { target: 95, penalty: 22, bonus: 5_000 },
    requirements: [{ contract: 'video' }],
  },
  live: {
    get name() {
      return pickEn('Direct sportif', 'Sports live')
    },
    demand: 45,
    rate: 1.7,
    sla: { target: 98, penalty: 55, bonus: 9_000 },
    requirements: [{ contract: 'backup' }],
  },
  payments: {
    get name() {
      return pickEn('Paiements en ligne', 'Online payments')
    },
    demand: 55,
    rate: 2.2,
    sla: { target: 99, penalty: 100, bonus: 14_000 },
    requirements: [{ contract: 'live' }],
  },
  chatbot: {
    get name() {
      return pickEn('Inférence conversationnelle', 'Conversational inference')
    },
    inference: 25,
    rate: 3,
    requirements: [{ datacenterReady: true }],
  },
  generative: {
    get name() {
      return pickEn('Modèles génératifs', 'Generative models')
    },
    inference: 60,
    rate: 4.5,
    sla: { target: 97, penalty: 80, bonus: 25_000 },
    requirements: [{ contract: 'chatbot' }],
  },
  training: {
    get name() {
      return pickEn('Entraînement par lots', 'Batch training')
    },
    inference: 120,
    rate: 2.5,
    requirements: [{ contract: 'generative' }],
  },
  deepspace: {
    get name() {
      return pickEn('Réseau interplanétaire', 'Interplanetary network')
    },
    demand: 300,
    rate: 5,
    sla: { target: 99, penalty: 400, bonus: 100_000 },
    requirements: [{ aiReady: true }],
  },
}

export const talents = {
  thermique: {
    get name() {
      return pickEn('Thermique avancé', 'Advanced thermal')
    },
    get hint() {
      return pickEn('+8 % de refroidissement par niveau.', '+8% cooling per level.')
    },
    costs: [1, 2, 3],
  },
  isolation: {
    get name() {
      return pickEn('Isolation thermique', 'Thermal insulation')
    },
    get hint() {
      return pickEn('−6 % d’électricité des machines par niveau.', '-6% machine electricity per level.')
    },
    costs: [1, 2, 3],
  },
  diplomatie: {
    get name() {
      return pickEn('Diplomatie client', 'Client diplomacy')
    },
    get hint() {
      return pickEn('−10 % de pénalités SLA par niveau.', '-10% SLA penalties per level.')
    },
    costs: [1, 2, 3],
  },
  prudence: {
    get name() {
      return pickEn('Prudence opérationnelle', 'Operational prudence')
    },
    get hint() {
      return pickEn('−20 % de chance d’incident par niveau.', '-20% incident chance per level.')
    },
    costs: [1, 2, 3],
  },
  reprise: {
    get name() {
      return pickEn('Service de nuit', 'Night shift')
    },
    get hint() {
      return pickEn('+30 min de rattrapage hors-ligne par niveau.', '+30 min offline catch-up per level.')
    },
    costs: [1, 2, 3],
  },
} as const

export type TalentId = keyof typeof talents

export const difficulties = {
  detente: {
    get name() {
      return pickEn('Détente', 'Relaxed')
    },
    price: 0.85,
    penalty: 0.5,
    incident: 0.5,
  },
  standard: {
    get name() {
      return pickEn('Standard', 'Standard')
    },
    price: 1,
    penalty: 1,
    incident: 1,
  },
  expert: {
    get name() {
      return pickEn('Expert', 'Expert')
    },
    price: 1.25,
    penalty: 1.5,
    incident: 1.5,
  },
} as const

export type Difficulty = keyof typeof difficulties

export const tuning = {
  baseCooling: 4,
  baseBandwidth: 50,
  manualCredits: 1,
  creditsPerRequest: 1,
  roomEquipment: 'rack',
  roomContracts: ['blog', 'shop'],
  serviceWindow: 60,
  datacenterContracts: ['backup', 'live', 'payments'],
  datacenterReward: 20_000,
  aiEquipment: 'gpu-cluster',
  aiQuantity: 2,
  aiContracts: ['chatbot', 'generative'],
  aiReward: 50_000,
  victoryContract: 'deepspace',
  victoryReward: 100_000,
  incidentChance: 0.006,
  incidentCooldown: 45,
  offlineCap: 3_600,
  offlineEfficiency: 0.6,
  prestigeBonus: 0.05,
} as const
