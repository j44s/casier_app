/** Mots de passe : force, génération, réutilisation. */

/** Niveau de force, traduit par l'interface (`strength.<niveau>`). */
type StrengthLevel = "veryWeak" | "weak" | "fair" | "good" | "excellent";

type Strength = { score: 0 | 1 | 2 | 3 | 4; level: StrengthLevel; tone: string; bar: string };

const LEVELS: Omit<Strength, "score">[] = [
  { level: "veryWeak", tone: "text-destructive", bar: "bg-destructive" },
  { level: "weak", tone: "text-destructive", bar: "bg-destructive" },
  { level: "fair", tone: "text-amber-600 dark:text-amber-400", bar: "bg-amber-500" },
  { level: "good", tone: "text-emerald-600 dark:text-emerald-400", bar: "bg-emerald-500" },
  { level: "excellent", tone: "text-emerald-600 dark:text-emerald-400", bar: "bg-emerald-500" },
];

const COMMON = ["azerty", "qwerty", "password", "motdepasse", "123456", "admin", "bonjour", "soleil"];

/** Estimation simple : longueur, variété des caractères, motifs courants. */
export function strengthOf(password: string): Strength {
  let points = 0;
  if (password.length >= 8) points++;
  if (password.length >= 12) points++;
  if (password.length >= 16) points++;
  const classes = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(password)).length;
  points += Math.max(0, classes - 1);
  const lower = password.toLowerCase();
  if (COMMON.some((w) => lower.includes(w))) points -= 2;
  if (/(.)\1{2,}/.test(password)) points--;
  // Une année (2024, 1987…) se devine facilement.
  if (/(19|20)\d{2}/.test(password)) points--;
  const score = (password ? Math.max(0, Math.min(4, Math.round(points * 0.75))) : 0) as Strength["score"];
  return { score, ...LEVELS[score] };
}

export const isWeak = (password: string) => strengthOf(password).score <= 1;

const SETS = {
  lower: "abcdefghijkmnopqrstuvwxyz",
  upper: "ABCDEFGHJKLMNPQRSTUVWXYZ",
  digits: "23456789",
  symbols: "!#$%&*+-=?@_",
};

/** Mot de passe aléatoire (sans caractères ambigus : l, I, O, 0, 1), avec au moins un caractère de chaque famille. */
export function generatePassword(length = 20): string {
  const all = Object.values(SETS).join("");
  const random = (n: number) => crypto.getRandomValues(new Uint32Array(1))[0] % n;
  const chars = Object.values(SETS).map((set) => set[random(set.length)]);
  while (chars.length < length) chars.push(all[random(all.length)]);
  for (let i = chars.length - 1; i > 0; i--) {
    const j = random(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}

/** Mots de passe utilisés par plusieurs entrées (ensemble des identifiants d'entrées concernées). */
export function reusedIds(entries: { id: string; password: string }[]): Set<string> {
  const byPassword = new Map<string, string[]>();
  for (const e of entries) {
    if (!e.password) continue;
    byPassword.set(e.password, [...(byPassword.get(e.password) ?? []), e.id]);
  }
  return new Set([...byPassword.values()].filter((ids) => ids.length > 1).flat());
}

/** Domaine affichable d'une adresse : « https://www.urssaf.fr/x » → « urssaf.fr ». */
export function domainOf(url: string): string {
  if (!url) return "";
  try {
    return new URL(/^https?:\/\//i.test(url) ? url : `https://${url}`).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/** Adresse ouvrable dans un nouvel onglet (ajoute https:// si besoin). */
export const hrefOf = (url: string) => (/^https?:\/\//i.test(url) ? url : `https://${url}`);

export function isValidUrl(url: string): boolean {
  if (!url) return true;
  try {
    const u = new URL(hrefOf(url));
    return u.hostname.includes(".");
  } catch {
    return false;
  }
}
