---
name: verifier
description: Vérifie une modification du projet Casier avant de la rendre — formatage, versions, architecture, types, code mort, routes qui répondent, capture. À lancer à la fin de chaque tâche qui touche au code.
---

# Vérifier une modification

Depuis la racine `/Users/j.supplis/Desktop/casier-next` :

1. **Formatage et lint** : `npm run fmt -- <chemins>`, puis `npm run lint`.
2. **Tout d'un coup** : `npm run typecheck` (versions du catalog, `scripts/check-architecture.mjs`, puis `tsc` de chaque
   paquet via `vp run`, avec cache). Filtrer : `npm run typecheck 2>&1 | grep -E "error TS|Architecture|vp run"`.
3. **Code mort** (après une suppression ou un déplacement) : `npm run deadcode` ; supprimer les « MORT », retirer
   `export` des « interne » dans le code touché.
4. **Routes** (le serveur de dev tourne souvent déjà sur :3000 ; ne pas le relancer) :
   `curl -s -o /dev/null -w "%{http_code}\n" -b casier-session=adherent localhost:3000/<route>` → 200.
5. **Écran** : skill `/capture-ecran` (clair 1440 px et sombre 390 px), regarder l'image : débordement horizontal,
   textes coupés, contraste, états vides.
6. **Documentation** : si le comportement, les données ou les clés localStorage changent, mettre à jour le README de
   l'écran (et une ADR si c'est une décision de structure : skill `/adr`).

Dans le compte rendu : dire ce qui a été vérifié et comment, et ce qui ne l'a pas été.
