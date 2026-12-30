"use client";

import { FileText, MapPin, Search, Star, StarOff } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { useMyCompanies } from "@casier/account/lib/current-company";
import { useProfile } from "@casier/account/lib/profile-store";
import { companyById } from "@casier/core/companies";
import { foldText } from "@casier/core/text";
import { Button } from "@casier/ui/components/button";
import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import { CompanyBadge } from "./company-badge";

/** Choix de l'entreprise ouverte par défaut dans l'espace entreprise (enregistré dès le clic). */
export function FavoriteCompanyPanel() {
  const { t } = useTranslation(["profil", "common"]);
  const { profile, update } = useProfile();
  const [query, setQuery] = useState("");
  // Seulement les entreprises de la personne : la favorite doit en faire partie.
  const mine = useMyCompanies().map((m) => m.company);
  const favorite = mine.find((c) => c.id === profile.favoriteCompany);
  const q = foldText(query.trim());
  const list = mine.filter((c) => !q || foldText(`${c.name} ${c.city}`).includes(q));

  const choose = (id: string | null) => {
    if (id === profile.favoriteCompany) return;
    update({ favoriteCompany: id });
    const c = companyById(id);
    toast.success(c ? t("favorite.chosen", { name: c.name }) : t("favorite.removed"));
  };

  return (
    <section className="bg-card grid min-w-0 gap-5 rounded-2xl border p-4 sm:p-6">
      <header className="flex flex-wrap items-start justify-between gap-3 sm:flex-nowrap">
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-semibold tracking-tight">{t("favorite.title")}</h2>
          <p className="text-muted-foreground mt-0.5 text-sm">{t("favorite.description")}</p>
        </div>
        <div className="flex w-full shrink-0 flex-wrap items-center gap-2 sm:w-auto sm:flex-nowrap">
          {favorite && (
            <Button variant="outline" size="sm" className="h-9" onClick={() => choose(null)}>
              <StarOff /> {t("favorite.remove")}
            </Button>
          )}
          <label className="bg-muted/60 focus-within:ring-ring/50 flex h-9 min-w-0 flex-1 items-center gap-2 rounded-md border px-3 focus-within:ring-[3px] sm:w-64 sm:flex-none">
            <Search className="text-muted-foreground size-4 shrink-0" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("favorite.search")}
              aria-label={t("favorite.searchLabel")}
              className="placeholder:text-muted-foreground h-full min-w-0 flex-1 bg-transparent text-sm outline-none"
            />
          </label>
        </div>
      </header>

      {list.length === 0 ? (
        <p className="text-muted-foreground rounded-xl border border-dashed py-10 text-center text-sm">
          {t("favorite.noMatch", { query: query.trim() })}
        </p>
      ) : (
        <div role="radiogroup" aria-label={t("favorite.title")} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((c) => {
            const checked = c.id === profile.favoriteCompany;
            return (
              <label
                key={c.id}
                className={cn(
                  "group bg-background relative flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors",
                  "hover:border-foreground/25 has-[:focus-visible]:ring-ring/50 has-[:focus-visible]:ring-[3px]",
                  checked && "border-primary bg-primary/5 hover:border-primary",
                )}
              >
                <input
                  type="radio"
                  name="favorite-company"
                  value={c.id}
                  checked={checked}
                  onChange={() => choose(c.id)}
                  className="sr-only"
                />
                <CompanyBadge company={c} className="size-10 rounded-xl" />
                <span className="grid min-w-0 flex-1 gap-1">
                  <span className="truncate pr-6 font-medium">{c.name}</span>
                  <span className="text-muted-foreground flex flex-wrap gap-x-3 gap-y-0.5 text-xs">
                    <span className="flex items-center gap-1">
                      <MapPin className="size-3" /> {c.city}
                    </span>
                    <span className="flex items-center gap-1 tabular-nums">
                      <FileText className="size-3" /> {t("favorite.files", { count: c.documents })}
                    </span>
                  </span>
                </span>
                <Star
                  aria-hidden
                  className={cn("absolute top-4 right-4 size-4 transition-colors", {
                    "fill-amber-400 text-amber-400": checked,
                    "text-muted-foreground/40 group-hover:text-muted-foreground": !checked,
                  })}
                />
              </label>
            );
          })}
        </div>
      )}
    </section>
  );
}
