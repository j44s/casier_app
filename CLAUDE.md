@AGENTS.md

# Casier — repères pour Claude

Maquette Next.js 16 / React 19 / TypeScript / Tailwind v4 d'un coffre-fort de documents pour entreprises et cabinets
comptables. Interface, commentaires et documentation **en français**. Pas de backend, sauf pour les fichiers
(`/api`, stockage disque) : le reste est simulé dans le navigateur.

## Où est quoi

- Un écran = un paquet `features/<écran>` avec son `README.md` (à lire avant de le modifier) et son `CLAUDE.md`.
  Un **module** (devis, factures, articles, clients, facturier) est un paquet sans page, assemblé par un écran
  (Ventes) qui lui passe ses droits en `rights` (ADR 0001).
- Décisions d'architecture : `docs/adr/` (index dans `docs/adr/README.md`).
- Briques partagées : `packages/ui` (shadcn sur Base UI dans `components/`, composants maison dans `custom/` comme
  `AmountInput`, `EditSheet` et ses champs, `StateFilter`, `StatusBadge` ; `PageStack`, `TabSlider`, `DataTable`, filtres, `useStore`),
  `packages/account` (compte connecté, `useServices().can`, `useCurrentCompany`), `packages/core` (sans React :
  `Store`/`createLocalStore`, services et droits, dates, validation, zip), `packages/preview` (viewer plein écran :
  la base `PreviewViewer` avec un emplacement `side` pour les panneaux de l'écran, découpe d'un PDF ; ADR 0008).

## Règles

- **Clean architecture par écran** (ADR 0001) : `domain/` (pur) ← `application/` (hooks) ← `ui/` (composants) ;
  `infrastructure/` (stores, API, données de démo) n'est appelée que par `application/`. Vérifié par
  `npm run arch:check` (aussi pour `packages/preview` ; une brique de `packages/` n'importe jamais un écran).
- **Persistance** (ADR 0003) : jamais `localStorage` en direct dans un écran ; un store `createLocalStore` /
  `storeFamily` dans `infrastructure/`, lu par `useStore` dans `application/`. Clés en `casier.<écran>…`.
- **Droits** (ADR 0004) : tout écran a son service dans `packages/core/src/services.ts` ; les actions passent par
  `can(service, action)`.
- **Base d'écran** : `<PageStack><div className="grid page-container gap-6 py-8">…</div></PageStack>`, titre `h1`
  `text-2xl font-semibold`, description `text-muted-foreground text-sm`. Modifications dans un `Sheet` latéral.
- **Base UI, pas Radix** : `render={<Link … />}` au lieu de `asChild`, `nativeButton={false}` quand un bouton rend
  autre chose qu'un `<button>`.
- Les routes de `app/src/app` restent minces (ADR 0001).
- **Textes** (ADR 0009) : i18next, `fr.json` + `en.json` dans le `src/i18n/` du paquet (communs : `packages/core/src/i18n`,
  espace `common`) ; `useTranslation(["<écran>", "common"])` de `@casier/ui/hooks/use-i18n`, puis `npm run i18n`
  (ne jamais modifier les `messages.ts` générés). Le domaine renvoie des identifiants, pas de texte.
- Ne jamais recopier de secrets (identifiants, mots de passe, jetons) vus dans des captures ou des fichiers.

## Commandes (depuis la racine)

| Commande                                                               | Effet                                                 |
| ---------------------------------------------------------------------- | ----------------------------------------------------- |
| `npm run dev`                                                          | serveur de dev (souvent déjà lancé sur :3000)         |
| `npm run typecheck`                                                    | versions, traductions, puis types de tous les paquets |
| `npm run arch:check -- <écran>`                                        | règles de couches d'un écran                          |
| `npm run deadcode`                                                     | exports et fichiers inutilisés                        |
| `npm run i18n`                                                         | vérifie les traductions fr/en et régénère leur code   |
| `npm run widgets`                                                      | régénère le registre des widgets de l'accueil         |
| `npm run screenshot -- <url> <png> [l] [h] [sombre] [compte] [langue]` | capture d'une page avec une session de démo           |
| `npm run fmt -- <chemins>`                                             | formate les fichiers ciblés avec Vite+                |
| `npm run fmt:check`                                                    | vérifie le formatage de l'ensemble du projet          |
| `npm run lint`                                                         | lint du projet avec Vite+                             |

## Skills du projet (`.claude/skills/`)

`/nouvel-ecran`, `/store`, `/migration-api`, `/react-casier`, `/typescript-casier`, `/formulaire-sheet`,
`/nouveau-widget`, `/verifier`, `/capture-ecran`, `/adr`.
