#!/usr/bin/env node
/**
 * Code mort : exports jamais utilisés hors de leur fichier, et fichiers jamais importés
 * (service de langage TypeScript, sans dépendance supplémentaire).
 *
 *   npm run deadcode
 *
 * - « MORT »    : utilisé nulle part → supprimer.
 * - « interne » : utilisé seulement dans son propre fichier → retirer `export`.
 * Les composants shadcn de packages/ui sont ignorés (générés, exports complets volontaires : ADR 0005).
 * Les points d'entrée de Next.js (page, layout, route… de app) sont exclus.
 */
const ts = require("typescript");
const path = require("node:path");
const fs = require("node:fs");

const ROOT = path.resolve(__dirname, "..");
const SHADCN_OWN = new Set(["data-table", "filters", "fullscreen-dialog", "initials", "page-stack", "tab-slider"]);

const files = [];
const walk = (dir) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (["node_modules", ".next"].includes(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (/\.tsx?$/.test(e.name) && !e.name.endsWith(".d.ts")) files.push(p);
  }
};
for (const d of ["app/src", "features", "packages"]) walk(path.join(ROOT, d));

const isShadcn = (f) => {
  const m = f.match(/packages\/ui\/src\/components\/([^/]+)\.tsx$/);
  return !!m && !SHADCN_OWN.has(m[1]);
};
const isEntry = (f) =>
  /\/app\/src\/app\/(.*\/)?(page|layout|route|not-found|error|global-error|loading|template|default)\.tsx?$/.test(f) ||
  /\/app\/src\/(proxy|middleware|instrumentation)\.ts$/.test(f);

const options = {
  jsx: ts.JsxEmit.Preserve,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  target: ts.ScriptTarget.ES2022,
  skipLibCheck: true,
  baseUrl: path.join(ROOT, "app"),
  paths: { "@/*": ["src/*"] },
};
const host = {
  getScriptFileNames: () => files,
  getScriptVersion: () => "1",
  getScriptSnapshot: (f) => (fs.existsSync(f) ? ts.ScriptSnapshot.fromString(fs.readFileSync(f, "utf8")) : undefined),
  getCurrentDirectory: () => ROOT,
  getCompilationSettings: () => options,
  getDefaultLibFileName: ts.getDefaultLibFilePath,
  fileExists: ts.sys.fileExists,
  readFile: ts.sys.readFile,
  readDirectory: ts.sys.readDirectory,
  directoryExists: ts.sys.directoryExists,
  getDirectories: ts.sys.getDirectories,
  realpath: ts.sys.realpath, // suit les liens node_modules/@casier/* vers les workspaces
};
const service = ts.createLanguageService(host);
const program = service.getProgram();
const checker = program.getTypeChecker();
const rel = (f) => path.relative(ROOT, f);

const imported = new Set();
for (const sf of program.getSourceFiles())
  for (const imp of sf.imports ?? []) {
    const r = ts.resolveModuleName(imp.text, sf.fileName, options, ts.sys).resolvedModule;
    if (r) imported.add(fs.realpathSync(r.resolvedFileName));
  }

const orphans = files.filter((f) => !isEntry(f) && !imported.has(fs.realpathSync(f)));
const unused = [];
for (const f of files) {
  if (isEntry(f) || isShadcn(f)) continue;
  const sf = program.getSourceFile(f);
  const mod = sf && checker.getSymbolAtLocation(sf);
  if (!mod) continue;
  for (const exp of checker.getExportsOfModule(mod)) {
    const decl = exp.declarations?.[0];
    if (!decl || decl.getSourceFile() !== sf) continue;
    // `export default <expression>` : les références se cherchent depuis le mot-clé `default`.
    const defaultKeyword = ts.isExportAssignment(decl)
      ? decl.getChildren().find((c) => c.kind === ts.SyntaxKind.DefaultKeyword)
      : undefined;
    const pos = (defaultKeyword ?? (exp.escapedName === "default" ? decl : (decl.name ?? decl))).getStart();
    const refs = (service.findReferences(f, pos) ?? []).flatMap((r) => r.references).filter((r) => !r.isDefinition);
    if (refs.some((r) => path.resolve(r.fileName) !== f)) continue;
    unused.push(`  ${rel(f)} : ${exp.escapedName} (${refs.length ? "interne" : "MORT"})`);
  }
}

console.log(`Fichiers jamais importés : ${orphans.length}`);
orphans.forEach((f) => console.log(`  ${rel(f)}`));
console.log(`\nExports inutiles hors de leur fichier : ${unused.length}`);
unused.forEach((l) => console.log(l));
