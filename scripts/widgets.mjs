#!/usr/bin/env node
/**
 * Registre des widgets de l'accueil (docs/adr/0018-accueil-widgets-et-disposition.md).
 *
 *   node scripts/widgets.mjs           → vérifie, puis écrit le registre (npm run widgets)
 *   node scripts/widgets.mjs --check   → vérifie sans rien écrire ; échoue si le registre n'est pas à jour
 *                                        (lancé par `npm run typecheck`)
 *
 * Fiches : features/<paquet>/src/ui/widgets/<nom>.widget.tsx, deux formes :
 *   export default defineWidget({…})          → un widget ; le nom du fichier donne l'identifiant
 *                                                (`to-sort.widget.tsx` → `toSort`)
 *   export default defineWidget([{ id: "a", … }, { id: "b", … }])
 *                                             → plusieurs widgets ; chacun son `id`, écrit en texte littéral
 * Un identifiant est unique dans l'application. Textes : `widgets.<id>.name` et
 * `widgets.<id>.description` dans `src/i18n/fr.json` et `en.json` du paquet.
 *
 * Fichier généré (ne pas modifier à la main) : features/accueil/src/ui/widgets.generated.ts. Les paquets de l'accueil
 * (`features/accueil/package.json`) sont tenus à jour : ceux des widgets, plus ceux qu'il importe lui-même.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const check = process.argv.includes("--check");
const LOCALES = ["fr", "en"];
const HOME = "accueil";
const OUTPUT = `features/${HOME}/src/ui/widgets.generated.ts`;
const SUFFIX = ".widget.tsx";

const problems = [];
const camel = (name) => name.replace(/-(\w)/g, (_, c) => c.toUpperCase());

/** Fiches trouvées, avec le nom d'import de chacune dans le registre et les identifiants qu'elle déclare. */
const fiches = readdirSync(path.join(ROOT, "features"))
  .sort()
  .flatMap((pkg) => {
    const dir = path.join(ROOT, "features", pkg, "src/ui/widgets");
    if (!existsSync(dir)) return [];
    return readdirSync(dir)
      .filter((f) => f.endsWith(SUFFIX))
      .sort()
      .map((file) => {
        const where = `features/${pkg}/src/ui/widgets/${file}`;
        const source = readFileSync(path.join(ROOT, where), "utf8");
        const base = camel(file.slice(0, -SUFFIX.length));
        // Largeurs en fraction de la grille : « a/b » avec 0 < a ≤ b (ou 1 pour toute la largeur).
        for (const [, a, b] of source.matchAll(/\b(?:w|maxWidth):\s*["'](\d+)\/(\d+)["']/g))
          if (!(Number(a) > 0 && Number(a) <= Number(b)))
            problems.push(`${where} : largeur « ${a}/${b} » invalide (fraction entre 0 et 1, ex. « 1/3 »)`);
        if (/export default defineWidget\(\s*\[/.test(source)) {
          const ids = [...source.matchAll(/^\s*id:\s*["']([^"']+)["']/gm)].map((m) => m[1]);
          if (!ids.length) problems.push(`${where} : tableau sans \`id: "…"\` écrit en clair`);
          return { pkg, file, where, alias: `${camel(pkg)}${base[0].toUpperCase()}${base.slice(1)}Widgets`, ids };
        }
        if (!/export default defineWidget\(\s*\{/.test(source))
          problems.push(`${where} : doit exporter par défaut \`defineWidget({…})\` ou \`defineWidget([…])\``);
        return { pkg, file, where, alias: base, ids: [base] };
      });
  });
const widgets = fiches.flatMap((f) => f.ids.map((id) => ({ ...f, id })));

const seen = new Map();
for (const w of widgets) {
  const { where } = w;
  if (!/^[a-z][A-Za-z0-9]*$/.test(w.id))
    problems.push(`${where} : identifiant « ${w.id} » invalide (camelCase, ex. « invoicesToApprove »)`);
  if (seen.has(w.id)) problems.push(`${where} : identifiant « ${w.id} » déjà pris par ${seen.get(w.id)}`);
  seen.set(w.id, where);
  for (const l of LOCALES) {
    const file = `features/${w.pkg}/src/i18n/${l}.json`;
    let texts = {};
    try {
      texts = JSON.parse(readFileSync(path.join(ROOT, file), "utf8"));
    } catch {
      problems.push(`${file} : absent ou illisible`);
    }
    for (const key of ["name", "description"])
      if (typeof texts.widgets?.[w.id]?.[key] !== "string")
        problems.push(`${file} : texte manquant « widgets.${w.id}.${key} »`);
  }
}

const HEADER =
  "/* Fichier généré par scripts/widgets.mjs (npm run widgets) à partir des fiches *.widget.tsx : ne pas modifier. */";
const generated = `${HEADER}
import { type WidgetDefinition, widgetOf } from "@casier/ui/widgets/define-widget";

${fiches.map((f) => `import ${f.alias} from "@casier/${f.pkg}/ui/widgets/${f.file.slice(0, -4)}";`).join("\n")}

/** Widgets de l'accueil par identifiant ; \`ns\` : espace de noms de leurs textes (\`widgets.<id>.name\`, \`.description\`). */
export const WIDGETS = {
${widgets.map((w) => `  ${w.id}: { ...widgetOf(${w.alias}, "${w.id}"), ns: "${w.pkg}" },`).join("\n")}
} satisfies Record<string, WidgetDefinition & { ns: string }>;

export type WidgetId = keyof typeof WIDGETS;
`;

// Paquets d'écran dont l'accueil dépend : ceux des widgets et ceux qu'il importe lui-même (hors registre).
const homeSrc = path.join(ROOT, "features", HOME, "src");
const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(path.join(dir, e.name)) : /\.tsx?$/.test(e.name) ? [path.join(dir, e.name)] : [],
  );
const features = new Set(readdirSync(path.join(ROOT, "features")));
const imported = walk(homeSrc)
  .filter((f) => path.relative(ROOT, f) !== OUTPUT)
  .flatMap((f) => [...readFileSync(f, "utf8").matchAll(/from\s+["']@casier\/([\w-]+)\//g)].map((m) => m[1]));
const needed = new Set([...widgets.map((w) => w.pkg), ...imported].filter((p) => features.has(p) && p !== HOME));
const pkgFile = path.join(ROOT, "features", HOME, "package.json");
const pkg = JSON.parse(readFileSync(pkgFile, "utf8"));
const deps = Object.fromEntries(
  Object.entries(pkg.dependencies).filter(([name]) => {
    const short = name.replace(/^@casier\//, "");
    return !(name.startsWith("@casier/") && features.has(short)) || needed.has(short);
  }),
);
for (const p of needed) deps[`@casier/${p}`] = "*";
const sortedDeps = Object.fromEntries(Object.entries(deps).sort(([a], [b]) => a.localeCompare(b)));
const depsChanged = JSON.stringify(sortedDeps) !== JSON.stringify(pkg.dependencies);

const current = existsSync(path.join(ROOT, OUTPUT)) ? readFileSync(path.join(ROOT, OUTPUT), "utf8") : null;
const stale = [];
if (current !== generated) stale.push(OUTPUT);
if (depsChanged) stale.push(`features/${HOME}/package.json (dépendances)`);

if (problems.length || (check && stale.length)) {
  if (problems.length) console.error(`Widgets : ${problems.length} problème(s)\n  ${problems.join("\n  ")}`);
  if (check && stale.length) console.error(`Pas à jour (lancer npm run widgets) :\n  ${stale.join("\n  ")}`);
  process.exit(1);
}
if (!check) {
  if (current !== generated) writeFileSync(path.join(ROOT, OUTPUT), generated);
  if (depsChanged) {
    pkg.dependencies = sortedDeps;
    writeFileSync(pkgFile, `${JSON.stringify(pkg, null, 2)}\n`);
    console.log("Dépendances de l'accueil modifiées : lancer npm install.");
  }
}
console.log(`Widgets : OK (${widgets.length} widgets)`);
