# Contribuer à Racktopia

## Lancer le projet

```sh
npm ci
npm run dev        # serveur de développement Vite
npm run preview    # sert le build statique de dist/
```

## Vérifier un changement

```sh
npm run typecheck    # tsc --noEmit sur src ET test
npm test             # node:test sur test/*.test.ts (moteur, catalogue, horloge, sauvegardes, défis)
npm run lint         # eslint (typescript-eslint recommended)
npm run format:check # prettier --check
npm run test:ui      # vitest + happy-dom : view, dialogues, i18n
npm run test:e2e     # playwright : parcours, défi, régression visuelle
npm run a11y         # audit axe-core sur quatre états d'interface
npm run balance      # harnais d'équilibrage : temps de jalon par paramètre
npm run verify       # enchaîne toutes les vérifications ci-dessus
npm run build        # typecheck + vite build --base=./
```

Un changement d'interface passe par `npm run verify` puis `npm run test:e2e` ; un changement
d'équilibrage par `npm run balance`. Le service worker (`public/sw.js`) se met à jour en
network-first sur la page : incrémente sa constante `CACHE` à chaque release d'assets.

`npm run format` et `npm run lint:fix` réécrivent ce qui doit l'être. Le style est figé par `.prettierrc.json` : sans point-virgule, guillemets simples, largeur 120.

## Conventions

- **Moteur d'abord.** Toute mécanique de jeu se teste dans `src/game/` sans DOM : les tests construisent des états, exécutent les actions et comparent des nombres. L'aléa passe toujours par un RNG injectable (ADR 0001).
- **Contenu = données.** Équipements, contrats, améliorations, incidents, succès, défis et journal vivent dans `src/content/` ; les formules restent dans le moteur (ADR 0003). Les identifiants ne se renommeront jamais.
- **Sauvegardes.** Tout nouveau champ d'état est optionnel à la lecture et validé avec un défaut ; les versions antérieures doivent se charger (ADR 0002). Un test de migration accompagne le lot.
- **Accessibilité.** Boutons natifs, focus visible, annonces via `#announcement`, respect de `prefers-reduced-motion`. Un écran neuf se vérifie au clavier et à 360 px de large.
- **Assets.** Visuels vectoriels originaux dans le langage isométrique existant, sons synthétisés (ADR 0004). Pas d'asset téléchargé sous licence.
- **Commits.** Un lot = un commit cohérent, message en français au présent (« feat: … », « fix: … », « test: … », « docs: … »).

## Décisions structurantes

Les choix d'architecture sont consignés dans [`docs/adr/`](docs/adr/) : moteur pur et RNG injectable, schéma de sauvegarde migrant, catalogue pilote le contenu, assets originaux. Le plan et la spec du lot « Horizons » tiennent dans `docs/superpowers/`.
