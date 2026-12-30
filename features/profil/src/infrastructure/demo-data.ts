/** Données fictives de l'écran « Mon profil ». */
import type { ActiveSession } from "../domain/profile";

const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString();

/** Sessions actives affichées dans « Sécurité » (simulation : rien n'est enregistré). */
export const DEMO_SESSIONS: ActiveSession[] = [
  { id: "s1", lastActiveAt: daysAgo(0), kind: "desktop", current: true },
  { id: "s2", device: "iPhone · Safari", city: "Lyon", lastActiveAt: daysAgo(2), kind: "phone" },
  { id: "s3", device: "Windows · Edge", city: "Paris", lastActiveAt: daysAgo(9), kind: "laptop" },
];
