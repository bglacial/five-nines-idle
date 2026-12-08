export type JournalEntry = {
  step: number
  title: string
  text: string
}

// Une entrée par jalon d'ère, dans l'ordre de progression (1 salle, 2 datacenter, 3 IA, 4 orbital).
export const journal: readonly JournalEntry[] = [
  {
    step: 1,
    title: 'Le garage tient debout',
    text: 'Sept machines, deux ventilateurs et un serveur qui tousse : le blog remplit enfin ses requêtes. J’ai signé le premier vrai contrat avec un client que je ne connais pas, et le solde n’est plus un rêve.',
  },
  {
    step: 2,
    title: 'Premiers clients professionnels',
    text: 'Les sauvegardes cloud et le direct sportif exigent des engagements que je n’avais jamais écrits. La fenêtre glissante de soixante secondes est devenue mon horloge : chaque point de service manqué coûte, chaque prime rachète du refroidissement.',
  },
  {
    step: 3,
    title: 'Les machines apprennent',
    text: 'On ne me demande plus des requêtes mais des inférences. Les grappes GPU chauffent comme un four à pain et le cryogénique siffle dans les murs : pour la première fois, mon installation travaille pendant que je dors.',
  },
  {
    step: 4,
    title: 'La vue depuis l’orbite',
    text: 'Le module orbital renvoie un bleu qui n’a pas de nom. Quatre cent quatre-vingts requêtes par seconde traversent un laser et atteignent le sol : le garage du début est devenu une carte de visite pour la planète entière.',
  },
]
