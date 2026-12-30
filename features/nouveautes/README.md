# @casier/nouveautes — Nouveautés

Module sans page : les notes de version de l'application. Pour l'instant, seulement le widget de l'accueil « Nouveautés » (liste fixe, liens vers le changelog).

## Structure

```
src/
  domain/release.ts                Release (thème, date, titre, lien)
  infrastructure/releases.ts       liste de démonstration
  application/use-releases.ts
  ui/widgets/releases-widget.tsx   dernières nouveautés
  ui/widgets/releases.widget.tsx   fiche du widget (visible de tous)
```

## Utilisé par

- `@casier/accueil` : par le registre des widgets (ADR 0018), généré par `npm run widgets`.
