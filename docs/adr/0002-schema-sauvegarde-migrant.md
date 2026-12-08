# ADR 0002 — Schéma de sauvegarde migrant

**Statut :** accepté · **Date :** 2026-12-08

## Contexte

La progression vit dans `localStorage`. Chaque lot de contenu ajoute des champs (ère IA, prestige, succès, incidents). Casser les sauvegardes existantes à chaque lot serait impardonnable pour un jeu idle joué sur le long terme.

## Décision

- Un `schemaVersion` entier dans le JSON sauvegardé ; le schéma courant est 3.
- `parseState` accepte 1, 2 et 3 : les champs absents reçoivent leurs valeurs par défaut, les champs présents sont validés (entiers sûrs, identifiants connus, fenêtres SLA bornées).
- Toute sauvegarde invalide ouvre une session temporaire qui **préserve l'original** jusqu'à réinitialisation confirmée.
- Les données hors carrière (records de défis, préférence son) vivent dans des clés séparées et ne bloquent jamais la partie.

## Conséquences

Ajouter un champ = l'ajouter en optionnel validé avec défaut, jamais en obligatoire. Coût : une matrice de tests de migration par lot (voir `test/save.test.ts`).
