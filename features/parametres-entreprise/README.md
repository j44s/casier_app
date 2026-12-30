# @casier/parametres-entreprise — Paramètres de l'entreprise

Fiche et réglages de l'entreprise courante, dans l'espace entreprise (`/parametres-entreprise`), en quatre onglets.
**Maquette** : tout est enregistré dans le navigateur, une entrée par entreprise ; aucune invitation, aucun e-mail
n'est vraiment envoyé.

## Parcours

L'onglet actif suit l'ancre de l'URL : aucune (Entreprise), `#collecte`, `#proprietaires`, `#invites`.

- **Entreprise** (`ui/company-tab.tsx`) : sections Identité, Adresse et coordonnées, Fiscalité, Informations
  bancaires (IBAN masqué), Statut et immatriculation. Chaque section se modifie dans un panneau latéral, avec
  contrôle des champs (code postal, téléphone, NAF, TVA proposée depuis le SIRET, IBAN clé 97, BIC). Les champs
  obligatoires manquants (selon la catégorie commerçant / artisan / autre) sont comptés sur l'onglet.
- **Collecte et classement** (`ui/collect-tab.tsx`) : adresse e-mail de collecte (`<alias>@collecte.casier.app`),
  adresse de l'imprimante virtuelle (régénérable), renommage et classement automatiques.
- **Propriétaires** (`ui/owners-tab.tsx`) : gérants et associés du coffre ; ajout, modification, retrait (avec
  annulation), demande de vérification du profil, accès aux autres dossiers de la personne.
- **Invités** (`ui/guests-tab.tsx`) : accès limités (consultation, téléchargement, modification), avec date
  d'expiration ; invitation, modification, retrait (avec annulation).

## Structure

```
src/
  domain/
    company.ts               CompanySettings (CompanyInfo, Collect, Owner, Guest), LEGAL_FORMS, CATEGORIES,
                             OWNER_ROLES, ACCESS_LEVELS (identifiants), COLLECT_DOMAIN, printerUrl
    validation.ts            isPhone, isNaf, isVat, isBic, formatSiret, vatFromSiret, missingFields (renvoie des
                             noms de champs : RequiredField) ; code postal et IBAN : @casier/core (validation, iban)
  infrastructure/
    company-repository.ts    store par entreprise (settingsOf), nouveau jeton d'imprimante
    demo-data.ts             paramètres de départ fictifs par entreprise (SIRET valide, TVA, adresse…)
  application/
    use-company-settings.ts  useCompanySettings(companyId) : settings (null côté serveur), update, newToken
  ui/
    company-tab, collect-tab, owners-tab, guests-tab
    parts.tsx                briques des onglets : YesNo, Note ; le reste vient de @casier/ui/custom
                             (edit-sheet, section-card, copy-button, switch-field, segmented, choice-cards,
                             confirm-dialog, status-badge)
  i18n/                      fr.json, en.json (espace « parametres-entreprise »), messages.ts généré
  page.tsx                   onglets (route /parametres-entreprise)
```

## Données et persistance

| Donnée                     | Clé localStorage                | Portée         |
| -------------------------- | ------------------------------- | -------------- |
| Paramètres de l'entreprise | `casier.entreprise.<companyId>` | par entreprise |

`null` côté serveur (la page affiche un squelette) ; au premier accès dans le navigateur, les paramètres de départ
(`seedSettings`) sont créés et enregistrés tout de suite, ce qui fige le jeton d'imprimante aléatoire. Format JSON :
`{ info, collect, owners, guests }` (`CompanySettings`). Synchronisé entre onglets. `info.logo` (facultatif, image
en data URL réduite à 480 × 240 px) est déposé depuis le générateur de documents de vente (`@casier/facturier`) et
repris sur les devis et factures ; absent des fiches enregistrées avant lui.

## Droits

Service `parametres-entreprise` (`packages/core/src/services.ts`) : `read` (consulter), `create` (ajouter des
propriétaires, inviter), `update` (modifier la fiche, la collecte et les accès), `delete` (retirer des propriétaires
et des invités). Sans `update`, les boutons « Modifier » disparaissent (lecture seule).

## Utilisé ailleurs

- `app/src/app/(app)/parametres-entreprise/page.tsx` : route mince vers `@casier/parametres-entreprise/page`.

## Migration vers une vraie API

Dans `infrastructure/company-repository.ts` et `application/` (ADR 0003, skill `/migration-api`) :

1. **Fiche** : `GET /api/entreprises/<id>/parametres` et un `PATCH` par section (identité, fiscalité, banque…) ;
   les contrôles de `domain/validation.ts` sont à refaire côté serveur (réutilisables tels quels). Le SIRET, la TVA
   et le NAF pourraient venir de l'API Sirene.
2. **Collecte** : l'alias doit être unique (contrôle serveur) ; `newPrinterToken` devient un POST qui régénère le
   jeton côté serveur et invalide l'ancien.
3. **Propriétaires et invités** : ressources à part (`POST` / `PATCH` / `DELETE`), qui envoient les vraies
   invitations et demandes de vérification ; l'expiration des invités est appliquée par le serveur. L'« Annuler »
   des toasts devient une nouvelle requête (ou une suppression différée).
4. Dans `useCompanySettings`, `useQuery` / `useMutation` en gardant `{ settings, update, newToken }` (`settings`
   null pendant le chargement : la page affiche déjà son squelette). Supprimer `infrastructure/demo-data.ts`.

## Points d'attention

- `update` reçoit une fonction `(settings) => settings` : les onglets renvoient toujours la section entière
  (`info`, `collect`, `owners` ou `guests`).
- Les onglets ont une `key` par entreprise : changer d'entreprise remet leurs brouillons à zéro.
- L'IBAN est vide au départ et masqué à l'affichage (`maskIban`).
- Textes (ADR 0009) : tous dans `src/i18n/fr.json` et `en.json`, puis `npm run i18n`. Le domaine ne renvoie que des
  identifiants (catégories, fonctions, niveaux d'accès, champs manquants) ; les onglets les traduisent
  (`categories.<id>`, `owners.roles.<id>`, `guests.access.<id>`, `fields.<champ>`). Les messages de contrôle de saisie
  sont traduits dans `ui/` (`company.errors.<champ>`).
- `Category` (commerçant, artisan, autre) détermine les champs obligatoires (`missingFields`) : RCS pour un
  commerçant, répertoire des métiers et assurance pour un artisan.
