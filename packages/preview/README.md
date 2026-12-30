# @casier/preview — aperçu des fichiers

Le **viewer plein écran** et la **découpe d'un PDF**, sans rien savoir de l'écran qui les ouvre : ce paquet affiche
un fichier (`PreviewFile` : un nom, un type MIME, une taille, une adresse) et laisse à l'appelant ses panneaux, ses
droits et ses appels réseau. Aujourd'hui, c'est `@casier/documents` qui l'utilise (explorateur, dépôt, corbeille), et
la messagerie à travers lui. Décision : [ADR 0008](../../docs/adr/0008-viewer-de-documents.md).

Dépend de `@casier/core` et `@casier/ui`. N'importe **jamais** un écran (`features/*`) : ce sont les écrans qui
l'importent (vérifié par `npm run arch:check`).

## La base et les panneaux latéraux

```
┌ PreviewViewer (@casier/preview) ──────────────────────────────────────────────────────────┐
│ bandeau : [badge] titre · description   [headerActions] ‹ 1 / 3 › ✕                       │
├──────────────────────────────────────────────────────────────────┬────────────────────────┤
│ outils : télécharger · zoom − / + · ajuster [toolbarActions] ◧   │ side : panneau fourni  │
├──────────────────────────────────────────────────────────────────┤ par l'écran (onglets,  │
│ PreviewBody : image, PDF, vidéo, audio, texte ou icône           │ formulaire…), masqué   │
│                                                                  │ sans être démonté      │
└──────────────────────────────────────────────────────────────────┴────────────────────────┘
          takeover : écran qui remplace tout le viewer (SplitView pour la découpe)
```

- **La base** (ce paquet) : fenêtre plein écran, bandeau, navigation précédent / suivant (boutons et flèches du
  clavier), téléchargement, zoom, corps du document, et l'emplacement du panneau latéral : ouvert à l'ouverture sur
  grand écran (`sideDefaultOpen`), fermé sur mobile, animé quand on l'affiche ou le masque, **masqué sans être démonté**
  pour ne pas perdre une saisie (`inert` une fois fermé).
- **Les sides** (panneaux latéraux) : fournis par l'écran via `side`. Le viewer ne les connaît pas. Ceux des
  documents (qualification, onglets Informations / Email / Activités) sont dans
  `features/documents/src/ui/viewer/side/`.
- **Les ajouts de l'écran** : `badge` (entreprise), `description` (taille, pages, date), `headerActions`
  (« Document vu »), `toolbarActions` (`SplitButton`), `takeover` (`SplitView`).

## Utilisation

```tsx
import { usePdfPages } from "@casier/preview/application/use-pdf-pages";
import type { PreviewFile } from "@casier/preview/domain/file";
import { PreviewViewer } from "@casier/preview/ui/preview-viewer";
import { SplitButton, SplitView } from "@casier/preview/ui/split-view";
import { useUnsavedGuard } from "@casier/preview/ui/unsaved-guard";

const { guard, setDirty, dialog } = useUnsavedGuard();
const pdf = usePdfPages(file); // null hors PDF, pendant le chargement, ou si le PDF est illisible

<PreviewViewer
  file={file} // undefined = fermé
  onClose={() => guard(close)}
  nav={{ index, total, onChange: (i) => guard(() => setIndex(i)) }}
  side={<MonPanneau onDirtyChange={setDirty} />}
  toolbarActions={pdf && pdf.pageCount > 1 && <SplitButton onClick={() => guard(() => setSplit(true))} />}
  takeover={
    split &&
    pdf && (
      <SplitView
        name={file.name}
        pdf={pdf}
        onValidate={(plan) => enregistrer(plan)}
        onExit={() => guard(() => setSplit(false))}
        onDirtyChange={setDirty}
      />
    )
  }
/>;
{
  dialog;
}
```

Exemple complet : `features/documents/src/ui/viewer/document-viewer.tsx`.

## Contenu

| Import                                      | Contenu                                                                                                                                                   |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@casier/preview/domain/file`               | `PreviewFile`, `PreviewKind`, `previewKind`, `extension`, `formatBytes`, `PREVIEW_COLORS` (pur, aussi côté serveur)                                       |
| `@casier/preview/domain/zoom`               | `Zoom`, `FIT_ZOOM`, `ZOOM_STEPS`, `isZoomable`, `stepZoom`                                                                                                |
| `@casier/preview/domain/split`              | plan de découpe : `SplitPlan`, `initialPlan`, `cutBefore`, `joinWithNext`, `movePage`, `chunk`, `rotate`, `removePage`, `partName`, `parsePlan` (serveur) |
| `@casier/preview/application/use-pdf-pages` | `usePdfPages(file)` : PDF ouvert avec pdf.js (nombre de pages, rendu des miniatures)                                                                      |
| `@casier/preview/ui/preview-viewer`         | `PreviewViewer` (la base), `HeaderButton`, `ToolbarTextButton`                                                                                            |
| `@casier/preview/ui/preview-body`           | `PreviewBody` : le document seul, au zoom donné                                                                                                           |
| `@casier/preview/ui/split-view`             | `SplitView` (écran de découpe), `SplitButton`                                                                                                             |
| `@casier/preview/ui/unsaved-guard`          | `useUnsavedGuard()` → `guard(action)`, `setDirty`, `dialog` : confirmation avant de perdre une saisie                                                     |
| `@casier/preview/ui/doc-glyph`              | `DocGlyph` : icône de document (couleur, extension)                                                                                                       |

## Structure

Le paquet suit la clean architecture des écrans (ADR 0001), vérifiée par `npm run arch:check` :

```
src/
  domain/          file.ts (fichier, famille, tailles), zoom.ts, split.ts (plan de découpe, pur)
  infrastructure/  pdf-pages.ts : pdf.js chargé à la demande, rendu hors écran, cache des rendus récents
  application/     use-pdf-pages.ts
  ui/              preview-viewer, preview-body, split-view, unsaved-guard, doc-glyph
  i18n/            fr.json, en.json : espace de noms « preview » (messages.ts généré par npm run i18n)
```

## Découpe d'un PDF

`SplitView` affiche les pages en miniatures (pdf.js), regroupées en documents : couper entre deux pages, rattacher
deux documents, glisser une page (ou la déplacer avec ‹ ›), tourner, retirer, « Une page par document », « Toutes les
2 pages », aperçu d'une page en grand. « Valider » demande confirmation (`notice` : ce qui va se passer, fourni par
l'écran), puis appelle `onValidate(plan)`. **L'enregistrement est à l'écran appelant** : pour les documents,
`useSplitDocument` (`POST /api/items/:id/split`), et le serveur revérifie le plan avec `parsePlan` du même module.

`pdfjs-dist` doit rester ≥ 6.2.108 (faille d'exécution de code GHSA-hq66-cqwq-w95j dans les versions précédentes) ;
le JavaScript embarqué dans un PDF n'est jamais exécuté.

## Textes

Espace de noms `preview` (`src/i18n/fr.json`, `en.json`, ADR 0009), plus `common` (Fermer, Télécharger, Annuler,
Valider, Réinitialiser). `npm run i18n` scanne aussi les `packages/<nom>/src/i18n` et enregistre l'espace dans
`app/src/i18n/registry.ts`. Chaque fichier de `ui/` qui lit ces textes importe `../i18n/messages` (type
seulement), pour que les paquets qui l'utilisent voient les clés.

Le nom des documents créés par la découpe (« nom - partie N ») est fabriqué par le serveur et reste en français.

## Points d'attention

- `PreviewFile.version` relit le texte et le PDF quand le contenu change (les documents passent `updatedAt`).
- Le corps est recréé à chaque fichier (`key={file.id}`) et le zoom revient à « Ajusté ».
- Flèches du clavier ignorées dans un champ, une liste, le panneau (`[data-preview-side]`) et pendant un `takeover`.
- Tailwind : `app/src/app/globals.css` déclare `@source "…/packages/preview/src"`.
- Le PDF s'affiche dans la visionneuse du navigateur (iframe) ; pdf.js ne sert qu'aux miniatures de la découpe.
