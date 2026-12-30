# @casier/assistance — Assistance

Paramètres d'envoi des demandes d'assistance, dans l'espace utilisateur (`/assistance`), et les deux fenêtres
ouvertes depuis le menu de l'utilisateur : « Assistance » (message libre) et « Aide et support » (formulaire guidé).
**Maquette** : aucune demande n'est vraiment envoyée ; les paramètres sont enregistrés dans le navigateur.

## Parcours

- **Paramètres** (`page.tsx`) : une carte par environnement (production, préproduction, recette, développement) :
  destinataires, préfixe de l'objet, contexte joint, texte d'aide. Brouillon local, « Enregistrer » actif seulement
  s'il y a des modifications ; au moins un destinataire par environnement. « Rétablir les valeurs par défaut »
  remet le brouillon aux valeurs d'origine (il faut ensuite enregistrer).
- **Fenêtre « Assistance »** (`ui/assistance-dialog.tsx`) : un message (10 caractères minimum) envoyé à l'assistance
  de l'environnement courant (`CURRENT_ENVIRONMENT`), avec le texte d'aide paramétré. Lien vers `/assistance`.
- **Fenêtre « Aide et support »** (`ui/support-dialog.tsx`) : destinataires, type de problème, description
  (20 caractères minimum).
- **Champ destinataires** (`RecipientsInput` de `@casier/ui`, partagé avec l’envoi d’un document par email) : chaque adresse validée devient une pastille ; suggestions
  tirées du carnet d'adresses fictif.

## Structure

```
src/
  domain/
    assistance.ts             AssistanceTarget, AssistanceSettings, DEFAULT_ASSISTANCE, withDefaults, MIN_MESSAGE
    support.ts                PROBLEMS (identifiants), Problem, MIN_DESCRIPTION, DEFAULT_SUPPORT_RECIPIENT, Contact
  infrastructure/
    assistance-repository.ts  store des paramètres, envoi simulé, carnet d'adresses
    demo-data.ts              contacts fictifs
  application/
    use-assistance-settings.ts  useAssistanceSettings() (settings + save) ; sendToAssistance, contacts
  i18n/
    fr.json, en.json          textes de l'écran (espace de noms « assistance ») ; messages.ts généré (npm run i18n)
  ui/                         assistance-dialog, support-dialog (champ destinataires : @casier/ui/components/recipients-input)
  page.tsx                    paramètres (route /assistance)
```

## Données et persistance

| Donnée     | Clé localStorage    | Portée                    |
| ---------- | ------------------- | ------------------------- |
| Paramètres | `casier.assistance` | navigateur (tous comptes) |

Côté serveur et tant que rien n'est enregistré : `DEFAULT_ASSISTANCE`. Les paramètres enregistrés sont complétés par
environnement et par champ avec les valeurs par défaut (`withDefaults`). Synchronisés entre onglets.

## Droits

Service `assistance` (`packages/core/src/services.ts`) : `read` (consulter), `update` (modifier les réglages).

## Utilisé ailleurs

- `app/src/components/shell/user-menu.tsx` : `AssistanceDialog` (`@casier/assistance/ui/assistance-dialog`) et
  `SupportDialog` (`@casier/assistance/ui/support-dialog`).
- `app/src/app/(app)/assistance/page.tsx` : route mince vers `@casier/assistance/page`.

## Migration vers une vraie API

Dans `infrastructure/assistance-repository.ts` et `application/` (ADR 0003, skill `/migration-api`) :

1. **Paramètres** : `settingsStore` devient un GET / PUT (ex. `/api/assistance/settings`). Ce sont plutôt des
   réglages d'administration (adresses par environnement) que des préférences personnelles : les rattacher au
   cabinet, et réserver la modification à `assistance.update`. Dans `useAssistanceSettings`, `useQuery` /
   `useMutation` en gardant `{ settings, save }`.
2. **Envoi** : `sendToAssistance` devient un POST (message, environnement, contexte si `attachContext`) ; le serveur
   choisit les destinataires et ajoute le préfixe d'objet. La fenêtre « Aide et support » doit aussi l'appeler
   (aujourd'hui elle n'affiche qu'un toast).
3. **Carnet d'adresses** : `contacts()` vient de l'annuaire ; supprimer `infrastructure/demo-data.ts`.

## Points d'attention

- Les paramètres sont partagés par tous les comptes du navigateur (une seule clé).
- `page.tsx` recopie les paramètres enregistrés dans le brouillon à chaque changement (`useEffect`) : ils n'arrivent
  qu'après l'hydratation.
- `SupportDialog` n'utilise pas les paramètres d'assistance : son destinataire par défaut est
  `DEFAULT_SUPPORT_RECIPIENT`.
- Les environnements viennent de `@casier/core/environments` : un nouvel environnement doit avoir sa valeur dans
  `DEFAULT_ASSISTANCE`.
