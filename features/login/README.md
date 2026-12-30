# @casier/login — Connexion

Écran de connexion (`/login`), hors du shell de l'application : parcours en 3 étapes avec les comptes de
démonstration, et « mot de passe oublié ». **Maquette** : les comptes et mots de passe sont ceux de
`@casier/core/demo-accounts` (voir le README racine) ; aucun e-mail n'est envoyé.

## Parcours

Ordre : identifiant → environnement → rôle → mot de passe. Après l'identifiant, `GET /api/login-options?identifiant=…`
(`useLoginOptions`) donne les environnements et les rôles de la personne ; les étapes affichées en dépendent
(`loginSteps`), et les étapes déjà faites restent en pastilles cliquables. **Stepper** au-dessus du formulaire :
seulement les étapes parcourues, avec leur nom (faites : coche ; en cours : numéro). Une étape s'ajoute quand on
avance, la dernière disparaît avec « Précédent » ; une étape sautée (environnement unique) n'y figure pas.

- **Identifiant** : adresse e-mail ou identifiant de 6 caractères (`isValidIdentifier`).
- **Environnement** : ceux de la personne (tous pour un identifiant inconnu). **Un seul : choisi d'office, l'étape est
  sautée** (pastille non cliquable, « Précédent » la saute aussi). Sinon : squelette pendant le chargement, message et
  « Réessayer » en cas d'erreur. Libellé traduit (`common:environments.<id>`), sinon celui de l'API.
- **Rôle (personne qui en a plusieurs)** : `ui/role-field.tsx`, une carte par rôle avec ses entreprises ; celui de la
  première entreprise est présélectionné. La session s'ouvre sur une entreprise de ce rôle (la favorite si possible,
  `companyForRole`). Un compte à un seul rôle, ou un identifiant inconnu, n'a pas cette étape.
- **Mot de passe** (règles de `@casier/core/password`) : un compte inconnu affiche un message volontairement vague ; un
  environnement ou un rôle hors de ceux du compte est refusé de la même façon.
- **Compte reconnu** : `SignInLoader` (`@casier/session-loader`) ouvre la session avec l'environnement choisi
  (affiché ensuite dans le menu de l'avatar, le profil et l'assistance) et mène à l'accueil.
- **Session expirée** : arrivée par `/login?session=expiree` (écran d'expiration de `@casier/session-loader`) :
  bandeau « Votre session a expiré » au-dessus du formulaire.
- **Cookies** : tant que la mesure d'audience n'est pas acceptée (aucun choix ou refus), pastille « cookie » en bas à droite qui se transforme en
  demande de consentement (`CookieConsentLauncher` de `@casier/informations`). Pas de lien vers les informations
  légales ici : elles demandent d'être connecté.
- **Mot de passe oublié** (`ui/forgot-password.tsx`) : identifiant repris de l'étape 1, confirmation simulée, puis
  retour à un formulaire de connexion vierge.

## Structure

```
src/
  domain/
    login.ts              loginSteps (ordre des étapes, « role » si plusieurs rôles), isValidIdentifier
    login-options.ts      LoginOptions (environnements, rôles), parseLoginOptions (garde de la réponse de l'API)
  infrastructure/
    login-options-api.ts  fetchLoginOptions : GET /api/login-options
  application/
    use-login-options.ts  useLoginOptions (useQuery), useLoadLoginOptions
  server/routes/
    login-options.ts      GET /api/login-options (route publique, sans session)
  ui/
    environment-field.tsx choix de l'environnement (chargement, erreur, liste)
    role-field.tsx        choix du rôle de la session (plusieurs rôles)
    brand-panel.tsx       colonne de gauche (grand écran) et logo CasierLogo
    identifier-field.tsx  champ « adresse e-mail ou identifiant » (connexion et mot de passe oublié)
    forgot-password.tsx   parcours « mot de passe oublié » (état propre)
  i18n/                   fr.json, en.json : textes de l'écran (espace « login », ADR 0009)
  page.tsx                route /login : étapes de connexion
```

## Données et persistance

Options de connexion : `GET /api/login-options?identifiant=…` → `{ environments: [{ id, label }], roles: [{ id,
companies }] }`, route publique (exemptée de session dans `app/src/proxy.ts`, `PUBLIC_API`). Identifiant inconnu :
tous les environnements, aucun rôle. Maquette : les données viennent de `@casier/core` (comptes, environnements).

Aucune autre donnée propre. La session est ouverte par `SignInLoader` (`signIn` de `@casier/account` : cookie
`casier-session`).

## Droits

Aucun service : page publique, hors du groupe de routes `(app)` et de son shell.

## Utilisé ailleurs

- `app/src/app/login/page.tsx` : `page`.
- `app/src/app/api/login-options/route.ts` : `server/routes/login-options`.

## Migration vers une vraie API

1. `findAccount` (comptes de démonstration) devient un POST d'authentification ; ajouter une couche `application/`
   (`useSignIn` avec `useMutation`) et gérer l'attente et les erreurs réseau.
2. L'environnement choisi oriente l'appel vers la bonne API. La route `GET /api/login-options` lit les environnements
   et les rôles de la personne dans la base (garder les identifiants connus de l'application).
3. « Mot de passe oublié » appelle l'API d'envoi du lien (réponse identique que le compte existe ou non).

## Points d'attention

- Les rôles sont affichés avant le mot de passe (choix produit) : un compte à plusieurs rôles se reconnaît ainsi à son
  identifiant. Un identifiant inconnu se comporte comme un compte à un seul rôle (ADR 0017).

- Langue : celle du profil (`LocaleProvider` de `app/src/app/providers.tsx`). Avant la connexion, c'est le
  profil du compte par défaut qui est lu (aucune session ouverte).

- Message d'erreur volontairement vague : ne jamais dire si c'est l'identifiant ou le mot de passe qui est faux.
- Le focus suit l'étape (`fieldRef`) ; le formulaire « mot de passe oublié » gère le sien.
