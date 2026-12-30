---
name: capture-ecran
description: Prend une capture d'écran d'une page de la maquette Casier (Chrome sans interface, session de démo, clair ou sombre, bureau ou mobile) pour vérifier un rendu. À utiliser après une modification visuelle ou pour montrer un écran.
---

# Capture d'écran

```bash
npm run screenshot -- <url> <fichier.png> [largeur=1440] [hauteur=900] [sombre=0|1] [compte=adherent]
```

- Le serveur de dev doit tourner (`curl -s -o /dev/null -w "%{http_code}" localhost:3000/login`).
- Enregistrer les images dans le dossier temporaire de la session, pas dans le projet.
- Combinaisons utiles : `1440 900 0` (bureau clair), `390 844 1` (mobile sombre), `1024 768 0` (tablette).
- Onglet précis : mettre le hash dans l'URL (`/parametres-entreprise#invites`).
- Compte : `adherent` (client), `collaborateur` (cabinet)… voir `packages/core/src/demo-accounts.ts`.
- Le script fait défiler la page pour déclencher les animations, puis capture le haut de la fenêtre ; augmenter la
  hauteur pour voir plus bas.
- Lire l'image (outil Read) et vérifier : débordement horizontal sur mobile, textes tronqués, éléments qui se
  chevauchent, contraste en sombre, états vides et squelettes.
