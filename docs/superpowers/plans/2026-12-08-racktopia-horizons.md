# Racktopia « Horizons » — Plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task (exécution native, choisie par l'utilisateur : « travaille en autonomie »). Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Prolonger Racktopia de ~45 min à plusieurs heures (ères IA et orbitale, succès, prestige, incidents, production hors-ligne) et ajouter un mode « Défis » chronométré, sans casser moteur pur ni sauvegardes existantes.

**Architecture:** Le moteur (`src/game/`) reste une fonction pure de `GameState` ; tout nouveau contenu passe par le catalogue (`src/content/`) ou des définitions pures (`src/content/challenges.ts`, `src/content/achievements.ts`). La sauvegarde passe au schéma 3 avec migration des versions 1 et 2. L'UI (`src/ui/`) étend `view.ts` et ajoute des dialogues natifs `<dialog>` ; les sons sont synthétisés en WebAudio.

**Tech Stack:** TypeScript strict (~6.0), Vite 8, node:test avec `--experimental-strip-types`, DOM natif, CSS existant.

**Spec:** [docs/superpowers/specs/2026-12-08-racktopia-horizons-design.md](../specs/2026-12-08-racktopia-horizons-design.md)

## Global Constraints

- `npm run typecheck`, `npm test`, `npm run build` verts à chaque commit.
- Moteur sans DOM ; aléa injectable (`tick(state, rng?)`).
- Sauvegardes schéma 1 et 2 chargées sans perte ; schéma courant 3.
- Montants en millièmes de crédit (`scale = 1_000`), qualité de service en dix-millièmes (`serviceScale = 10_000`).
- Français pour tous les textes visibles ; accessibilité existante respectée (focus visible, `role="status"`, `prefers-reduced-motion`).
- Identifiants stables ; jamais renommer un id existant.

## Review Focus

1. **Sauvegarde v2 chargée après migration** : toutes les nouvelles valeurs par défaut (`aiReady:false`, `parts:0`, `stats` à zéro…) — testé en T8.
2. **Incident pendant une fenêtre SLA** : l'échantillonnage continue normalement, seul le multiplicateur change — testé en T4.
3. **Prestige après victoire** : les succès et records survivent, les jalons d'ère repartent de zéro — testé en T6.
4. **Défi abandonné / temps écoulé** : l'état de carrière n'est jamais muté par un défi — testé en T9.
5. **Hors-ligne > plafond** : le rattrapage se plafonne à `tuning.offlineCap` et ne verse rien sans production positive — testé en T7.
6. **Contrat d'inférence sans capacité GPU** : demande non servie, aucune pénalité fantôme sur la capacité classique — testé en T2.

---

### Task 1 : Catalogue — nouvelles ères, incidents, exigences étendues

**Files:**

- Modify: `src/content/catalog.ts`
- Test: `test/game.test.mjs` (test « le catalogue est cohérent… »)

**Interfaces:**

- Produces: `Requirement` étendu `{ datacenterReady: true } | { aiReady: true }` ; `equipment['gpu-cluster'|'cryo-cooling'|'orbital-module'|'laser-link']` avec champ optionnel `inference?: number` ; `upgrades['overclock']` ; `contracts['chatbot'|'generative'|'training'|'deepspace']` avec champ optionnel `inference?: number` ; `export const incidents: Readonly<Record<string, Incident>>` avec `Incident = { name, message, duration, weight, capacityMultiplier?, coolingMultiplier?, demandMultiplier?, electricityMultiplier? }` ; `tuning` étendu : `aiReward: 50_000`, `victoryReward: 100_000`, `aiEquipment: 'gpu-cluster'`, `aiQuantity: 2`, `aiContracts: ['chatbot','generative']`, `victoryContract: 'deepspace'`, `incidentChance: 0.006`, `incidentCooldown: 45`, `offlineCap: 3_600`, `offlineEfficiency: 0.6`, `prestigeBonus: 0.05`.

Valeurs cataloguées :

| id                    |    prix | hausse | effets                                             | exigence                                   |
| --------------------- | ------: | -----: | -------------------------------------------------- | ------------------------------------------ |
| `gpu-cluster`         |  45 000 |    1.8 | inference 40, heat 26, electricity 11              | `{ datacenterReady: true }`                |
| `cryo-cooling`        |  20 000 |    1.7 | cooling 90, electricity 4.5                        | `{ datacenterReady: true }`                |
| `orbital-module`      | 120 000 |      2 | capacity 200, inference 60, heat 0, electricity 25 | `{ aiReady: true }`                        |
| `laser-link`          |  60 000 |    1.9 | bandwidth 400, electricity 6                       | `{ aiReady: true }`                        |
| `overclock` (upgrade) |  80 000 |      — | capacityMultiplier 1.35                            | `{ purchase: 'gpu-cluster', quantity: 2 }` |

| contrat      |       demande | taux | SLA                       | exigence                     |
| ------------ | ------------: | ---: | ------------------------- | ---------------------------- |
| `chatbot`    |  inference 25 |    3 | —                         | `{ datacenterReady: true }`  |
| `generative` |  inference 60 |  4.5 | 97 / −80 / prime 25 000   | `{ contract: 'chatbot' }`    |
| `training`   | inference 120 |  2.5 | —                         | `{ contract: 'generative' }` |
| `deepspace`  |           300 |    5 | 99 / −400 / prime 100 000 | `{ aiReady: true }`          |

Incidents : `panne` (25 s, capacity ×0.7, weight 3), `canicule` (30 s, cooling ×0.65, weight 2), `pic` (20 s, demand ×1.3, weight 3), `surge` (20 s, electricity ×1.6, weight 2), chacun avec `name` et `message` français.

- [ ] **Step 1 : Éendre le test de cohérence du catalogue** pour connaître les nouvelles exigences (`datacenterReady`, `aiReady` : acycliques comme `roomReady`), le champ `inference` (positif) et les `incidents` (duration > 0, weight > 0, multiplicateurs ∈ (0, 2]).
- [ ] **Step 2 : Lancer** `npm test` → échec (ids inconnus).
- [ ] **Step 3 : Ajouter** le contenu au catalogue selon le tableau ci-dessus ; `icon` des nouveaux équipements : `'rack'` pour gpu/orbital, `'fan'` pour cryo, `'network'` pour laser.
- [ ] **Step 4 : `npm test` et `npm run typecheck`** → verts (les anciens tests ne doivent pas bouger : `parts:0` ⇒ multiplicateur 1).
- [ ] **Step 5 : Commit** `feat: catalogue des ères IA et orbitale, incidents et exigences étendues`.

### Task 2 : Moteur — capacité d'inférence et multiplicateur de prestige

**Files:**

- Modify: `src/game/game.ts` (`GameState` + champs `aiReady`, `victory`, `parts` ; `economy`)
- Test: `test/game.test.mjs`

**Interfaces:**

- `economy(state)` renvoie en plus : `inferenceCapacity`, `inferenceDemand`, `inferenceServed`, `revenueMultiplier`, `incident: Incident | null` (celui actif d'après `state.incident`).
- Règles : `inferenceCapacity = Σ inventory[id] * item.inference` puis × `capacityMultiplier` des améliorations ; facteur thermique partagé avec la capacité classique ; `inferenceServed = min(inferenceDemand, inferenceCapacity * thermal)` ; la bande passante ne bride **pas** l'inférence ; les recettes des contrats = `delivered * (rate ?? creditsPerRequest) * revenueMultiplier` avec `revenueMultiplier = 1 + tuning.prestigeBonus * parts` ; `delivered` d'un contrat d'inférence = `contract.inference * shareInference` avec `shareInference = inferenceDemand > 0 ? inferenceServed / inferenceDemand : 0` ; les services SLA d'inférence échantillonnent `shareInference` comme les autres.

- [ ] **Step 1 : Test échouant** — état post-datacenter avec 2 `gpu-cluster` et contrats `chatbot`+`generative` : `economy(state).inferenceDemand === 85`, `inferenceServed === 80` (sans overclock), recettes `chatbot` = 25*3*1 ; puis avec `parts: 4` → `revenueMultiplier === 1.2` et recette chatbot = 90 ; sans GPU : `inferenceServed === 0` et `served` classique inchangé.
- [ ] **Step 2 : Lancer** → échec.
- [ ] **Step 3 : Implémenter** dans `economy` + champs d'état (`aiReady: false`, `victory: false`, `parts: 0` dans `newGame`).
- [ ] **Step 4 : `npm test`** → vert (dont les assertions de recettes existantes à `parts:0`).
- [ ] **Step 5 : Commit** `feat: capacité d'inférence et multiplicateur de parts`.

### Task 3 : Moteur — jalons Empire de l'IA et Cloud orbital

**Files:**

- Modify: `src/game/game.ts`
- Test: `test/game.test.mjs`

**Interfaces:**

- `aiConditions(state, stats)` → `{ clusters, contracts, served, profitable }` : clusters = `inventory[tuning.aiEquipment] >= tuning.aiQuantity` ; contracts = `tuning.aiContracts` tous signés ; served = `inferenceDemand > 0 && inferenceServed === inferenceDemand` ; profitable = `profit > 0`.
- `victoryConditions(state, stats)` → `{ contract, served, profitable }` : contrat `tuning.victoryContract` signé, `served === demand` (demande classique totale), `profit > 0`.
- `tick` pose `aiReady` (+ `tuning.aiReward` au solde, une fois) et `victory` (+ `tuning.victoryReward`, une fois), `aiReady` exige `datacenterReady`.

- [ ] **Step 1 : Test échouant** — état datacenter avec 2 clusters, chatbot+generative servis et profit > 0 : `tick` → `aiReady === true` et solde += 50 000 ; idempotent au tick suivant ; état avec `deepspace` signé et 480 req/s servies : `tick` → `victory === true`, prime 100 000 ; sans `datacenterReady`, `aiReady` reste faux même avec tout le reste.
- [ ] **Step 2-4 : Lancer, implémenter (`checkAi`, `checkVictory` près de `checkRoom`), relancer** → vert.
- [ ] **Step 5 : Commit** `feat: jalons Empire de l'IA et Cloud orbital`.

### Task 4 : Moteur — incidents aléatoires injectables

**Files:**

- Modify: `src/game/game.ts` (`GameState.incident`, `.incidentCooldown`, `tick(state, rng?)`)
- Test: `test/game.test.mjs`

**Interfaces:**

- `tick(state, rng: () => number = Math.random)` : décrémente `incident.left` (null à 0, puis `incidentCooldown = tuning.incidentCooldown`) ; sinon décrémente `incidentCooldown` ; sinon si `state.contracts.length >= 2 && stats.demand + stats.inferenceDemand > 0 && rng() < tuning.incidentChance` → incident tiré au poids (`incidents` du catalogue) avec `left = duration`, `stats.incidents + 1`.
- `economy` applique les multiplicateurs de l'incident actif à capacity / cooling / demande totale / électricité **avant** calcul du served ; la fenêtre SLA continue d'être échantillonnée normalement.

- [ ] **Step 1 : Test échouant** — `rng = () => 0` force un incident dès le tick eligible : `state.incident.id` ∈ ids, `stats.incidents === 1` ; avec `panne` (rng choix pondéré premier) la capacité effective chute de 30 % ; `rng = () => 1` jamais d'incident ; après la durée, `incident === null` et `incidentCooldown === tuning.incidentCooldown` ; le compteur de cooldown empêche un second incident immédiat.
- [ ] **Step 2-4 : Lancer, implémenter, relancer** → vert (les parcours simulés existants utilisent `tick(state)` avec `Math.random` : les incidents peuvent apparaître ! **Ajouter** aux parcours simulés l'appel `tick(state, () => 1)` pour rester déterministes).
- [ ] **Step 5 : Commit** `feat: incidents aléatoires avec RNG injectable`.

### Task 5 : Moteur — succès

**Files:**

- Create: `src/content/achievements.ts`
- Modify: `src/game/game.ts` (`GameState.achievements`, `checkAchievements`, `unlockAchievement`)
- Test: `test/game.test.mjs`

**Interfaces:**

- `Achievement = { id, name, hint, check: (state: GameState, stats: ReturnType<typeof economy>) => boolean }` ; `export const achievements: readonly Achievement[]` (~28, ids en kebab-case : `first-click`, `clicks-100`, `clicks-10k`, `first-pc`, `pc-10`, `first-rack`, `room`, `datacenter`, `ai`, `victory`, `balance-1k`, `balance-100k`, `balance-1m`, `traffic-10k`, `traffic-1m`, `traffic-100m`, `all-contracts`, `all-bonuses`, `first-bonus`, `incident-survive`, `incidents-10`, `prestige-1`, `prestige-3`, `parts-10`, `challenge-1`, `challenge-all`, `offline`, `saturated`).
- `checkAchievements(state, stats = economy(state)): string[]` — ids newly satisfaits pas déjà dans `state.achievements`.
- `grantAchievements(state, stats?): GameState` — ajoute les ids à `state.achievements` (appelé en fin de `tick`, `buy`, `activate`, `clickRequest`, `doPrestige`, `catchUp`).
- `unlockAchievement(state, id): GameState` — ajoute un id du catalogue même si son `check` est faux (défis, hors-ligne) ; no-op si inconnu ou déjà acquis.

- [ ] **Step 1 : Test échouant** — `newGame()` : `checkAchievements` → `['first-…']` vide ; après 1 `clickRequest` → `['first-click']` ; après achat d'un PC → `first-pc` ; `unlockAchievement(state, 'challenge-1')` ajoute ; idempotent ; `unlockAchievement(state, 'inconnu')` no-op.
- [ ] **Step 2-4 : Lancer, implémenter, relancer** → vert.
- [ ] **Step 5 : Commit** `feat: système de succès`.

### Task 6 : Moteur — prestige « Introduction en bourse »

**Files:**

- Modify: `src/game/game.ts`
- Test: `test/game.test.mjs`

**Interfaces:**

- `prestigeParts(state) = Math.floor(Math.cbrt(state.stats.earned / 20_000))` ; `prestigeGain(state) = max(0, prestigeParts(state) - state.parts)` ; `doPrestige(state): GameState` — no-op si `!state.datacenterReady` ou `prestigeGain === 0` ; sinon `{ ...newGame(), parts: prestigeParts(state), prestiges: state.prestiges + 1, stats: state.stats, achievements: state.achievements, lastSeen: state.lastSeen }` + `grantAchievements`.
- `stats.earned` : somme des profits positifs par tick (et primes de contrat/jalon), cumulé **y compris** à travers les prestiges ; `stats.clicks` incrémenté par `clickRequest`.

- [ ] **Step 1 : Test échouant** — état datacenter avec `stats.earned = 1_000_000 * scale` : `prestigeParts === 3`, `prestigeGain === 3` ; `doPrestige` → inventaire/contrats/jalons remis à zéro, `parts === 3`, `prestiges === 1`, achievements/stats conservés ; `economy(after).revenueMultiplier === 1.15` ; sans `datacenterReady` : no-op ; gain 0 quand parts déjà détenues.
- [ ] **Step 2 : Test parcours** — rejouer le parcours simulé « matériel » après un prestige fictif (`parts: 6`) : la salle serveur est atteinte plus vite qu'avec `parts: 0` (comparer les secondes des deux simulations, borner la seconde à la première + 20 %).
- [ ] **Step 3-4 : Lancer, implémenter, relancer** → vert.
- [ ] **Step 5 : Commit** `feat: prestige Introduction en bourse`.

### Task 7 : Moteur — production hors-ligne plafonnée

**Files:**

- Modify: `src/game/game.ts` (`GameState.lastSeen: number | null`)
- Test: `test/game.test.mjs`

**Interfaces:**

- `catchUp(state, seconds: number): { state: GameState; earned: number; seconds: number }` — `seconds = min(floor(seconds), tuning.offlineCap)` ; boucle `seconds` fois : `profit = economy(state).profit`, `balance = add(balance, profit * tuning.offlineEfficiency)`, `traffic += served`, `earned += max(0, profit) * efficiency` ; pas d'échantillonnage SLA, pas d'incident, `stats.seconds` inchangé ; `grantAchievements` une fois à la fin ; renvoie `earned` en crédits entiers et `seconds` plafonné ; `seconds <= 0` → no-op.

- [ ] **Step 1 : Test échouant** — état rentable (`blog` + 1 PC) : `catchUp(state, 120)` → `seconds === 120`, `earned === profit * 0.6 * 120` arrondi, `traffic` accru de `5 * 120` ; `catchUp(state, 10_000)` → `seconds === 3_600` ; état déficitaire → `earned === 0` et solde borné à 0 ; `catchUp(state, 0)` no-op.
- [ ] **Step 2-4 : Lancer, implémenter, relancer** → vert.
- [ ] **Step 5 : Commit** `feat: rattrapage hors-ligne plafonné`.

### Task 8 : Sauvegarde schéma 3 + migrations

**Files:**

- Modify: `src/save.ts`
- Test: `test/save.test.mjs`

**Interfaces:**

- `schemaVersion = 3` ; `parseState` accepte 1, 2, 3 : champs v3 (`aiReady`, `victory`, `achievements`, `parts`, `prestiges`, `stats`, `incident`, `incidentCooldown`, `lastSeen`) optionnels à l'entrée, complétés par défauts ; valides en sortie : booléens, `isKnownList(achievements, achievements)`, entiers sûrs ≥ 0, `stats` = 4 entiers sûrs, `incident` null ou `{ id connu, left entier > 0 }`, `lastSeen` entier ≥ 0 ou null.
- `saveGame` inchangé côté signature ; met à jour `test/save.test.mjs` : assertion `schemaVersion` → 3 ; ajout d'un cas « sauvegarde v2 complète migrée en v3 avec défauts » et d'un cas « incident inconnu rejeté ».

- [ ] **Step 1 : Mettre à jour/ajouter les tests** (migration v2→v3 avec valeurs par défaut vérifiées ; v3 round-trip complet ; incident invalide → session temporaire).
- [ ] **Step 2 : Lancer** → échec.
- [ ] **Step 3 : Implémenter** la migration dans `parseState`.
- [ ] **Step 4 : `npm test`** → vert (les strings v1/v2 existantes doivent se charger).
- [ ] **Step 5 : Commit** `feat: sauvegarde schéma 3 avec migrations v1/v2`.

### Task 9 : Mode Défis — définitions et bot de test

**Files:**

- Create: `src/content/challenges.ts`
- Modify: `test/game.test.mjs`
- Test: `test/game.test.mjs`

**Interfaces:**

- `Challenge = { id, name, briefing, timeLimit, start: () => GameState, succeeded: (state, stats, elapsed) => boolean }` ; `export const challenges: readonly Challenge[]` :
  - `premier-pas` « Premier pas » — 180 s — démarrer à 0 — gagner 100 CR de solde.
  - `la-grappe` « La grappe » — 480 s — démarrer avec `blog`+`shop` signés, 300 CR — servir 20 req/s.
  - `surchauffe` « Surchauffe » — 360 s — démarrer salle-ready-like : 4 PC + 3 racks, chaleur > refroidissement, 2 000 CR — servir 50 req/s.
  - `grand-soir` « Le grand soir » — 720 s — démarrer roomReady avec 2 000 CR et `blog`+`shop`+`video` signés — encaisser 10 000 CR de profit cumulé (`stats.earned` delta ? non : solde ≥ 10 000 + dépenses ? utiliser `state.balance >= 10_000 * scale` au départ 2 000 → objectif solde 12 000 ? **Décision :** objectif `state.balance >= 12_000 * scale` au départ 2 000 CR, soit 10 000 gagnés).
  - `marathon-sla` « Marathon SLA » — 300 s — démarrer datacenter-ready avec matériel suffisant pour servir 180 req/s et les 3 contrats pro signés — `certifiedServices(stats) === 3` et les trois fenêtres conformes (`awardedContracts` contient les 3).
- Test bot : pour `premier-pas` et `la-grappe`, script cliquer/acheter jusqu'à succès < timeLimit ; pour les trois autres, vérifier `succeeded(start(), economy(start()), 0) === false` et que la condition devient vraie sur un état construit à la main (ex. `marathon-sla` : 60 ticks → `succeeded` vrai).

- [ ] **Step 1 : Tests échouants** (bot + invariants : `timeLimit > 0`, ids uniques, `start()` valide selon `parseState`-like minimal).
- [ ] **Step 2-4 : Implémenter `challenges.ts`, relancer** → vert.
- [ ] **Step 5 : Commit** `feat: définitions des défis chronométrés`.

### Task 10 : UI — ères, incidents, inférence, toasts, scène

**Files:**

- Modify: `index.html`, `src/ui/view.ts`, `src/style.css`
- Create: `src/assets/ai-hall.svg`, `src/assets/orbital-hall.svg`, `src/assets/gpu.svg`, `src/assets/orbital.svg`

**Interfaces:**

- `view.render` gère : frise d'ères (5 jetons, `aria-current="step"`), bannière d'incident (`#incident-banner` avec nom + message + secondes restantes), lecture « Inférence servie / demande » dans la télémétrie (visible dès qu'un contrat d'inférence existe ou `aiReady`), fond de scène par ère (`era-0..era-3` classes sur `#scene`, croisiements comme `server-art`), jetons d'inventire étendus (`gpu`, `orbital`), props de machine `gpu`/`orbital` visibles selon l'ère, `view.toast(title, message)` (conteneur `#toasts`, `aria-live="polite"`, auto-retrait 4 s, respect `prefers-reduced-motion`).
- SVG : dioramas isométriques découpés dans la palette existante (fond `#0c111a`, acier `#4c5152`→`#1e2a32`, LEDs `#97d1ac`/`#ceab65`) ; `gpu.svg` (nœud GPU large, ailettes, LEDs vertes) et `orbital.svg` (rack fuselé avec hublot étoilé) dans le style des matrices isométriques de `rack.svg`.

- [ ] **Step 1 : Créer les 4 SVG** et les référence dans le CSS.
- [ ] **Step 2 : Étendre `index.html`** (frise, bannière, ligne inférence, conteneur toasts, dialogues vidés — remplis en T11).
- [ ] **Step 3 : Étendre `view.ts`/`style.css`** selon les interfaces ; `npm run typecheck` + `npm run build` verts ; vérification visuelle via `npm run preview` + capture navigateur.
- [ ] **Step 4 : Commit** `feat: UI des ères IA et orbitale, incidents, inférence, toasts`.

### Task 11 : UI — dialogues (défis, succès, stats, prestige, hors-ligne, victoire) et barre supérieure

**Files:**

- Modify: `index.html`, `src/ui/view.ts` (ou nouveau `src/ui/dialogs.ts`), `src/main.ts`, `src/style.css`
- Create: `src/ui/sound.ts`, `src/ui/dialogs.ts`

**Interfaces:**

- `createSound(settings: { muted: boolean }): { play(name): void; setMuted(m: boolean): void }` — noms : `click`, `buy`, `contract`, `milestone`, `incident`, `achievement`, `error`, `victory`, `challenge` ; bouchons WebAudio (oscillateur + envelope), contexte péré au premier geste ; préférence persistée `racktopia.settings`.
- `createDialogs(...)` : liste des défis (record temps par défi depuis `racktopia.records`, bouton Lancer), grille des succès (obtenus/non avec indice), statistiques (clics, requêtes, temps de jeu, incidents, prestiges, parts), panneau prestige (gain de parts, liste conservé/perdu, confirmation), modale hors-ligne (durée + crédits gagnés), modale victoire (stats + Continuer / Prestige).
- `main.ts` : interrupteur de mode — quand un défi tourne, l'horloge de carrière est suspendue et le tick porte l'état du défi avec `rng = () => 1` et un compteur `elapsed` ; succès du défi → record + `unlockAchievement('challenge-1'|'challenge-all')` sur l'état de carrière + toast ; échec/abandon → retour carrière ; `catchUp` au chargement avec modale ; sons branchés sur clic/achat/contrat/jalon/incident/succès/victoire ; boutons `#btn-challenges`, `#btn-achievements`, `#btn-stats`, `#btn-sound` dans la topbar ; entrée prestige dans le footer dès `datacenterReady`.
- `save.ts` : `loadRecords()/saveRecords(map)` pour `racktopia.records`.

- [ ] **Step 1 : `sound.ts` + persistance muet** ; test node du module ? (DOM requis → pas de test node ; vérif manuelle preview).
- [ ] **Step 2 : `dialogs.ts`** avec les 6 panneaux ; câblage main.ts ; `npm run typecheck`/`build` verts ; parcours preview : lancer « Premier pas », réussir, vérifier record + succès.
- [ ] **Step 3 : Commit** `feat: modes de jeu, dialogues, sons et prestiges côté UI`.

### Task 12 : Documentation et vérification finale

**Files:**

- Modify: `README.md`, `PLAN-DE-DEVELOPPEMENT.md` (section « après certification »), `docs/superpowers/specs/…-design.md` (note : génération d'images bloquée par crédits → visuels vectoriels originaux).
- Test: parcours simulés mis à jour (durées réelles des ères IA/orbitale dans les diagnostics de test).

- [ ] **Step 1 : Test parcours complet** zéro → victoire en simulation (bot scripté) avec diagnostic des durées par ère ; borner victoire < 3 h simulées.
- [ ] **Step 2 : Mettre à jour README** (nouvelles sections : ères, défis, succès, prestige, hors-ligne, sons) et PLAN-DE-DEVELOPPEMENT.
- [ ] **Step 3 : `npm run typecheck && npm test && npm run build`** → tout vert ; commit final `docs: documentation des ères Horizons`.
