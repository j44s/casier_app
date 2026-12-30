/*
 * Découpe d'un PDF en plusieurs documents (@casier/preview). Un plan est une liste de documents, chacun une liste de pages du PDF
 * d'origine (dans l'ordre voulu, avec leur rotation). Module pur : utilisé par l'écran de découpe et par le serveur,
 * qui vérifie le plan reçu avant de fabriquer les fichiers.
 */

const ROTATIONS = [0, 90, 180, 270] as const;
type Rotation = (typeof ROTATIONS)[number];

interface PlanPage {
  /** Page du PDF d'origine, à partir de 0. */
  page: number;
  /** Rotation ajoutée à celle de la page, dans le sens des aiguilles d'une montre. */
  rotation: Rotation;
}

export type SplitPlan = PlanPage[][];

/** Position d'une page dans le plan : document `group`, rang `index`. */
export interface PagePos {
  group: number;
  index: number;
}

/** Plan de départ : un seul document, toutes les pages dans l'ordre. */
export const initialPlan = (pageCount: number): SplitPlan => [
  Array.from({ length: pageCount }, (_, page) => ({ page, rotation: 0 as Rotation })),
];

export const planPageCount = (plan: SplitPlan) => plan.reduce((n, g) => n + g.length, 0);

/** Vrai si le plan ne change rien au document (un seul document, toutes les pages, dans l'ordre, sans rotation). */
export const isUnchanged = (plan: SplitPlan, pageCount: number) =>
  plan.length === 1 && plan[0]!.length === pageCount && plan[0]!.every((p, i) => p.page === i && p.rotation === 0);

const withoutEmpty = (plan: SplitPlan) => plan.filter((g) => g.length > 0);

/** Coupe le document `group` avant la page `index` : il devient deux documents. */
export function cutBefore(plan: SplitPlan, group: number, index: number): SplitPlan {
  const g = plan[group];
  if (!g || index <= 0 || index >= g.length) return plan;
  return [...plan.slice(0, group), g.slice(0, index), g.slice(index), ...plan.slice(group + 1)];
}

/** Rattache le document `group` au suivant (annule une coupe). */
export function joinWithNext(plan: SplitPlan, group: number): SplitPlan {
  const g = plan[group];
  const next = plan[group + 1];
  if (!g || !next) return plan;
  return [...plan.slice(0, group), [...g, ...next], ...plan.slice(group + 2)];
}

/** Redécoupe toutes les pages, dans l'ordre actuel, en documents de `size` pages. */
export function chunk(plan: SplitPlan, size: number): SplitPlan {
  const pages = plan.flat();
  const out: SplitPlan = [];
  for (let i = 0; i < pages.length; i += size) out.push(pages.slice(i, i + size));
  return out;
}

/** Tourne une page d'un quart de tour (sens horaire). */
export function rotate(plan: SplitPlan, { group, index }: PagePos): SplitPlan {
  return plan.map((g, gi) =>
    gi !== group ? g : g.map((p, pi) => (pi !== index ? p : { ...p, rotation: ((p.rotation + 90) % 360) as Rotation })),
  );
}

/** Retire une page ; un document qui n'a plus de page disparaît. */
export function removePage(plan: SplitPlan, { group, index }: PagePos): SplitPlan {
  return withoutEmpty(plan.map((g, gi) => (gi !== group ? g : g.filter((_, pi) => pi !== index))));
}

/**
 * Déplace une page. `to` désigne la place d'insertion telle qu'elle apparaît avant le déplacement (avant la page
 * `to.index` du document `to.group`) ; `to.group === plan.length` crée un nouveau document à la fin.
 */
export function movePage(plan: SplitPlan, from: PagePos, to: PagePos): SplitPlan {
  const page = plan[from.group]?.[from.index];
  if (!page) return plan;
  const target = to.group === from.group && to.index > from.index ? to.index - 1 : to.index;
  if (to.group === from.group && target === from.index) return plan;

  const next = plan.map((g) => [...g]);
  next[from.group]!.splice(from.index, 1);
  if (to.group >= next.length) next.push([page]);
  else next[to.group]!.splice(target, 0, page);
  return withoutEmpty(next);
}

/**
 * Nom d'un document issu de la découpe : le nom d'origine, numéroté s'il y en a plusieurs. C'est un nom de fichier
 * enregistré (donnée), pas un libellé : il reste en français.
 */
export const partName = (base: string, index: number, total: number) =>
  total === 1 ? base : `${base} - partie ${index + 1}`;

/** Raison d'un plan refusé, en identifiant (traduite par l'écran : `preview:split.errors.<code>`). */
type SplitPlanErrorCode = "empty" | "emptyDocument" | "missingPage" | "pageTwice" | "badRotation";

export class SplitPlanError extends Error {
  constructor(readonly code: SplitPlanErrorCode) {
    super(code);
  }
}

/**
 * Vérifie un plan reçu par l'API pour un PDF de `pageCount` pages : au moins une page, documents non vides, pages
 * existantes et utilisées une seule fois, rotations connues. Lève une `SplitPlanError` sinon.
 */
export function parsePlan(raw: unknown, pageCount: number): SplitPlan {
  if (!Array.isArray(raw) || raw.length === 0) throw new SplitPlanError("empty");
  const seen = new Set<number>();
  const plan = raw.map((group) => {
    if (!Array.isArray(group) || group.length === 0) throw new SplitPlanError("emptyDocument");
    return group.map((p) => {
      const page = (p as Partial<PlanPage>)?.page;
      const rotation = (p as Partial<PlanPage>)?.rotation ?? 0;
      if (!Number.isInteger(page) || page! < 0 || page! >= pageCount) throw new SplitPlanError("missingPage");
      if (seen.has(page!)) throw new SplitPlanError("pageTwice");
      if (!ROTATIONS.includes(rotation as Rotation)) throw new SplitPlanError("badRotation");
      seen.add(page!);
      return { page: page!, rotation: rotation as Rotation };
    });
  });
  return plan;
}
