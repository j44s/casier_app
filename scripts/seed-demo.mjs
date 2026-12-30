#!/usr/bin/env node
/**
 * Remet le casier dans un état de démonstration propre : arborescence, factures, tickets de caisse, scans de
 * plusieurs pages (pour tester la découpe), fichiers divers, et un espace privé plus léger. Noms et montants fictifs.
 * Comme le dépôt, le casier ne contient que des PDF, des PNG et des XML (factures électroniques, exports).
 *
 *   npm run seed                 → refuse si le casier contient déjà des éléments
 *   npm run seed:reset           → efface tout (fichiers, corbeille, journal) et recrée la démonstration
 *                                  (équivalent : npm run seed -- --force)
 *
 * Chaque fichier reçoit l'empreinte SHA-256 de son contenu (`hash`), comparée au dépôt pour signaler les doublons.
 *
 * Il prépare aussi, à la racine du projet, « test-import/ » : des fichiers à déposer pour tester chaque cas du dépôt
 * (valides, avertissements, erreurs, doublons de fichiers du casier, extensions refusées). Le dossier est recréé à
 * chaque lancement.
 *
 * Écrit directement dans STORAGE_DIR, résolu comme le fait le serveur : depuis app (donc app/storage par
 * défaut), quel que soit le dossier d'où le script est lancé. Le serveur relit l'index quand il change sur le disque :
 * pas besoin de redémarrer `npm run dev`.
 */
import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { deflateSync } from "node:zlib";

const PROJECT_DIR = path.resolve(import.meta.dirname, "..");
const APP_DIR = path.join(PROJECT_DIR, "app");
const ROOT = path.resolve(APP_DIR, process.env.STORAGE_DIR ?? "./storage");
const FILES = path.join(ROOT, "files");
const INDEX = path.join(ROOT, "index.json");
const JOURNAL = path.join(ROOT, "journal.json");
const force = process.argv.includes("--force");

/* ---------- PDF ---------- */

/**
 * Texte d'un PDF (polices standard en WinAnsi) : accents conservés, quelques signes typographiques convertis,
 * parenthèses et barres obliques inverses échappées.
 */
function pdfText(t) {
  const special = {
    "€": "\\200",
    "’": "\\222",
    œ: "\\234",
    "–": "\\226",
    "—": "\\227",
    "…": "\\205",
    "·": "\\267",
    "•": "\\225",
  };
  let out = "";
  for (const ch of t) {
    if (special[ch]) out += special[ch];
    else if (ch === "(" || ch === ")" || ch === "\\") out += "\\" + ch;
    else if (ch.charCodeAt(0) < 256) out += ch;
    else out += "-";
  }
  return out;
}

/** Largeur approximative d'un texte en Helvetica (pour aligner à droite). */
const textWidth = (t, size) => t.length * size * 0.5;

const A4 = [595, 842];
const TICKET = [226, 400];

/** Petit langage de dessin : chaque fonction renvoie des opérateurs PDF. */
const draw = {
  rect: (x, y, w, h, [r, g, b]) => `${r} ${g} ${b} rg ${x} ${y} ${w} ${h} re f`,
  line: (x1, y1, x2, y2, gray = 0.8) => `${gray} G 0.6 w ${x1} ${y1} m ${x2} ${y2} l S`,
  text: (x, y, t, { size = 10, font = "F1", color = [0.12, 0.12, 0.14] } = {}) =>
    `BT /${font} ${size} Tf ${color.join(" ")} rg ${x} ${y} Td (${pdfText(t)}) Tj ET`,
  right: (xr, y, t, opts = {}) => draw.text(xr - textWidth(t, opts.size ?? 10), y, t, opts),
};

const GRAY = [0.45, 0.46, 0.5];
const BAND = [0.16, 0.17, 0.21];

/** Page A4 de document : bandeau de l'émetteur, titre, informations, tableau, paragraphes, total, pied de page. */
function docPage(p, i, n) {
  const [w, h] = A4;
  const ops = [
    draw.rect(0, h - 58, w, 58, p.band ?? BAND),
    draw.text(40, h - 36, p.issuer ?? "Atelier Exemple", { size: 14, font: "F2", color: [1, 1, 1] }),
    draw.right(w - 40, h - 36, p.kind ?? "", { size: 10, color: [0.85, 0.86, 0.9] }),
    draw.text(40, h - 110, p.title, { size: 22, font: "F2" }),
  ];
  let y = h - 138;
  for (const meta of p.meta ?? []) {
    ops.push(draw.text(40, y, meta, { size: 10.5, color: GRAY }));
    y -= 16;
  }
  y -= 14;
  if (p.table) {
    const { head, rows } = p.table;
    ops.push(draw.rect(40, y - 6, w - 80, 22, [0.94, 0.94, 0.96]));
    ops.push(draw.text(48, y + 2, head[0], { size: 9.5, font: "F2" }));
    head
      .slice(1)
      .forEach((c, k) =>
        ops.push(draw.right(w - 48 - (head.length - 2 - k) * 90, y + 2, c, { size: 9.5, font: "F2" })),
      );
    y -= 26;
    for (const row of rows) {
      ops.push(draw.text(48, y, row[0], { size: 10 }));
      row.slice(1).forEach((c, k) => ops.push(draw.right(w - 48 - (row.length - 2 - k) * 90, y, c, { size: 10 })));
      ops.push(draw.line(40, y - 8, w - 40, y - 8, 0.9));
      y -= 24;
    }
    y -= 10;
  }
  for (const total of p.totals ?? []) {
    const strong = total.startsWith("Total TTC") || total.startsWith("Solde");
    ops.push(draw.right(w - 48, y, total, { size: strong ? 12 : 10.5, font: strong ? "F2" : "F1" }));
    y -= 20;
  }
  if (p.heading) {
    y -= 6;
    ops.push(draw.text(40, y, p.heading, { size: 13, font: "F2" }));
    y -= 22;
  }
  // Paragraphes : barres grises de longueur variable, à la façon d'un texte lointain.
  for (let k = 0; k < (p.paragraphs ?? 0) && y > 90; k++) {
    for (let l = 0; l < 5 && y > 90; l++) {
      const len = l === 4 ? 180 + ((k * 37 + i * 11) % 160) : w - 80 - ((k + l + i) % 3) * 22;
      ops.push(draw.rect(40, y, len, 6, [0.86, 0.87, 0.9]));
      y -= 13;
    }
    y -= 12;
  }
  for (const note of p.notes ?? []) {
    ops.push(draw.text(40, Math.max(y, 96), note, { size: 9.5, color: GRAY }));
    y -= 15;
  }
  ops.push(draw.line(40, 56, w - 40, 56));
  ops.push(
    draw.text(40, 40, p.footer ?? `${p.issuer ?? "Atelier Exemple"} · SIRET 000 000 000 00000`, {
      size: 8.5,
      color: GRAY,
    }),
  );
  ops.push(draw.right(w - 40, 40, `Page ${i + 1} / ${n}`, { size: 8.5, color: GRAY }));
  return ops;
}

/** Ticket de caisse : format étroit, police à chasse fixe, lignes et total. */
function ticketPage(t) {
  const [w, h] = TICKET;
  const mono = (y, s, size = 9, font = "F3") => draw.text(16, y, s, { size, font });
  const line = (label, amount) => label.padEnd(30 - amount.length).slice(0, 30 - amount.length) + amount;
  const ops = [draw.text((w - textWidth(t.shop, 12) * 1.15) / 2, h - 40, t.shop, { size: 12, font: "F2" })];
  let y = h - 58;
  for (const l of t.address) {
    ops.push(draw.text((w - textWidth(l, 8) * 1.1) / 2, y, l, { size: 8, color: GRAY }));
    y -= 12;
  }
  y -= 10;
  ops.push(mono(y, t.date));
  y -= 14;
  ops.push(mono(y, "-".repeat(30)));
  y -= 16;
  for (const [label, amount] of t.items) {
    ops.push(mono(y, line(label, amount)));
    y -= 14;
  }
  ops.push(mono(y, "-".repeat(30)));
  y -= 18;
  ops.push(mono(y, line("TOTAL TTC", t.total), 10.5, "F4"));
  y -= 16;
  for (const l of t.tax ?? []) {
    ops.push(mono(y, l, 8));
    y -= 12;
  }
  y -= 8;
  ops.push(mono(y, t.payment));
  y -= 26;
  ops.push(
    draw.text((w - textWidth("Merci de votre visite", 9) * 1.1) / 2, y, "Merci de votre visite", {
      size: 9,
      color: GRAY,
    }),
  );
  return ops;
}

/** PDF de plusieurs pages ; chaque page est `{ ticket }` ou une page de document (voir docPage). */
/**
 * `info` : dictionnaire d'informations du PDF (Title, Keywords…), en clair dans le fichier. `encrypt` déclare le PDF
 * protégé (dictionnaire /Encrypt sans vraie clé : il ne s'ouvre plus, c'est voulu pour tester l'avertissement).
 */
function pdf(pages, info, encrypt = false) {
  const fonts = ["Helvetica", "Helvetica-Bold", "Courier", "Courier-Bold"];
  const objs = ["<< /Type /Catalog /Pages 2 0 R >>", null];
  fonts.forEach((f) => objs.push(`<< /Type /Font /Subtype /Type1 /BaseFont /${f} /Encoding /WinAnsiEncoding >>`));
  const fontRes = fonts.map((_, k) => `/F${k + 1} ${k + 3} 0 R`).join(" ");
  const kids = [];
  pages.forEach((p, i) => {
    const [w, h] = p.ticket ? TICKET : A4;
    const content = (p.ticket ? ticketPage(p.ticket) : docPage(p, i, pages.length)).join("\n");
    const pageId = objs.length + 1;
    kids.push(`${pageId} 0 R`);
    objs.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Contents ${pageId + 1} 0 R /Resources << /Font << ${fontRes} >> >> >>`,
    );
    objs.push(`<< /Length ${Buffer.byteLength(content, "latin1")} >>\nstream\n${content}\nendstream`);
  });
  objs[1] = `<< /Type /Pages /Kids [${kids.join(" ")}] /Count ${pages.length} >>`;
  if (info)
    objs.push(
      `<< ${Object.entries(info)
        .map(([k, v]) => `/${k} (${pdfText(v)})`)
        .join(" ")} >>`,
    );

  let out = "%PDF-1.4\n%\xe2\xe3\xcf\xd3\n";
  const offsets = [];
  objs.forEach((o, i) => {
    offsets.push(Buffer.byteLength(out, "latin1"));
    out += `${i + 1} 0 obj\n${o}\nendobj\n`;
  });
  const xref = Buffer.byteLength(out, "latin1");
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
  out += offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("");
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R${info ? ` /Info ${objs.length} 0 R` : ""}${encrypt ? " /Encrypt << /Filter /Standard /V 1 /R 2 /O <00> /U <00> /P -4 >>" : ""} >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(out, "latin1");
}

/* ---------- modèles de documents ---------- */

const eur = (n) =>
  n.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).replace(/ | /g, " ") + " €";
const frDate = (iso) => iso.split("-").reverse().join("/");

/**
 * Facture (ou avoir) : page 1 avec les lignes et les totaux ; `pages` > 1 ajoute le détail des prestations puis les
 * conditions générales.
 */
function invoicePages({ issuer, to, number, date, due, lines, avoir = false, pages = 1, band }) {
  const net = lines.reduce((s, [, q, pu]) => s + q * pu, 0);
  const vat = Math.round(net * 20) / 100;
  const first = {
    issuer,
    band,
    kind: avoir ? "Avoir" : "Facture",
    title: `${avoir ? "Avoir" : "Facture"} n° ${number}`,
    meta: [
      `${avoir ? "Avoir" : "Facture"} adressée à : ${to}`,
      `Date : ${frDate(date)}`,
      ...(due ? [`Échéance : ${frDate(due)}`] : []),
    ],
    table: {
      head: ["Désignation", "Qté", "PU HT", "Total HT"],
      rows: lines.map(([label, q, pu]) => [label, String(q), eur(pu), eur(q * pu)]),
    },
    totals: [`Total HT : ${eur(net)}`, `TVA 20 % : ${eur(vat)}`, `Total TTC : ${eur(net + vat)}`],
    notes: ["Paiement par virement à réception. Pénalités de retard : 3 fois le taux d’intérêt légal."],
  };
  const extra = [
    { issuer, band, kind: "Facture", title: "Détail des prestations", meta: [`Facture n° ${number}`], paragraphs: 6 },
    {
      issuer,
      band,
      kind: "Facture",
      title: "Conditions générales de vente",
      heading: "Article 1 – Objet",
      paragraphs: 7,
    },
  ];
  return [first, ...extra].slice(0, pages);
}

const invoice = (spec) => () => pdf(invoicePages(spec));
/** Facture Factur-X (simulée) : le marqueur « urn:factur-x » des métadonnées suffit à la détection du dépôt. */
const facturX = (spec) => () =>
  pdf(invoicePages(spec), { Title: `Facture ${spec.number}`, Keywords: "Factur-X urn:factur-x.eu:1p0:basic" });

const quote =
  ({ issuer, to, number, date, lines }) =>
  () =>
    pdf([
      {
        ...invoicePages({ issuer, to, number, date, lines })[0],
        kind: "Devis",
        title: `Devis n° ${number}`,
        notes: ["Devis valable 30 jours."],
      },
      {
        issuer,
        kind: "Devis",
        title: "Conditions et planning",
        paragraphs: 5,
        notes: ["Bon pour accord, date et signature :"],
      },
    ]);

/** Contrat de `n` pages : page de garde puis articles. */
const contract =
  ({ issuer, title, parties, date, n }) =>
  () =>
    pdf(
      Array.from({ length: n }, (_, i) =>
        i === 0
          ? {
              issuer,
              kind: "Contrat",
              title,
              meta: [...parties, `Fait le ${frDate(date)}`],
              heading: "Préambule",
              paragraphs: 4,
            }
          : {
              issuer,
              kind: "Contrat",
              title: `Article ${i}`,
              heading: ["Durée", "Prix et révision", "Résiliation", "Responsabilités"][(i - 1) % 4],
              paragraphs: 7,
            },
      ),
    );

/** Relevé de compte sur `n` pages : opérations du mois, soldes. */
const statement =
  ({ bank, account, month, n, start, end }) =>
  () => {
    const ops = [
      ["Virement client Atelier Morel", "", "1 488,00"],
      ["Prélèvement Hébergement Cloud SAS", "58,80", ""],
      ["Carte – Station-service", "72,40", ""],
      ["Virement fournisseur Imprimerie Duval", "375,48", ""],
      ["Remise de chèques", "", "640,00"],
      ["Prélèvement URSSAF", "1 212,00", ""],
      ["Carte – Restaurant Le Comptoir", "46,50", ""],
      ["Virement client Studio Lumen", "", "3 576,00"],
      ["Frais de tenue de compte", "9,00", ""],
    ];
    return pdf(
      Array.from({ length: n }, (_, i) => ({
        issuer: bank,
        band: [0.1, 0.24, 0.3],
        kind: "Relevé de compte",
        title: i === 0 ? `Relevé de compte – ${month}` : `Relevé de compte – ${month} (suite)`,
        meta: i === 0 ? [account, `Solde au début de la période : ${start}`] : [account],
        table: { head: ["Opération", "Débit", "Crédit"], rows: ops.slice(0, 7 + ((i * 2) % 3)) },
        totals: i === n - 1 ? [`Solde en fin de période : ${end}`] : [],
        footer: `${bank} · Relevé établi automatiquement`,
      })),
    );
  };

const simple = (issuer, title, meta, paragraphs = 3, kind = "") => ({ issuer, title, meta, paragraphs, kind });

/** Tickets de caisse (une page étroite chacun) ; réutilisés dans les scans de notes de frais. */
const T = {
  carburant: {
    shop: "Station Les Platanes",
    address: ["Route nationale 7", "26000 Valence"],
    date: "18/11/2026  08:14",
    items: [["Gazole 41,32 L", "72,40"]],
    total: "72,40",
    tax: ["TVA 20 %         12,07"],
    payment: "Carte bancaire **** 4821",
  },
  peage: {
    shop: "Autoroute A7 – Péage",
    address: ["Gare de Valence Sud"],
    date: "18/11/2026  08:52",
    items: [["Classe 1", "18,30"]],
    total: "18,30",
    tax: ["TVA 20 %          3,05"],
    payment: "Carte bancaire **** 4821",
  },
  restaurant: {
    shop: "Restaurant Le Comptoir",
    address: ["12 place du Marché", "69002 Lyon"],
    date: "18/11/2026  12:47",
    items: [
      ["Menu du jour x2", "36,00"],
      ["Eau minérale", "4,50"],
      ["Cafés x2", "6,00"],
    ],
    total: "46,50",
    tax: ["TVA 10 %          4,23"],
    payment: "Carte bancaire **** 4821",
  },
  hotel: {
    shop: "Hôtel du Parc",
    address: ["5 avenue des Tilleuls", "69006 Lyon"],
    date: "19/11/2026  07:58",
    items: [
      ["Nuitée chambre simple", "89,00"],
      ["Petit-déjeuner", "12,00"],
      ["Taxe de séjour", "1,65"],
    ],
    total: "102,65",
    tax: ["TVA 10 %          9,18"],
    payment: "Carte bancaire **** 4821",
  },
  supermarche: {
    shop: "Supermarché du Centre",
    address: ["Centre commercial des Halles", "26000 Valence"],
    date: "22/11/2026  18:42",
    items: [
      ["Ramettes papier A4 x5", "24,95"],
      ["Café grains 1 kg", "12,90"],
    ],
    total: "37,85",
    tax: ["TVA 20 %          4,16", "TVA 5,5 %         0,67"],
    payment: "Carte bancaire **** 1093",
  },
  parking: {
    shop: "Parking Gare Part-Dieu",
    address: ["69003 Lyon"],
    date: "19/11/2026  18:05",
    items: [["Stationnement 9 h 40", "21,00"]],
    total: "21,00",
    tax: ["TVA 20 %          3,50"],
    payment: "Carte bancaire **** 4821",
  },
  pharmacie: {
    shop: "Pharmacie des Écoles",
    address: ["3 rue des Écoles", "26000 Valence"],
    date: "02/12/2026  17:20",
    items: [["Médicaments", "14,60"]],
    total: "14,60",
    tax: ["TVA 2,1 %         0,30"],
    payment: "Carte bancaire **** 1093",
  },
};
const ticket =
  (...keys) =>
  () =>
    pdf(keys.map((k) => ({ ticket: T[k] })));

/* ---------- autres fichiers ---------- */

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}

/**
 * Image PNG générée : « capture d'écran » (fenêtre avec barres de contenu) ou « photo » (dégradé + formes).
 * `hue` change la couleur d'une image à l'autre.
 */
function png(kind, hue, w = 640, h = 400) {
  const hsl = (hh, s, l) => {
    const a = s * Math.min(l, 1 - l);
    const f = (n) => {
      const k = (n + hh / 30) % 12;
      return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
    };
    return [f(0), f(8), f(4)];
  };
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 3 + 1)] = 0;
    for (let x = 0; x < w; x++) {
      let c;
      if (kind === "screen") {
        c = [246, 246, 248];
        if (y < 36) c = [228, 229, 233];
        else if (x < 150) c = [236, 237, 241];
        const row = Math.floor((y - 60) / 34);
        if (x >= 180 && y >= 60 && (y - 60) % 34 < 14 && row < 9 && x < 180 + 400 - ((row * 53) % 170))
          c = row === 0 ? hsl(hue, 0.65, 0.55) : [205, 207, 214];
        if (y > 60 && (y - 60) % 28 < 10 && x > 18 && x < 120) c = [212, 214, 220];
        if (y < 36 && x > 14 && x < 70 && Math.abs(y - 18) < 6 && (x - 14) % 20 < 12)
          c = [
            [236, 106, 94],
            [244, 191, 79],
            [97, 197, 84],
          ][Math.floor((x - 14) / 20)];
      } else {
        const t = y / h;
        c = hsl(hue + t * 40, 0.55, 0.75 - t * 0.35);
        const dx = x - w * 0.68;
        const dy = y - h * 0.3;
        if (dx * dx + dy * dy < 2800) c = hsl(hue + 180, 0.7, 0.85);
        if (y > h * 0.62 + Math.sin(x / 45) * 22) c = hsl(hue + 90, 0.35, 0.32 + (y / h) * 0.1);
      }
      raw.set(c, y * (w * 3 + 1) + 1 + x * 3);
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

/** Échappement des valeurs d'attributs XML. */
const xmlAttr = (v) => String(v).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const attrs = (o) =>
  Object.entries(o)
    .map(([k, v]) => ` ${k}="${xmlAttr(v)}"`)
    .join("");
/** Fichier XML simple : une racine (avec attributs) et des enfants vides `[nom, attributs]`. */
const xml = (root, rootAttrs, children) => () =>
  Buffer.from(
    `<?xml version="1.0" encoding="UTF-8"?>\n<${root}${attrs(rootAttrs)}>\n` +
      children.map(([name, a]) => `  <${name}${attrs(a)}/>\n`).join("") +
      `</${root}>\n`,
  );

/* ---------- arborescence ---------- */

/** Fichier : nom, date d'import, contenu ; `qualify(ctx)` pré-remplit la qualification (ctx.tiers : dossier du tiers). */
const f = (name, date, make, qualify) => ({ name, date, make, qualify });
const folder = (name, date, children = [], extra = {}) => ({ folder: name, date, children, ...extra });

const MOREL = "Atelier Morel";
const DUVAL = "Imprimerie Duval";
const CLOUD = "Hébergement Cloud SAS";

const SHARED = [
  folder(
    "Clients",
    "2025-01-03",
    [
      folder(MOREL, "2025-01-03", [
        folder("Devis", "2026-03-02", [
          f(
            "Devis D-2026-031 Atelier Morel.pdf",
            "2026-03-02",
            quote({
              issuer: "Casier Démo SARL",
              to: MOREL,
              number: "D-2026-031",
              date: "2026-03-02",
              lines: [
                ["Audit de l’atelier", 1, 650],
                ["Plan d’action", 1, 420],
              ],
            }),
          ),
        ]),
        folder("Factures", "2025-01-03", [
          f(
            "Facture F-2026-0412 Atelier Morel.pdf",
            "2026-04-30",
            invoice({
              issuer: "Casier Démo SARL",
              to: MOREL,
              number: "F-2026-0412",
              date: "2026-04-30",
              due: "2026-05-30",
              lines: [
                ["Accompagnement comptable – avril", 1, 980],
                ["Frais de déplacement", 1, 60],
              ],
            }),
            ({ tiers }) => ({
              type: "facture-client",
              date: "2026-04-30",
              invoice: {
                folderId: tiers,
                kind: "facture",
                amount: 1248,
                dueDate: "2026-05-30",
                number: "F-2026-0412",
                vatAmount: 208,
                netAmount: 1040,
              },
            }),
          ),
          f(
            "Facture F-2026-0518 Atelier Morel.pdf",
            "2026-05-31",
            invoice({
              issuer: "Casier Démo SARL",
              to: MOREL,
              number: "F-2026-0518",
              date: "2026-05-31",
              due: "2026-06-30",
              pages: 3,
              lines: [
                ["Accompagnement comptable – mai", 1, 980],
                ["Révision des comptes", 1, 540],
                ["Frais de déplacement", 2, 60],
              ],
            }),
          ),
        ]),
        folder("Contrats", "2025-01-03", [
          f(
            "Contrat de maintenance 2026.pdf",
            "2026-01-05",
            contract({
              issuer: "Casier Démo SARL",
              title: "Contrat de maintenance 2026",
              parties: [`Client : ${MOREL}`, "Prestataire : Casier Démo SARL"],
              date: "2026-01-05",
              n: 4,
            }),
          ),
        ]),
      ]),
      folder("Boulangerie Durand", "2025-09-12", [
        folder("Factures", "2025-09-12", [
          f(
            "Facture F-2026-0433 Boulangerie Durand.pdf",
            "2026-05-06",
            invoice({
              issuer: "Casier Démo SARL",
              to: "Boulangerie Durand",
              number: "F-2026-0433",
              date: "2026-05-06",
              lines: [["Tenue de comptabilité – mai", 1, 322]],
            }),
          ),
          f(
            "Avoir A-2026-007 Boulangerie Durand.pdf",
            "2026-05-20",
            invoice({
              issuer: "Casier Démo SARL",
              to: "Boulangerie Durand",
              number: "A-2026-007",
              date: "2026-05-20",
              avoir: true,
              lines: [["Remise commerciale", 1, 40]],
            }),
          ),
        ]),
      ]),
      folder("Studio Lumen", "2025-11-24", [
        folder("Devis", "2026-08-18", [
          f(
            "Devis D-2026-044 Studio Lumen.pdf",
            "2026-08-18",
            quote({
              issuer: "Casier Démo SARL",
              to: "Studio Lumen",
              number: "D-2026-044",
              date: "2026-08-18",
              lines: [
                ["Mise en place de la paie", 1, 1200],
                ["Formation", 2, 350],
              ],
            }),
          ),
        ]),
        folder("Factures", "2025-11-24", [
          f(
            "Facture F-2026-0587 Studio Lumen.pdf",
            "2026-09-30",
            invoice({
              issuer: "Casier Démo SARL",
              to: "Studio Lumen",
              number: "F-2026-0587",
              date: "2026-09-30",
              lines: [
                ["Mise en place de la paie", 1, 1200],
                ["Formation", 2, 350],
                ["Suivi mensuel", 1, 280],
              ],
            }),
          ),
        ]),
      ]),
      folder("Transports Vasseur", "2026-07-01", [
        folder("Factures", "2026-07-01", [
          f(
            "Facture F-2026-0601 Transports Vasseur.pdf",
            "2026-10-31",
            invoice({
              issuer: "Casier Démo SARL",
              to: "Transports Vasseur",
              number: "F-2026-0601",
              date: "2026-10-31",
              due: "2026-11-30",
              pages: 2,
              lines: [
                ["Tableau de bord flotte", 1, 2400],
                ["Analyse des coûts carburant", 1, 980],
              ],
            }),
          ),
        ]),
        folder("Contrats", "2026-07-01", [
          f(
            "Contrat cadre Transports Vasseur.pdf",
            "2026-07-01",
            contract({
              issuer: "Casier Démo SARL",
              title: "Contrat cadre de prestations",
              parties: ["Client : Transports Vasseur", "Prestataire : Casier Démo SARL"],
              date: "2026-07-01",
              n: 3,
            }),
          ),
        ]),
      ]),
      folder("Garage du Centre", "2026-02-14", [
        folder("Factures", "2026-02-14", [
          f(
            "Facture F-2026-0622 Garage du Centre.pdf",
            "2026-11-14",
            invoice({
              issuer: "Casier Démo SARL",
              to: "Garage du Centre",
              number: "F-2026-0622",
              date: "2026-11-14",
              lines: [["Bilan intermédiaire", 1, 645]],
            }),
          ),
        ]),
      ]),
    ],
    { base: "client" },
  ),

  folder(
    "Fournisseurs",
    "2025-02-21",
    [
      folder(DUVAL, "2026-05-30", [
        folder("Factures", "2026-05-30", [
          f(
            "Facture Imprimerie Duval FD-54872.pdf",
            "2026-05-30",
            invoice({
              issuer: DUVAL,
              band: [0.3, 0.16, 0.12],
              to: "Casier Démo SARL",
              number: "FD-54872",
              date: "2026-05-30",
              lines: [
                ["Cartes de visite x500", 1, 89],
                ["Plaquettes A4 x200", 1, 223.9],
              ],
            }),
            ({ tiers }) => ({
              type: "facture-fournisseur",
              date: "2026-05-30",
              comment: "Supports pour le salon de juin",
              invoice: {
                folderId: tiers,
                kind: "facture",
                amount: 375.48,
                number: "FD-54872",
                vatAmount: 62.58,
                netAmount: 312.9,
              },
            }),
          ),
          f(
            "Facture Imprimerie Duval FD-55103.pdf",
            "2026-09-12",
            invoice({
              issuer: DUVAL,
              band: [0.3, 0.16, 0.12],
              to: "Casier Démo SARL",
              number: "FD-55103",
              date: "2026-09-12",
              lines: [["Affiches A2 x20", 1, 146]],
            }),
          ),
        ]),
      ]),
      folder("Fournitures Bureau Plus", "2026-02-21", [
        folder("Factures", "2026-02-21", [
          f(
            "Facture 16458 Fournitures Bureau Plus.pdf",
            "2026-02-21",
            invoice({
              issuer: "Fournitures Bureau Plus",
              band: [0.12, 0.25, 0.4],
              to: "Casier Démo SARL",
              number: "16458",
              date: "2026-02-21",
              pages: 2,
              lines: [
                ["Ramettes A4 x10", 1, 42.5],
                ["Classeurs x12", 1, 31],
                ["Stylos x50", 1, 16],
              ],
            }),
          ),
        ]),
      ]),
      folder(CLOUD, "2026-01-10", [
        folder("Factures", "2026-01-10", [
          f(
            "FAC-2026-1104.pdf",
            "2026-10-17",
            invoice({
              issuer: CLOUD,
              band: [0.2, 0.12, 0.35],
              to: "Casier Démo SARL",
              number: "FAC-2026-1104",
              date: "2026-10-17",
              lines: [["Hébergement – octobre", 1, 49]],
            }),
          ),
          f(
            "FAC-2026-1187.pdf",
            "2026-11-17",
            invoice({
              issuer: CLOUD,
              band: [0.2, 0.12, 0.35],
              to: "Casier Démo SARL",
              number: "FAC-2026-1187",
              date: "2026-11-17",
              lines: [["Hébergement – novembre", 1, 49]],
            }),
          ),
        ]),
        folder("Contrats", "2026-01-10", [
          f(
            "Conditions de service Hébergement Cloud.pdf",
            "2026-01-10",
            contract({
              issuer: CLOUD,
              title: "Conditions de service",
              parties: ["Client : Casier Démo SARL", `Prestataire : ${CLOUD}`],
              date: "2026-01-10",
              n: 3,
            }),
          ),
        ]),
      ]),
      folder("Énergie Verte", "2026-03-01", [
        folder("Factures", "2026-03-01", [
          f(
            "Facture électricité novembre 2026.pdf",
            "2026-12-03",
            invoice({
              issuer: "Énergie Verte",
              band: [0.1, 0.35, 0.2],
              to: "Casier Démo SARL",
              number: "EV-889214",
              date: "2026-12-03",
              due: "2026-12-18",
              pages: 2,
              lines: [
                ["Abonnement", 1, 18.4],
                ["Consommation 1 240 kWh", 1, 186],
              ],
            }),
          ),
        ]),
      ]),
    ],
    { base: "fournisseur" },
  ),

  folder(
    "Banques",
    "2025-01-02",
    [
      folder("Banque Exemple - Compte courant", "2025-01-02", [
        folder("Relevés", "2026-01-02", [
          f(
            "Relevé 2026-09.pdf",
            "2026-10-01",
            statement({
              bank: "Banque Exemple",
              account: "Compte courant n° •••• 4821",
              month: "septembre 2026",
              n: 2,
              start: "12 480,00 €",
              end: "14 215,40 €",
            }),
          ),
          f(
            "Relevé 2026-10.pdf",
            "2026-11-01",
            statement({
              bank: "Banque Exemple",
              account: "Compte courant n° •••• 4821",
              month: "octobre 2026",
              n: 3,
              start: "14 215,40 €",
              end: "16 032,90 €",
            }),
          ),
          f(
            "Relevé 2026-11.pdf",
            "2026-12-01",
            statement({
              bank: "Banque Exemple",
              account: "Compte courant n° •••• 4821",
              month: "novembre 2026",
              n: 2,
              start: "16 032,90 €",
              end: "15 288,62 €",
            }),
          ),
        ]),
        folder("Prêts", "2025-03-15", [
          f("Échéancier prêt véhicule.pdf", "2025-03-15", () =>
            pdf([
              {
                issuer: "Banque Exemple",
                band: [0.1, 0.24, 0.3],
                kind: "Prêt",
                title: "Tableau d’amortissement",
                meta: ["Prêt véhicule utilitaire – 18 000,00 €", "Taux : 3,90 % sur 48 mois"],
                table: {
                  head: ["Échéance", "Intérêts", "Capital"],
                  rows: Array.from({ length: 12 }, (_, k) => [
                    `${String(k + 1).padStart(2, "0")}/2025`,
                    eur(58.5 - k * 0.9),
                    eur(347.1 + k * 0.9),
                  ]),
                },
              },
              {
                issuer: "Banque Exemple",
                band: [0.1, 0.24, 0.3],
                kind: "Prêt",
                title: "Tableau d’amortissement (suite)",
                table: {
                  head: ["Échéance", "Intérêts", "Capital"],
                  rows: Array.from({ length: 12 }, (_, k) => [
                    `${String(k + 1).padStart(2, "0")}/2026`,
                    eur(47.7 - k * 0.9),
                    eur(357.9 + k * 0.9),
                  ]),
                },
              },
            ]),
          ),
        ]),
      ]),
      folder("Banque Démo - Livret", "2025-06-01", [
        folder("Relevés", "2026-07-01", [
          f(
            "Relevé livret 2026-06.pdf",
            "2026-07-01",
            statement({
              bank: "Banque Démo",
              account: "Livret n° •••• 0371",
              month: "juin 2026",
              n: 1,
              start: "25 000,00 €",
              end: "25 062,50 €",
            }),
          ),
        ]),
      ]),
    ],
    { base: "banque" },
  ),

  // Ce qui n'est pas encore rangé : de quoi tester la qualification et la découpe.
  folder("Documents à classer", "2026-12-09", [
    {
      ...f(
        "Facture FX-2026-0091 Hébergement Cloud SAS.pdf",
        "2026-12-05",
        facturX({
          issuer: CLOUD,
          to: "Casier Démo SARL",
          number: "FX-2026-0091",
          date: "2026-12-05",
          due: "2027-01-04",
          lines: [
            ["Hébergement – décembre", 1, 49],
            ["Sauvegarde externalisée", 1, 12],
          ],
        }),
      ),
      // Copie exacte dans test-import/ : doublon ET Factur-X au dépôt.
      copyTo: "4 - Doublons/Doublon - Facture FX-2026-0091 (Factur-X).pdf",
    },
    f("Ticket station-service 18-11.pdf", "2026-11-18", ticket("carburant"), () => ({
      type: "ticket-caisse",
      date: "2026-11-18",
      ticket: { category: "carburant", amount: 72.4, payment: "pro" },
    })),
    f("Ticket péage A7.pdf", "2026-11-18", ticket("peage")),
    f("Ticket restaurant Le Comptoir.pdf", "2026-11-18", ticket("restaurant")),
    f("Note hôtel du Parc.pdf", "2026-11-19", ticket("hotel")),
    f("Ticket supermarché 22-11.pdf", "2026-11-22", ticket("supermarche")),
    f("Scan notes de frais novembre.pdf", "2026-11-24", ticket("carburant", "peage", "restaurant", "hotel", "parking")),
    f("Scan factures fournisseurs novembre.pdf", "2026-12-02", () =>
      pdf([
        ...invoicePages({
          issuer: DUVAL,
          band: [0.3, 0.16, 0.12],
          to: "Casier Démo SARL",
          number: "FD-55290",
          date: "2026-11-08",
          lines: [["Flyers A5 x1000", 1, 118]],
        }),
        ...invoicePages({
          issuer: "Fournitures Bureau Plus",
          band: [0.12, 0.25, 0.4],
          to: "Casier Démo SARL",
          number: "16702",
          date: "2026-11-12",
          pages: 2,
          lines: [
            ["Toner imprimante", 2, 64],
            ["Agrafes", 1, 7.9],
          ],
        }),
        ...invoicePages({
          issuer: CLOUD,
          band: [0.2, 0.12, 0.35],
          to: "Casier Démo SARL",
          number: "FAC-2026-1187",
          date: "2026-11-17",
          lines: [["Hébergement – novembre", 1, 49]],
        }),
        ...invoicePages({
          issuer: "Énergie Verte",
          band: [0.1, 0.35, 0.2],
          to: "Casier Démo SARL",
          number: "EV-887102",
          date: "2026-11-03",
          lines: [["Consommation octobre", 1, 171.2]],
        }),
      ]),
    ),
    f("Scan 2026-12-08 10.42.pdf", "2026-12-08", () =>
      pdf([
        ...invoicePages({
          issuer: "Casier Démo SARL",
          to: "Garage du Centre",
          number: "F-2026-0644",
          date: "2026-12-05",
          lines: [["Révision des comptes", 1, 540]],
        }),
        simple(
          "URSSAF Exemple",
          "Attestation de vigilance",
          ["Casier Démo SARL", "Délivrée le 01/12/2026"],
          3,
          "Attestation",
        ),
        simple(
          "Banque Exemple",
          "Relevé d’identité bancaire",
          ["Titulaire : Casier Démo SARL", "IBAN : FR76 0000 0000 0000 0000 0000 000"],
          1,
          "RIB",
        ),
        {
          issuer: "Casier Démo SARL",
          kind: "Procès-verbal",
          title: "Procès-verbal d’assemblée générale",
          meta: ["Séance du 30/06/2026"],
          heading: "Première résolution",
          paragraphs: 6,
        },
        {
          issuer: "Casier Démo SARL",
          kind: "Procès-verbal",
          title: "Procès-verbal (suite)",
          heading: "Deuxième résolution",
          paragraphs: 7,
        },
        {
          issuer: "Casier Démo SARL",
          kind: "Procès-verbal",
          title: "Procès-verbal (fin)",
          heading: "Pouvoirs",
          paragraphs: 3,
          notes: ["Le président de séance"],
        },
      ]),
    ),
    f(
      "Facture Imprimerie Duval FD-55290.pdf",
      "2026-11-08",
      invoice({
        issuer: DUVAL,
        band: [0.3, 0.16, 0.12],
        to: "Casier Démo SARL",
        number: "FD-55290",
        date: "2026-11-08",
        lines: [["Flyers A5 x1000", 1, 118]],
      }),
    ),
    f(
      "Invoice INV-0042.pdf",
      "2026-09-29",
      invoice({
        issuer: "Demo Company Ltd",
        to: "Casier Démo SARL",
        number: "INV-0042",
        date: "2026-09-29",
        lines: [["Licence annuelle", 1, 580]],
      }),
    ),
    f("Attestation URSSAF.pdf", "2026-12-01", () =>
      pdf([
        simple(
          "URSSAF Exemple",
          "Attestation de vigilance",
          ["Casier Démo SARL", "Délivrée le 01/12/2026"],
          3,
          "Attestation",
        ),
      ]),
    ),
    f("Extrait Kbis.pdf", "2026-10-15", () =>
      pdf([
        simple(
          "Greffe du tribunal de commerce",
          "Extrait Kbis",
          ["Casier Démo SARL – RCS Valence", "À jour au 15/10/2026"],
          4,
          "Kbis",
        ),
      ]),
    ),
    f("Procès-verbal AG 2026.pdf", "2026-07-02", () =>
      pdf([
        {
          issuer: "Casier Démo SARL",
          kind: "Procès-verbal",
          title: "Procès-verbal d’assemblée générale",
          meta: ["Séance du 30/06/2026"],
          heading: "Première résolution",
          paragraphs: 6,
        },
        {
          issuer: "Casier Démo SARL",
          kind: "Procès-verbal",
          title: "Procès-verbal (suite)",
          heading: "Deuxième résolution",
          paragraphs: 7,
        },
        {
          issuer: "Casier Démo SARL",
          kind: "Procès-verbal",
          title: "Procès-verbal (fin)",
          heading: "Pouvoirs",
          paragraphs: 3,
        },
      ]),
    ),
    {
      ...f("Photo ticket parking.png", "2026-11-19", () => png("photo", 200)),
      // Même contenu sous un autre nom : le doublon se repère au contenu, pas au nom.
      copyTo: "4 - Doublons/Doublon renommé - IMG_2048.png",
    },
    f("Capture d’écran 2026-12-02 à 09.31.12.png", "2026-12-02", () => png("screen", 210)),
    {
      ...f(
        "Inventaire 2026.xml",
        "2026-12-01",
        xml("inventaire", { exercice: "2026", date: "2026-12-01" }, [
          ["article", { reference: "A-001", designation: "Ramettes A4", quantite: "48", valeur: "203.52" }],
          ["article", { reference: "A-002", designation: "Toner", quantite: "6", valeur: "384.00" }],
          ["article", { reference: "A-003", designation: "Classeurs", quantite: "31", valeur: "80.60" }],
        ]),
      ),
      copyTo: "4 - Doublons/Doublon - Inventaire 2026.xml",
    },
    f("Notes réunion cabinet.pdf", "2026-12-04", () =>
      pdf([
        simple(
          "Casier Démo SARL",
          "Réunion du 4 décembre 2026",
          ["Clôture au 31/12 : préparer l’inventaire", "Relancer Transports Vasseur (F-2026-0601)"],
          2,
          "Compte rendu",
        ),
      ]),
    ),
    f(
      "Export comptable novembre.xml",
      "2026-12-05",
      xml("export", { format: "FEC", periode: "2026-11", societe: "Casier Démo SARL" }, [
        ["ecriture", { journal: "VE", piece: "F-2026-0518", compte: "411000", debit: "1440.00", credit: "0.00" }],
        ["ecriture", { journal: "VE", piece: "F-2026-0518", compte: "706000", debit: "0.00", credit: "1200.00" }],
        ["ecriture", { journal: "VE", piece: "F-2026-0518", compte: "445710", debit: "0.00", credit: "240.00" }],
        ["ecriture", { journal: "BQ", piece: "RB-11", compte: "512000", debit: "1440.00", credit: "0.00" }],
      ]),
    ),
    f(
      "Paramètres export.xml",
      "2026-10-22",
      xml("parametres", { format: "FEC", exercice: "2026" }, [
        ["journal", { code: "VE", libelle: "Ventes" }],
        ["journal", { code: "AC", libelle: "Achats" }],
        ["journal", { code: "BQ", libelle: "Banque" }],
      ]),
    ),
  ]),
];

/** Espace privé (adhérent seulement) : plus léger. */
const PRIVATE = [
  folder(
    "Banques",
    "2025-01-02",
    [
      folder("Compte personnel", "2025-01-02", [
        folder("Relevés", "2026-01-02", [
          f(
            "Relevé personnel 2026-11.pdf",
            "2026-12-01",
            statement({
              bank: "Banque Exemple",
              account: "Compte personnel n° •••• 1093",
              month: "novembre 2026",
              n: 2,
              start: "3 210,00 €",
              end: "2 874,35 €",
            }),
          ),
        ]),
      ]),
    ],
    { base: "banque" },
  ),
  folder("Documents à classer", "2026-12-09", [
    f("Avis d’imposition 2026.pdf", "2026-09-02", () =>
      pdf([
        simple(
          "Administration fiscale",
          "Avis d’impôt sur le revenu 2026",
          ["Revenus de l’année 2025", "Référence de l’avis : 26 00 000 000 000"],
          4,
          "Impôts",
        ),
        simple("Administration fiscale", "Détail du calcul", [], 6, "Impôts"),
        simple("Administration fiscale", "Modalités de paiement", [], 3, "Impôts"),
      ]),
    ),
    f("Bulletin de paie novembre 2026.pdf", "2026-11-30", () =>
      pdf([
        {
          issuer: "Casier Démo SARL",
          kind: "Bulletin de paie",
          title: "Bulletin de paie – novembre 2026",
          meta: ["Salarié : gérant", "Période : 01/11/2026 – 30/11/2026"],
          table: {
            head: ["Rubrique", "Base", "Montant"],
            rows: [
              ["Salaire de base", "151,67 h", eur(3200)],
              ["Cotisations salariales", "", "-" + eur(704)],
              ["Prélèvement à la source", "", "-" + eur(186.2)],
            ],
          },
          totals: ["Net à payer : " + eur(2309.8)],
        },
      ]),
    ),
    f("Ticket pharmacie.pdf", "2026-12-02", ticket("pharmacie")),
    f("Attestation mutuelle.pdf", "2026-01-12", () =>
      pdf([
        simple("Mutuelle Exemple", "Attestation de droits", ["Valable du 01/01/2026 au 31/12/2026"], 2, "Attestation"),
      ]),
    ),
    f("Photo carte grise.png", "2026-04-18", () => png("photo", 120)),
  ]),
];

const MIME = {
  pdf: "application/pdf",
  png: "image/png",
  xml: "application/xml",
};

/* ---------- écriture ---------- */

let existing = [];
try {
  existing = JSON.parse(await readFile(INDEX, "utf8"));
} catch {}
if (existing.length && !force) {
  console.error(
    `Le casier contient déjà ${existing.length} éléments. Lancez « npm run seed:reset » pour tout effacer et recréer la démonstration.`,
  );
  process.exit(1);
}

// Remise à zéro complète : contenus, index (fichiers, dossiers, corbeille) et journal de la corbeille.
await rm(FILES, { recursive: true, force: true });
await rm(JOURNAL, { force: true });
await mkdir(FILES, { recursive: true });

const items = [];
/** Copies de fichiers du casier à écrire dans test-import/ (doublons), `[chemin, contenu]`. */
const copies = [];
const by = { shared: "collaborateur", private: "adherent" };

/** Correspondance entre les dossiers de démonstration et les identifiants de `@casier/tiers` (ADR 0019). */
const DEMO_TIER_IDS = {
  "Atelier Morel": "cli-atelier-morel",
  "Boulangerie Durand": "cli-boulangerie-durand",
  "Studio Lumen": "cli-studio-lumen",
  "Transports Vasseur": "cli-transports-vasseur",
  "Garage du Centre": "cli-garage-du-centre",
  "Imprimerie Duval": "frn-imprimerie-duval",
  "Fournitures Bureau Plus": "frn-fournitures-bureau-plus",
  "Hébergement Cloud SAS": "frn-hebergement-cloud",
  "Énergie Verte": "frn-energie-verte",
};

async function add(node, parentId, ctx) {
  if (!node.folder) {
    const data = node.make();
    const id = randomUUID();
    await writeFile(path.join(FILES, id), data);
    if (node.copyTo) copies.push([node.copyTo, data]);
    const t = new Date(`${node.date}T09:00:00`).getTime() + Math.floor(Math.random() * 8 * 3600_000);
    const ext = node.name.split(".").pop().toLowerCase();
    items.push({
      id,
      type: "file",
      name: node.name,
      parentId,
      size: data.length,
      hash: createHash("sha256").update(data).digest("hex"),
      mime: MIME[ext] ?? "application/octet-stream",
      ...(ctx.space === "private" ? { space: "private" } : {}),
      ...(node.qualify ? { qualification: node.qualify(ctx) } : {}),
      createdBy: by[ctx.space],
      createdAt: t,
      updatedAt: t,
    });
    return;
  }
  const id = randomUUID();
  const t = new Date(`${node.date}T08:00:00`).getTime();
  const base = node.base ?? ctx.base;
  const tierId = ctx.depth === 1 && base ? DEMO_TIER_IDS[node.folder] : undefined;
  items.push({
    id,
    type: "folder",
    name: node.folder,
    parentId,
    size: 0,
    mime: "",
    ...(base ? { folderType: base } : {}),
    ...(tierId ? { tierId } : {}),
    ...(ctx.space === "private" ? { space: "private" } : {}),
    createdBy: by[ctx.space],
    createdAt: t,
    updatedAt: t,
  });
  // Sous-dossier direct d'une racine typée : c'est un tiers (dossier concerné des factures).
  const tiers = ctx.depth === 1 && base ? id : ctx.tiers;
  for (const child of node.children) await add(child, id, { ...ctx, base, tiers, depth: ctx.depth + 1 });
}

for (const node of SHARED) await add(node, null, { space: "shared", depth: 0 });
for (const node of PRIVATE) await add(node, null, { space: "private", depth: 0 });

await writeFile(INDEX, JSON.stringify(items, null, 2));

const files = items.filter((i) => i.type === "file");
const count = (space) => files.filter((i) => (i.space ?? "shared") === space).length;
console.log(
  `Casier réinitialisé : ${items.length - files.length} dossiers, ${files.length} fichiers ` +
    `(${count("shared")} partagés, ${count("private")} privés ; ${files.filter((i) => i.qualification).length} déjà qualifiés) → ${ROOT}`,
);

/* ---------- fichiers de test du dépôt (test-import/) ---------- */

const TEST_DIR = path.join(PROJECT_DIR, "test-import");
await rm(TEST_DIR, { recursive: true, force: true });
await mkdir(TEST_DIR, { recursive: true });

/** Image unie (PNG), pour une photo trop petite et trop sombre. */
function plainPng(w, h, rgb) {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) raw.set(rgb, y * (w * 3 + 1) + 1 + x * 3);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const ciiInvoice = `<?xml version="1.0" encoding="UTF-8"?>
<rsm:CrossIndustryInvoice xmlns:rsm="urn:un:unece:uncefact:data:standard:CrossIndustryInvoice:100"
  xmlns:ram="urn:un:unece:uncefact:data:standard:ReusableAggregateBusinessInformationEntity:100"
  xmlns:udt="urn:un:unece:uncefact:data:standard:UnqualifiedDataType:100">
  <rsm:ExchangedDocumentContext>
    <ram:GuidelineSpecifiedDocumentContextParameter>
      <ram:ID>urn:factur-x.eu:1p0:basic</ram:ID>
    </ram:GuidelineSpecifiedDocumentContextParameter>
  </rsm:ExchangedDocumentContext>
  <rsm:ExchangedDocument>
    <ram:ID>FX-2026-0092</ram:ID>
    <ram:TypeCode>380</ram:TypeCode>
    <ram:IssueDateTime><udt:DateTimeString format="102">20261210</udt:DateTimeString></ram:IssueDateTime>
  </rsm:ExchangedDocument>
  <rsm:SupplyChainTradeTransaction>
    <ram:ApplicableHeaderTradeAgreement>
      <ram:SellerTradeParty><ram:Name>${CLOUD}</ram:Name></ram:SellerTradeParty>
      <ram:BuyerTradeParty><ram:Name>Casier Démo SARL</ram:Name></ram:BuyerTradeParty>
    </ram:ApplicableHeaderTradeAgreement>
    <ram:ApplicableHeaderTradeSettlement>
      <ram:InvoiceCurrencyCode>EUR</ram:InvoiceCurrencyCode>
      <ram:SpecifiedTradeSettlementHeaderMonetarySummation>
        <ram:TaxBasisTotalAmount>61.00</ram:TaxBasisTotalAmount>
        <ram:TaxTotalAmount currencyID="EUR">12.20</ram:TaxTotalAmount>
        <ram:GrandTotalAmount>73.20</ram:GrandTotalAmount>
      </ram:SpecifiedTradeSettlementHeaderMonetarySummation>
    </ram:ApplicableHeaderTradeSettlement>
  </rsm:SupplyChainTradeTransaction>
</rsm:CrossIndustryInvoice>
`;

const morelSpec = {
  issuer: "Casier Démo SARL",
  to: MOREL,
  number: "F-2026-0412",
  date: "2026-04-30",
  due: "2026-05-30",
  // Contenu différent de la facture du casier : même nom, autre version.
  lines: [
    ["Accompagnement comptable – avril (rectifié)", 1, 1020],
    ["Frais de déplacement", 1, 60],
  ],
};

/** Un PDF valide de plusieurs pages, nouveau pour le casier (pour essayer la découpe après import). */
const scanTests = () =>
  pdf([
    ...invoicePages({ ...morelSpec, number: "F-2026-0601", lines: [["Mission de conseil", 1, 1500]] }),
    simple("Atelier Morel", "Bon de livraison BL-2026-0601", ["Livré le 08/12/2026"], 2, "Bon de livraison"),
    simple("Atelier Morel", "Conditions générales", ["Version 2026"], 5, "CGV"),
  ]);
const sameTwice = pdf(invoicePages({ ...morelSpec, number: "F-2026-0777", lines: [["Formation", 1, 900]] }));
const emptyZip = Buffer.from([0x50, 0x4b, 0x05, 0x06, ...Array(18).fill(0)]);

/** Fichiers de test, rangés par résultat attendu au dépôt. */
const TESTS = {
  "1 - Valides": {
    "Photo ticket nette.png": png("photo", 30, 1000, 750),
    "Capture écran logiciel.png": png("screen", 160, 1280, 800),
    "Facture électronique FX-2026-0092.xml": Buffer.from(ciiInvoice),
    "Scan facture et annexes (3 pages).pdf": scanTests(),
    "Devis D-2026-044 Bureau Vallon.pdf": pdf(
      invoicePages({ ...morelSpec, issuer: "Bureau Vallon", number: "D-2026-044", lines: [["Mobilier", 2, 450]] }),
    ),
    "EXTENSION MAJUSCULE.PDF": pdf(invoicePages({ ...morelSpec, number: "F-2026-0702" })),
  },
  "2 - Avertissements": {
    "Facture protégée.pdf": pdf(
      invoicePages({ ...morelSpec, number: "F-2026-0499", lines: [["Audit", 1, 300]] }),
      null,
      true,
    ),
    "Photo ticket sombre.png": plainPng(1200, 900, [28, 26, 30]),
    "Photo ticket petite.png": png("photo", 90, 320, 240),
    "Photo sombre et petite.png": plainPng(480, 320, [20, 20, 24]),
    // Même nom qu'une facture du casier, contenu différent : « nouvelle version ? ».
    "Facture F-2026-0412 Atelier Morel.pdf": pdf(invoicePages(morelSpec)),
  },
  "3 - Erreurs": {
    "Image renommée.pdf": png("screen", 200),
    "PDF renommé.png": pdf(invoicePages({ ...morelSpec, number: "F-2026-0501" })),
    "Facture tronquée.pdf": pdf(invoicePages({ ...morelSpec, number: "F-2026-0500" })).subarray(0, 1500),
    "Export tronqué.xml": Buffer.from(ciiInvoice.slice(0, 600)),
    "Binaire renommé.xml": Buffer.concat([Buffer.from([0x00, 0x01, 0x02]), Buffer.from("pas du XML")]),
    "Fichier vide.pdf": Buffer.alloc(0),
  },
  "4 - Doublons": {
    // Deux fichiers identiques, nouveaux pour le casier : le second est le doublon du premier dans la liste.
    "Facture F-2026-0777 Atelier Morel.pdf": sameTwice,
    "Facture F-2026-0777 Atelier Morel (copie).pdf": sameTwice,
    // + les copies de fichiers du casier (voir `copyTo`).
  },
  "5 - Extensions refusées": {
    "Relevé bancaire.csv": Buffer.from("date;libellé;montant\n2026-12-01;Virement;120,00\n"),
    "Notes.txt": Buffer.from("Notes de la réunion du 4 décembre.\n"),
    "Photo.jpg": Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0xff, 0xd9]),
    "Contrat.docx": emptyZip,
    "Tableau.xlsx": emptyZip,
    "Archive.zip": emptyZip,
    "Paramètres.json": Buffer.from(JSON.stringify({ format: "FEC" }, null, 2)),
    "Sans extension": Buffer.from("fichier sans extension\n"),
  },
};

let testCount = 0;
for (const [dir, files] of Object.entries(TESTS)) {
  await mkdir(path.join(TEST_DIR, dir), { recursive: true });
  for (const [name, data] of Object.entries(files)) {
    await writeFile(path.join(TEST_DIR, dir, name), data);
    testCount++;
  }
}
for (const [file, data] of copies) {
  await mkdir(path.dirname(path.join(TEST_DIR, file)), { recursive: true });
  await writeFile(path.join(TEST_DIR, file), data);
  testCount++;
}
// Ancien emplacement du fichier de test des doublons (avant test-import/).
await rm(path.join(PROJECT_DIR, "test-doublon.pdf"), { force: true });
console.log(`Fichiers de test du dépôt : ${testCount} dans ${TEST_DIR}`);
