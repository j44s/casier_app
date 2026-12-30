#!/usr/bin/env node
/**
 * Traductions (docs/adr/0009-internationalisation.md) : vérifie les fichiers JSON et génère le code qui les relie à
 * i18next.
 *
 *   node scripts/i18n.mjs           → vérifie, puis écrit les fichiers générés (npm run i18n)
 *   node scripts/i18n.mjs --check   → vérifie sans rien écrire ; échoue si un fichier généré n'est pas à jour
 *                                     (lancé par `npm run typecheck`)
 *
 * Espaces de noms (un dossier `i18n/` avec `fr.json` et `en.json`) :
 *   packages/core/src/i18n     → « common » : textes communs à tout le projet (actions, dates, rôles, services,
 *                                 composants partagés de @casier/ui…)
 *   app/src/i18n          → « shell » : cadre de l'application (navigation, menus)
 *   features/<écran>/src/i18n  → « <écran> » : textes propres à l'écran
 *   packages/<nom>/src/i18n    → « <nom> » : textes d'une brique partagée (ex. « preview »)
 *
 * Vérifications : le français est la source ; l'anglais doit avoir exactement les mêmes clés et, pour chaque clé, les
 * mêmes variables `{{…}}`. Les pluriels s'écrivent `clé_one` / `clé_other` (variable `{{count}}`), un contexte
 * `clé_<contexte>`.
 *
 * Fichiers générés (ne pas modifier à la main) :
 *   <dossier>/messages.ts          → l'espace de noms et ses textes, et leur type pour i18next (clés et variables
 *                                    vérifiées à la compilation)
 *   app/src/i18n/registry.ts  → enregistre tous les espaces de noms au démarrage de l'application
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const check = process.argv.includes("--check");
const LOCALES = ["fr", "en"];
const SOURCE = "fr";
const HEADER =
  "/* Fichier généré par scripts/i18n.mjs (npm run i18n) à partir de fr.json et en.json : ne pas modifier. */";

const namespaces = [
  { ns: "common", dir: "packages/core/src/i18n" },
  { ns: "shell", dir: "app/src/i18n", app: true },
  ...readdirSync(path.join(ROOT, "features"))
    .filter((f) => existsSync(path.join(ROOT, "features", f, "src/i18n", `${SOURCE}.json`)))
    .sort()
    .map((f) => ({ ns: f, dir: `features/${f}/src/i18n`, pkg: `features/${f}/package.json` })),
  // Briques partagées qui ont leurs propres textes (packages/<nom>/src/i18n → « <nom> »), sauf core (« common »).
  ...readdirSync(path.join(ROOT, "packages"))
    .filter((p) => p !== "core" && existsSync(path.join(ROOT, "packages", p, "src/i18n", `${SOURCE}.json`)))
    .sort()
    .map((p) => ({ ns: p, dir: `packages/${p}/src/i18n`, pkg: `packages/${p}/package.json` })),
];

const problems = [];
const outputs = new Map(); // fichier → contenu attendu

/** Clés à plat (`a.b.c`) → texte. */
function flatten(obj, prefix = "", out = new Map()) {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (typeof v === "string") out.set(key, v);
    else if (v && typeof v === "object" && !Array.isArray(v)) flatten(v, key, out);
    else
      problems.push(
        `${key} : seuls les textes et les groupes sont permis (pas de ${Array.isArray(v) ? "liste" : typeof v})`,
      );
  }
  return out;
}
const variables = (text) => [...new Set([...text.matchAll(/\{\{\s*([\w.]+)/g)].map((m) => m[1]))].sort().join(", ");

/** Type TypeScript littéral, au format de Prettier (une propriété par ligne, guillemets seulement si nécessaire). */
function literalType(value, indent) {
  if (typeof value === "string") return JSON.stringify(value);
  const pad = "  ".repeat(indent + 1);
  const lines = Object.entries(value).map(([k, v]) => {
    const key = /^[A-Za-z_$][\w$]*$/.test(k) ? k : JSON.stringify(k);
    return `${pad}${key}: ${literalType(v, indent + 1)};`;
  });
  return `{\n${lines.join("\n")}\n${"  ".repeat(indent)}}`;
}

for (const { ns, dir, pkg } of namespaces) {
  const files = Object.fromEntries(
    LOCALES.map((l) => {
      const file = path.join(ROOT, dir, `${l}.json`);
      try {
        return [l, JSON.parse(readFileSync(file, "utf8"))];
      } catch (e) {
        problems.push(`${dir}/${l}.json : ${existsSync(file) ? `JSON invalide (${e.message})` : "fichier absent"}`);
        return [l, {}];
      }
    }),
  );
  const source = flatten(files[SOURCE]);
  for (const l of LOCALES.filter((l) => l !== SOURCE)) {
    const other = flatten(files[l]);
    for (const [key, text] of source) {
      if (!other.has(key)) problems.push(`${dir}/${l}.json : clé manquante « ${key} »`);
      else if (variables(text) !== variables(other.get(key)))
        problems.push(
          `${dir}/${l}.json : « ${key} » n'a pas les mêmes variables ({{${variables(other.get(key))}}} au lieu de {{${variables(text)}}})`,
        );
    }
    for (const key of other.keys())
      if (!source.has(key)) problems.push(`${dir}/${l}.json : clé « ${key} » absente de ${SOURCE}.json`);
  }

  outputs.set(
    path.join(dir, "messages.ts"),
    `${HEADER}
import en from "./en.json";
import fr from "./fr.json";

export const namespace = "${ns}";
export const resources = { fr, en };

declare module "i18next" {
  interface ResourceNamespaceMap {
    ${/^[A-Za-z_$][\w$]*$/.test(ns) ? ns : JSON.stringify(ns)}: ${literalType(files[SOURCE], 2)};
  }
}
`,
  );

  // Un écran expose ses textes à l'application (registre) par `@casier/<écran>/i18n/messages`.
  if (pkg) {
    const json = JSON.parse(readFileSync(path.join(ROOT, pkg), "utf8"));
    if (json.exports?.["./i18n/*"] !== "./src/i18n/*.ts") {
      if (check) problems.push(`${pkg} : export « ./i18n/* » manquant (lancer npm run i18n)`);
      else {
        json.exports = { ...json.exports, "./i18n/*": "./src/i18n/*.ts" };
        writeFileSync(path.join(ROOT, pkg), `${JSON.stringify(json, null, 2)}\n`);
      }
    }
  }
}

const imported = namespaces.filter((n) => n.ns !== "common");
const alias = (ns) => ns.replace(/-(\w)/g, (_, c) => c.toUpperCase());
outputs.set(
  "app/src/i18n/registry.ts",
  `${HEADER}
import { addNamespace } from "@casier/core/i18n";

${imported
  .map((n) =>
    n.app
      ? `import * as ${alias(n.ns)} from "./messages";`
      : `import * as ${alias(n.ns)} from "@casier/${n.ns}/i18n/messages";`,
  )
  .join("\n")}

/** Espaces de noms de l'application et des écrans (« common » est déjà chargé par @casier/core/i18n). */
for (const { namespace, resources } of [${imported.map((n) => alias(n.ns)).join(", ")}]) addNamespace(namespace, resources);
`,
);

const stale = [];
for (const [file, content] of outputs) {
  const abs = path.join(ROOT, file);
  const current = existsSync(abs) ? readFileSync(abs, "utf8") : null;
  if (current === content) continue;
  if (check) stale.push(file);
  else writeFileSync(abs, content);
}

if (problems.length || stale.length) {
  if (problems.length) console.error(`Traductions : ${problems.length} écart(s)\n  ${problems.join("\n  ")}`);
  if (stale.length) console.error(`Fichiers générés pas à jour (lancer npm run i18n) :\n  ${stale.join("\n  ")}`);
  process.exit(1);
}
console.log(`Traductions : OK (${namespaces.length} espaces de noms, ${LOCALES.join(" / ")})`);
