@README.md

## Règles

- Aucun import de react, next, node:* ni d'un autre paquet @casier : ce paquet est le socle (i18next est permis).
- Un texte commun à plusieurs paquets va dans `src/i18n/fr.json` et `en.json`, puis `npm run i18n` (ADR 0009).
- Fonctions pures, testables ; pas de `new Date()` caché quand une fonction peut recevoir `now`.
- Ajouter un service : `SERVICE_IDS` + `SERVICES` dans services.ts (skill `/nouvel-ecran`).
