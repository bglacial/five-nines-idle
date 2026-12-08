# Racktopia

Un clicker de gestion de datacenter pour navigateur. Commence dans un garage, automatise le traitement des requêtes, puis traverse cinq ères : salle serveur, datacenter certifié, Empire de l'IA, cloud orbital — avec défis chronométrés, succès, incidents et prestige pour prolonger la partie bien au-delà de la victoire.

## Lancer le jeu

Avec Node.js 22.12 ou ultérieur sur la branche 22, ou Node.js 24 et ultérieur.

```sh
npm ci
npm run dev
```

Ouvre l’adresse indiquée par Vite. Le navigateur sauvegarde la partie localement. La production reprend quand la page redevient visible. Tu peux confirmer une nouvelle partie depuis le pied de page.

## Jouer

Traite des requêtes pour gagner des crédits. Achète un PC et active le blog personnel pour démarrer la production automatique. L’activité cumulée débloque la boutique en ligne à 1 600 requêtes servies, puis le premier rack à 11 000.

La certification demande un rack installé, deux contrats actifs, la demande entièrement servie et un profit net positif. Elle débloque le serveur économe, le refroidissement industriel et le contrat Vidéo à la demande. Ce troisième contrat porte la demande totale à 50 req/s. Le diagnostic indique si la prochaine amélioration doit porter sur le trafic, la capacité ou le refroidissement. Une salle déjà certifiée dans une ancienne sauvegarde accède directement à ce contenu.

### Développer un datacenter

Passe de 50 à 180 req/s avec trois contrats pro. Le réseau de départ plafonne à 50 req/s. Les liaisons, la fibre, les serveurs haute densité et le refroidissement liquide permettent de relever les différents plafonds. Chaque contrat partage le débit au prorata de sa demande.

Avant de signer, compare le débit prévu et la pénalité au tarif du contrat. Une fois signé, un contrat pro rapporte selon les requêtes servies et applique sa pénalité quand son taux de service moyen sur les 60 dernières secondes jouées passe sous son seuil. La première fenêtre complète conforme verse une prime. Tu peux suspendre un contrat pour libérer du débit : la mesure recommence à la reprise, et chaque prime n’est versée qu’une fois.

La certification Datacenter demande les trois contrats pro conformes sur une fenêtre pleine, les 180 req/s entièrement servies et un profit net positif. Elle verse **20 000 CR**.

### Les ères Horizons

Au-delà du datacenter, deux nouvelles ères prolongent la partie :

- **Empire de l'IA** — deux grappes GPU, les contrats d'inférence (`chatbot`, `generative`) entièrement servis et un profit positif. Débloque le refroidissement cryogénique, l'overclocking et le contrat **Réseau interplanétaire**. Prime : 50 000 CR.
- **Cloud orbital** — modules orbitaux et liaison laser pour servir les 480 req/s du contrat final. Prime : 100 000 CR et écran de victoire ; la partie continue ensuite en mode infini.

La capacité d'inférence (req/s GPU) se sert indépendamment de la capacité classique, sur le même facteur thermique. Un parcours simulé complet atteint la victoire en **86 min 43 s** (salle 19 min 40 s, datacenter 52 min 54 s, IA 75 min 22 s).

### Modes de jeu et prolongation

| Mécanique                  | Description                                                                                                                                                                                                                                                                                                         |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Défis**                  | Cinq scénarios chronométrés joués dans une session isolée (la carrière reprend ensuite). Records de temps conservés localement.                                                                                                                                                                                     |
| **Succès**                 | 29 succès à débloquer, dont trois secrets masqués « ??? », toasts et annonces lecteur d'écran, compteurs dans le panneau dédié.                                                                                                                                                                                     |
| **Incidents**              | Panne, canicule, pic de trafic ou surge électrique : multiplicateurs temporaires, bannière dans la scène, RNG injectable pour les tests. Panne et canicule offrent une décision : payer répare ou coupe l'incident avant la fin.                                                                                    |
| **Introduction en bourse** | Prestige disponible dès le datacenter : les parts gagnées (`cbrt(gains/20 000)`) rapportent +5 % de recettes chacune ; les étincelles obtenues s'investissent dans cinq talents (refroidissement, électricité, pénalités, incidents, hors-ligne) ; succès, talents et statistiques survivent à la réinitialisation. |
| **Contrat quotidien**      | Un rendez-vous du jour tiré de six clients, déterministe par date : servie intégralement, il verse une prime unique et ouvre un succès.                                                                                                                                                                             |
| **Achats en lot**          | Boutons ×1 / ×10 / max (raccourcis clavier `1` `2` `3`) : le prix affiché somme la hausse ; `max` borde au solde. `M` coupe le son.                                                                                                                                                                                 |
| **Difficultés**            | Détente / Standard / Expert (−15 % / +25 % de prix, pénalités ÷2 ou ×1,5, incidents ÷2 ou ×1,5), choisies dans « Nouvelle partie ».                                                                                                                                                                                 |
| **Hors-ligne**             | Au retour, la production plafonnée (60 min, 60 % d'efficacité, +30 min par niveau de talent « Service de nuit ») est versée et expliquée dans une modale.                                                                                                                                                           |
| **Sons**                   | Bouchons WebAudio synthétisés (aucun asset audio), bouton muet persisté.                                                                                                                                                                                                                                            |

## Développer et vérifier

| Commande               | Résultat                                                                        |
| ---------------------- | ------------------------------------------------------------------------------- |
| `npm run typecheck`    | Vérifie les types TypeScript (source et tests).                                 |
| `npm test`             | Teste le moteur, le catalogue, l'horloge, la sauvegarde, les défis, le journal. |
| `npm run lint`         | Passe ESLint (typescript-eslint).                                               |
| `npm run format:check` | Vérifie le style Prettier.                                                      |
| `npm run build`        | Vérifie les types et compile le jeu statique dans `dist/`.                      |
| `npm run preview`      | Sert le build localement.                                                       |

Les conventions de contribution et les décisions d'architecture tiennent dans [CONTRIBUTING.md](CONTRIBUTING.md) et [docs/adr/](docs/adr/). La CI (`.github/workflows/ci.yml`) rejoue ces commandes, lance les e2e et publie le build sur GitHub Pages.

## Langue et accessibilité

L'interface se bascule entre français et anglais depuis le panneau Statistiques (préférence persistée) : le chrome, les titres de dialogues et les états affichés vivent dans `src/content/i18n.ts`. Le contenu de jeu (noms d'équipements, contrats, succès, défis, journal, incidents) reste en français : ajouter ses clés au catalogue ouvre sa traduction sans toucher au moteur. L'audit `npm run a11y` exige zéro violation sérieuse sur les quatre états d'interface.

## Équilibrage mesurable

`npm run balance` simule le bot scripté (test/bot.ts) pour chaque difficulté et chaque niveau de parts et tabule les temps de jalon : l'équilibrage devient une donnée relisible plutôt qu'un essai manuel.

- Le catalogue et les paramètres de jeu se trouvent dans [`src/content/catalog.ts`](src/content/catalog.ts). Les prix et prérequis sont lus par le moteur et l’interface.
- Le moteur et l’horloge sont dans [`src/game/`](src/game/). Les montants sont conservés en millièmes de crédit. Le moteur reste indépendant du DOM.
- La sauvegarde JSON versionnée est gérée par [`src/save.ts`](src/save.ts). Les anciennes versions se chargent avec leur progression et migrent au schéma courant à la première écriture. Lorsqu’une sauvegarde est illisible ou incompatible, la session de secours préserve l’original jusqu’à la réinitialisation confirmée.
- Deux parcours automatisés atteignent la salle serveur en **17 min 49 s** et **19 min 41 s**, puis le datacenter en **34 min 49 s** et **44 min 34 s** ; un troisième parcourt les cinq ères jusqu'à la victoire en **86 min 43 s**. Il s'agit de temps de simulation avec un achat dès que les conditions sont remplies.
- La sauvegarde est en schéma 3 : les formats 1 et 2 se chargent avec leurs progrès et migrent à la première écriture. Les records de défis et la préférence son vivent dans `racktopia.records` et `racktopia.settings`.

Le [plan de développement](PLAN-DE-DEVELOPPEMENT.md) détaille les extensions possibles après la salle serveur.
