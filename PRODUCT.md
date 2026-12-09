# PRODUCT.md — Racktopia

## Product

Racktopia est un clicker/tycoon idle de gestion de datacenter, jouable dans le navigateur (PWA, hors-ligne), bilingue français/anglais. On démarre dans un garage, on automatise le traitement des requêtes, puis on traverse cinq ères : salle serveur, datacenter, Empire de l'IA, cloud orbital. Défis chronométrés, succès, prestige, événements hebdomadaires seedés et garde-fou d'équilibrage en CI complètent la boucle.

## Users

- Joueurs occasionnels de sessions de 5 à 30 minutes (transport, pause) sur mobile et desktop.
- Fans d'idle/tycoon (Cookie Clicker, Universal Paperclips, Adarkroom) qui aiment les nombres qui montent et les choix de capacity.
- Un seul joueur, pas de compte, pas de multiplayer : la progression vit dans `localStorage` et se partage par codes de sauvegarde.

## Register

`product` : l'interface sert le jeu (tableau de bord lisible, décisions rapides), le design n'est pas la marque.

## Scene sentence (thème)

Un tycoon consulte sa ferme de serveurs la nuit, dans une pièce sombre : des LED phosphore et des voyants ambrés brillent sur du graphite, le ronronnement des ventilateurs pour seule lumière. D'où le thème sombre, jamais par défaut.

## Brand & tone

- Voix : journal de bord d'un fondateur bricoleur, humour machine (« Panne matérielle », « Tempête parfaite »).
- Bilingue : fr par défaut, en optionnel ; le contenu de jeu suit le catalogue (ADR-0003).
- Jamais de superlatifs marketing : les nombres parlent.

## Anti-references

- Idles casino : confettis, sons compulsifs, pseudo-progression.
- Dashboards SaaS crème : cartes arrondies pastel, hero-metric marketing.
- Cyberpunk néon criard : le hardware reste sobre, phosphore sur graphite.

## Principes directeurs

1. Familiarité gagnée : composants standards (topbar, listes, dialogues natifs `<dialog>`), delight réservé aux moments (jalons, incidents).
2. Les nombres sont des instruments : tabular-nums, mono, échelle lisible d'un coup d'œil.
3. L'état se lit aux couleurs LED : phosphore (ok), ambre (alerte), cyan (info/refroidissement), rouge (danger).
4. Le motion raconte l'état, jamais la décoration ; `prefers-reduced-motion` honoré partout.
5. Accessibilité non négociable : axe-core à zéro violation sur quatre états, focus visible, contrastes ≥ 4.5:1.
6. Contenu piloté par catalogue : ajouter un équipement/contrat/succès ne touche ni le moteur ni l'UI.
