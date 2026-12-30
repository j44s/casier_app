#!/usr/bin/env node
/**
 * Capture d'écran d'une page de la maquette, avec Chrome sans interface (protocole DevTools, sans dépendance).
 *
 *   npm run screenshot -- <url> <fichier.png> [largeur=1440] [hauteur=900] [sombre=0|1] [compte=adherent] [langue=fr|en]
 *   npm run screenshot -- http://localhost:3000/emails /tmp/emails.png 390 844 1
 *
 * Ouvre une session de démonstration (localStorage + cookie), charge la page, la fait défiler pour déclencher les
 * animations d'apparition, revient en haut et capture la fenêtre. Le serveur de dev doit tourner (`npm run dev`).
 * Chrome : variable CHROME_PATH, sinon l'emplacement habituel sur macOS.
 */
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const [url, out, w = "1440", h = "900", dark = "0", account = "adherent", lang] = process.argv.slice(2);
if (!url || !out) {
  console.error(
    "Usage : npm run screenshot -- <url> <fichier.png> [largeur] [hauteur] [sombre 0|1] [compte] [langue fr|en]",
  );
  process.exit(1);
}
const CHROME = process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9333;
const profile = mkdtempSync(path.join(tmpdir(), "casier-chrome-"));
const chrome = spawn(
  CHROME,
  [
    "--headless=new",
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${profile}`,
    "--hide-scrollbars",
    "about:blank",
  ],
  { stdio: "ignore" },
);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

try {
  let targets;
  for (let i = 0; i < 50 && !targets; i++) {
    try {
      targets = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json();
    } catch {
      await sleep(200);
    }
  }
  if (!targets) throw new Error(`Chrome ne répond pas (${CHROME})`);
  const ws = new WebSocket(targets.find((t) => t.type === "page").webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener("open", r));
  let id = 0;
  const pending = new Map();
  ws.addEventListener("message", (e) => {
    const m = JSON.parse(e.data);
    pending.get(m.id)?.(m);
    pending.delete(m.id);
  });
  const send = (method, params = {}) =>
    new Promise((r) => {
      pending.set(++id, r);
      ws.send(JSON.stringify({ id, method, params }));
    });

  await send("Emulation.setDeviceMetricsOverride", { width: +w, height: +h, deviceScaleFactor: 1, mobile: +w < 700 });
  await send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-color-scheme", value: dark === "1" ? "dark" : "light" }],
  });
  await send("Page.navigate", { url: `${new URL(url).origin}/login` });
  await sleep(2500);
  await send("Runtime.evaluate", {
    expression:
      `localStorage.setItem("casier.session", ${JSON.stringify(account)}); document.cookie = "casier-session=${encodeURIComponent(account)}; path=/";` +
      // Langue de l'interface (ADR 0009) : enregistrée dans le profil du compte, comme depuis « Mon profil ».
      (lang
        ? `localStorage.setItem("casier.profile.${account}", JSON.stringify({ ...JSON.parse(localStorage.getItem("casier.profile.${account}") ?? "{}"), language: ${JSON.stringify(lang)} }));`
        : ""),
  });
  await send("Page.navigate", { url });
  await sleep(6000);
  await send("Runtime.evaluate", {
    expression: `(async () => { for (let y = 0; y < document.body.scrollHeight; y += 400) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); } scrollTo(0, 0); })()`,
    awaitPromise: true,
  });
  await sleep(2500);
  const shot = await send("Page.captureScreenshot", { format: "png" });
  writeFileSync(out, Buffer.from(shot.result.data, "base64"));
  ws.close();
  console.log(out);
} finally {
  chrome.kill();
  rmSync(profile, { recursive: true, force: true });
}
