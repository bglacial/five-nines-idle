# Racktopia « Horizons » — design d'extension

**Date :** 2026-12-08 · **Auteur :** agent autonome (directive utilisateur : travailler en autonomie, améliorations possibles, durée de vie et modes de jeu, assets autonomes)

## Intent

Racktopia s'arrête aujourd'hui à la certification Datacenter (~45 min de partie). L'objectif est de prolonger la durée de vie de la partie de plusieurs heures et d'ajouter de vrais modes de jeu, sans casser le moteur pur ni les sauvegardes existantes.

## Goals

1. **Durée de vie** : deux nouvelles ères (Empire de l'IA, Cloud orbital) avec un objectif de fin atteignable, un système de succès, un prestige (« Introduction en bourse ») et des incidents aléatoires.
2. **Modes de jeu** : un mode « Défis » (5 scénarios chronométrés avec records locaux) en plus de la carrière, plus le prestige comme boucle de rejouabilité.
3. **Qualité de vie** : production hors-ligne plafonnée, statistiques de partie, sons synthétisés (WebAudio, aucun téléchargement), visuels des nouvelles ères générés dans le style existant.
4. **Robustesse** : moteur toujours sans DOM, sauvegarde migrée en schéma 3 avec reprise des versions 1 et 2, tests étendus pour chaque mécanique.

## Non-goals

- Multi-sites / « Cloud mondial » complet (lot 5 du plan initial) : trop de surface pour la valeur apportée ; on garde un site unique avec nouveaux types de capacité.
- Comptes, serveur, multijoueur, internationalisation.
- Achat d'assets sous licence : les visuels sont générés dans le style du jeu, les sons sont synthétisés.

## Contraintes

- `npm run typecheck`, `npm test` et `npm run build` doivent rester verts.
- Les sauvegardes schéma 1 et 2 existantes doivent se charger et migrer sans perte.
- Le moteur (`src/game/`) reste importable sans navigateur ; l'aléa des incidents est injectable (RNG paramétrable) pour rester testable.
- Respect de l'accessibilité existante (focus, annonces `role="status"`, `prefers-reduced-motion`) pour tout nouvel écran.

## Approches envisagées

1. **Extension catalorique + nouveau lot moteur (retenue).** Les nouvelles ères réutilisent le modèle equipment/contrats/jalons existant en ajoutant un second type de capacité (inférence GPU) et un champ `incident` optionnel dans l'état. Le prestige et les succès sont des fonctions pures du moteur. Coût : migration de sauvegarde ; bénéfice : cohérence et testabilité maximales.
2. **Moteur parallèle « mode jeu » isolé.** Chaque mode aurait son propre moteur. Écarté : duplication de la simulation, désynchronisation des équilibrages.
3. **Contenu purement cosmétique (paliers de prix/contrats supplémentaires).** Écarté : n'apporte pas de nouvelles décisions ni de modes de jeu, donc pas de durée de vie réelle.

## Design retenu

### Ères et jalons

| Ère                    | Jalon             | Débloqué par      | Contenu                                                                       |
| ---------------------- | ----------------- | ----------------- | ----------------------------------------------------------------------------- |
| Garage → Salle serveur | `roomReady`       | existant          | inchangé                                                                      |
| Datacenter             | `datacenterReady` | existant          | inchangé                                                                      |
| Empire de l'IA         | `aiReady`         | `datacenterReady` | 2 grappes GPU, contrats d'inférence signés et servis, profit positif          |
| Cloud orbital          | `victory`         | `aiReady`         | contrat « Réseau interplanétaire » signé, servi intégralement, profit positif |

Après `victory`, la partie continue en « mode infini » (les contrats restent rentables) et le prestige devient disponible.

### Nouveau type de capacité : inférence

- Équipement : `inference` par unité (GPU), chaleur et électricité comme les machines ; la capacité inférence n'est pas bridée par le réseau (réseau dédié) mais respecte la chaleur.
- Contrats : champ `inference` (demande en req/s d'inférence). La demande classique et la demande d'inférence sont servies séparément : `served` (classique, bridée par capacité+réseau) et `servedInference` (bridée par capacité GPU+chaleur).
- Contenu IA : `gpu-cluster` (Grappe GPU), `cryo-cooling` (Refroidissement cryogénique), améliorations `overclock` ; contrats `chatbot` (Inférence conversationnelle), `generative` (Modèles génératifs, SLA), `training` (Entraînement par lots, sans SLA, gros volume).
- Contenu orbital : `orbital-module` (capacité + inférence, chaleur nulle — radiateurs spatiaux), `laser-link` (réseau +400), contrat final `deepspace` (Réseau interplanétaire, SLA 99 %).

### Incidents

Définitions dans le catalogue (`incidents`) : `panne` (capacité −30 %), `canicule` (refroidissement −35 %), `pic` (demande +30 %), `surge` (électricité +60 %). Un seul incident actif, durée 20–35 s, chance `tuning.incidentChance` par seconde quand la demande est active et qu'aucun incident ne tourne, avec un délai de repli après la fin. RNG injectable : `tick(state, rng?)`. Bannière dans la scène + annonce lecteur d'écran + son.

### Succès

Fonction pure `checkAchievements(state, stats)` appelée par `tick`, `buy`, `activate`, `clickRequest`, `doPrestige`. ~26 succès (premier clic, 10 k clics, premier PC/rack, jalons, seuils de solde et de trafic, tous les contrats signés, toutes les primes encaissées, survie d'incidents, premier prestige, défis réussis…). Stockés dans la sauvegarde (`achievements`). Panneau `<dialog>` listant succès obtenus et à venir avec indice. Toasts visuels + annonce.

### Prestige « Introduction en bourse »

- Disponible dès `datacenterReady`. Parts gagnées au total : `floor(cbrt(totalGagné / 20 000))` ; à la prestige on encaisse la différence avec les parts déjà détenues.
- Effet : `revenueMultiplier = 1 + 0.05 × parts` sur toutes les recettes (contrats et clics inchangés côté taux, le multiplicateur s'applique aux contrats pro/classiques via `rate`).
- Réinitialise : solde, inventaire, améliorations, contrats, jalons d'ère, incidents. Conserve : succès, parts, statistiques cumulées, records de défis.
- Le panneau annonce explicitement ce qui est conservé et perdu avant confirmation (exigence du plan initial).

### Production hors-ligne

À la charge d'une sauvegarde portant `lastSeen`, `catchUp(state, secondes)` crédite la production des N premières secondes plafonnées à `tuning.offlineCap` (3600 s) à `tuning.offlineEfficiency` (60 %), sans échantillonnage SLA ni incident. Modale « Pendant votre absence » avec le détail. `lastSeen` écrit à chaque persistance et sur `pagehide`.

### Modes de jeu : Défis

`src/content/challenges.ts` : 5 définitions pur数据 (`id`, `name`, `briefing`, `timeLimit`, `start()`, `succeeded(state, stats, elapsed)`). Scénarios : « Premier pas » (100 CR en 3 min), « La grappe » (20 req/s servies en 8 min), « Surchauffe » (50 req/s en 6 min dans une installation surchauffée), « Le grand soir » (10 000 CR en 12 min), « Marathon SLA » (trois contrats pro conformes pendant 5 min). Le défi tourne dans un état isolé (horloge de carrière suspendue), chronomètre affiché, objectif annoncé ; record temps enregistré par défi dans `localStorage` (`racktopia.records`). Succès liés.

### Sons et visuels

- `src/ui/sound.ts` : briches WebAudio synthétisées (clic, achat, contrat, jalon, incident, succès, erreur, victoire), bouton muet persisté (`racktopia.settings`), contexte créé au premier geste utilisateur.
- Visuels : deux fonds générés (`ai-hall`, `orbital-station`) dans le style des découpes existantes, croisement de fond par ère comme `server-art` aujourd'hui ; SVG maison pour les nouvelles machines (GPU, module orbital) dans le style `pc.svg`/`rack.svg`.
- **Note d'exécution** : la génération d'images par modèle a échoué (crédits OpenRouter insuffisants, bloquant externe). Repli tenu : les deux fonds et les sprites sont des dioramas vectoriels originaux (`ai-hall.svg`, `orbital-hall.svg`, `gpu.svg`, `orbital.svg`) construits avec le langage isométrique et la palette existants, vérifiés par captures headless Chrome/CDP des quatre ères.

### Sauvegarde

Schéma 3 : ajoute `aiReady`, `victory`, `achievements`, `parts`, `prestiges`, `stats`, `incident`, `lastSeen`. `parseState` accepte 1, 2 et 3 et complète les champs manquants avec les valeurs par défaut ; les tests de reprise des versions 1/2 existants doivent passer inchangés.

## UI

- Barre supérieure : boutons « Défis », « Succès », « Statistiques », « Son ».
- Intro : frise des ères (Garage → Salle serveur → Datacenter → IA → Orbital) avec l'étape courante.
- Scène : fond par ère, bannière d'incident, jetons d'inventaire étendus.
- Dialogues natifs `<dialog>` pour Défis / Succès / Stats / Prestige / Victoire / Rattrapage hors-ligne, focus géré par le navigateur, fermeture Échap.
- Pied de page : entrée « Introduction en bourse » dès `datacenterReady`.

## Ce qui reste au builder

- Ordre exact d'implémentation et découpes de commits.
- Réglage final des nombres (prix, taux, chance d'incident) validé par les parcours simulés des tests.
- Forme visuelle des toasts et des dialogues, dans la charte existante.
