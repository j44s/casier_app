import { foldText } from "@casier/core/text";
/**
 * Nomenclature d'activités française (NAF rév. 2) : sections (lettre) et divisions (2 chiffres).
 * Sélection d'une activité : « S:H » pour une section entière, « D:52 » pour une division.
 * Les libellés sont ceux de la nomenclature officielle de l'INSEE (données de référence, en français dans toutes les
 * langues de l'interface).
 */
interface NafDivision {
  code: string;
  label: string;
}

export interface NafSection {
  code: string;
  label: string;
  divisions: NafDivision[];
}

const d = (code: string, label: string): NafDivision => ({ code, label });

export const NAF_SECTIONS: NafSection[] = [
  {
    code: "A",
    label: "Agriculture, sylviculture et pêche",
    divisions: [
      d("01", "Culture et production animale, chasse et services annexes"),
      d("02", "Sylviculture et exploitation forestière"),
      d("03", "Pêche et aquaculture"),
    ],
  },
  {
    code: "B",
    label: "Industries extractives",
    divisions: [
      d("05", "Extraction de houille et de lignite"),
      d("06", "Extraction d’hydrocarbures"),
      d("07", "Extraction de minerais métalliques"),
      d("08", "Autres industries extractives"),
      d("09", "Services de soutien aux industries extractives"),
    ],
  },
  {
    code: "C",
    label: "Industrie manufacturière",
    divisions: [
      d("10", "Industries alimentaires"),
      d("11", "Fabrication de boissons"),
      d("12", "Fabrication de produits à base de tabac"),
      d("13", "Fabrication de textiles"),
      d("14", "Industrie de l’habillement"),
      d("15", "Industrie du cuir et de la chaussure"),
      d("16", "Travail du bois et fabrication d’articles en bois et en liège, à l’exception des meubles"),
      d("17", "Industrie du papier et du carton"),
      d("18", "Imprimerie et reproduction d’enregistrements"),
      d("19", "Cokéfaction et raffinage"),
      d("20", "Industrie chimique"),
      d("21", "Industrie pharmaceutique"),
      d("22", "Fabrication de produits en caoutchouc et en plastique"),
      d("23", "Fabrication d’autres produits minéraux non métalliques"),
      d("24", "Métallurgie"),
      d("25", "Fabrication de produits métalliques, à l’exception des machines et des équipements"),
      d("26", "Fabrication de produits informatiques, électroniques et optiques"),
      d("27", "Fabrication d’équipements électriques"),
      d("28", "Fabrication de machines et équipements n.c.a."),
      d("29", "Industrie automobile"),
      d("30", "Fabrication d’autres matériels de transport"),
      d("31", "Fabrication de meubles"),
      d("32", "Autres industries manufacturières"),
      d("33", "Réparation et installation de machines et d’équipements"),
    ],
  },
  {
    code: "D",
    label: "Production et distribution d’électricité, de gaz, de vapeur et d’air conditionné",
    divisions: [d("35", "Production et distribution d’électricité, de gaz, de vapeur et d’air conditionné")],
  },
  {
    code: "E",
    label: "Production et distribution d’eau ; assainissement, gestion des déchets et dépollution",
    divisions: [
      d("36", "Captage, traitement et distribution d’eau"),
      d("37", "Collecte et traitement des eaux usées"),
      d("38", "Collecte, traitement et élimination des déchets ; récupération"),
      d("39", "Dépollution et autres services de gestion des déchets"),
    ],
  },
  {
    code: "F",
    label: "Construction",
    divisions: [
      d("41", "Construction de bâtiments"),
      d("42", "Génie civil"),
      d("43", "Travaux de construction spécialisés"),
    ],
  },
  {
    code: "G",
    label: "Commerce ; réparation d’automobiles et de motocycles",
    divisions: [
      d("45", "Commerce et réparation d’automobiles et de motocycles"),
      d("46", "Commerce de gros, à l’exception des automobiles et des motocycles"),
      d("47", "Commerce de détail, à l’exception des automobiles et des motocycles"),
    ],
  },
  {
    code: "H",
    label: "Transports et entreposage",
    divisions: [
      d("49", "Transports terrestres et transport par conduites"),
      d("50", "Transports par eau"),
      d("51", "Transports aériens"),
      d("52", "Entreposage et services auxiliaires des transports"),
      d("53", "Activités de poste et de courrier"),
    ],
  },
  {
    code: "I",
    label: "Hébergement et restauration",
    divisions: [d("55", "Hébergement"), d("56", "Restauration")],
  },
  {
    code: "J",
    label: "Information et communication",
    divisions: [
      d("58", "Édition"),
      d(
        "59",
        "Production de films, de vidéo et de programmes de télévision ; enregistrement sonore et édition musicale",
      ),
      d("60", "Programmation et diffusion"),
      d("61", "Télécommunications"),
      d("62", "Programmation, conseil et autres activités informatiques"),
      d("63", "Services d’information"),
    ],
  },
  {
    code: "K",
    label: "Activités financières et d’assurance",
    divisions: [
      d("64", "Activités des services financiers, hors assurance et caisses de retraite"),
      d("65", "Assurance"),
      d("66", "Activités auxiliaires de services financiers et d’assurance"),
    ],
  },
  {
    code: "L",
    label: "Activités immobilières",
    divisions: [d("68", "Activités immobilières")],
  },
  {
    code: "M",
    label: "Activités spécialisées, scientifiques et techniques",
    divisions: [
      d("69", "Activités juridiques et comptables"),
      d("70", "Activités des sièges sociaux ; conseil de gestion"),
      d("71", "Activités d’architecture et d’ingénierie ; activités de contrôle et analyses techniques"),
      d("72", "Recherche-développement scientifique"),
      d("73", "Publicité et études de marché"),
      d("74", "Autres activités spécialisées, scientifiques et techniques"),
      d("75", "Activités vétérinaires"),
    ],
  },
  {
    code: "N",
    label: "Activités de services administratifs et de soutien",
    divisions: [
      d("77", "Activités de location et location-bail"),
      d("78", "Activités liées à l’emploi"),
      d("79", "Activités des agences de voyage, voyagistes, services de réservation et activités connexes"),
      d("80", "Enquêtes et sécurité"),
      d("81", "Services relatifs aux bâtiments et aménagement paysager"),
      d("82", "Activités administratives et autres activités de soutien aux entreprises"),
    ],
  },
  {
    code: "O",
    label: "Administration publique",
    divisions: [d("84", "Administration publique et défense ; sécurité sociale obligatoire")],
  },
  {
    code: "P",
    label: "Enseignement",
    divisions: [d("85", "Enseignement")],
  },
  {
    code: "Q",
    label: "Santé humaine et action sociale",
    divisions: [
      d("86", "Activités pour la santé humaine"),
      d("87", "Hébergement médico-social et social"),
      d("88", "Action sociale sans hébergement"),
    ],
  },
  {
    code: "R",
    label: "Arts, spectacles et activités récréatives",
    divisions: [
      d("90", "Activités créatives, artistiques et de spectacle"),
      d("91", "Bibliothèques, archives, musées et autres activités culturelles"),
      d("92", "Organisation de jeux de hasard et d’argent"),
      d("93", "Activités sportives, récréatives et de loisirs"),
    ],
  },
  {
    code: "S",
    label: "Autres activités de services",
    divisions: [
      d("94", "Activités des organisations associatives"),
      d("95", "Réparation d’ordinateurs et de biens personnels et domestiques"),
      d("96", "Autres services personnels"),
    ],
  },
  {
    code: "T",
    label: "Activités des ménages en tant qu’employeurs ; activités indifférenciées des ménages",
    divisions: [
      d("97", "Activités des ménages en tant qu’employeurs de personnel domestique"),
      d("98", "Activités indifférenciées des ménages en tant que producteurs de biens et services pour usage propre"),
    ],
  },
  {
    code: "U",
    label: "Activités extra-territoriales",
    divisions: [d("99", "Activités des organisations et organismes extraterritoriaux")],
  },
];

const SECTION_BY_DIVISION = new Map(NAF_SECTIONS.flatMap((s) => s.divisions.map((dv) => [dv.code, s] as const)));

export const sectionId = (code: string) => `S:${code}`;
export const divisionId = (code: string) => `D:${code}`;

/** Activité désignée par un identifiant (« S:H » ou « D:52 ») ; l'interface en compose le libellé. */
type Activity = { kind: "section" | "division"; code: string; label: string };

/** Section ou division d'un identifiant ; `undefined` s'il ne correspond à rien dans la nomenclature. */
export function activityOf(id: string): Activity | undefined {
  const [kind, code] = id.split(":");
  if (kind === "S") {
    const s = NAF_SECTIONS.find((x) => x.code === code);
    return s && { kind: "section", code: s.code, label: s.label };
  }
  const dv = SECTION_BY_DIVISION.get(code)?.divisions.find((x) => x.code === code);
  return dv && { kind: "division", code: dv.code, label: dv.label };
}

/** Type d'activité d'après l'identifiant seul (pour le libellé court, même hors nomenclature). */
export const activityKind = (id: string): Activity["kind"] => (id.startsWith("S:") ? "section" : "division");

/**
 * Coche / décoche une section ou une division en gardant une sélection normalisée :
 * une section entière remplace ses divisions, et toutes les divisions cochées deviennent la section.
 */
export function toggleActivity(selection: string[], id: string): string[] {
  const set = new Set(selection);
  const [kind, code] = id.split(":");
  if (kind === "S") {
    const section = NAF_SECTIONS.find((s) => s.code === code);
    if (!section) return selection;
    const on = set.has(id);
    section.divisions.forEach((dv) => set.delete(divisionId(dv.code)));
    if (on) set.delete(id);
    else set.add(id);
    return ordered(set);
  }
  const section = SECTION_BY_DIVISION.get(code);
  if (!section) return selection;
  const sid = sectionId(section.code);
  if (set.has(sid)) {
    // La section était entière : on garde toutes ses divisions sauf celle-ci.
    set.delete(sid);
    section.divisions.forEach((dv) => dv.code !== code && set.add(divisionId(dv.code)));
  } else if (set.has(id)) set.delete(id);
  else set.add(id);
  if (section.divisions.every((dv) => set.has(divisionId(dv.code)))) {
    section.divisions.forEach((dv) => set.delete(divisionId(dv.code)));
    set.add(sid);
  }
  return ordered(set);
}

/** État de coche d'une section : entière, partielle ou non. */
export function sectionState(selection: string[], code: string): "all" | "some" | "none" {
  if (selection.includes(sectionId(code))) return "all";
  const section = NAF_SECTIONS.find((s) => s.code === code);
  return section?.divisions.some((dv) => selection.includes(divisionId(dv.code))) ? "some" : "none";
}

export const isDivisionChecked = (selection: string[], code: string) =>
  selection.includes(divisionId(code)) || selection.includes(sectionId(SECTION_BY_DIVISION.get(code)?.code ?? ""));

/** Ordre de la nomenclature (A, 01, 02, B, 05…). */
function ordered(set: Set<string>): string[] {
  const out: string[] = [];
  for (const s of NAF_SECTIONS) {
    if (set.has(sectionId(s.code))) out.push(sectionId(s.code));
    for (const dv of s.divisions) if (set.has(divisionId(dv.code))) out.push(divisionId(dv.code));
  }
  return out;
}

/* ---------- recherche ---------- */

const norm = (v: string) => foldText(v).trim();

/** Sections et divisions correspondant aux deux recherches (code NAF, nom de catégorie). */
export function filterSections(codeQuery: string, nameQuery: string): NafSection[] {
  const code = codeQuery.replace(/[\s.]/g, "").toUpperCase();
  const name = norm(nameQuery);
  if (!code && !name) return NAF_SECTIONS;
  const out: NafSection[] = [];
  for (const s of NAF_SECTIONS) {
    const sectionByCode = !code || s.code === code;
    const sectionByName = !name || norm(s.label).includes(name);
    if (sectionByCode && sectionByName) {
      out.push(s);
      continue;
    }
    const divisions = s.divisions.filter(
      (dv) =>
        (!code || dv.code.startsWith(code.slice(0, 2)) || s.code === code) &&
        (!name || norm(dv.label).includes(name) || sectionByName),
    );
    if (divisions.length) out.push({ ...s, divisions });
  }
  return out;
}
