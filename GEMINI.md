@[CLAUDE.md](CLAUDE.md)

## Notes spécifiques Antigravity

- Les skills du projet (`.claude/skills/`) sont exposés via `.agents/skills.json`.
- Avant de modifier un écran `features/<écran>` ou une brique `packages/<nom>`, lire son `README.md` et son `CLAUDE.md` (ils ne sont pas chargés automatiquement par Antigravity).
- Dans le skill `capture-ecran`, utiliser `read_file` à la place de l'outil `Read` pour inspecter l'image générée.
- Les décisions d'architecture (ADR) sont indexées dans `docs/adr/README.md`.
