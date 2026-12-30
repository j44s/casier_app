export type Company = { id: string; name: string; city: string; documents: number; color: string };

/** Entreprises fictives : maquette visuelle, pas encore reliée aux vraies données. */
export const COMPANIES: Company[] = [
  { id: "morel", name: "Atelier Morel", city: "Lyon", documents: 58, color: "bg-sky-500" },
  { id: "durand", name: "Boulangerie Durand", city: "Nantes", documents: 24, color: "bg-amber-500" },
  { id: "leroy", name: "Cabinet Leroy & Associés", city: "Paris", documents: 87, color: "bg-emerald-500" },
  { id: "garage", name: "Garage du Centre", city: "Lille", documents: 31, color: "bg-violet-500" },
  { id: "lumen", name: "Studio Lumen", city: "Bordeaux", documents: 12, color: "bg-rose-500" },
  { id: "vasseur", name: "Transports Vasseur", city: "Rouen", documents: 19, color: "bg-orange-500" },
];

export const companyById = (id: string | null | undefined) => COMPANIES.find((c) => c.id === id);
