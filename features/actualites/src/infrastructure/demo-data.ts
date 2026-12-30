/*
 * Données de démonstration (maquette) : 45 actualités générées, de la plus récente (8 décembre 2026) à la plus
 * ancienne, avec quelques brouillons et ciblages. À supprimer quand les actualités viendront d'une vraie API.
 */
import { LEGAL_FORMS, type NewsItem } from "../domain/news";

const TOPICS: [string, string][] = [
  [
    "Clôture de l’exercice : le calendrier",
    "Les dates clés pour transmettre vos pièces et préparer sereinement la clôture.",
  ],
  [
    "Facturation électronique : la liste des plateformes agréées",
    "L’État a publié la liste des plateformes agréées (PA) permettant de se conformer à la réforme de la facturation électronique.",
  ],
  [
    "Notes de frais : pensez à la photo du ticket",
    "Une photo nette du ticket suffit : elle est classée automatiquement avec la dépense.",
  ],
  [
    "Déclaration de TVA : rappel des échéances",
    "Retrouvez les dates limites de dépôt selon votre régime d’imposition.",
  ],
  [
    "Nouveau : la signature électronique des lettres de mission",
    "Signez vos documents en quelques clics, sans impression ni envoi postal.",
  ],
  [
    "Barème kilométrique : ce qui change",
    "Le barème des frais kilométriques a été revalorisé. On fait le point sur son application.",
  ],
  [
    "Prélèvement à la source : vos questions",
    "Taux, acomptes, modulation : les réponses aux questions les plus fréquentes.",
  ],
  [
    "Fermeture du cabinet pendant les congés",
    "Nos bureaux seront fermés quelques jours ; l’assistance en ligne reste disponible.",
  ],
  [
    "Aides à l’embauche : les dispositifs en vigueur",
    "Apprentissage, emploi des jeunes : tour d’horizon des aides mobilisables.",
  ],
  [
    "Bien archiver vos documents comptables",
    "Durées de conservation et bonnes pratiques pour retrouver vos pièces facilement.",
  ],
  [
    "Webinaire : bien démarrer avec Casier",
    "Une demi-heure pour découvrir l’import, le classement et la recherche de vos documents.",
  ],
  [
    "Loi de finances : les mesures pour les entreprises",
    "Les principales nouveautés fiscales à connaître pour votre activité.",
  ],
  ["Rapprochement bancaire automatique", "Vos relevés sont désormais rapprochés automatiquement de vos factures."],
  [
    "Cotisation foncière des entreprises : l’avis est disponible",
    "Consultez votre avis de CFE dans votre espace professionnel avant l’échéance.",
  ],
  [
    "Sécurité : activez la double authentification",
    "Protégez l’accès à vos documents avec un code reçu sur votre téléphone.",
  ],
];

const DEMO_ACTIVITIES: string[][] = [[], ["S:H"], [], ["D:56", "D:55"], ["S:F"], [], ["D:69"]];

function generate(): NewsItem[] {
  const out: NewsItem[] = [];
  let t = Date.UTC(2026, 11, 8);
  for (let i = 0; i < 45; i++) {
    const [title, excerpt] = TOPICS[i % TOPICS.length];
    const round = Math.floor(i / TOPICS.length);
    out.push({
      id: `actu-${i + 1}`,
      date: new Date(t).toISOString().slice(0, 10),
      title: round ? `${title} (${2026 - round})` : title,
      excerpt,
      hue: (i * 47 + 35) % 360,
      published: i !== 2 && i !== 9, // quelques brouillons pour la démonstration
      activities: DEMO_ACTIVITIES[i % DEMO_ACTIVITIES.length],
      ...(i % 4 === 1 ? { conditions: { legalForm: LEGAL_FORMS[(i >> 2) % LEGAL_FORMS.length] } } : {}),
      ...(i % 6 === 3 ? { conditions: { payrollEngagement: true } } : {}),
    });
    t -= (7 + ((i * 5) % 9)) * 86_400_000; // une actualité tous les 7 à 15 jours
  }
  return out;
}

/** Actualités fournies par défaut (avant toute modification dans les paramètres). */
export const DEFAULT_NEWS: NewsItem[] = generate();
