# @casier/session-loader — Transitions de connexion, de déconnexion et d'expiration

Écrans plein écran affichés entre la connexion et l'accueil, et entre la déconnexion et l'écran de connexion : une
séquence de messages qui passent de « en cours » à « fait », pendant que le vrai travail s'exécute. Pas de page.

## Parcours

- **Connexion** (`ui/sign-in-loader.tsx`) : 3 étapes puis la validation (« Tout est prêt ») — vérification des accès
  (`signIn`), chargement de l'espace (fichiers préchargés, TanStack Query), préparation du tableau de bord (accueil
  préchargé) — puis `router.replace("/")`.
- **Déconnexion** (`ui/sign-out-loader.tsx`) : 1 étape de nettoyage (cache des requêtes vidé, `signOut`, `/login`
  préchargé) puis la validation (« Vous êtes déconnecté »), puis `router.replace("/login")`.
- **Inactivité** (`ui/session-watcher.tsx`, monté par `app-shell.tsx`) : chaque activité (clic, frappe, molette,
  défilement) repousse l'expiration (`@casier/account/lib/session-expiry`, 10 minutes). 60 s avant : fenêtre
  « Votre session va expirer » avec compte à rebours (« Rester connecté » / « Se déconnecter »). À l'expiration :
  `ui/session-expired-loader.tsx` : 1 étape de nettoyage (cache vidé, `signOut`), 1 étape de redirection (connexion
  préchargée), puis la validation avec le compte à rebours (5 s, ou « Se reconnecter maintenant ») vers
  `/login?session=expiree`, qui affiche un bandeau.
- **Moteur** (`ui/session-loader.tsx`) : `SessionLoader` et le type `LoaderStep` (`label`, `run`, `ms`). Chaque
  étape dure au moins `ms` et attend son `run` ; une étape qui échoue ne bloque pas. Mouvement réduit : accéléré.
  Teintes `in`, `out`, `expired` ; `holdMs` (pause finale) et `footer` (contenu affiché à la fin).

## Structure

```
src/
  ui/
    session-loader.tsx    SessionLoader, LoaderStep (portail sur document.body)
    sign-in-loader.tsx    SignInLoader({ account })
    sign-out-loader.tsx   SignOutLoader({ firstName })
    session-expired-loader.tsx  SessionExpiredLoader({ firstName }) : fin de session pour inactivité
    session-watcher.tsx   SessionWatcher : suivi de l'activité, avertissement, expiration
    use-frozen-translation.ts  textes dans la langue lue au montage
  i18n/                   fr.json, en.json : textes (espace « session-loader », ADR 0009)
```

Seulement `ui/` (et `i18n/`) : pas de règle métier ni de donnée propre.

## Données et persistance

Aucune donnée propre. La session est ouverte et fermée par `@casier/account` (`signIn`, `signOut` : cookie
`casier-session` et profil du compte) ; le cache des fichiers est celui de TanStack Query.

## Droits

Aucun service.

## Utilisé ailleurs

- `features/login/src/page.tsx` : `SignInLoader` (`@casier/session-loader/ui/sign-in-loader`).
- `app/src/components/shell/user-menu.tsx` : `SignOutLoader` (`@casier/session-loader/ui/sign-out-loader`).
- `app/src/components/shell/app-shell.tsx` : `SessionWatcher` (`@casier/session-loader/ui/session-watcher`).

## Migration vers une vraie API

Les étapes deviennent de vrais appels : `signIn` appelle l'API d'authentification (et l'étape peut échouer : prévoir
alors un retour à l'écran de connexion plutôt que de continuer), `signOut` révoque la session côté serveur. Le
préchargement reste identique.

## Points d'attention

- Langue figée au montage (`useFrozenTranslation`) : elle vient du profil, qui change dès que la session s'ouvre ou
  se ferme ; l'écran de transition reste dans la langue où il a commencé.

- Les étapes sont lues une seule fois, au montage (`useState` + `useRef`) : les changer en cours n'a pas d'effet.
- `SignOutLoader` reçoit le prénom à l'ouverture : une fois la session fermée, le profil n'est plus celui de
  l'utilisateur.
- Une fois l'expiration constatée, `SessionWatcher` garde l'écran de fin jusqu'à la redirection, même si la session
  change entre-temps (`signOut` remet le décompte à `null`).
- Tester sans attendre : profil, section Sécurité, « Avertir (60 s) » et « Faire expirer maintenant ».
- `router.replace` : « Précédent » ne ramène pas sur l'écran de transition ni sur la connexion.
