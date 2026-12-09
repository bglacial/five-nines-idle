export type Locale = 'fr' | 'en'

// Catalogue des chaînes d'interface (chrome). Le contenu de jeu (catalogue, succès,
// défis, journal, incidents) reste en français pour l'instant : ajouter ses clés ici
// ouvre sa traduction sans toucher au moteur.
const dictionaries = {
  fr: {
    'top.challenges': 'Défis',
    'top.achievements': 'Succès',
    'top.stats': 'Statistiques',
    'top.sound': 'Son',
    'top.soundOff': 'Son coupé',
    'top.skip': 'Aller à l’action principale',
    'section.equipment': 'Équipement',
    'section.upgrades': 'Améliorations',
    'section.contracts': 'Contrats',
    'section.pro': 'Contrats professionnels',
    'section.network': 'Réseau',
    'section.diagnostic': 'Diagnostic',
    'section.journal': 'Journal du fondateur',
    'section.portable': 'Sauvegarde portable',
    'section.talents': 'Talents',
    'footer.newGame': 'Nouvelle partie',
    'footer.prestige': 'Introduction en bourse',
    'footer.reset': 'Confirmer la réinitialisation',
    'footer.difficulty': 'Difficulté',
    'status.stable': 'Stable',
    'status.hot': 'Surchauffe',
    'status.online': 'En service',
    'status.idle': 'En veille',
    'heat.label': 'Charge thermique',
    'network.label': 'Réseau',
    'inference.label': 'Inférence',
    'electricity.label': 'Électricité',
    'era.garage': 'Le garage',
    'era.room': 'La salle serveur',
    'era.datacenter': 'Le datacenter',
    'era.ai': 'L’Empire de l’IA',
    'era.orbital': 'Le cloud orbital',
    'milestone.room': 'Salle serveur opérationnelle',
    'milestone.datacenter': 'Datacenter certifié',
    'milestone.ai': 'Empire de l’IA certifié',
    'milestone.orbital': 'Cloud orbital opérationnel',
    'btn.active': 'Actif',
    'btn.locked': 'Verrouillé',
    'btn.activate': 'Activer',
    'btn.suspend': 'Suspendre',
    'btn.resume': 'Reprendre',
    'btn.sign': 'Signer',
    'btn.bought': 'Acheté',
    'btn.export': 'Exporter',
    'btn.import': 'Importer',
    'dialog.challenges': 'Défis chronométrés',
    'dialog.achievements': 'Succès',
    'dialog.stats': 'Statistiques',
    'dialog.prestige': 'Introduction en bourse',
    'dialog.offline': 'Pendant votre absence',
    'dialog.victory': 'Cloud orbital opérationnel',
    'dialog.close': 'Fermer',
    'dialog.abandon': 'Abandonner',
    'dialog.confirm': 'Confirmer l’introduction',
    'dialog.continue': 'Continuer l’optimisation',
    'bulk.label': 'Achat ×{count}',
    'bulk.hint': 'Raccourcis : 1 · 2 · 3 · M',
    'locale.label': 'Langue',
    'msg.missing': 'Il manque {amount}',
    'event.label': 'Événement de la semaine',
    'daily.row': 'Rendez-vous du jour',
    'daily.running': 'En cours',
    'daily.done': 'Terminé',
  },
  en: {
    'top.challenges': 'Challenges',
    'top.achievements': 'Achievements',
    'top.stats': 'Stats',
    'top.sound': 'Sound',
    'top.soundOff': 'Muted',
    'top.skip': 'Skip to main action',
    'section.equipment': 'Equipment',
    'section.upgrades': 'Upgrades',
    'section.contracts': 'Contracts',
    'section.pro': 'Pro contracts',
    'section.network': 'Network',
    'section.diagnostic': 'Diagnostic',
    'section.journal': 'Founder’s journal',
    'section.portable': 'Portable save',
    'section.talents': 'Talents',
    'footer.newGame': 'New game',
    'footer.prestige': 'Stock-market launch',
    'footer.reset': 'Confirm reset',
    'footer.difficulty': 'Difficulty',
    'status.stable': 'Stable',
    'status.hot': 'Overheating',
    'status.online': 'Online',
    'status.idle': 'Idle',
    'heat.label': 'Heat load',
    'network.label': 'Network',
    'inference.label': 'Inference',
    'electricity.label': 'Electricity',
    'era.garage': 'The garage',
    'era.room': 'The server room',
    'era.datacenter': 'The datacenter',
    'era.ai': 'The AI empire',
    'era.orbital': 'The orbital cloud',
    'milestone.room': 'Server room operational',
    'milestone.datacenter': 'Certified datacenter',
    'milestone.ai': 'Certified AI empire',
    'milestone.orbital': 'Operational orbital cloud',
    'btn.active': 'Active',
    'btn.locked': 'Locked',
    'btn.activate': 'Activate',
    'btn.suspend': 'Suspend',
    'btn.resume': 'Resume',
    'btn.sign': 'Sign',
    'btn.bought': 'Bought',
    'btn.export': 'Export',
    'btn.import': 'Import',
    'dialog.challenges': 'Timed challenges',
    'dialog.achievements': 'Achievements',
    'dialog.stats': 'Statistics',
    'dialog.prestige': 'Stock-market launch',
    'dialog.offline': 'While you were away',
    'dialog.victory': 'Orbital cloud operational',
    'dialog.close': 'Close',
    'dialog.abandon': 'Abandon',
    'dialog.confirm': 'Confirm the launch',
    'dialog.continue': 'Keep optimizing',
    'bulk.label': 'Buy ×{count}',
    'bulk.hint': 'Shortcuts: 1 · 2 · 3 · M',
    'locale.label': 'Language',
    'msg.missing': 'Missing {amount}',
    'event.label': 'Weekly event',
    'daily.row': 'Daily appointment',
    'daily.running': 'In progress',
    'daily.done': 'Completed',
  },
} as const

export type MessageKey = keyof (typeof dictionaries)['fr']

let locale: Locale = 'fr'

export function setLocale(next: Locale): void {
  locale = next
}

export function getLocale(): Locale {
  return locale
}

export function t(key: MessageKey, vars?: Readonly<Record<string, string | number>>): string {
  const template: string = dictionaries[locale][key] ?? dictionaries.fr[key]
  if (!vars) return template
  return template.replace(/\{(\w+)\}/g, (_, name: string) => String(vars[name] ?? ''))
}

export function pickEn(fr: string, en: string): string {
  return locale === 'en' ? en : fr
}

export const messageKeys = Object.keys(dictionaries.fr) as MessageKey[]
export const localeKeys: Record<Locale, MessageKey[]> = {
  fr: messageKeys,
  en: Object.keys(dictionaries.en) as MessageKey[],
}
