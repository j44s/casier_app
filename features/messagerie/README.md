# @casier/messagerie — Messagerie

Messagerie instantanée entre l'entreprise et son cabinet, dans l'espace entreprise (`/messagerie`), et ses réglages
dans l'espace utilisateur (`/reglages-messagerie`), où les collaborateurs du cabinet voient aussi les conversations de
toutes les entreprises. **Maquette** : aucun message ne part vraiment ; tout est enregistré dans le navigateur et le
cabinet répond automatiquement.

## Parcours

- **Conversations de l'entreprise** (`page.tsx` → `ui/messagerie-app.tsx`) : conversations de l'entreprise ouverte
  dans la barre latérale ; liste à gauche (toutes / non lues, recherche), fil ouvert à droite (`ui/inbox.tsx`). La
  conversation ouverte et le filtre sont dans l'adresse (`?conversation=…&filtre=non-lues`). Sur mobile, la liste et le
  fil s'affichent l'un après l'autre.
- **Fil** (`ui/thread.tsx`) : messages groupés par jour (`ui/message-list.tsx`), accusé de lecture (« Envoyé » /
  « Lu »), « en train d'écrire… », réponses rapides quand l'autre partie attend une réponse, aperçu des pièces jointes dans le viewer plein écran des fichiers (lecture seule).
- **Saisie** (`ui/composer.tsx`) : Entrée envoie, Maj + Entrée va à la ligne. Pièces jointes depuis « Fichiers »
  (`ui/document-picker.tsx`) ou depuis l'ordinateur (importées dans « Documents à classer »).
- **Nouvelle conversation** (`ui/new-conversation-dialog.tsx`) : interlocuteur du cabinet, objet, premier message.
  Bouton à droite des onglets « Toutes / Non lues » sur grand écran, bouton flottant sur tablette et mobile (comme
  les e-mails).
- **Réponse simulée** : après chaque envoi de l'entreprise, le cabinet « écrit » puis répond (une seule fois pour une
  rafale de messages) et les messages passent à « Lu ».
- **Réglages** (`settings-page.tsx`) : onglet « Toutes les entreprises » (`ui/cabinet-inbox.tsx`, collaborateurs avec
  le service `messagerie-cabinet` : filtre par entreprise, réponses au nom de l'interlocuteur) et onglet « Réglages »
  (`ui/preferences-panel.tsx` : disposition des messages, avec aperçu). L'onglet est dans l'adresse (`#reglages`).

## Structure

```
src/
  domain/
    conversation.ts            Contact, Message, Conversation, Perspective ; non lus, tri, lecture, nouveaux messages ;
                               QUICK_REPLIES (identifiants des réponses rapides)
    preferences.ts             MessageriePreferences, DEFAULT_PREFERENCES, parsePreferences, directionOf (sens de lecture)
  infrastructure/
    messagerie-repository.ts   stores (conversations, « en train d'écrire », préférences), réponse simulée, annuaire
    demo-data.ts               interlocuteurs du cabinet, clients des entreprises, conversations de départ, réponses
  application/
    use-messagerie.ts          useMessagerie({ perspective, companyId }) : conversations, non lus, send / markRead /
                               create ; contacts(), contactById(), clientOf()
    use-messagerie-preferences.ts  useMessageriePreferences() ; useReadingDirection() (langue du navigateur)
  i18n/
    fr.json, en.json           textes de l'écran (espace de noms « messagerie ») ; messages.ts généré (npm run i18n)
  ui/                          messagerie-app, inbox, thread, message-list, composer, document-picker,
                               new-conversation-dialog, cabinet-inbox, preferences-panel, contact-avatar
  page.tsx                     conversations de l'entreprise (route /messagerie)
  settings-page.tsx            toutes les entreprises + réglages (route /reglages-messagerie)
```

## Données et persistance

| Donnée                  | Clé localStorage                | Portée                              |
| ----------------------- | ------------------------------- | ----------------------------------- |
| Conversations           | `casier.messagerie.v2`          | navigateur (toutes les entreprises) |
| Préférences d'affichage | `casier.messagerie.preferences` | navigateur (tous comptes)           |
| « En train d'écrire… »  | — (mémoire)                     | onglet                              |

Les conversations sont vides côté serveur ; au premier accès dans le navigateur, les conversations de démonstration
sont créées (dates relatives à maintenant) et enregistrées tout de suite. Les pièces jointes ne stockent que
`{ itemId, name, size }` : le fichier lui-même est dans « Fichiers » (`@casier/documents`).

## Droits

- Service `messagerie` (`packages/core/src/services.ts`) : `read` (voir les conversations), `create` (écrire et
  démarrer des conversations ; sans lui, le fil est en lecture seule).
- Service `messagerie-cabinet` (collaborateurs seulement) : `read` (onglet « Toutes les entreprises »), `create`
  (répondre aux entreprises).

## Utilisé ailleurs

- `app/src/components/shell/app-sidebar.tsx` : `useMessagerie({ companyId }).unreadCount` pour la pastille
  « Messagerie ».
- `features/accueil/src/application/use-dashboard.ts` : nombre de messages non lus sur l'accueil.
- Dépend de `@casier/documents` : `useItems` (pièces jointes et aperçu), `useUploadFile` (import depuis l'ordinateur),
  `DocumentViewer`, `ExtensionIcon`, `formatBytes` / `formatDate`.

## Migration vers une vraie messagerie

Tout se passe dans `infrastructure/messagerie-repository.ts` et `application/` (ADR 0003, skill `/migration-api`) :

1. **Conversations** : remplacer `conversationsStore` par `GET /conversations?companyId=…` (côté cabinet : toutes les
   entreprises suivies). Dans `use-messagerie.ts`, passer à `useQuery` / `useMutation` en gardant le même retour
   (`conversations`, `unreadCount`, `typing`, `send`, `markRead`, `create`).
2. **Envoi** : `send` devient `POST /conversations/:id/messages` ; `create`, `POST /conversations`. Le message (id,
   date) revient du serveur ; les fonctions de `domain/conversation.ts` (`readByCabinet`, `markReadBy`…) peuvent servir
   côté serveur.
3. **Lecture** : `markRead` devient `POST /conversations/:id/read` ; l'accusé « Lu » est calculé par le serveur.
4. **Temps réel** : `scheduleReply` et `typingStore` disparaissent ; les nouveaux messages et l'indicateur « en train
   d'écrire » arrivent par WebSocket ou SSE (invalidation de la requête).
5. **Annuaire** : `contacts()`, `contactById()` et `clientOf()` viennent de l'API (interlocuteurs de l'entreprise,
   utilisateurs des entreprises). Supprimer `infrastructure/demo-data.ts`.
6. **Préférences** : `preferencesStore` devient un GET / PUT des préférences de l'utilisateur (aujourd'hui partagées
   par tous les comptes du navigateur).

## Points d'attention

- Deux points de vue sur les mêmes conversations : `perspective: "client"` (l'auteur `"me"` est l'entreprise) et
  `"cabinet"` (le collaborateur répond au nom de `contactId`). Les non lus se comptent avec `lastReadAt` côté
  entreprise et `cabinetReadAt` côté cabinet.
- Disposition « début / fin de ligne » : logique, inversée en lecture de droite à gauche. Le sens de lecture suit la
  langue du navigateur (`useReadingDirection`), ce n'est pas un réglage.
- Une pièce jointe dont le fichier a été supprimé ou mis à la corbeille s'affiche « Fichier indisponible ».
- Les préférences enregistrées ne reprennent que les clés connues (`parsePreferences`) : un ancien réglage
  « direction » est ignoré.
