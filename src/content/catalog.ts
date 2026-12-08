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
    name: 'PC reconditionné',
    price: 30,
    growth: 2,
    capacity: 2,
    heat: 1.2,
    electricity: 0.8,
    cooling: 0,
    icon: 'pc',
  },
  rack: {
    name: 'Rack de serveurs',
    price: 180,
    growth: 2,
    capacity: 12,
    heat: 7.5,
    electricity: 3.4,
    cooling: 0,
    icon: 'rack',
    requirements: [{ traffic: 11_000 }],
  },
  fan: { name: 'Ventilation', price: 90, growth: 2, capacity: 0, heat: 0, electricity: 0.35, cooling: 5, icon: 'fan' },
  'eco-server': {
    name: 'Serveur économe',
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
    name: 'Refroidissement industriel',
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
    name: 'Liaison professionnelle',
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
    name: 'Fibre dédiée',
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
    name: 'Serveur haute densité',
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
    name: 'Boucle de refroidissement liquide',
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
    name: 'Grappe GPU',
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
    name: 'Refroidissement cryogénique',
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
    name: 'Module orbital',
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
    name: 'Liaison laser orbitale',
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
    name: 'Panne matérielle',
    message: 'Des cartes hors service réduisent la capacité utile.',
    duration: 25,
    weight: 3,
    capacityMultiplier: 0.7,
    choice: { label: 'Réparation express', cost: 1_500 },
  },
  canicule: {
    name: 'Canicule',
    message: 'La chaleur extérieure noie les refroidisseurs.',
    duration: 30,
    weight: 2,
    coolingMultiplier: 0.65,
    choice: { label: 'Coupure partielle', cost: 900 },
  },
  pic: {
    name: 'Pic de trafic',
    message: 'Un événement en ligne envoie une vague de requêtes.',
    duration: 20,
    weight: 3,
    demandMultiplier: 1.3,
  },
  surge: {
    name: 'Surge électrique',
    message: 'Le tarif dépasse le cadre : l’électricité coûte plus cher.',
    duration: 20,
    weight: 2,
    electricityMultiplier: 1.6,
  },
}

export const upgrades: Readonly<Record<string, Upgrade>> = {
  click: { name: 'Clic optimisé', price: 20, effect: { manual: 1 }, icon: 'click' },
  cpu: {
    name: 'Mise à niveau CPU',
    price: 270,
    effect: { capacityMultiplier: 1.25 },
    icon: 'chip',
    requirements: [{ purchase: 'pc', quantity: 2 }],
  },
  energy: {
    name: 'Mode éco',
    price: 230,
    effect: { electricityMultiplier: 0.75 },
    icon: 'energy',
    requirements: [{ purchase: 'pc', quantity: 2 }],
  },
  overclock: {
    name: 'Overclocking',
    price: 80_000,
    effect: { capacityMultiplier: 1.35 },
    icon: 'chip',
    requirements: [{ purchase: 'gpu-cluster', quantity: 2 }],
  },
}

export const contracts: Readonly<Record<string, Contract>> = {
  blog: { name: 'Blog personnel', demand: 5 },
  shop: { name: 'Boutique en ligne', demand: 13, requirements: [{ traffic: 1_600 }] },
  video: { name: 'Vidéo à la demande', demand: 32, requirements: [{ roomReady: true }] },
  backup: {
    name: 'Sauvegarde cloud',
    demand: 30,
    rate: 1.25,
    sla: { target: 95, penalty: 22, bonus: 5_000 },
    requirements: [{ contract: 'video' }],
  },
  live: {
    name: 'Direct sportif',
    demand: 45,
    rate: 1.7,
    sla: { target: 98, penalty: 55, bonus: 9_000 },
    requirements: [{ contract: 'backup' }],
  },
  payments: {
    name: 'Paiements en ligne',
    demand: 55,
    rate: 2.2,
    sla: { target: 99, penalty: 100, bonus: 14_000 },
    requirements: [{ contract: 'live' }],
  },
  chatbot: {
    name: 'Inférence conversationnelle',
    inference: 25,
    rate: 3,
    requirements: [{ datacenterReady: true }],
  },
  generative: {
    name: 'Modèles génératifs',
    inference: 60,
    rate: 4.5,
    sla: { target: 97, penalty: 80, bonus: 25_000 },
    requirements: [{ contract: 'chatbot' }],
  },
  training: {
    name: 'Entraînement par lots',
    inference: 120,
    rate: 2.5,
    requirements: [{ contract: 'generative' }],
  },
  deepspace: {
    name: 'Réseau interplanétaire',
    demand: 300,
    rate: 5,
    sla: { target: 99, penalty: 400, bonus: 100_000 },
    requirements: [{ aiReady: true }],
  },
}

export const talents = {
  thermique: { name: 'Thermique avancé', hint: '+8 % de refroidissement par niveau.', costs: [1, 2, 3] },
  isolation: { name: 'Isolation thermique', hint: '−6 % d’électricité des machines par niveau.', costs: [1, 2, 3] },
  diplomatie: { name: 'Diplomatie client', hint: '−10 % de pénalités SLA par niveau.', costs: [1, 2, 3] },
  prudence: { name: 'Prudence opérationnelle', hint: '−20 % de chance d’incident par niveau.', costs: [1, 2, 3] },
  reprise: { name: 'Service de nuit', hint: '+30 min de rattrapage hors-ligne par niveau.', costs: [1, 2, 3] },
} as const

export type TalentId = keyof typeof talents

export const difficulties = {
  detente: { name: 'Détente', price: 0.85, penalty: 0.5, incident: 0.5 },
  standard: { name: 'Standard', price: 1, penalty: 1, incident: 1 },
  expert: { name: 'Expert', price: 1.25, penalty: 1.5, incident: 1.5 },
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
