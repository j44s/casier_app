import { foldText } from "@casier/core/text";
/**
 * Portails administratifs utiles à une entreprise, par thème (liens externes, ouverts dans un nouvel onglet).
 * Le domaine ne garde que des identifiants : thèmes, noms, descriptions et démarches sont traduits dans
 * `i18n/` (`groups.<thème>`, `portals.<portail>.name|description`, `tasks.<démarche>`, identifiant unique d'une démarche).
 */

const PORTAL_GROUPS = [
  {
    id: "sante",
    portals: [{ id: "ameli", url: "https://www.ameli.fr", tasks: ["sickLeave", "salaryCertificate", "workAccident"] }],
  },
  {
    id: "social",
    portals: [
      {
        id: "urssaf",
        url: "https://www.urssaf.fr",
        tasks: ["vigilanceCertificate", "hiringDeclaration", "paymentSchedule"],
      },
      { id: "netEntreprises", url: "https://www.net-entreprises.fr", tasks: ["fileDsn", "trackDeclarations"] },
      { id: "franceTravail", url: "https://www.francetravail.fr", tasks: ["postJob", "hiringAid"] },
    ],
  },
  {
    id: "fiscal",
    portals: [
      {
        id: "impots",
        url: "https://www.impots.gouv.fr/professionnel",
        tasks: ["vat", "cfeNotices", "secureMessaging"],
      },
    ],
  },
  {
    id: "juridique",
    portals: [
      { id: "inpi", url: "https://procedures.inpi.fr", tasks: ["amendStatutes", "moveHeadOffice"] },
      { id: "infogreffe", url: "https://www.infogreffe.fr", tasks: ["kbis", "fileAccounts"] },
      { id: "servicePublic", url: "https://entreprendre.service-public.fr", tasks: ["guides", "simulators"] },
    ],
  },
] as const;

export type PortalGroup = (typeof PORTAL_GROUPS)[number];
export type Portal = PortalGroup["portals"][number];

/** Vue filtrée d'un thème : ses portails retenus par la recherche. */
type PortalGroupView = { id: PortalGroup["id"]; portals: readonly Portal[] };

/**
 * Portails dont le thème, le nom, la description ou une démarche contient la recherche (sans accents ni casse).
 * `text` donne les textes affichés (traduits) d'un portail dans son thème.
 */
export function searchPortals(
  query: string,
  text: (group: PortalGroup, portal: Portal) => readonly string[],
): PortalGroupView[] {
  const q = foldText(query.trim());
  if (!q) return [...PORTAL_GROUPS];
  return PORTAL_GROUPS.map((g) => ({
    id: g.id,
    portals: g.portals.filter((p: Portal) => foldText(text(g, p).join(" ")).includes(q)),
  })).filter((g) => g.portals.length);
}
