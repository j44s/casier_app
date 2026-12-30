import { DEFAULT_LOCALE, intlLocale, type Locale, translator } from "./i18n";

/**
 * Dates : jour local, « il y a 5 min », groupes « Aujourd’hui / Hier / Cette semaine… ». `locale` (ADR 0009) vaut le
 * français par défaut ; les textes viennent de l'espace de noms « common » (`dates.…`).
 */

const pad = (n: number) => String(n).padStart(2, "0");
/** AAAA-MM-JJ en heure locale. */
export const localDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
/**
 * Jour courant AAAA-MM-JJ en heure locale. À préférer à `new Date().toISOString().slice(0, 10)`, qui donne le jour UTC
 * (la veille entre minuit et 1 h ou 2 h en France). Lit l'horloge : à appeler dans l'interface ou l'application, et à
 * passer en paramètre aux fonctions du domaine.
 */
export const today = () => localDay(new Date());
/** Jour AAAA-MM-JJ décalé de `days` jours (calendrier local). */
export function addDays(day: string, days: number): string {
  const d = new Date(`${day}T00:00:00`);
  d.setDate(d.getDate() + days);
  return localDay(d);
}

/** Formats `Intl.DateTimeFormat` mis en cache par langue (coûteux à instancier dans des boucles ou grilles). */
const longDayFormats = new Map<string, Intl.DateTimeFormat>();
const monthYearFormats = new Map<string, Intl.DateTimeFormat>();
const weekdayFormats = new Map<string, Intl.DateTimeFormat>();

/** Jour AAAA-MM-JJ affiché en entier en UTC selon la langue (« 02 décembre 2026 »). Retourne `day` si invalide. */
export function formatLongDay(day: string, locale: Locale = DEFAULT_LOCALE): string {
  const d = new Date(`${day}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return day;
  let format = longDayFormats.get(locale);
  if (!format) {
    format = new Intl.DateTimeFormat(intlLocale(locale), {
      day: "2-digit",
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    });
    longDayFormats.set(locale, format);
  }
  return format.format(d);
}

/** Libellé d'un mois avec majuscule initiale (« Décembre 2026 »). `monthZeroBased` : 0 = janvier … 11 = décembre. */
export function formatMonthLabel(year: number, monthZeroBased: number, locale: Locale = DEFAULT_LOCALE): string {
  const intl = intlLocale(locale);
  let format = monthYearFormats.get(locale);
  if (!format) {
    format = new Intl.DateTimeFormat(intl, { month: "long", year: "numeric", timeZone: "UTC" });
    monthYearFormats.set(locale, format);
  }
  const raw = format.format(new Date(Date.UTC(year, monthZeroBased, 1)));
  return raw.charAt(0).toLocaleUpperCase(intl) + raw.slice(1);
}

/** Noms localisés des 7 jours de la semaine, de lundi à dimanche. */
export function weekdayLabels(locale: Locale = DEFAULT_LOCALE): string[] {
  let format = weekdayFormats.get(locale);
  if (!format) {
    format = new Intl.DateTimeFormat(intlLocale(locale), { weekday: "long", timeZone: "UTC" });
    weekdayFormats.set(locale, format);
  }
  // 2024-01-01 est un lundi.
  return Array.from({ length: 7 }, (_, i) => format.format(new Date(Date.UTC(2024, 0, 1 + i))));
}

/** Jour AAAA-MM-JJ affiché en entier selon la langue : « 08/04/2026 », « 4/8/2026 ». */
export const formatDay = (day: string, locale: Locale = DEFAULT_LOCALE) =>
  new Date(`${day}T00:00:00`).toLocaleDateString(intlLocale(locale), {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

const dayDiff = (date: Date, now: Date) =>
  Math.round(
    (new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime() -
      new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()) /
      86_400_000,
  );
const time = (d: Date, locale: Locale) =>
  d.toLocaleTimeString(intlLocale(locale), { hour: "2-digit", minute: "2-digit" });

/** « Il y a 5 min », « Hier, 09:12 », « lundi, 14:05 », « 08/12 »… */
export function formatRelative(iso: string, now = new Date(), locale: Locale = DEFAULT_LOCALE): string {
  const t = translator(locale);
  const d = new Date(iso);
  const minutes = Math.floor((now.getTime() - d.getTime()) / 60_000);
  const days = dayDiff(d, now);
  if (minutes < 1) return t("dates.justNow");
  if (minutes < 60) return t("dates.minutesAgo", { count: minutes });
  if (days === 0)
    return minutes < 6 * 60
      ? t("dates.hoursAgo", { count: Math.floor(minutes / 60) })
      : t("dates.todayAt", { time: time(d, locale) });
  if (days === 1) return t("dates.yesterdayAt", { time: time(d, locale) });
  if (days < 7) return `${d.toLocaleDateString(intlLocale(locale), { weekday: "long" })}, ${time(d, locale)}`;
  return d.toLocaleDateString(intlLocale(locale), {
    day: "2-digit",
    month: "2-digit",
    ...(d.getFullYear() !== now.getFullYear() ? { year: "numeric" } : {}),
  });
}

export const formatFull = (iso: string, locale: Locale = DEFAULT_LOCALE) =>
  new Date(iso).toLocaleString(intlLocale(locale), { dateStyle: "full", timeStyle: "short" });

/** Groupes de dates de la liste. */
export function dateGroup(iso: string, now = new Date(), locale: Locale = DEFAULT_LOCALE): string {
  const t = translator(locale);
  const days = dayDiff(new Date(iso), now);
  if (days === 0) return t("dates.groups.today");
  if (days === 1) return t("dates.groups.yesterday");
  if (days < 7) return t("dates.groups.thisWeek");
  if (days < 30) return t("dates.groups.thisMonth");
  return t("dates.groups.older");
}

/** « aujourd’hui », « il y a 3 jours », « il y a 2 mois » (ancienneté d'une date, au jour près). */
export function formatSince(iso: string, now = Date.now(), locale: Locale = DEFAULT_LOCALE): string {
  const t = translator(locale);
  const days = Math.floor((now - new Date(iso).getTime()) / 86_400_000);
  if (days < 1) return t("dates.since.today");
  if (days < 31) return t("dates.since.days", { count: days });
  return t("dates.since.months", { count: Math.floor(days / 30) });
}
