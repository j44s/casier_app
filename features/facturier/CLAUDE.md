@README.md

## Règles pour ce module

- Module sans page (ADR 0001) : jamais de `can(...)` ni de route ici ; droits (`readOnly`) et adresses arrivent en
  propriétés.
- Générique (ADR 0014) : aucune règle propre au devis, à la facture ou à l'avoir. Une condition = le module du
  document ; un champ réutilisable par plusieurs conditions = `ui/condition-fields.tsx`.
- Ne pas recopier la logique des articles ou des clients : importer leurs `application/`, `domain/` et `ui/`
  (`ArticleSheet`, `ClientFormSheet`).
- Ne pas changer la forme de `SalesDocument` sans penser aux documents déjà enregistrés (`Quote.content`) et aux
  copies de travail.
- Textes dans `src/i18n/{fr,en}.json`, puis `npm run i18n` ; les composants gardent `import type {} from "../i18n/messages"`.
