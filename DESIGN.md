# DESIGN.md — Racktopia « Salle des machines »

Refonte visuelle du 2026-12-09 (branche `feat/refonte-visuelle`) : brutalisme hardware, angles vifs, palette LED sur graphite. Les décisions suivent `docs/adr/` et les lois produit (impeccable) + web-interface-guidelines.

## Couleur (stratégie : full palette, rôles LED nommés)

| Token                      | Oklch          | Rôle                                               |
| -------------------------- | -------------- | -------------------------------------------------- |
| `--page`                   | 0.13 0.012 255 | Fond graphite bleuté, grille blueprint 32 px       |
| `--panel` / `--raised`     | 0.17 / 0.21    | Surfaces empilées, ombre douce + liseré haut       |
| `--line` / `--line-strong` | 0.30 / 0.42    | Bordures visibles (brutalisme)                     |
| `--text` / `--muted`       | 0.93 / 0.70    | Texte, contraste ≥ 4.5:1                           |
| `--accent`                 | 0.86 0.19 128  | Phosphore : actions primaires, succès, progression |
| `--warning`                | 0.80 0.15 72   | Ambre : incidents, alertes, seuils SLA             |
| `--cool`                   | 0.78 0.11 215  | Cyan : info, refroidissement, événements           |
| `--danger`                 | 0.62 0.21 27   | Rouge : pertes, pénalités                          |

Interdits appliqués : pas de texte en dégradé, pas de bordure latérale colorée (les toasts ont bordure complète + fond teinté), pas de glassmorphism, pas de hero-metric marketing (le solde est une lecture d'instrument).

## Typographie

- `--display` : **Chakra Petch** 700 (titres, marque, gros nombres) — caractère technique, gaming.
- `--label` : **Barlow Condensed** 600/700 en capitales espacées (micro-labels, boutons).
- `--mono` : ui-monospace pour toute donnée (CR, req/s, compteurs), `tabular-nums`.
- Échelle figée en rem, ratio ≥ 1.25 entre niveaux ; `text-wrap: balance` sur les titres.

## Formes & profondeur

- `--radius: 0` partout (angles vifs) ; LEDs rondes uniquement (`.status-light`, glow `box-shadow`).
- Panneaux : bordure 1 px `--line`, liseré inset haut, ombre `--shadow-panel`.
- Signature : grille blueprint fixe en fond, vignette radiale, glow phosphore sur l'action primaire et les jauges.

## Motion (animate)

- Transitions nommées (jamais `transition: all`) : couleurs/bordures 120 ms, entrées 200 ms, `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)`.
- Entrées de dialogues/toasts/HUD via `@starting-style` (opacité + transform, jamais `scale(0)`).
- Press : `scale(0.97)` sous `(prefers-reduced-motion: no-preference)` seulement.
- `@media (prefers-reduced-motion: reduce)` : durées ramenées à 1 ms, transforms supprimés.
- Hover gating : `(hover: hover) and (pointer: fine)`.

## Composants clés

- Rangées boutique : liste dense, hover fond subtil, chip icône SVG, bouton prix mono.
- Jauges : 6 px, angles vifs, glow accent/ambre selon l'état.
- Dialogues natifs `<dialog>` : bordure strong, backdrop opaque, entrée 200 ms.
- Ruban d'ères : chips rectangulaires, étape courante phosphore pleine.

## Standards

- `color-scheme: dark`, `theme-color` aligné sur `--page` (#05080c), `overscroll-behavior` géré, tap-highlight neutralisé.
- axe-core : 0 violation sur garage/succès/stats/défis ; focus visible 2 px phosphore.
- Snapshots visuels rejoués sur darwin et linux (e2e Playwright).
