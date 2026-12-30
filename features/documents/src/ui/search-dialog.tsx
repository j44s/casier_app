"use client";

import { ArrowRight, Clock, CornerDownLeft, FileSearch, Search, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import type * as React from "react";

import { FullscreenDialog, FullscreenDialogClose } from "@casier/ui/components/fullscreen-dialog";
import { cn } from "@casier/ui/lib/utils";
import { foldText } from "@casier/core/text";
import { formatNumber } from "@casier/core/i18n";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";

import { useSearchEntries } from "../application/use-search";
import { formatBytes, formatDate } from "../domain/format";
import { DEPOSIT_FORMATS } from "../domain/import-rules";
import { spaceOf } from "../domain/private-folder";
import { matchEntries, type SearchEntry, type SearchType, searchTypeOf } from "../domain/search";
import { ExtensionIcon, extensionColor } from "./file-icon";
import { useDocumentLabels } from "./use-labels";
// Déclare l'espace de noms « documents » à l'application, qui affiche ce dialogue dans sa barre.
import type {} from "../i18n/messages";

/** Largeur maximale du contenu de la recherche. */
const CONTAINER = "max-w-[1044px]";
/** Durée du pseudo-chargement. */
const LOADING_MS = 650;
/** Nombre maximum de résultats affichés. */
const MAX_RESULTS = 20;
/** Nombre de documents récents proposés quand la recherche est vide. */
const RECENT_COUNT = 5;

/** Adresse de l'explorateur qui ouvre ce fichier dans son dossier (`fichier` : aperçu ouvert à l'arrivée). */
function fileHref({ item }: SearchEntry) {
  const sp = new URLSearchParams();
  if (item.parentId) sp.set("dossier", item.parentId);
  else if (spaceOf(item) === "private") sp.set("espace", "prive");
  sp.set("fichier", item.id);
  return `/documents?${sp}`;
}

/** Met en valeur les passages qui correspondent à la recherche. */
function Highlight({ text, query }: { text: string; query: string }) {
  const words = foldText(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return <>{text}</>;
  const folded = foldText(text);
  const marks = Array.from({ length: text.length }, () => false);
  for (const w of words) {
    let i = folded.indexOf(w);
    while (i !== -1) {
      marks.fill(true, i, i + w.length);
      i = folded.indexOf(w, i + w.length);
    }
  }
  const parts: { text: string; mark: boolean }[] = [];
  for (let i = 0; i < text.length; i++) {
    const last = parts.at(-1);
    if (last && last.mark === marks[i]) last.text += text[i];
    else parts.push({ text: text[i], mark: marks[i] });
  }
  return (
    <>
      {parts.map((p, i) =>
        p.mark ? (
          <mark key={i} className="bg-primary/20 text-foreground rounded-[3px]">
            {p.text}
          </mark>
        ) : (
          <Fragment key={i}>{p.text}</Fragment>
        ),
      )}
    </>
  );
}

function LoadingRows() {
  return (
    <ul className="divide-y" aria-hidden>
      {Array.from({ length: 4 }, (_, i) => (
        <li key={i} className="flex items-center gap-4 px-5 py-3.5" style={{ animationDelay: `${i * 80}ms` }}>
          <span className="bg-muted h-10 w-8 animate-pulse rounded-md" />
          <span className="grid flex-1 gap-2">
            <span className="bg-muted h-3.5 animate-pulse rounded" style={{ width: `${55 - i * 8}%` }} />
            <span className="bg-muted/70 h-3 w-1/3 animate-pulse rounded" />
          </span>
          <span className="bg-muted/70 hidden h-3 w-16 animate-pulse rounded sm:block" />
        </li>
      ))}
    </ul>
  );
}

/**
 * Recherche plein écran : la page est recouverte d'un voile flouté et la barre de recherche
 * s'affiche en haut, au centre. Les résultats arrivent après un court pseudo-chargement.
 */
export function SearchDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { t } = useTranslation(["documents", "common"]);
  const locale = useLocale();
  const router = useRouter();
  const labels = useDocumentLabels();
  const { entries, suggestions, isLoading: loadingFiles, isError } = useSearchEntries(open);
  const [query, setQuery] = useState("");
  const [submitted, setSubmitted] = useState("");
  const [loading, setLoading] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [active, setActive] = useState(0);
  const [types, setTypes] = useState<SearchType[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  // Pseudo-chargement : on attend que la saisie se stabilise, puis on « interroge le serveur ».
  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setLoading(false);
      setSubmitted("");
      setActive(0);
      return;
    }
    setLoading(true);
    const started = performance.now();
    const timer = window.setTimeout(() => {
      setSubmitted(q);
      setElapsed((performance.now() - started) / 1000);
      setActive(0);
      setLoading(false);
    }, LOADING_MS);
    return () => window.clearTimeout(timer);
  }, [query, types]);

  // Tous les documents qui correspondent au texte, puis ceux qui passent les filtres de type.
  const ofTypes = (list: SearchEntry[]) =>
    types.length === 0 ? list : list.filter((e) => types.includes(searchTypeOf(e.item.name)!));
  const textMatches = useMemo(() => (submitted ? matchEntries(entries, submitted) : []), [entries, submitted]);
  const matches = ofTypes(textMatches);
  const results = matches.slice(0, MAX_RESULTS);
  // Recherche vide : les fichiers les plus récents (en respectant les filtres de type).
  const recent = ofTypes(entries).slice(0, RECENT_COUNT);
  const countByType = (id: SearchType) => textMatches.filter((e) => searchTypeOf(e.item.name) === id).length;

  const toggleType = (id: SearchType) => {
    setTypes((t) => (t.includes(id) ? t.filter((x) => x !== id) : [...t, id]));
    setActive(0);
    inputRef.current?.focus();
  };

  const reset = () => {
    setTypes([]);
    setQuery("");
    setSubmitted("");
    setLoading(false);
  };

  const openEntry = (entry: SearchEntry) => {
    onOpenChange(false);
    reset();
    router.push(fileHref(entry));
  };

  /** Emplacement affiché sous le nom : espace privé éventuel, puis les dossiers. */
  const placeOf = ({ item, folders }: SearchEntry) =>
    [...(spaceOf(item) === "private" ? [labels.spaceLabel("private")] : []), ...folders].join(" / ");

  const hasQuery = query.trim() !== "";
  // Les résultats attendent la fin de la saisie et le chargement des fichiers.
  const searching = loading || loadingFiles;
  const seconds = formatNumber(locale, elapsed, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  // Liste parcourue au clavier : les récents sans recherche, sinon les résultats.
  const visible = !hasQuery ? recent : searching ? [] : results;

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (visible.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => (i + 1) % visible.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (i - 1 + visible.length) % visible.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      openEntry(visible[active]);
    }
  };

  const renderRows = (list: SearchEntry[], highlight: string, label: string) => (
    <ul role="listbox" aria-label={label} className="max-h-[60vh] divide-y overflow-y-auto">
      {list.map((entry, i) => (
        <li
          key={entry.item.id}
          role="option"
          aria-selected={i === active}
          className="animate-in fade-in-0 slide-in-from-top-1 fill-mode-backwards duration-300"
          style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}
        >
          <button
            type="button"
            onMouseEnter={() => setActive(i)}
            onClick={() => openEntry(entry)}
            className={cn(
              "group flex w-full items-center gap-4 px-5 py-3 text-left transition-colors",
              i === active && "bg-muted/70",
            )}
          >
            <ExtensionIcon name={entry.item.name} className="h-10 w-8" />
            <span className="grid min-w-0 flex-1 gap-0.5">
              <span className="truncate text-sm font-medium">
                <Highlight text={entry.item.name} query={highlight} />
              </span>
              <span className="text-muted-foreground truncate text-xs">
                <Highlight text={placeOf(entry)} query={highlight} />
              </span>
            </span>
            <span className="text-muted-foreground hidden shrink-0 text-right text-xs sm:grid">
              <span>{formatDate(entry.item.updatedAt, locale)}</span>
              <span>{formatBytes(entry.item.size, locale)}</span>
            </span>
            <ArrowRight
              className={cn("text-muted-foreground size-4 shrink-0 transition-opacity", {
                "opacity-100": i === active,
                "opacity-0": i !== active,
              })}
            />
          </button>
        </li>
      ))}
    </ul>
  );

  const keyboardHints = (
    <p className="text-muted-foreground hidden items-center gap-3 border-t px-5 py-2.5 text-xs sm:flex">
      <span className="flex items-center gap-1">
        <kbd className="rounded border px-1">↑</kbd>
        <kbd className="rounded border px-1">↓</kbd> {t("search.hints.navigate")}
      </span>
      <span className="flex items-center gap-1">
        <kbd className="rounded border px-1">
          <CornerDownLeft className="size-3" />
        </kbd>{" "}
        {t("search.hints.open")}
      </span>
      <span className="flex items-center gap-1">
        <kbd className="rounded border px-1">{t("search.escKey")}</kbd> {t("search.hints.close")}
      </span>
    </p>
  );

  return (
    <FullscreenDialog
      open={open}
      onOpenChange={(o) => {
        onOpenChange(o);
        if (!o) reset();
      }}
      title={t("search.title")}
      initialFocus={inputRef}
      containerClassName={CONTAINER}
    >
      {/* barre de recherche */}
      <div className="bg-popover text-popover-foreground ring-foreground/10 flex h-16 items-center gap-3 rounded-2xl px-5 shadow-2xl ring-1">
        <Search className="text-muted-foreground size-5 shrink-0" />
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={t("search.placeholder")}
          className="placeholder:text-muted-foreground min-w-0 flex-1 bg-transparent text-lg outline-none [&::-webkit-search-cancel-button]:hidden"
          aria-label={t("common:actions.search")}
          autoComplete="off"
          spellCheck={false}
        />
        {hasQuery && searching && (
          <span className="border-muted-foreground/30 border-t-primary size-4 shrink-0 animate-spin rounded-full border-2" />
        )}
        {hasQuery && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              inputRef.current?.focus();
            }}
            className="text-muted-foreground hover:text-foreground hover:bg-muted grid size-7 shrink-0 place-items-center rounded-full"
            aria-label={t("search.clear")}
          >
            <X className="size-4" />
          </button>
        )}
        <FullscreenDialogClose
          className="text-muted-foreground hover:text-foreground hidden shrink-0 rounded-md border px-1.5 py-0.5 text-[11px] font-medium sm:block"
          aria-label={t("common:actions.close")}
        >
          {t("search.escKey")}
        </FullscreenDialogClose>
      </div>

      {/* filtres par type de fichier */}
      <div role="group" aria-label={t("search.fileType")} className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          aria-pressed={types.length === 0}
          onClick={() => {
            setTypes([]);
            inputRef.current?.focus();
          }}
          className={cn("rounded-full px-3 py-1.5 text-xs font-medium shadow-sm ring-1 transition-colors", {
            "bg-primary text-primary-foreground ring-primary": types.length === 0,
            "bg-popover text-muted-foreground hover:text-foreground ring-foreground/10": types.length !== 0,
          })}
        >
          {t("search.allTypes")}
        </button>
        {DEPOSIT_FORMATS.map((format) => {
          const on = types.includes(format.ext);
          const count = submitted && !searching ? countByType(format.ext) : null;
          return (
            <button
              key={format.ext}
              type="button"
              aria-pressed={on}
              onClick={() => toggleType(format.ext)}
              className={cn(
                "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium shadow-sm ring-1 transition-colors",
                {
                  "bg-primary text-primary-foreground ring-primary": on,
                  "bg-popover text-muted-foreground hover:text-foreground ring-foreground/10": !on,
                },
                count === 0 && !on && "opacity-50",
              )}
            >
              <span className="size-2 rounded-full" style={{ background: extensionColor(format.ext) }} />
              {format.label}
              {count !== null && <span className="tabular-nums opacity-70">{count}</span>}
            </button>
          );
        })}
      </div>

      {/* contenu sous la barre */}
      <div className="bg-popover text-popover-foreground ring-foreground/10 mt-3 overflow-hidden rounded-2xl shadow-2xl ring-1">
        {!hasQuery ? (
          <div className="animate-in fade-in-0 duration-300">
            {suggestions.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 border-b px-5 py-3">
                <span className="text-muted-foreground mr-1 text-xs font-medium">{t("search.suggestions")}</span>
                {suggestions.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => {
                      setQuery(s);
                      inputRef.current?.focus();
                    }}
                    className="hover:bg-muted hover:text-foreground text-muted-foreground flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition-colors"
                  >
                    <Search className="size-3" />
                    {s}
                  </button>
                ))}
              </div>
            )}
            <p className="text-muted-foreground flex items-center gap-1.5 border-b px-5 py-2.5 text-xs">
              <Clock className="size-3.5" /> {t("search.recent")}
            </p>
            {loadingFiles ? (
              <LoadingRows />
            ) : isError ? (
              <p className="text-muted-foreground px-5 py-8 text-center text-sm">{t("search.loadError")}</p>
            ) : recent.length > 0 ? (
              renderRows(recent, "", t("search.recent"))
            ) : (
              <p className="text-muted-foreground px-5 py-8 text-center text-sm">{t("search.noRecent")}</p>
            )}
            {recent.length > 0 && keyboardHints}
          </div>
        ) : searching ? (
          <>
            <p className="text-muted-foreground border-b px-5 py-2.5 text-xs">{t("search.searching")}</p>
            <LoadingRows />
          </>
        ) : results.length === 0 ? (
          <div className="animate-in fade-in-0 grid justify-items-center gap-2 px-5 py-12 text-center duration-300">
            <FileSearch className="text-muted-foreground size-8" />
            <p className="font-medium">{t("search.noFiles", { query: submitted })}</p>
            {types.length > 0 && textMatches.length > 0 ? (
              <>
                <p className="text-muted-foreground text-sm">{t("search.otherTypes", { count: textMatches.length })}</p>
                <button
                  type="button"
                  onClick={() => setTypes([])}
                  className="text-primary mt-1 text-sm font-medium hover:underline"
                >
                  {t("search.showAllTypes")}
                </button>
              </>
            ) : (
              <p className="text-muted-foreground text-sm">{t("search.tryAnother")}</p>
            )}
          </div>
        ) : (
          <>
            <p className="text-muted-foreground border-b px-5 py-2.5 text-xs">
              {matches.length > MAX_RESULTS
                ? t("search.firstResults", { max: MAX_RESULTS, total: matches.length, seconds })
                : t("search.found", { count: matches.length, seconds })}
            </p>
            {renderRows(results, submitted, t("search.results"))}
            {matches.length > MAX_RESULTS && (
              <p className="bg-muted/40 text-muted-foreground border-t px-5 py-2.5 text-center text-xs">
                {t("search.hidden", { count: matches.length - MAX_RESULTS })}
              </p>
            )}
            {keyboardHints}
          </>
        )}
      </div>
    </FullscreenDialog>
  );
}
