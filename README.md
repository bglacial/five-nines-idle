# Racktopia

Un clicker de gestion de datacenter pour navigateur. Commence dans un garage, automatise le traitement des requêtes et transforme ton installation en salle serveur rentable.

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

La certification Datacenter demande les trois contrats pro conformes sur une fenêtre pleine, les 180 req/s entièrement servies et un profit net positif. Elle verse **20 000 CR**.

## Développer et vérifier

| Commande | Résultat |
| --- | --- |
| `npm run typecheck` | Vérifie les types TypeScript. |
| `npm test` | Teste le moteur, le catalogue, l’horloge et la sauvegarde. |
| `npm run build` | Vérifie les types et compile le jeu statique dans `dist/`. |
| `npm run preview` | Sert le build localement. |

- Le catalogue et les paramètres de jeu se trouvent dans [`src/content/catalog.ts`](src/content/catalog.ts). Les prix et prérequis sont lus par le moteur et l’interface.
- Le moteur et l’horloge sont dans [`src/game/`](src/game/). Les montants sont conservés en millièmes de crédit. Le moteur reste indépendant du DOM.
- La sauvegarde JSON versionnée est gérée par [`src/save.ts`](src/save.ts). Les sauvegardes de version 1 se chargent avec leur progression et passent en version 2 à la prochaine écriture. Lorsqu’une sauvegarde est illisible ou incompatible, la session de secours préserve l’original jusqu’à la réinitialisation confirmée.
- Deux parcours automatisés atteignent la salle serveur en **17 min 49 s** et **19 min 41 s**, puis le datacenter en **34 min 49 s** et **44 min 34 s**. Il s’agit de temps de simulation avec un achat dès que les conditions sont remplies.

Le [plan de développement](PLAN-DE-DEVELOPPEMENT.md) détaille les extensions possibles après la salle serveur.
