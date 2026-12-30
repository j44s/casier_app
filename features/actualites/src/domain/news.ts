/*
 * Actualités du cabinet : types, listes de ciblage et règles pures (tri, visibilité, mises à jour de la liste).
 */
import { DEFAULT_LOCALE, intlLocale, type Locale } from "@casier/core/i18n";

/** Actualité du cabinet. */
export interface NewsItem {
  id: string;
  /** Date de création, au format AAAA-MM-JJ. */
  date: string;
  title: string;
  excerpt: string;
  /** Teinte de l'illustration. */
  hue: number;
  /** Lien de « Lire le détail » : URL de l'article (facultatif). */
  url?: string;
  /** Publication activée (absent = publiée, pour les actualités enregistrées avant ce champ). */
  published?: boolean;
  /** Image de l'actualité (sinon : illustration dessinée avec la teinte). */
  imageUrl?: string;
  /** Activités NAF ciblées : « S:H » (section entière) ou « D:52 » (division). Vide = tous les clients. */
  activities?: string[];
  /** Conditions d'affichage (absentes = tous les clients). */
  conditions?: NewsConditions;
}

interface NewsConditions {
  legalForm?: string;
  incomeCategory?: string;
  /** Réservée aux clients disposant d'une lettre de mission (LDM) de paie. */
  payrollEngagement?: boolean;
}

/* Formes juridiques et catégories de revenus : valeurs enregistrées dans `conditions` (données, non traduites). */
export const LEGAL_FORMS = [
  "Entreprise individuelle (EI)",
  "Micro-entreprise",
  "EURL",
  "SARL",
  "SAS",
  "SASU",
  "SA",
  "SNC",
  "SCI",
  "Association",
];

export const INCOME_CATEGORIES = [
  "Bénéfices industriels et commerciaux (BIC)",
  "Bénéfices non commerciaux (BNC)",
  "Bénéfices agricoles (BA)",
  "Impôt sur les sociétés (IS)",
  "Revenus fonciers",
];

/** De la plus récente à la plus ancienne. */
export const sortNews = (list: NewsItem[]) =>
  [...list].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));

/** Date d'une actualité (« 8 décembre 2026 »), dans la langue voulue, en UTC. */
export const formatNewsDate = (iso: string, locale: Locale = DEFAULT_LOCALE) =>
  new Date(iso).toLocaleDateString(intlLocale(locale), {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

/** Visible par les clients : publication activée et date de publication atteinte (`today` : AAAA-MM-JJ local). */
export const isNewsVisible = (n: NewsItem, today: string) => n.published !== false && n.date <= today;

/**
 * Résumé des conditions d'affichage : forme juridique et catégorie de revenus (valeurs enregistrées), puis le libellé
 * de la LDM de paie, fourni par l'interface (`t("actualites:conditions.payrollEngagement")`, français par défaut).
 */
export function conditionsSummary(c?: NewsConditions, payrollLabel = "LDM de paie"): string[] {
  if (!c) return [];
  return [c.legalForm, c.incomeCategory, c.payrollEngagement ? payrollLabel : undefined].filter((v): v is string =>
    Boolean(v),
  );
}

/** Ajoute l'actualité, ou remplace celle qui a le même identifiant ; la liste reste triée. */
export const upsertNews = (list: NewsItem[], item: NewsItem) =>
  sortNews(list.some((n) => n.id === item.id) ? list.map((n) => (n.id === item.id ? item : n)) : [...list, item]);

/** Retire l'actualité. */
export const removeNews = (list: NewsItem[], id: string) => list.filter((n) => n.id !== id);
