/* Fichier généré par scripts/i18n.mjs (npm run i18n) à partir de fr.json et en.json : ne pas modifier. */
import en from "./en.json";
import fr from "./fr.json";

export const namespace = "demarches";
export const resources = { fr, en };

declare module "i18next" {
  interface ResourceNamespaceMap {
    demarches: {
      page: {
        title: "Démarches en ligne";
        description: "Les portails administratifs utiles à votre entreprise. Ils s’ouvrent dans un nouvel onglet.";
        searchPlaceholder: "Rechercher une démarche (Kbis, TVA…)";
        searchLabel: "Rechercher une démarche";
        empty: "Aucune démarche ne correspond à « {{query}} ». Votre cabinet peut aussi s’en charger : écrivez-lui depuis la Messagerie.";
      };
      groups: {
        sante: "Santé";
        social: "Social et paie";
        fiscal: "Fiscal";
        juridique: "Juridique et entreprise";
      };
      portals: {
        ameli: {
          name: "ameli";
          description: "Assurance Maladie : arrêts de travail, attestations, remboursements.";
        };
        urssaf: {
          name: "URSSAF";
          description: "Cotisations sociales, attestation de vigilance, embauches.";
        };
        netEntreprises: {
          name: "net-entreprises";
          description: "Déclarations sociales : DSN et déclarations des organismes sociaux.";
        };
        franceTravail: {
          name: "France Travail";
          description: "Recrutement, offres d’emploi, aides à l’embauche.";
        };
        impots: {
          name: "impots.gouv — espace professionnel";
          description: "TVA, impôt sur les sociétés, CFE, avis et paiements.";
        };
        inpi: {
          name: "Guichet unique de l’INPI";
          description: "Formalités d’entreprise : création, modification, cessation.";
        };
        infogreffe: {
          name: "Infogreffe";
          description: "Extraits Kbis, dépôt des comptes annuels.";
        };
        servicePublic: {
          name: "Entreprendre.Service-Public";
          description: "Le site officiel d’information administrative pour les entreprises.";
        };
      };
      tasks: {
        sickLeave: "Déclarer un arrêt de travail";
        salaryCertificate: "Attestation de salaire";
        workAccident: "Accident du travail";
        vigilanceCertificate: "Attestation de vigilance";
        hiringDeclaration: "Déclaration préalable à l’embauche";
        paymentSchedule: "Échéancier de paiement";
        fileDsn: "Déposer la DSN";
        trackDeclarations: "Suivre ses déclarations";
        postJob: "Publier une offre";
        hiringAid: "Aides à l’embauche";
        vat: "Déclarer et payer la TVA";
        cfeNotices: "Consulter les avis de CFE";
        secureMessaging: "Messagerie sécurisée";
        amendStatutes: "Modifier ses statuts";
        moveHeadOffice: "Transférer le siège";
        kbis: "Obtenir un extrait Kbis";
        fileAccounts: "Déposer les comptes annuels";
        guides: "Fiches pratiques";
        simulators: "Simulateurs";
      };
    };
  }
}
