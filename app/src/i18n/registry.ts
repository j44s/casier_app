/* Fichier généré par scripts/i18n.mjs (npm run i18n) à partir de fr.json et en.json : ne pas modifier. */
import { addNamespace } from "@casier/core/i18n";

import * as shell from "./messages";
import * as accueil from "@casier/accueil/i18n/messages";
import * as achats from "@casier/achats/i18n/messages";
import * as actualites from "@casier/actualites/i18n/messages";
import * as administration from "@casier/administration/i18n/messages";
import * as articles from "@casier/articles/i18n/messages";
import * as assistance from "@casier/assistance/i18n/messages";
import * as banque from "@casier/banque/i18n/messages";
import * as demarches from "@casier/demarches/i18n/messages";
import * as devis from "@casier/devis/i18n/messages";
import * as documents from "@casier/documents/i18n/messages";
import * as donneesPersonnelles from "@casier/donnees-personnelles/i18n/messages";
import * as email from "@casier/email/i18n/messages";
import * as factures from "@casier/factures/i18n/messages";
import * as facturier from "@casier/facturier/i18n/messages";
import * as gestionActualites from "@casier/gestion-actualites/i18n/messages";
import * as informations from "@casier/informations/i18n/messages";
import * as journalCaisse from "@casier/journal-caisse/i18n/messages";
import * as livrables from "@casier/livrables/i18n/messages";
import * as login from "@casier/login/i18n/messages";
import * as messagerie from "@casier/messagerie/i18n/messages";
import * as notifications from "@casier/notifications/i18n/messages";
import * as nouveautes from "@casier/nouveautes/i18n/messages";
import * as parametresEntreprise from "@casier/parametres-entreprise/i18n/messages";
import * as profil from "@casier/profil/i18n/messages";
import * as sessionLoader from "@casier/session-loader/i18n/messages";
import * as suiviOuvertures from "@casier/suivi-ouvertures/i18n/messages";
import * as systemStatus from "@casier/system-status/i18n/messages";
import * as tableauDeBord from "@casier/tableau-de-bord/i18n/messages";
import * as tiers from "@casier/tiers/i18n/messages";
import * as trousseau from "@casier/trousseau/i18n/messages";
import * as ventes from "@casier/ventes/i18n/messages";
import * as preview from "@casier/preview/i18n/messages";

/** Espaces de noms de l'application et des écrans (« common » est déjà chargé par @casier/core/i18n). */
for (const { namespace, resources } of [shell, accueil, achats, actualites, administration, articles, assistance, banque, demarches, devis, documents, donneesPersonnelles, email, factures, facturier, gestionActualites, informations, journalCaisse, livrables, login, messagerie, notifications, nouveautes, parametresEntreprise, profil, sessionLoader, suiviOuvertures, systemStatus, tableauDeBord, tiers, trousseau, ventes, preview]) addNamespace(namespace, resources);
