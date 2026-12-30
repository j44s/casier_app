# 0007. README, CLAUDE.md et skills par écran

- Statut : Acceptée
- Date : 2026-12-11

## Contexte

Le code est écrit en grande partie avec Claude Code et sera migré vers une vraie application. Il faut que l'on
retrouve vite, humain ou agent, ce que fait un écran, d'où viennent ses données et ce qu'il faut changer pour le
brancher sur une API.

## Décision

- Chaque écran a un `README.md` (pour les humains) avec toujours les mêmes sections : rôle, parcours, structure,
  données et persistance, droits, dépendances, **migration**, points d'attention.
- Chaque écran a un `CLAUDE.md` court (pour les agents), chargé automatiquement quand Claude travaille dans le dossier :
  il importe le README (`@README.md`) et ne liste que les règles et pièges propres à l'écran.
- Le `CLAUDE.md` de la racine importe `AGENTS.md` et rappelle les conventions communes.
- Les gestes répétitifs sont des skills de projet dans `.claude/skills/` (nouvel écran, store, migration API,
  conventions React et TypeScript, capture d'écran, ADR).
- Les décisions qui structurent le code sont des ADR dans `docs/adr/`.

## Conséquences

- Mettre à jour le README de l'écran fait partie de toute modification qui change son comportement ou ses données.
- Les CLAUDE.md doivent rester courts : ils sont chargés dans le contexte à chaque session.
