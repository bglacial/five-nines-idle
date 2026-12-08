# ADR 0003 — Le catalogue pilote le contenu, le moteur porte les règles

**Statut :** accepté · **Date :** 2026-12-08

## Contexte

Les ères successives (salle serveur, datacenter, IA, orbital) ont chacune ajouté équipements, contrats, jalons et incidents. Dupliquer la logique pour chaque ère ferait diverger l'équilibrage et les tests.

## Décision

- `src/content/catalog.ts` (et `achievements.ts`, `challenges.ts`, `journal.ts`) ne contiennent que des données : prix, hausses, capacités, chaleur, électricité, demandes, seuils, exigences, textes.
- Les formules (capacité effective, répartition au prorata, fenêtres SLA, primes, parts de prestige) vivent uniquement dans `src/game/game.ts`.
- Les identifiants sont stables : un lot peut renommer ou recoter, jamais re-identifier. Une exigence neuve s'ajoute comme variante de `Requirement`, validée par le test de cohérence du catalogue (unicité, acyclicité, valeurs bornées).

## Conséquences

Ajouter un équipement ou un contrat = une ligne de catalogue dans la majorité des cas. Coût : le moteur doit connaître chaque _variante_ d'exigence ; le test de cohérence garde l'ensemble honnête.
