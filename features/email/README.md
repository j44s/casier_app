# @casier/email — E-mails

Boîte e-mail du compte connecté, dans l'espace entreprise (`/emails`), et ses réglages dans l'espace utilisateur
(`/reglages-emails`). **Maquette** : aucun e-mail n'est vraiment envoyé ni reçu ; tout est enregistré dans le
navigateur.

## Parcours

- **Boîte** (`page.tsx` → `ui/mailbox.tsx`) : liste et détail côte à côte (ou liste seule, selon les réglages).
  Sélecteur de dossier ou de libellé, recherche, filtres rapides (non lus, suivis, pièces jointes, période),
  actions groupées, regroupement par date.
- **Détail** (`ui/email-detail.tsx`) : archiver, indésirable, supprimer, non lu, libellés, suivre ; répondre et
  transférer (`ui/composer-dialog.tsx`).
- **Lien direct** : `/emails?filtre=non-lus` ouvre la boîte de réception avec le filtre « Non lus » (raccourci de
  l'accueil) ; le paramètre est retiré de l'adresse une fois appliqué.
- **Nouveau message** : bouton dans l'en-tête de la liste sur grand écran, bouton flottant sur tablette et mobile.
- **Actualiser** : simule l'arrivée d'un message, trié par les règles ; la réponse automatique part si elle est active.
- **Réglages** (`settings-page.tsx` → `ui/email-settings-panel.tsx`) : affichage, règles de tri, libellés,
  expéditeurs bloqués, signature, réponse automatique. Chaque section a une ancre `#email-<section>`.

## Structure

```
src/
  domain/
    email.ts               Email, Person, Label, dossiers, sizeOf (valeur + unité), snippetOf
    settings.ts            EmailSettings, règles de tri : applyRules, ruleMatches, describeRule (identifiants),
                           DEFAULT_SETTINGS
    mailbox.ts             opérations pures sur une boîte : ajout, déplacement, réception, application des règles
  infrastructure/
    email-repository.ts    stores (réglages, boîte par compte), envoi et relève simulés, carnet d'adresses
    demo-data.ts           e-mails, contacts et messages entrants fictifs
  application/
    use-emails.ts          useEmails() : boîte du compte connecté + actions ; contacts()
    use-email-settings.ts  useEmailSettings() : réglages + update / reset
  ui/                      mailbox, email-detail, composer-dialog, email-actions, email-settings-panel, label-chip
  i18n/                    fr.json, en.json : textes de l'écran (espace `email`, ADR 0009) ; messages.ts généré
  page.tsx                 boîte (route /emails)
  settings-page.tsx        réglages (route /reglages-emails)
```

## Données et persistance

| Donnée   | Clé localStorage              | Portée                    |
| -------- | ----------------------------- | ------------------------- |
| Boîte    | `casier.email.v1.<accountId>` | par compte                |
| Réglages | `casier.email.settings`       | navigateur (tous comptes) |

La boîte est vide côté serveur ; au premier accès dans le navigateur, la boîte de démonstration est créée (dates
relatives à maintenant) et enregistrée tout de suite.

## Droits

Service `email` (`packages/core/src/services.ts`) : `read` (voir la boîte), `create` (écrire), `update` (classer,
libellés, réglages), `delete` (supprimer).

## Utilisé ailleurs

- `app/src/components/shell/app-sidebar.tsx` : `useEmails().unreadCount` pour la pastille « E-mails ».

## Migration vers une vraie messagerie

Tout se passe dans `infrastructure/email-repository.ts` et `application/` (ADR 0003, skill `/migration-api`) :

1. **Boîte** : remplacer `mailboxOf` par des appels à l'API (liste paginée par dossier, PATCH pour lu / suivi /
   dossier / libellés, DELETE). Dans `use-emails.ts`, passer à `useQuery` / `useMutation` en gardant le même retour
   (`emails`, `unreadCount`, actions).
2. **Envoi** : `sendMail` devient un POST ; le message envoyé revient du serveur.
3. **Réception** : `fetchIncoming` disparaît ; les nouveaux messages arrivent par la liste (rafraîchissement ou push).
   `applyRules` et la réponse automatique doivent alors s'exécuter **côté serveur** (`domain/settings.ts` et
   `domain/mailbox.ts` sont réutilisables tels quels).
4. **Réglages** : `settingsStore` devient un GET / PUT des préférences de l'utilisateur (aujourd'hui partagées par
   tous les comptes du navigateur : à rattacher au compte).
5. Supprimer `infrastructure/demo-data.ts`. Le carnet d'adresses (`contacts`) vient de l'annuaire.

## Textes et langue

Tous les textes de l'interface sont dans `src/i18n/` (`npm run i18n` après modification). Le domaine renvoie des
identifiants (`RULE_FIELDS`, actions de `describeRule`, unité de `sizeOf`) que l'interface traduit. Restent en
français, comme données : les e-mails de démonstration et les réglages par défaut enregistrés (noms des libellés,
objet et message de la réponse automatique), que l'utilisateur peut modifier.

## Points d'attention

- Les pièces jointes ne sont que des métadonnées (nom, taille) : rien n'est téléchargeable.
- Expéditeurs bloqués : un message bloqué va dans « Indésirables », avant toute autre règle.
- Les libellés supprimés sont retirés des messages par `dropLabel`.
