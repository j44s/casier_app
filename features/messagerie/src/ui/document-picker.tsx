"use client";

import { Check, Search } from "lucide-react";
import { useMemo, useState } from "react";

import { useItems } from "@casier/documents/application/use-items";
import { formatBytes, formatDate } from "@casier/documents/domain/format";
import type { Item } from "@casier/documents/domain/item";
import { ExtensionIcon } from "@casier/documents/ui/file-icon";
import { Button } from "@casier/ui/components/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@casier/ui/components/dialog";
import { Input } from "@casier/ui/components/input";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

/** Nombre de fichiers listés (les plus récents d'abord) ; la recherche affine au-delà. */
const MAX_LISTED = 50;

/** Choix d'un ou plusieurs fichiers de « Fichiers » à joindre au message. */
export function DocumentPicker({
  open,
  onOpenChange,
  onPick,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPick: (items: Item[]) => void;
}) {
  const { t } = useTranslation(["messagerie", "common"]);
  const locale = useLocale();
  const { items, map, isLoading } = useItems();
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<Set<string>>(new Set());

  const files = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items
      .filter((it) => it.type === "file" && !it.trashedAt && (!q || it.name.toLowerCase().includes(q)))
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .slice(0, MAX_LISTED);
  }, [items, query]);

  const close = (o: boolean) => {
    onOpenChange(o);
    if (!o) {
      setQuery("");
      setPicked(new Set());
    }
  };

  const toggle = (id: string) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="flex max-h-[80vh] flex-col gap-4 sm:max-w-lg">
        <div className="grid gap-1">
          <DialogTitle>{t("picker.title")}</DialogTitle>
          <DialogDescription>{t("picker.description")}</DialogDescription>
        </div>
        <div className="relative">
          <Search className="text-muted-foreground absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
          <Input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("picker.search")}
            className="pl-8"
            aria-label={t("picker.search")}
          />
        </div>
        <ul className="-mx-2 min-h-40 flex-1 overflow-y-auto" aria-label={t("picker.files")}>
          {isLoading ? (
            <li className="text-muted-foreground p-4 text-center text-sm">{t("common:states.loading")}</li>
          ) : files.length === 0 ? (
            <li className="text-muted-foreground p-4 text-center text-sm">{t("picker.empty")}</li>
          ) : (
            files.map((it) => {
              const on = picked.has(it.id);
              const folder = it.parentId ? map.get(it.parentId)?.name : undefined;
              return (
                <li key={it.id}>
                  <button
                    type="button"
                    onClick={() => toggle(it.id)}
                    aria-pressed={on}
                    className={cn("flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition-colors", {
                      "bg-primary/10": on,
                      "hover:bg-muted": !on,
                    })}
                  >
                    <ExtensionIcon name={it.name} className="h-9 w-7" />
                    <span className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)]">
                      <span className="truncate text-sm font-medium">{it.name}</span>
                      <span className="text-muted-foreground truncate text-xs">
                        {[folder, formatBytes(it.size, locale), formatDate(it.updatedAt, locale).toLowerCase()]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    </span>
                    <span
                      className={cn(
                        "grid size-5 shrink-0 place-items-center rounded-full border transition-colors",
                        on && "bg-primary border-primary text-primary-foreground",
                      )}
                    >
                      {on && <Check className="size-3.5" />}
                    </span>
                  </button>
                </li>
              );
            })
          )}
        </ul>
        <DialogFooter>
          <Button variant="outline" onClick={() => close(false)}>
            {t("common:actions.cancel")}
          </Button>
          <Button
            disabled={picked.size === 0}
            onClick={() => {
              onPick(items.filter((it) => picked.has(it.id)));
              close(false);
            }}
          >
            {picked.size > 0 ? t("picker.attachCount", { count: picked.size }) : t("picker.attach")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
