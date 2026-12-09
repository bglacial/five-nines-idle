import { pickEn } from './i18n.ts'
export type JournalEntry = {
  step: number
  title: string
  text: string
}

// Une entrée par jalon d'ère, dans l'ordre de progression (1 salle, 2 datacenter, 3 IA, 4 orbital).
export const journal: readonly JournalEntry[] = [
  {
    step: 1,
    get title() {
      return pickEn('Le garage tient debout', 'The garage holds')
    },
    get text() {
      return pickEn(
        'Sept machines, deux ventilateurs et un serveur qui tousse : le blog remplit enfin ses requêtes. J’ai signé le premier vrai contrat avec un client que je ne connais pas, et le solde n’est plus un rêve.',
        'Seven machines, two fans and a coughing server: the blog finally fills its requests. I signed my first real contract with a client I do not know, and the balance is no longer a dream.',
      )
    },
  },
  {
    step: 2,
    get title() {
      return pickEn('Premiers clients professionnels', 'First professional clients')
    },
    get text() {
      return pickEn(
        'Les sauvegardes cloud et le direct sportif exigent des engagements que je n’avais jamais écrits. La fenêtre glissante de soixante secondes est devenue mon horloge : chaque point de service manqué coûte, chaque prime rachète du refroidissement.',
        'Cloud backups and sports live streams demand commitments I had never written. The sixty-second sliding window became my clock: every missed service point costs, every bonus buys back cooling.',
      )
    },
  },
  {
    step: 3,
    get title() {
      return pickEn('Les machines apprennent', 'The machines learn')
    },
    get text() {
      return pickEn(
        'On ne me demande plus des requêtes mais des inférences. Les grappes GPU chauffent comme un four à pain et le cryogénique siffle dans les murs : pour la première fois, mon installation travaille pendant que je dors.',
        'People no longer ask for requests but for inferences. GPU clusters heat like a bread oven and the cryogenics hisses in the walls: for the first time, my setup works while I sleep.',
      )
    },
  },
  {
    step: 4,
    get title() {
      return pickEn('La vue depuis l’orbite', 'The view from orbit')
    },
    get text() {
      return pickEn(
        'Le module orbital renvoie un bleu qui n’a pas de nom. Quatre cent quatre-vingts requêtes par seconde traversent un laser et atteignent le sol : le garage du début est devenu une carte de visite pour la planète entière.',
        'The orbital module returns a blue with no name. Four hundred eighty requests per second cross a laser and reach the ground: the starting garage became a business card for the whole planet.',
      )
    },
  },
]
