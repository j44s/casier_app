# @casier/informations — Informations légales

Cadre d'utilisation de l'application (`/informations-legales`) : qui l'édite et l'héberge, conditions d'utilisation,
usage des données personnelles, cookies (avec le réglage du consentement) et certifications. Espace utilisateur,
mais **ouvert à tous les rôles, invité compris**. **Maquette** : textes fictifs pour l'éditeur « Casier » ; le
consentement est seulement enregistré, aucune mesure d'audience n'est faite.

## Parcours

- **Onglets** (`TabSlider`, onglet dans l'adresse) : `#mentions` (par défaut, sans ancre), `#cgu`, `#donnees`,
  `#cookies`, `#certifications`.
- **Documents rédigés** (mentions, données, cookies ; `ui/legal-document.tsx`) : version et date de mise à jour,
  bouton « Imprimer » (`window.print()`, la barre latérale, la barre d'application et les onglets sont masqués à
  l'impression), sommaire collant sur grand écran (`useActiveSection`), largeur de lecture limitée (`max-w-3xl`).
- **CGU** (`ui/external-cgu.tsx`) : résumé en quatre points, puis « Lire les CGU » ouvre `CGU_URL` dans un nouvel
  onglet. Choix d'un lien plutôt qu'une iframe : le site ne suit ni le thème ni la langue de l'application.
- **Données personnelles** : en bas, lien vers l'écran « Données personnelles » (export ZIP, droit à l'oubli), si la
  personne peut l'ouvrir (pas l'invité).
- **Cookies** (`ui/cookie-settings.tsx`) : cookies nécessaires toujours actifs, interrupteur « Mesure d'audience »,
  « Tout refuser » / « Tout accepter » ; date du choix affichée.
- **Demande de consentement sur l'écran de connexion** (`ui/cookie-consent-launcher.tsx`) : un seul élément qui se
  transforme. Fermé, une pastille ronde avec un cookie (halo qui pulse trois fois à l'arrivée) ; au clic, elle
  s'agrandit en carte, le cookie glisse dans l'en-tête puis le texte et « Tout refuser » / « Tout accepter »
  apparaissent ; la croix ou Échap la replient en pastille. Après un choix, la carte se replie, le cookie devient une
  coche, la pastille disparaît (la coche sert de confirmation). **Visible tant que la mesure d'audience n'est pas acceptée**
  (aucun choix ou refus, y compris depuis l'onglet Cookies) : après un refus, la pastille revient aussitôt ; une fois
  acceptée, plus rien (jusqu'à un changement de `CONSENT_VERSION`). Pas de lien vers la page légale : elle demande d'être connecté.
- **Certifications** (`ui/certifications.tsx`) : une carte par certification (icône générique, pas de logo de marque).

Points d'entrée : barre latérale de l'espace utilisateur (groupe légal) et menu de l'avatar (tous les rôles).
**Connexion requise** : sans session, la page renvoie à `/login` comme tout écran.

## Structure

```
src/
  domain/
    legal.ts                  LEGAL_TABS, tabFromHash, LEGAL_DOCUMENTS (sections et blocs : identifiants, version,
                              date), sectionAnchor, CGU_URL, CGU_POINTS, COOKIE_CATEGORIES, Consent, parseConsent,
                              decideConsent, CONSENT_VERSION, CONSENT_COOKIE, CONSENT_MAX_AGE_DAYS,
                              CERTIFICATIONS
  infrastructure/
    consent-repository.ts     consentStore : choix de consentement (cookie)
  application/
    use-cookie-consent.ts     useCookieConsent() : consent, acceptAll, refuseAll, set
  ui/                         legal-document (gabarit + DocumentHeader), external-cgu, cookie-settings, certifications,
                              cookie-consent-launcher (écran de connexion)
  i18n/                       fr.json, en.json : textes de l'écran et des documents (espace « informations »)
  page.tsx                    route /informations-legales : titre, onglets
```

## Données et persistance

| Donnée                 | Stockage                                        | Portée                    |
| ---------------------- | ----------------------------------------------- | ------------------------- |
| Consentement (cookies) | cookie `casier-cookie-consent`, 13 mois (395 j) | navigateur (tous comptes) |

Cookie plutôt que localStorage (`createCookieStore`, ADR 0003) : le serveur peut le lire (charger la mesure
d'audience seulement avec l'accord) et le navigateur le supprime à la fin de la durée annoncée dans la politique.
Valeur JSON `{ audience, decidedAt, version }` ; absente, expirée, illisible ou d'une ancienne `CONSENT_VERSION` :
`null` (aucun choix, seuls les cookies nécessaires). N'étant pas dans le localStorage, elle ne figure pas dans l'export
ZIP de « Données personnelles ».

## Droits

Aucun service. Ligne `{ href: "/informations-legales", space: "utilisateur", public: true }` dans
`packages/core/src/routes.ts` : `public` lève la restriction de l'espace utilisateur pour l'invité (serveur et
navigateur). L'invité n'a pas la barre latérale de l'espace utilisateur : il y accède par le menu de l'avatar.

## Utilisé ailleurs

- `@casier/accueil` : widgets `security` (rappel de sécurité) et `banner` (vos factures fournisseurs), déclarés ensemble dans `ui/widgets/informations.widget.tsx` (fiche en tableau, ADR 0018). Les nouveautés sont dans `@casier/nouveautes`.

- `app/src/components/shell/app-sidebar.tsx` et `user-menu.tsx` : liens vers la page.
- `features/login/src/page.tsx` : `CookieConsentLauncher` (importe `../i18n/messages` pour que ses textes soient
  typés quand il est compilé depuis `login`).

## Migration vers une vraie API

1. **Documents** : s'ils deviennent éditables (back-office), `LEGAL_DOCUMENTS` et les textes viennent d'un GET
   (document, version, sections) ; `LegalDocumentView` reçoit le contenu au lieu de clés de traduction.
2. **Consentement** : le cookie reste (il vaut avant la connexion, et le serveur le lit déjà) ; pour en garder la
   preuve, ajouter un POST du choix (date, version) côté serveur.
3. Brancher réellement la mesure d'audience sur `consent.audience` (aucun script tant que la valeur n'est pas `true`).

## Points d'attention

- Les clés de texte sont construites (`<document>.<section>.<bloc>`) : une faute d'identifiant dans le domaine
  n'est pas vue par le typage ; vérifier l'affichage en fr et en en.
- Les ancres de section sont préfixées par le document (`donnees-contact`) : les trois documents sont montés en même
  temps dans les onglets.
