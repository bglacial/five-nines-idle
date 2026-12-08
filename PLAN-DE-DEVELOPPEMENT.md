# Racktopia — Plan de développement web

Racktopia est un clicker 2D de gestion de datacenter. Le joueur traite d’abord des requêtes à la main dans son garage, puis achète de la capacité et signe des contrats. Il apprend à choisir entre plus de clients, plus de serveurs et un meilleur refroidissement pour augmenter son profit. Le MVP vise une première partie de **15 à 20 minutes**, du premier clic au jalon **« Salle serveur opérationnelle »**, après lequel la partie continue. [Concept d’origine](https://chatgpt.com/share/6afd6d9d-41b4-83eb-8456-e81b11c4e321)

## 1. Socle technique

- **TypeScript strict + Vite**, avec le modèle `vanilla-ts`. HTML sémantique, CSS Grid pour la disposition, DOM natif pour les commandes et la scène 2D. Prévoir `npm run dev`, `npm run typecheck`, `npm test` et `npm run build`. Le contrôle via `tsc --noEmit` s’exécute avec le build. `dist/` est livrable sur un hébergement statique. [Démarrage Vite](https://vite.dev/guide/) · [Contrôle TypeScript avec Vite](https://vite.dev/guide/features.html#typescript)
- **`src/game/`** contient l’état, les actions et l’économie. Le moteur expose l’achat, l’activation d’un contrat, le clic et l’avancement d’un pas. Les tests l’exécutent avec une horloge pilotée par le test.
- **`src/content/`** contient les définitions TypeScript des équipements, contrats et améliorations. **`src/ui/`** relie les boutons au moteur et affiche son état. **`src/save.ts`** charge et sauvegarde la partie. **`src/main.ts`** initialise le catalogue, la sauvegarde et l’horloge.

**Livrable** — Un écran de jeu vide démarre localement, le contrôle de types et le build passent, et le moteur peut être importé dans un test sans navigateur.

## 2. Prototype jouable — du clic au premier rack

| Phase de jeu   | Ce que fait et comprend le joueur                                                                                                                                                                 | Condition de passage                                                                                                                                                     |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Amorçage       | Partir de 0 crédit, gagner 1 crédit par clic et choisir entre améliorer le clic et acheter son premier PC.                                                                                        | Le prix du PC est atteint par le clic. Le blog est activable dès le départ.                                                                                              |
| Automatisation | Acheter un PC à 30 crédits pour obtenir 2 req/s de capacité. Avec le blog actif, le premier PC génère un profit même sans clic.                                                                   | Le débit servi et le profit automatique sont visibles et augmentent le solde.                                                                                            |
| Gestion        | Constater que les PC supplémentaires finissent par dépasser la demande du blog. Activer la boutique en ligne lorsqu’elle se débloque, puis choisir entre capacité, refroidissement et efficacité. | Le joueur peut expliquer quelle contrainte limite le débit ou le profit et agir dessus.                                                                                  |
| Salle serveur  | Acheter un rack à partir de 180 crédits pour ajouter 12 req/s, puis stabiliser l’installation.                                                                                                    | Un rack est installé, les deux contrats sont actifs, toute la demande est servie et le profit automatique est strictement positif. Le jalon se déclenche une seule fois. |

Les prix et capacités initiaux de la démo servent de repères. L’amélioration du clic coûte 20 crédits et ajoute 1 crédit par clic. Les deux contrats sont cumulables et activables une seule fois. La boutique est déverrouillée après l’achat d’un premier PC, puis son seuil pourra être ajusté pendant les essais de rythme. Le clic reste disponible, y compris quand l’exploitation est déficitaire.

### Règles à implémenter

1. **Achats.** Lire le prochain prix dans le moteur à partir du prix initial, du coefficient de hausse et du nombre déjà acheté. Vérifier prérequis, unicité et solde avant de débiter. Un achat refusé laisse le solde et l’inventaire intacts. Les améliorations CPU et efficacité énergétique sont chacune achetables une fois. Les équipements et le refroidissement sont achetables plusieurs fois.
2. **Simulation sur un pas fixe d’une seconde.** Additionner la capacité nominale avec le bonus CPU. Appliquer un facteur thermique de 1 quand la chaleur est couverte et de `refroidissement / chaleur` au-delà. Servir le minimum de la demande active et de la capacité effective. Le MVP paie 1 crédit par requête automatique servie. Déduire le coût électrique des machines et du refroidissement installés, avec le bonus d’efficacité sur les machines. Afficher le profit net signé et borner le solde à 0. Conserver les fractions à une précision commune dans le moteur et arrondir pour l’affichage.
3. **Horloge.** Calculer les pas à partir du temps écoulé pendant que la page est visible. Borner le rattrapage après un gel prolongé. Suspendre la production quand la page est masquée et reprendre avec une nouvelle référence temporelle. Le clic et les achats restent indépendants du pas de simulation.
4. **Catalogue initial.** Garder en un seul endroit les prix, la hausse, la capacité, la chaleur, le coût électrique, la demande, les effets et les seuils. Pour la première simulation, partir sur 5 req/s pour le blog et 13 req/s supplémentaires pour la boutique. Vérifier qu’un rack et plusieurs PC peuvent couvrir les 18 req/s une fois refroidis et que cette configuration reste rentable. Ces valeurs sont des hypothèses de prototype.

**Livrable** — Une partie complète est jouable avec des boutons et des compteurs simples. Le moteur sait reproduire la saturation par manque de demande, la perte de capacité par surchauffe et le rétablissement après l’achat de refroidissement.

## 3. Design — rendre chaque décision lisible

**Direction visuelle proposée.** Une coupe 2D du garage montre le PC de départ, puis les tours, racks et ventilateurs achetés. Le passage en salle serveur change le décor. La pièce reflète l’inventaire et laisse les actions aux boutons. Prévoir un jeu de visuels originaux pour le garage, la salle, le PC, le rack et la ventilation. Une palette graphite avec des voyants ambrés et verts évoque le matériel, avec des libellés pour indiquer les états.

| Zone            | Disposition et comportement                                                                                                                                                                                                                                                                                                                                |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Solde et action | Garder « Traiter une requête » près du solde. Le gain s’affiche immédiatement sous la forme « +1 crédit », puis suit l’amélioration du clic. Une réaction visuelle brève confirme l’action.                                                                                                                                                                |
| Diagnostic      | Montrer « Débit servi / demande », la capacité effective et le « Profit net / s ». En cas de chaleur et de demande insuffisante simultanées, rendre les deux causes visibles. Donner une action concrète, par exemple « Refroidissement insuffisant. Ajoute un ventilateur. »                                                                              |
| Boutique        | Afficher effet et prochain prix sur chaque carte. Montrer « Il manque 12 crédits », « Requiert 1 PC » ou « Acheté » selon l’état. Le prix et l’inventaire se mettent à jour dès l’achat.                                                                                                                                                                   |
| Contrats        | Afficher le nom, la demande ajoutée et le prérequis. Après activation, afficher « Actif » et recalculer immédiatement le diagnostic.                                                                                                                                                                                                                       |
| Scène et jalon  | À gauche sur ordinateur, afficher la pièce et regrouper les machines si elles débordent. À droite, garder les commandes et chiffres. Sur téléphone, afficher d’abord l’action et le diagnostic, puis la boutique, les contrats et la scène compacte. À l’arrivée du jalon, afficher « Salle serveur opérationnelle » et laisser les commandes disponibles. |

Prévoir des boutons natifs utilisables au clavier et au tactile, un focus visible, un contraste lisible et un ordre de tabulation cohérent avec l’affichage. Respecter `prefers-reduced-motion`. Les annonces au lecteur d’écran concernent les actions, erreurs et jalons. Les variations de solde à chaque seconde restent consultables sur demande.

**Livrable** — Lors d’un essai sur ordinateur et téléphone, le joueur sait où cliquer, voit pourquoi un achat est verrouillé et identifie la prochaine action face à un goulot. Vérifier une largeur de 360 px sans défilement horizontal, l’usage complet au clavier et l’interface sans animation.

## 4. Sauvegarde et équilibrage du MVP

- **Sauvegarde locale.** Enregistrer en JSON dans `localStorage` avec un `schemaVersion`, le solde, les quantités par identifiant, les améliorations et contrats actifs et les jalons acquis. Recalculer les agrégats au chargement. Écrire après les actions validées, périodiquement pendant la simulation et au masquage de la page. Le MVP produit pendant la partie visible.
- **Reprise.** Charger automatiquement une sauvegarde valide. En l’absence de sauvegarde, démarrer à 0. Si les données sont illisibles ou d’une version future, afficher le motif et ouvrir une session temporaire. Garder l’original jusqu’à une réinitialisation confirmée. Si l’écriture échoue, continuer la partie avec l’indication « Sauvegarde indisponible ».
- **Équilibrage.** Chronométrer une partie neuve, du premier clic au jalon. Relever le temps jusqu’au premier PC rentable, l’activation de chaque contrat, le premier goulot et l’arrivée du rack. Jouer au moins une trajectoire axée matériel et une axée clic et efficacité. Ajuster hausse des prix, dépenses et prérequis si la partie se termine trop vite ou stagne. La durée de 15 à 20 minutes est une cible à mesurer en jeu.

**Livrable** — Une version jouable avec notice de lancement. Une actualisation restaure la progression, un onglet masqué ne génère pas de revenus et le compte rendu de tests donne les durées réelles avec les paramètres utilisés.

## 5. Extension du modèle — du catalogue aux nouvelles ères

Les **définitions** contiennent les valeurs et les conditions de déblocage. La **partie** conserve les identifiants stables et leur état. Les **règles** calculent ce que ces données produisent. Une ligne de catalogue peut ainsi suffire pour ajouter un serveur ou un contrat qui suit des règles existantes. Toute nouvelle mécanique rejoint le moteur quand une ère en a besoin.

| Lot après le MVP  | Contenu et évolution du modèle                                                                                                                                                                                                                                      | Critère de livraison                                                                                                                                       |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Catalogue enrichi | Ajouter un serveur économe, un refroidissement industriel et un troisième contrat à la salle serveur. Prévoir un tableau par famille avec identifiant, libellé, prix ou tarif, prérequis et effets pris en charge.                                                  | Le serveur et le contrat apparaissent, se débloquent et fonctionnent via les écrans existants après ajout au catalogue. Une sauvegarde du MVP se recharge. |
| Datacenter        | Ajouter la bande passante comme troisième plafond du débit. Introduire le débit servi par contrat et un engagement de service calculé sur une fenêtre connue. Commencer par répartir le débit au prorata de la demande. Calculer recettes et pénalités par contrat. | Un lien saturé devient le goulot, sa mise à niveau restaure le débit et le joueur voit le risque de pénalité avant de signer.                              |
| Cloud mondial     | Passer de l’installation unique à plusieurs sites, chacun avec matériel et limites propres. Affecter les contrats à un site, puis introduire la répartition du trafic et les réplicas.                                                                              | Une ancienne partie retrouve son inventaire dans le site initial et deux sites peuvent servir des charges distinctes.                                      |
| Empire de l’IA    | Introduire les GPU et les charges d’inférence. Ajouter un type de capacité et des contrats qui le requièrent, avec leurs propres unités.                                                                                                                            | La capacité GPU répond aux charges d’inférence et sa consommation pèse sur le bilan énergétique du site.                                                   |
| Cloud orbital     | Réutiliser les sites et les contrats pour un premier site orbital. Ajouter une limite d’énergie propre au site et un objectif de fin de partie.                                                                                                                     | La dernière ère demande une nouvelle décision de dimensionnement et possède un objectif atteignable.                                                       |

Reporter les incidents, la production hors ligne et le prestige à des lots distincts. Les incidents viennent après les engagements de service. La production hors ligne demande une politique de durée plafonnée. Le prestige s’appuie sur une boucle complète et doit annoncer ce qui sera conservé avant confirmation.

### Contenu débloqué après la certification

| Équipement                 | Identifiant          | Prix initial | Prérequis               | Effets par unité                                              |
| -------------------------- | -------------------- | -----------: | ----------------------- | ------------------------------------------------------------- |
| Serveur économe            | `eco-server`         |     2 400 CR | Salle serveur certifiée | +24 req/s de capacité, +10 de chaleur, 4,2 CR/s d’électricité |
| Refroidissement industriel | `industrial-cooling` |     1 500 CR | Salle serveur certifiée | +16 de refroidissement, 0,8 CR/s d’électricité                |

Le prix de chaque équipement double après chaque achat.

| Contrat            | Identifiant | Tarif                   | Prérequis               | Effet                                                                        |
| ------------------ | ----------- | ----------------------- | ----------------------- | ---------------------------------------------------------------------------- |
| Vidéo à la demande | `video`     | 1 CR par requête servie | Salle serveur certifiée | +32 req/s de demande, soit 50 req/s au total avec les deux premiers contrats |

### Compatibilité et contrôle du contenu

- Conserver les identifiants quand un nom ou un prix change. Ajouter une migration de sauvegarde quand la forme des données ou leurs identifiants changent. Garder un exemplaire de chaque format publié pour les tests de reprise. Passer au format courant après validation de la migration.
- Contrôler l’unicité des identifiants, les références et cycles de déblocage, les valeurs numériques et la possibilité d’atteindre le premier jalon. Conserver les valeurs économiques dans le catalogue et les formules dans le moteur.
- Pour chaque lot, rejouer une partie neuve et reprendre une sauvegarde de la version précédente jusqu’à l’accès au nouveau contenu. Une partie déjà arrivée au jalon conserve ce jalon si l’équilibrage change.

## Lot « Horizons » — livré le 2026-12-08

Le lot d'extension a été implémenté au-delà du plan initial : ères **Empire de l'IA** (capacité d'inférence GPU, contrats `chatbot`/`generative`/`training`, refroidissement cryogénique, overclocking) et **Cloud orbital** (modules orbitaux, liaison laser, contrat final `deepspace`, objectif de victoire atteignable), plus les mécaniques reportées en fin de plan : incidents aléatoires (RNG injectable), production hors-ligne plafonnée et prestige (« Introduction en bourse »). S'y ajoutent les succès, le mode Défis chronométrés, les sons synthétisés et la sauvegarde schéma 3 avec migration des versions 1 et 2. Le détail des décisions tient dans [docs/superpowers/specs/2026-12-08-racktopia-horizons-design.md](docs/superpowers/specs/2026-12-08-racktopia-horizons-design.md) et [docs/superpowers/plans/2026-12-08-racktopia-horizons.md](docs/superpowers/plans/2026-12-08-racktopia-horizons.md). Le « Cloud mondial » multi-sites reste reporté : le site unique avec second type de capacité tient la durée de vie visée sans dupliquer la simulation.

## Validation avant livraison

| Niveau      | Vérifications prioritaires                                                                                                                                                                                                                    |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Moteur      | Gain manuel, prix croissants, achat refusé sans mutation, contrat activé une seule fois, plafonds de demande et de capacité, déficit avec solde à zéro, effet du refroidissement et conditions du jalon.                                      |
| Persistance | Aller-retour d’une partie active, reprise après actualisation, sauvegarde corrompue, échec d’écriture, chargement d’un format antérieur dès la première migration.                                                                            |
| Navigateur  | Partie complète sur la version compilée. Parcours clavier sur ordinateur et essai tactile sur Chrome Android et Safari iOS. Vérifier les achats rapides, le focus après un achat et la reprise de la simulation après un changement d’onglet. |
| Contenu     | Ajout d’un équipement et d’un contrat aux règles existantes via le seul catalogue. Vérifier le déblocage, l’effet économique et la reprise d’une partie antérieure.                                                                           |

Ordre de livraison proposé **socle → prototype jouable → design → sauvegarde et équilibrage → catalogue enrichi → nouvelles ères**. Le réglage final du rythme, les visuels et l’ordre des lots après le MVP seront affinés avec les premiers essais.
