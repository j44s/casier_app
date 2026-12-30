#!/usr/bin/env node
/**
 * Vérifie la clean architecture des écrans (docs/adr/0001-structure-du-code.md).
 *
 *   node scripts/check-architecture.mjs              → tous les écrans (lancé par `npm run typecheck`)
 *   node scripts/check-architecture.mjs email trousseau → seulement ces écrans
 *
 * Dans features/<écran>/src, les dépendances vont vers l'intérieur :
 *   ui → application → domain ; infrastructure → domain ; application → infrastructure.
 * - domain/         : pur. Ni React, ni Next, ni navigateur, ni @casier/ui ou @casier/account, ni les autres couches.
 * - infrastructure/ : persistance, API, données de démo. Pas de React, ni application/ ni ui/.
 * - application/    : hooks (cas d'usage). Pas d'ui/.
 * - ui/             : composants. Passe par application/ (jamais infrastructure/ ni server/).
 * - server/         : code serveur (server-only). Ni ui/ ni application/.
 * - i18n/           : textes traduits (ADR 0009). Pur comme domain/, sans aucune autre couche ; importable par toutes.
 * Depuis un autre package, un écran ne s'importe jamais par son infrastructure/ ni son server/ (sauf server/routes/*).
 * Les briques partagées découpées en couches (packages/<nom>/src/domain existe, ex. @casier/preview) suivent les
 * mêmes règles ; aucune brique de packages/ n'importe un écran (les dépendances vont de packages/ vers features/).
 * Les anciens dossiers (components, lib, hooks, data) sont refusés.
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const only = process.argv.slice(2);
const LAYERS = ["domain", "application", "infrastructure", "ui", "server", "i18n"];
const LEGACY = ["components", "lib", "hooks", "data"];

/** Couches qu'une couche n'a pas le droit d'importer (chemins relatifs). */
const FORBIDDEN_LAYERS = {
  domain: ["application", "infrastructure", "ui", "server"],
  infrastructure: ["application", "ui"],
  application: ["ui"],
  ui: ["infrastructure", "server"],
  server: ["application", "ui"],
  i18n: ["domain", "application", "infrastructure", "ui", "server"],
};
/** Paquets qu'une couche n'a pas le droit d'importer. */
const FORBIDDEN_PACKAGES = {
  domain: [
    /^react($|\/)/,
    /^react-dom/,
    /^next($|\/)/,
    /^@casier\/ui\//,
    /^@casier\/account\//,
    /^@casier\/preview\/(?!domain\/)/,
    /^server-only$/,
  ],
  infrastructure: [/^react($|\/)/, /^@casier\/ui\//],
  i18n: [/^react($|\/)/, /^react-dom/, /^next($|\/)/, /^@casier\/(?!core\/)/, /^server-only$/],
};

const walk = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const p = path.join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : /\.(ts|tsx)$/.test(name) ? [p] : [];
  });

const importsOf = (file) =>
  [
    ...readFileSync(file, "utf8").matchAll(
      /(?:import|export)\s[^"']*?from\s+["']([^"']+)["']|import\(\s*["']([^"']+)["']\s*\)/g,
    ),
  ].map((m) => m[1] ?? m[2]);

const problems = [];
const report = (file, msg) => problems.push(`${path.relative(ROOT, file)} : ${msg}`);

const features = readdirSync(path.join(ROOT, "features")).filter((f) => !only.length || only.includes(f));
const isDir = (p) => {
  try {
    return statSync(p).isDirectory();
  } catch {
    return false;
  }
};
/** Briques partagées en couches : leur src/ a un domain/. */
const layeredPackages = readdirSync(path.join(ROOT, "packages")).filter(
  (p) => isDir(path.join(ROOT, "packages", p, "src/domain")) && (!only.length || only.includes(p)),
);
const targets = [
  ...features.map((f) => path.join(ROOT, "features", f, "src")),
  ...layeredPackages.map((p) => path.join(ROOT, "packages", p, "src")),
];

for (const src of targets) {
  for (const legacy of LEGACY) {
    try {
      if (statSync(path.join(src, legacy)).isDirectory())
        report(path.join(src, legacy), `ancien dossier « ${legacy} »`);
    } catch {}
  }
  for (const file of walk(src)) {
    const rel = path.relative(src, file);
    const layer = rel.split(path.sep)[0];
    if (!LAYERS.includes(layer)) continue; // page.tsx, settings-page.tsx : points d'entrée, libres
    const content = readFileSync(file, "utf8");
    if ((layer === "domain" || layer === "i18n") && /^["']use client["']/m.test(content))
      report(file, `« use client » interdit dans ${layer}/`);
    for (const spec of importsOf(file)) {
      if (spec.startsWith(".")) {
        const target = path.relative(src, path.resolve(path.dirname(file), spec)).split(path.sep)[0];
        if (FORBIDDEN_LAYERS[layer]?.includes(target))
          report(file, `${layer}/ ne doit pas importer ${target}/ (${spec})`);
      } else if (FORBIDDEN_PACKAGES[layer]?.some((re) => re.test(spec))) {
        report(file, `${layer}/ ne doit pas importer « ${spec} »`);
      }
    }
  }
}

// Imports d'un écran depuis un autre package : seulement ses points d'entrée publics.
const allFeatures = readdirSync(path.join(ROOT, "features"));
const consumers = [
  ...walk(path.join(ROOT, "app/src")),
  ...readdirSync(path.join(ROOT, "features")).flatMap((f) => walk(path.join(ROOT, "features", f, "src"))),
  ...readdirSync(path.join(ROOT, "packages"))
    .map((p) => path.join(ROOT, "packages", p, "src"))
    .filter(isDir)
    .flatMap(walk),
];
for (const file of consumers) {
  const rel = path.relative(ROOT, file);
  const own = rel.match(/^features\/([^/]+)\//)?.[1];
  for (const spec of importsOf(file)) {
    const m = spec.match(/^@casier\/([^/]+)\/(.+)$/);
    if (!m || m[1] === own || !allFeatures.includes(m[1])) continue;
    if (rel.startsWith("packages/")) {
      report(file, `une brique partagée n'importe pas un écran : ${spec}`);
      continue;
    }
    const sub = m[2];
    if (sub.startsWith("infrastructure/") || (sub.startsWith("server/") && !sub.startsWith("server/routes/")))
      report(file, `import interne d'un autre écran : ${spec}`);
  }
}

if (problems.length) {
  console.error(`Architecture : ${problems.length} écart(s)\n  ${problems.join("\n  ")}`);
  process.exit(1);
}
const bricks = layeredPackages.length
  ? `, ${layeredPackages.length} brique${layeredPackages.length > 1 ? "s" : ""}`
  : "";
console.log(`Architecture : OK (${features.length} écran${features.length > 1 ? "s" : ""}${bricks})`);
