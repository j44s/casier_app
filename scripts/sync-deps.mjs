#!/usr/bin/env node
/**
 * Dépendances communes du monorepo, en un seul endroit : le package.json de la racine.
 *
 * - `devDependencies` de la racine : outils utilisés par tous les workspaces (TypeScript, types React, tsconfig).
 *   Installés une fois à la racine, visibles de tous les workspaces : on les retire donc des workspaces.
 * - `catalog` de la racine : version unique de chaque bibliothèque utilisée par plusieurs workspaces.
 *   Ce script l'injecte dans le package.json de chaque workspace qui la déclare.
 * - Les packages internes (@casier/*) sont toujours référencés en "*" (version du workspace).
 *
 *   node scripts/sync-deps.mjs           → met les package.json à jour (puis lancer `npm install`)
 *   node scripts/sync-deps.mjs --check   → n'écrit rien, échoue s'il y a un écart (utilisé par `npm run typecheck`)
 */
import { readFileSync, writeFileSync, globSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const check = process.argv.includes("--check");
const SECTIONS = ["dependencies", "devDependencies", "peerDependencies"];
const INTERNAL = "@casier/";

const read = (file) => JSON.parse(readFileSync(file, "utf8"));
const root = read(path.join(ROOT, "package.json"));
const catalog = root.catalog ?? {};
const hoisted = root.devDependencies ?? {};

const files = root.workspaces.flatMap((pattern) => globSync(`${pattern}/package.json`, { cwd: ROOT })).sort();

const problems = [];
const usage = new Map(); // dépendance externe → workspaces qui la déclarent

for (const rel of files) {
  const file = path.join(ROOT, rel);
  const pkg = read(file);
  const before = JSON.stringify(pkg);
  const where = `${pkg.name} (${rel})`;

  for (const section of SECTIONS) {
    const deps = pkg[section];
    if (!deps) continue;
    for (const [name, version] of Object.entries(deps)) {
      if (name.startsWith(INTERNAL)) {
        // Outil commun installé à la racine (ex. @casier/tsconfig) : rien à déclarer dans le workspace.
        if (section === "devDependencies" && name in hoisted) {
          delete deps[name];
          problems.push(`${where} : ${name} est fourni par la racine`);
        } else if (version !== "*") {
          deps[name] = "*";
          problems.push(`${where} : ${name} doit être en "*" (workspace)`);
        }
        continue;
      }
      if (section === "devDependencies" && name in hoisted) {
        delete deps[name];
        problems.push(`${where} : ${name} est fourni par la racine`);
        continue;
      }
      if (section !== "peerDependencies") usage.set(name, [...(usage.get(name) ?? []), pkg.name]);
      if (name in catalog && version !== catalog[name]) {
        deps[name] = catalog[name];
        problems.push(`${where} : ${name} ${version} → ${catalog[name]} (catalog)`);
      }
    }
    if (!Object.keys(deps).length) delete pkg[section];
  }

  if (!check && JSON.stringify(pkg) !== before) writeFileSync(file, JSON.stringify(pkg, null, 2) + "\n");
}

// Bibliothèque partagée par plusieurs workspaces mais absente du catalog : à y ajouter.
for (const [name, users] of usage) {
  if (users.length > 1 && !(name in catalog)) {
    problems.push(`${name} est utilisé par ${users.join(", ")} : ajoutez-le au "catalog" de la racine`);
  }
}
for (const name of Object.keys(catalog)) {
  if (!usage.has(name)) problems.push(`catalog : ${name} n'est plus utilisé par aucun workspace`);
}

if (!problems.length) {
  console.log(`Dépendances cohérentes (${files.length} workspaces).`);
} else if (check) {
  console.error(
    `Dépendances incohérentes :\n  - ${problems.join("\n  - ")}\n\nLancez « npm run deps:sync » puis « npm install ».`,
  );
  process.exit(1);
} else {
  console.log(`Corrigé :\n  - ${problems.join("\n  - ")}\n\nLancez « npm install » pour mettre le lockfile à jour.`);
}
