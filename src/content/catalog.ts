export type Requirement =
  | { traffic: number }
  | { purchase: string; quantity: number }
  | { roomReady: true }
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
  icon: 'pc' | 'rack' | 'fan' | 'network'
}

export type Upgrade = Purchase & {
  icon: 'click' | 'chip' | 'energy'
  effect: { manual: number } | { capacityMultiplier: number } | { electricityMultiplier: number }
}

export type Contract = {
  name: string
  demand: number
  rate?: number
  sla?: { target: number; penalty: number; bonus: number }
  requirements?: readonly Requirement[]
}

export const equipment: Readonly<Record<string, Equipment>> = {
  pc: { name: 'PC reconditionné', price: 30, growth: 2, capacity: 2, heat: 1.2, electricity: 0.8, cooling: 0, icon: 'pc' },
  rack: {
    name: 'Rack de serveurs', price: 180, growth: 2, capacity: 12, heat: 7.5, electricity: 3.4, cooling: 0,
    icon: 'rack', requirements: [{ traffic: 11_000 }],
  },
  fan: { name: 'Ventilation', price: 90, growth: 2, capacity: 0, heat: 0, electricity: 0.35, cooling: 5, icon: 'fan' },
  'eco-server': {
    name: 'Serveur économe', price: 2_400, growth: 2, capacity: 24, heat: 10, electricity: 4.2, cooling: 0,
    icon: 'rack', requirements: [{ roomReady: true }],
  },
  'industrial-cooling': {
    name: 'Refroidissement industriel', price: 1_500, growth: 2, capacity: 0, heat: 0, electricity: 0.8, cooling: 16,
    icon: 'fan', requirements: [{ roomReady: true }],
  },
  uplink: {
    name: 'Liaison professionnelle', price: 6_000, growth: 1.8, capacity: 0, heat: 0, electricity: 1.2, cooling: 0,
    bandwidth: 40, icon: 'network', requirements: [{ contract: 'video' }],
  },
  fiber: {
    name: 'Fibre dédiée', price: 29_000, growth: 2, capacity: 0, heat: 0, electricity: 2.5, cooling: 0,
    bandwidth: 100, icon: 'network', requirements: [{ contract: 'live' }],
  },
  'dense-server': {
    name: 'Serveur haute densité', price: 14_000, growth: 1.7, capacity: 68, heat: 29, electricity: 13, cooling: 0,
    icon: 'rack', requirements: [{ contract: 'backup' }],
  },
  'liquid-cooling': {
    name: 'Boucle de refroidissement liquide', price: 8_000, growth: 1.7, capacity: 0, heat: 0, electricity: 2.3, cooling: 52,
    icon: 'fan', requirements: [{ contract: 'backup' }],
  },
}

export const upgrades: Readonly<Record<string, Upgrade>> = {
  click: { name: 'Clic optimisé', price: 20, effect: { manual: 1 }, icon: 'click' },
  cpu: {
    name: 'Mise à niveau CPU', price: 270, effect: { capacityMultiplier: 1.25 }, icon: 'chip',
    requirements: [{ purchase: 'pc', quantity: 2 }],
  },
  energy: {
    name: 'Mode éco', price: 230, effect: { electricityMultiplier: 0.75 }, icon: 'energy',
    requirements: [{ purchase: 'pc', quantity: 2 }],
  },
}

export const contracts: Readonly<Record<string, Contract>> = {
  blog: { name: 'Blog personnel', demand: 5 },
  shop: { name: 'Boutique en ligne', demand: 13, requirements: [{ traffic: 1_600 }] },
  video: { name: 'Vidéo à la demande', demand: 32, requirements: [{ roomReady: true }] },
  backup: {
    name: 'Sauvegarde cloud', demand: 30, rate: 1.25, sla: { target: 95, penalty: 22, bonus: 5_000 },
    requirements: [{ contract: 'video' }],
  },
  live: {
    name: 'Direct sportif', demand: 45, rate: 1.7, sla: { target: 98, penalty: 55, bonus: 9_000 },
    requirements: [{ contract: 'backup' }],
  },
  payments: {
    name: 'Paiements en ligne', demand: 55, rate: 2.2, sla: { target: 99, penalty: 100, bonus: 14_000 },
    requirements: [{ contract: 'live' }],
  },
}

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
} as const
