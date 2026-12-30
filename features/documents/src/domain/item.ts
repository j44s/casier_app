import type { PaymentRecord } from "@casier/banque/domain/payment";

import type { FolderBase } from "./folder-types";
import type { Qualification } from "./qualification";
import type { TrashOrigin } from "./trash";

type ItemType = "file" | "folder";

export interface Item {
  id: string;
  type: ItemType;
  name: string;
  /** Dossier parent, `null` pour la racine. */
  parentId: string | null;
  /** Taille en octets (0 pour un dossier). */
  size: number;
  /** Type MIME (vide pour un dossier). */
  mime: string;
  /** Base du dossier (client, fournisseur, banque), choisie à la racine et héritée par les sous-dossiers. */
  folderType?: FolderBase;
  /** Identifiant du tiers (`@casier/tiers`) lié à ce dossier (`Clients/<nom>` ou `Fournisseurs/<nom>`). */
  tierId?: string;
  /** Espace « privé » (réservé à l'adhérent), hérité de la racine. Absent : espace partagé. */
  space?: "private";
  /** Compte qui a créé ou importé l'élément (un invité ne peut supprimer que les siens). */
  createdBy?: string;
  /** Corbeille : date de mise à la corbeille (le contenu d'un dossier y part avec lui, sans être marqué). */
  trashedAt?: number;
  /** Compte qui a mis l'élément à la corbeille. */
  trashedBy?: string;
  /** Chemin d'origine au moment de la suppression, pour le recréer à la restauration si besoin. */
  trashedFrom?: TrashOrigin[];
  /** Empreinte SHA-256 du contenu (hexadécimal), pour repérer les doublons à l'import. Fichiers seulement. */
  hash?: string;
  /** Qualification saisie dans le viewer (type de document et champs propres à ce type). Fichiers seulement. */
  qualification?: Qualification;
  /** « Document vu » : date et compte qui l'a marqué (interrupteur du viewer). Fichiers seulement. */
  seenAt?: number;
  seenBy?: string;
  /** Paiements enregistrés sur une facture (déclarés, ou virements Bridge), du plus ancien au plus récent. */
  payments?: InvoicePayment[];
  createdAt: number;
  updatedAt: number;
}

/** Paiement d'une facture : ce que le panneau de paiement (@casier/banque) a produit, daté et signé. */
export interface InvoicePayment extends PaymentRecord {
  id: string;
  at: number;
  by: string;
}

/** `qualification: null` retire la qualification ; `seen` marque le document comme vu, ou non. */
export type ItemPatch = Partial<Pick<Item, "name" | "parentId">> & {
  qualification?: Qualification | null;
  seen?: boolean;
};
