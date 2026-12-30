---
name: formulaire-sheet
description: Construit un formulaire de modification dans un panneau latéral (side sheet) selon le modèle Casier — carte en lecture seule avec bouton Modifier, Sheet à droite, champs validés, toast. À utiliser pour toute édition d'un objet (fiche, réglage, personne invitée).
---

# Formulaire en panneau latéral

Briques : `@casier/ui/custom/edit-sheet` (`EditSheet`, `InfoGrid`, `InfoItem`, `FormField`, `TextField`,
`SelectField`, `AmountField`) ; cartes et options propres aux paramètres dans
`features/parametres-entreprise/src/ui/parts.tsx` (`SectionCard`, `SwitchRow`, `Segmented`, `Note`). Exemples :
`company-tab.tsx` (fiche par sections), `features/clients/src/ui/client-sheets.tsx` (fiche puis formulaire),
`features/articles/src/ui/article-sheet.tsx` (formulaire avec récapitulatif calculé).

## Parcours

1. Lecture : une carte par section (`SectionCard` avec titre, description, bouton « Modifier » si `can(service, "update")`).
   Champ obligatoire vide → « À compléter ».
2. Clic sur « Modifier » : `EditSheet` (Sheet à droite, `sm:max-w-xl`) avec une **copie** de la section dans un état local.
3. Enregistrer : valider ; s'il y a des erreurs, les afficher sous les champs et renvoyer `false` (le panneau reste
   ouvert) ; sinon appeler la mise à jour, fermer, `toast.success("… enregistré")`.
4. Annuler ou fermer : on jette la copie.

## Règles

- Validation par fonctions pures de `domain/` (`isIban`, `isNaf`…), messages en français dans l'interface,
  `aria-invalid` sur le champ fautif.
- Champs dépendants (ex. catégorie artisan → numéro au répertoire des métiers) : afficher seulement ceux qui
  s'appliquent, et ne valider que ceux-là.
- Actions destructives dans `footerStart` (« Retirer ») avec confirmation ou toast « Annuler ».
- Une valeur sensible (IBAN) est masquée en lecture, complète dans le formulaire.
- Réinitialiser la copie à l'ouverture (`key` ou initialisation dans le gestionnaire du clic), pas dans un effet.
