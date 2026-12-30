/* Fichier généré par scripts/i18n.mjs (npm run i18n) à partir de fr.json et en.json : ne pas modifier. */
import en from "./en.json";
import fr from "./fr.json";

export const namespace = "parametres-entreprise";
export const resources = { fr, en };

declare module "i18next" {
  interface ResourceNamespaceMap {
    "parametres-entreprise": {
      page: {
        title: "Paramètres de l’entreprise";
        description: "Fiche de {{company}}, collecte des documents et accès au coffre.";
        missingBadge: "Champs à compléter";
      };
      tabs: {
        entreprise: "Entreprise";
        collecte: "Collecte et classement";
        proprietaires: "Propriétaires";
        invites: "Invités";
      };
      parts: {
        copyLabel: "Copier {{label}}";
      };
      fields: {
        legalName: "Dénomination sociale";
        tradeName: "Dénomination commerciale";
        legalForm: "Forme juridique";
        siret: "SIRET";
        address: "Adresse";
        address2: "Complément d’adresse";
        postalCode: "Code postal";
        city: "Ville";
        country: "Pays";
        email: "E-mail";
        phone: "Téléphone";
        vatNumber: "TVA intracommunautaire";
        naf: "Code NAF";
        vatFranchise: "Franchise en base de TVA";
        vatOnDebits: "TVA d’après les débits";
        approvedAssociation: "Membre d’une association agréée";
        deee: "Éco-participation DEEE";
        iban: "IBAN";
        bic: "BIC";
        capital: "Capital social";
        category: "Catégorie";
        rcs: "Numéro RCS";
        rmNumber: "Numéro au répertoire des métiers";
        rmNumberShort: "Répertoire des métiers";
        rmDepartment: "Département d’immatriculation";
        insurance: "Police d’assurance";
        registry: "Registre";
      };
      categories: {
        commercant: "Commerçant";
        artisan: "Artisan";
        autre: "Autre";
      };
      company: {
        siret: "SIRET {{siret}}";
        copySiret: "le SIRET";
        approvedPlatform_on: "Plateforme agréée : inscrite";
        approvedPlatform_off: "Plateforme agréée : non inscrite";
        completion: "Fiche complète à {{percent}} %";
        missing_one: "{{count}} champ à compléter";
        missing_other: "{{count}} champs à compléter";
        allFilled: "Tout est renseigné";
        saved: "{{section}} : modifications enregistrées";
        notApplicable: "Non applicable";
        inRne: "Inscrite au RNE";
        sections: {
          identite: {
            title: "Identité";
            description: "Ce qui identifie l’entreprise.";
          };
          contact: {
            title: "Adresse et coordonnées";
            description: "Siège et contact de l’entreprise.";
          };
          fiscal: {
            title: "Fiscalité";
            description: "TVA, activité et options.";
          };
          banque: {
            title: "Informations bancaires";
            description: "Masquées par défaut.";
          };
          statut: {
            title: "Statut et immatriculation";
            description: "Obligatoire pour les sociétés.";
          };
        };
        sheets: {
          identite: "Le SIRET et la dénomination sociale viennent du registre : contactez votre cabinet pour les changer.";
          contact: "Siège de l’entreprise et coordonnées affichées sur vos documents.";
          fiscal: "TVA, activité et options fiscales.";
          banque: "Compte utilisé pour les prélèvements et sur vos factures.";
          statut: "Capital social et registre d’immatriculation.";
        };
        errors: {
          tradeName: "Indiquez la dénomination commerciale.";
          address: "Indiquez l’adresse.";
          postalCode: "5 chiffres, ex. : 75008.";
          city: "Indiquez la ville.";
          email: "Adresse e-mail invalide.";
          phone: "Numéro invalide, ex. : 01 23 45 67 89.";
          vatNumber: "Format attendu : FR + 2 caractères + SIREN.";
          naf: "Format attendu : 2 chiffres, un point, 2 chiffres et une lettre (ex. : 47.11B).";
          iban: "IBAN invalide (vérifiez la saisie).";
          bic: "BIC invalide (8 ou 11 caractères).";
          capital: "Montant invalide.";
          rcs: "Indiquez le numéro RCS.";
          rmNumber: "Indiquez le numéro.";
          rmDepartment: "Numéro de département, ex. : 35.";
          insurance: "Indiquez la police et l’assureur.";
        };
        form: {
          fromRegistry_m: "Issu du registre.";
          fromRegistry_f: "Issue du registre.";
          vatFromSiret: "Calculer à partir du SIRET";
          vatFranchiseHint: "L’entreprise ne facture pas la TVA (art. 293 B du CGI).";
          vatOnDebits: "Paiement de la TVA d’après les débits";
          vatOnDebitsHint: "TVA exigible à la facturation plutôt qu’à l’encaissement.";
          deeeHint: "Équipements électriques et électroniques.";
          bankNote: "Ces informations n’apparaissent en clair qu’ici ; elles sont masquées ailleurs.";
          capitalNotApplicable: "Capital social non applicable";
          department: "Département";
          insurance: "Numéro de police d’assurance et adresse de l’assureur";
          otherConfirm: "Vous confirmez ne pas avoir de numéro RCS, ne pas être artisan, et être inscrit au RNE.";
          otherRne: "Depuis le 1er janvier 2023, toute entreprise (indépendant, société, micro-entrepreneur…) doit être enregistrée au Registre national des entreprises, qui regroupe les anciens registres (RCS, RM…).";
        };
      };
      collect: {
        renameExample: "2026-12-03 · Facture · Bureau Plus · 486,30 €.pdf";
        email: {
          title: "Adresse de collecte";
          description: "Transférez vos factures à cette adresse : les pièces jointes arrivent dans « Documents à classer ».";
          copy: "l’adresse de collecte";
        };
        printer: {
          title: "Imprimante virtuelle";
          description: "Ajoutez cette imprimante sur votre ordinateur : « imprimer » un document le dépose dans vos fichiers.";
          copy: "l’adresse de l’imprimante";
          regenerate: "Générer une nouvelle adresse";
        };
        automations: {
          title: "Automatisations";
          description: "Appliquées aux documents reçus par la collecte e-mail et l’imprimante virtuelle.";
          rename: "Renommage automatique";
          renameHint: "Les fichiers reçus sont renommés avec leur date, leur type, le fournisseur et le montant.";
          rename_on: "Renommage automatique activé";
          rename_off: "Renommage automatique désactivé";
          example: "Exemple : {{name}}";
          file: "Classer automatiquement";
          fileHint: "Les factures sont rangées directement dans le bon dossier, sans passer par « Documents à classer ».";
          file_on: "Classement automatique activé";
          file_off: "Classement automatique désactivé";
          fileScope: "Concerne les factures issues de la collecte e-mail.";
        };
        alias: {
          description: "Choisissez la partie avant le @. L’ancienne adresse cessera de recevoir les documents.";
          invalid: "3 à 40 caractères : lettres minuscules, chiffres, point, tiret ou tiret bas.";
          saved: "Adresse de collecte modifiée";
          label: "Adresse";
          note: "Pensez à mettre à jour les règles de transfert de votre messagerie et à prévenir vos fournisseurs.";
        };
        regen: {
          title: "Générer une nouvelle adresse d’imprimante ?";
          description: "L’adresse actuelle cessera de fonctionner : il faudra reconfigurer l’imprimante sur chaque ordinateur.";
          confirm: "Générer";
          done: "Nouvelle adresse d’imprimante générée";
          reminder: "Pensez à reconfigurer l’imprimante sur vos ordinateurs.";
        };
      };
      owners: {
        note: "Seuls les associés et les gérants peuvent être propriétaires du coffre. Ils ont accès à tous les fichiers et aux paramètres de l’entreprise.";
        add: "Ajouter un propriétaire";
        roles: {
          gerant: "Gérant";
          associe: "Associé";
        };
        active: "Actif";
        invited: "Invitation envoyée";
        editName: "Modifier {{name}}";
        alsoOwner: "Également propriétaire de";
        openFolder: "Ouvrir ce dossier";
        updateRequested: "Mise à jour demandée {{when}}";
        requestUpdate: "Demander la mise à jour du profil";
        requestSent: "Demande envoyée";
        requestSentDescription: "{{name}} va recevoir un e-mail pour vérifier son profil.";
        editTitle: "Modifier le propriétaire";
        addDescription: "Une invitation lui sera envoyée par e-mail pour créer son accès.";
        editDescription: "Coordonnées et dossiers accessibles.";
        sendInvitation: "Envoyer l’invitation";
        removed: "{{name}} n’est plus propriétaire";
        invitationSent: "Invitation envoyée";
        invitationSentDescription: "{{email}} va recevoir un e-mail.";
        updated: "Propriétaire modifié";
        errors: {
          firstName: "Indiquez le prénom.";
          lastName: "Indiquez le nom.";
          email: "Adresse e-mail invalide.";
          duplicate: "Cette personne est déjà propriétaire.";
          phone: "Numéro invalide, ex. : 06 12 34 56 78.";
        };
        firstName: "Prénom";
        lastName: "Nom";
        role: "Fonction";
        folders: "Dossiers accessibles";
        currentFolder: "Dossier actuel";
      };
      guests: {
        note: "Invitez une personne extérieure (expert, banquier, associé…) avec un accès limité aux fichiers de {{company}}. Vous choisissez ce qu’elle peut faire et jusqu’à quand.";
        invite: "Inviter une personne";
        emptyTitle: "Aucun invité pour le moment";
        emptyText: "Les personnes invitées pourront consulter, télécharger ou modifier les fichiers selon l’accès que vous leur donnez.";
        access: {
          lecture: "Consultation";
          telechargement: "Consultation et téléchargement";
          modification: "Modification";
        };
        accessHint: {
          lecture: "Voir les fichiers, sans les télécharger.";
          telechargement: "Voir et télécharger les fichiers.";
          modification: "Voir, télécharger, déposer, renommer et déplacer les fichiers.";
        };
        expiries: {
          "30": "30 jours";
          "90": "90 jours";
          never: "Sans limite";
          custom: "Date";
        };
        expiredOn: "Expiré le {{date}}";
        until: "Jusqu’au {{date}}";
        noLimit: "Sans limite de durée";
        accepted: "Accès activé";
        pending: "En attente";
        editAccess: "Modifier l’accès de {{name}}";
        removeAccess: "Retirer l’accès de {{name}}";
        removed: "Accès retiré";
        editTitle: "Modifier l’accès";
        inviteDescription: "Elle recevra un e-mail pour accéder aux fichiers de {{company}}.";
        sendInvitation: "Envoyer l’invitation";
        invitationSent: "Invitation envoyée";
        updated: "Accès modifié";
        errors: {
          email: "Adresse e-mail invalide.";
          duplicate: "Cette personne est déjà invitée.";
          date: "Choisissez une date à venir.";
        };
        name: "Nom (facultatif)";
        accessLabel: "Accès";
        duration: "Durée de l’accès";
        untilLabel: "Jusqu’au";
        message: "Message (facultatif)";
        messagePlaceholder: "Bonjour, je vous donne accès à nos fichiers pour…";
      };
    };
  }
}
