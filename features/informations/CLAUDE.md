@README.md

## Règles pour cet écran

- Clean architecture (docs/adr/0001) : la structure des documents (sections, blocs, versions) est dans
  `domain/legal.ts` ; les textes sont dans `src/i18n/` sous `<document>.<section>.<bloc>` (ADR 0009).
- Ajouter un paragraphe ou un élément de liste : l'identifiant dans `LEGAL_DOCUMENTS` **et** le texte en fr et en
  (`npm run i18n` vérifie que les deux langues ont les mêmes clés, pas que le domaine les utilise toutes).
- Textes **fictifs** : ne jamais y mettre le nom, l'adresse, le SIREN ou les contacts d'une vraie société ; domaines
  e-mail en `.example`.
- Page ouverte à tous les rôles, invité compris (`public: true` dans `packages/core/src/routes.ts`) : pas de service,
  et rien ici ne doit supposer l'espace utilisateur (le lien vers « Données personnelles » est conditionné).
- Changer la politique des cookies : augmenter `CONSENT_VERSION` pour redemander le choix.
