---
name: adr
description: Rédige une nouvelle décision d'architecture (ADR) dans docs/adr du projet Casier et met l'index à jour. À utiliser quand on change la structure du code, une convention, une bibliothèque ou un mode de persistance.
---

# Nouvelle ADR

1. Lire `docs/adr/README.md` (index). **Une ADR par sujet** : si une ADR traite déjà le sujet (structure, viewer,
   accueil, outillage…), la mettre à jour plutôt qu'en créer une nouvelle — décision au présent, ligne « Date »
   complétée (« modifiée le AAAA-MM-JJ : … »), alternatives écartées enrichies. Sinon, prendre le numéro suivant le
   plus grand (les numéros manquants ne sont pas réutilisés).
2. Copier `docs/adr/template.md` en `docs/adr/00XX-titre-court-en-kebab-case.md`.
3. Remplir en français, au présent, court : Contexte (le problème), Décision (ce qui est fait, avec chemins de
   fichiers et exemples), Conséquences (gains **et** coûts), Alternatives écartées.
4. Statut « Proposée » tant que l'utilisateur n'a pas validé, puis « Acceptée ». Date du jour.
5. Pas d'ADR obsolète laissée en place : si deux ADR se recouvrent, les regrouper dans la plus ancienne, supprimer
   l'autre et rediriger ses références (`ADR 00XX`, liens `docs/adr/…`) dans tout le dépôt.
6. Ajouter ou mettre à jour la ligne dans le tableau de `docs/adr/README.md`.
7. Si la décision ajoute une règle vérifiable, la faire respecter par un script (`scripts/check-architecture.mjs`) et
   la résumer dans le `CLAUDE.md` racine.
