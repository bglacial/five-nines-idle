# ADR 0001 — Moteur pur et RNG injectable

**Statut :** accepté · **Date :** 2026-12-08

## Contexte

Le jeu doit rester testable sans navigateur (les parcours simulés de 86 minutes de partie tiennent dans des tests node) tout en offrant du hasard en jeu (incidents). Un `Math.random`Called` direct dans le moteur rendrait ces parcours non déterministes et impossibles à borner.

## Décision

- `src/game/` n'importe ni DOM ni horloge système : l'état est immuable, les actions sont des fonctions pures.
- Tout point d'aléa reçoit un générateur par défaut paramétrable : `tick(state, rng = Math.random)`.
- Les tests passent `() => 1` (jamais d'incident) ou `() => 0` (incident forcé) pour rester reproductibles.

## Conséquences

Les parcours de simulation sont déterministes et mesurables ; les incidents réels restent possibles en jeu. Coût : une signature d'API supplémentaire et la discipline de ne jamais lire de source externe dans le moteur.