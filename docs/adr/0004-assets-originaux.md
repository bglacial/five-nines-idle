# ADR 0004 — Assets originaux, aucune licence tierce

**Statut :** accepté · **Date :** 2026-12-08

## Contexte

Le projet est partagé et hébergeable sans conditions (Pages, dépôt public). Télécharger des assets « gratuits » apporte des licences à suivre, des poids inutiles et un style hétérogène ; la génération d'images par modèle a échoué en cours de route (crédits insuffisants).

## Décision

- Visuels : SVG originaux construits avec le langage isométrique et la palette du jeu (`pc.svg`, `rack.svg`, `fan.svg`, puis `gpu.svg`, `orbital.svg`, `ai-hall.svg`, `orbital-hall.svg`) ; les découpes peintes existantes restent au format WebP.
- Audio : bouchons synthétisés en WebAudio (`src/ui/sound.ts`), aucun échantillon téléchargé.
- Polices : auto-hébergées via `@fontsource` (licence SIL ouverte).

## Conséquences

Zéro obligation d'attribution, zéro rupture de style, bundle minuscule. Coût : chaque nouveau visuel se dessine à la main ou se génère en vectoriel ; la qualité artistique repose sur la constance du langage visuel plutôt que sur des illustrations professionnelles.
