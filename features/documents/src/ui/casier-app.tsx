"use client";

import {
  ArrowUpDown,
  Columns3,
  FolderPlus,
  House,
  LayoutGrid,
  Lock,
  Search,
  Trash2,
  Upload,
  Users,
} from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type * as React from "react";
import { Fragment, useCallback, useDeferredValue, useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@casier/ui/components/breadcrumb";
import { Button } from "@casier/ui/components/button";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuRadioGroup,
  ContextMenuRadioItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@casier/ui/components/context-menu";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@casier/ui/components/dropdown-menu";
import { Progress } from "@casier/ui/components/progress";
import { ToggleGroup, ToggleGroupItem } from "@casier/ui/components/toggle-group";
import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { useFinderView } from "../application/use-finder-view";
import { useItems, useUpdateItem } from "../application/use-items";
import { useTrash, useTrashItems } from "../application/use-trash";
import { useUpload } from "../application/use-upload";
import { type FinderView, type Sort, SORT_KEYS, type SortKey, sortItems } from "../domain/finder";
import { Tabs, TabsList, TabsTrigger } from "@casier/ui/components/tabs";
import { INBOX_NAME } from "../domain/inbox";
import { canSeePrivate, type DocSpace, spaceOf } from "../domain/private-folder";
import { useCurrentAccount, useProfile } from "@casier/account/lib/profile-store";
import { useServices } from "@casier/account/lib/access-store";
import { canMoveInto, isMovable, pathTo } from "../domain/tree";
import type { Item } from "../domain/item";
import { cn } from "@casier/ui/lib/utils";
import { PageStack } from "@casier/ui/components/page-stack";

import { type BindItem, type Column, ColumnsView, IconsView } from "./finder-views";
import { folderLoc, type Location, locKey, neighbor, tierRoleForFolder } from "./browser/browser-helpers";
import { EmptyState, LoadingIcons } from "./browser/browser-states";
import { ItemContextMenu } from "./browser/item-context-menu";
import { useTiers } from "@casier/tiers/application/use-tiers";
import { changeTierRoles, type Tier, type TierRole } from "@casier/tiers/domain/tier";
import { TierFormSheet } from "@casier/tiers/ui/tier-sheets";
import { MoveDialog } from "./move-dialog";
import { NameDialog } from "./name-dialog";
import { NewFolderDialog } from "./new-folder-dialog";
import { DocumentViewer } from "./viewer/document-viewer";
import { TrashView } from "./trash-view";
import { foldText } from "@casier/core/text";
import { useDocumentLabels } from "./use-labels";
// Déclare l'espace de noms « documents » à l'application qui affiche l'explorateur.
import type {} from "../i18n/messages";

/** Type de données utilisé pour glisser des éléments du casier vers un dossier. */
const DRAG_TYPE = "application/x-casier-items";

const VIEWS: { value: FinderView; icon: React.ComponentType }[] = [
  { value: "icons", icon: LayoutGrid },
  { value: "columns", icon: Columns3 },
];
type NameDialogState = { mode: "create" } | { mode: "rename"; item: Item } | null;
type TierSheetState = { key: number; role: TierRole; tier?: Tier; folderName: string } | null;

export function CasierApp() {
  const { t } = useTranslation(["documents", "common"]);
  const labels = useDocumentLabels();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  /* ---------- emplacement (dans l'URL, pour que « retour » fonctionne) ---------- */
  const location: Location = useMemo(
    () =>
      folderLoc(
        params.get("dossier"),
        params.get("espace") === "prive" ? "private" : "shared",
        params.get("corbeille") === "1",
      ),
    [params],
  );
  const folderId = location.id;
  const key = locKey(location);

  const [search, setSearch] = useState("");
  const query = useDeferredValue(search.trim());

  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [anchor, setAnchor] = useState<string | null>(null);
  const select = (ids: string[], anchorId: string | null = ids.at(-1) ?? null) => {
    setSelected(new Set(ids));
    setAnchor(anchorId);
  };

  const navigate = useCallback(
    (loc: Location, selection: string[] = [], replace = false) => {
      const sp = new URLSearchParams();
      if (loc.id) sp.set("dossier", loc.id);
      // Un dossier porte déjà son espace ; à la racine, l'espace privé se note dans l'adresse.
      else if (loc.space === "private") sp.set("espace", "prive");
      if (loc.trash) sp.set("corbeille", "1");
      const url = sp.size ? `${pathname}?${sp}` : pathname;
      setSelected(new Set(selection));
      setAnchor(selection.at(-1) ?? null);
      setSearch("");
      if (locKey(loc) === key) return;
      if (replace) router.replace(url, { scroll: false });
      else router.push(url, { scroll: false });
    },
    [router, pathname, key],
  );

  /* ---------- données ---------- */
  const { items, map, isLoading, isError, error, refetch } = useItems();
  const updateItem = useUpdateItem();
  const { upload, state: uploadState } = useUpload();

  const currentPath = useMemo(() => pathTo(map, folderId), [map, folderId]);
  const currentFolder = currentPath.at(-1) ?? null;

  /* ---------- espace : documents partagés ou privés (adhérent seulement) ---------- */
  const { profile } = useProfile();
  const seePrivate = canSeePrivate(profile.role);
  const space: DocSpace = currentFolder ? spaceOf(currentFolder) : seePrivate ? location.space : "shared";
  const here = (id: string | null) => folderLoc(id, space);
  const rootTitle = space === "private" ? labels.spaceLabel("private") : t("browser.rootTitle");
  /** Éléments de l'espace affiché : chaque espace a sa propre racine et sa propre arborescence. */
  const spaceItems = useMemo(() => items.filter((it) => spaceOf(it) === space), [items, space]);

  /* ---------- permissions (documents.create / update / delete) ---------- */
  const { can } = useServices();
  const canCreate = can("documents", "create");
  const canUpdate = can("documents", "update");
  const canDelete = can("documents", "delete");

  /* ---------- corbeille (avec le droit de suppression seulement, même par l'adresse ?corbeille=1) ---------- */
  const inTrash = Boolean(location.trash) && canDelete;
  const account = useCurrentAccount();
  const guest = account.role === "invite";
  /** Action refusée : on prévient au lieu d'agir (raccourcis clavier, glisser-déposer…). */
  const denied = (action: "create" | "update" | "delete") => {
    toast.error(t(`browser.denied.${action}`), { description: t("browser.denied.hint") });
    return false;
  };
  const allowCreate = () => canCreate || denied("create");
  const allowUpdate = () => canUpdate || denied("update");

  /** Il faut le droit de suppression ; un invité ne peut en plus mettre à la corbeille que ce qu'il a déposé. */
  const canTrash = (it: Item) => canDelete && (!guest || it.createdBy === account.id);
  const trashItems = useTrashItems();
  const { data: trashEntries = [] } = useTrash(space);
  const [trashOver, setTrashOver] = useState(false);

  // Dossier introuvable (supprimé entre-temps) → retour à la racine.
  useEffect(() => {
    if (!isLoading && folderId && !currentFolder) navigate(folderLoc(null, location.space), [], true);
  }, [isLoading, folderId, currentFolder, navigate, location.space]);

  /* ---------- préférences d'affichage ---------- */
  const [view, changeView] = useFinderView();
  const [sort, setSort] = useState<Sort>({ key: "name", desc: false });

  /* ---------- éléments visibles ---------- */
  const childrenMap = useMemo(() => {
    const m = new Map<string | null, Item[]>();
    for (const it of spaceItems) m.set(it.parentId, [...(m.get(it.parentId) ?? []), it]);
    return m;
  }, [spaceItems]);
  /** « Documents à classer » : reçoit tout fichier sans dossier, et reste en tête de la racine. */
  const inbox = useMemo(
    () => (childrenMap.get(null) ?? []).find((it) => it.type === "folder" && it.name === INBOX_NAME),
    [childrenMap],
  );
  const childrenOf = useCallback(
    (id: string | null) => {
      const list = sortItems(childrenMap.get(id) ?? [], sort);
      return id === null && inbox ? [inbox, ...list.filter((it) => it !== inbox)] : list;
    },
    [childrenMap, sort, inbox],
  );

  const flat = Boolean(query);
  const visible = useMemo(() => {
    if (query) {
      const q = foldText(query);
      return sortItems(
        spaceItems.filter((it) => foldText(it.name).includes(q)),
        sort,
      );
    }
    return childrenOf(folderId);
  }, [spaceItems, query, folderId, sort, childrenOf]);

  const selectedItems = useMemo(
    () => [...selected].map((id) => map.get(id)).filter((it): it is Item => Boolean(it)),
    [selected, map],
  );
  const single = selectedItems.length === 1 ? selectedItems[0] : undefined;

  /* ---------- vue Colonnes ---------- */
  const columns: Column[] = useMemo(() => {
    if (flat) return [{ id: "flat", items: visible }];
    const cols: Column[] = [
      { id: null, items: childrenOf(null), activeId: currentPath[0]?.id },
      ...currentPath.map((f, i) => ({ id: f.id, items: childrenOf(f.id), activeId: currentPath[i + 1]?.id })),
    ];
    if (single?.type === "folder" && single.parentId === folderId) {
      cols.push({ id: single.id, items: childrenOf(single.id) });
    }
    return cols;
  }, [flat, visible, childrenOf, currentPath, single, folderId]);
  const columnPreview = single?.type === "file" && (flat || single.parentId === folderId) ? single : undefined;

  /* ---------- dialogues ---------- */
  const [nameDialog, setNameDialog] = useState<NameDialogState>(null);
  const [moveItem, setMoveItem] = useState<Item | null>(null);
  const [tierSheet, setTierSheet] = useState<TierSheetState>(null);
  const { allTiers, add: addTier, update: updateTier } = useTiers();
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);
  const [previewList, setPreviewList] = useState<Item[]>([]);

  const quickLook = (item: Item) => {
    if (item.type !== "file") return;
    const source = flat ? visible : childrenOf(item.parentId);
    const list = source.filter((it) => it.type === "file");
    setPreviewList(list);
    setPreviewIndex(
      Math.max(
        0,
        list.findIndex((it) => it.id === item.id),
      ),
    );
  };

  const openTier = (item: Item, role: TierRole) => {
    const key = item.name.trim().toLocaleLowerCase("fr");
    const matched = allTiers.find(
      (x) => x.id === item.tierId || (!item.tierId && x.name.trim().toLocaleLowerCase("fr") === key),
    );
    setTierSheet({ key: Date.now(), role, tier: matched, folderName: item.name });
  };

  const syncMovedTierFolder = async (item: Item, targetId: string | null) => {
    const fromRole = tierRoleForFolder(item, spaceMap);
    const target = targetId ? spaceMap.get(targetId) : undefined;
    const toRole =
      target && target.parentId === null && (target.folderType === "client" || target.folderType === "fournisseur")
        ? target.folderType
        : null;
    if (!fromRole || !toRole || fromRole === toRole) return;
    const key = item.name.trim().toLocaleLowerCase("fr");
    const matched = allTiers.find(
      (x) => x.id === item.tierId || (!item.tierId && x.name.trim().toLocaleLowerCase("fr") === key),
    );
    if (!matched) return;
    try {
      await updateTier(matched.id, changeTierRoles(matched, allTiers, { kind: "move", from: fromRole, to: toRole }));
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const open = (item: Item) => (item.type === "folder" ? navigate(here(item.id)) : quickLook(item));

  /* ---------- arrivée depuis la recherche (?fichier=<id>) : aperçu du fichier, puis l'adresse du dossier ---------- */
  const fileParam = params.get("fichier");
  const openFromSearch = useEffectEvent((id: string) => {
    const item = map.get(id);
    if (item?.type === "file" && !item.trashedAt) {
      select([item.id]);
      quickLook(item);
    }
    const sp = new URLSearchParams(params);
    sp.delete("fichier");
    router.replace(sp.size ? `${pathname}?${sp}` : pathname, { scroll: false });
  });
  useEffect(() => {
    if (fileParam && !isLoading) openFromSearch(fileParam);
  }, [fileParam, isLoading]);

  /** « Supprimer » : direction la corbeille, sans confirmation (le message propose « Annuler »). */
  const askDelete = (list: Item[]) => {
    if (!canDelete) return void denied("delete");
    // Inutile de supprimer un élément dont un dossier parent est déjà dans la liste.
    const ids = new Set(list.map((it) => it.id));
    list = list.filter((it) => !pathTo(map, it.parentId).some((p) => ids.has(p.id)));
    const allowed = list.filter(canTrash);
    if (allowed.length < list.length) toast.error(t("browser.guestDelete"));
    if (!allowed.length) return;
    trashItems.mutate(allowed);
    select([]);
  };

  const moveTo = (ids: string[], targetId: string | null) => {
    if (!allowUpdate() || targetId === null) return;
    const moved = ids
      .map((id) => map.get(id))
      .filter((it): it is Item => Boolean(it) && canMoveInto(map, it!, targetId) && it!.parentId !== targetId);
    if (!moved.length) return;
    for (const it of moved) {
      updateItem.mutate({ id: it.id, patch: { parentId: targetId } });
      void syncMovedTierFolder(it, targetId);
    }
    const target = (targetId ? map.get(targetId)?.name : rootTitle) ?? "";
    toast.success(
      moved.length === 1
        ? t("browser.movedItem", { name: moved[0].name, target })
        : t("browser.movedItems", { count: moved.length, target }),
    );
  };

  // « Déplacer… » ne propose que les dossiers du même espace (le serveur refuse de passer de l'un à l'autre).
  const spaceMap = useMemo(() => new Map(spaceItems.map((it) => [it.id, it])), [spaceItems]);

  /* ---------- glisser-déposer interne ---------- */
  const [dropTarget, setDropTarget] = useState<string | null>(null);
  const dropZone = (targetId: string | null) => {
    const k = targetId ?? "root";
    return {
      onDragOver: (e: React.DragEvent) => {
        if (!e.dataTransfer.types.includes(DRAG_TYPE)) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        setDropTarget(k);
      },
      onDragLeave: () => setDropTarget((t) => (t === k ? null : t)),
      onDrop: (e: React.DragEvent) => {
        const raw = e.dataTransfer.getData(DRAG_TYPE);
        setDropTarget(null);
        if (!raw) return;
        e.preventDefault();
        e.stopPropagation();
        moveTo(
          raw.split(",").filter((id) => id !== targetId),
          targetId,
        );
      },
    };
  };

  // Le fil d'Ariane défile jusqu'au dossier courant quand il est trop long.
  const crumbsScroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    crumbsScroller.current?.scrollTo({ left: crumbsScroller.current.scrollWidth });
  }, [currentPath, query]);

  /* ---------- sélection ---------- */
  const content = useRef<HTMLDivElement>(null);
  const elementOf = (id: string | null) =>
    id ? content.current?.querySelector<HTMLElement>(`[data-item-id="${CSS.escape(id)}"]`) : null;
  const idsIn = (scope: Element | null | undefined) =>
    Array.from(scope?.querySelectorAll<HTMLElement>("[data-item-id]") ?? []).map((el) => el.dataset.itemId!);

  const onItemClick = (item: Item, e: React.MouseEvent) => {
    // Colonnes : cliquer dans une colonne précédente « remonte » jusqu'à elle.
    if (view === "columns" && !flat && item.parentId !== folderId) {
      navigate(here(item.parentId), [item.id], true);
      return;
    }
    if (e.metaKey || e.ctrlKey) {
      const next = new Set(selected);
      if (next.has(item.id)) next.delete(item.id);
      else next.add(item.id);
      setSelected(next);
      setAnchor(item.id);
      return;
    }
    if (e.shiftKey && anchor) {
      const scope = elementOf(item.id)?.closest("[data-column]") ?? content.current;
      const order = idsIn(scope);
      const a = order.indexOf(anchor);
      const b = order.indexOf(item.id);
      if (a >= 0 && b >= 0) {
        setSelected(new Set(order.slice(Math.min(a, b), Math.max(a, b) + 1)));
        return;
      }
    }
    select([item.id]);
  };

  const bind: BindItem = (item) => ({
    "data-item-id": item.id,
    role: "option",
    "aria-selected": selected.has(item.id),
    "aria-label": item.name,
    tabIndex: -1,
    draggable: isMovable(spaceMap, item),
    onClick: (e) => {
      e.stopPropagation();
      onItemClick(item, e);
    },
    onDoubleClick: (e) => {
      e.stopPropagation();
      open(item);
    },
    onDragStart: (e) => {
      if (!isMovable(spaceMap, item)) {
        e.preventDefault();
        return;
      }
      const ids = (selected.has(item.id) ? [...selected] : [item.id]).filter((id) => {
        const it = spaceMap.get(id);
        return it ? isMovable(spaceMap, it) : false;
      });
      if (!ids.length) {
        e.preventDefault();
        return;
      }
      if (!selected.has(item.id)) select([item.id]);
      e.dataTransfer.setData(DRAG_TYPE, ids.join(","));
      e.dataTransfer.effectAllowed = "move";
    },
    ...(item.type === "folder" ? dropZone(item.id) : {}),
  });

  // Garde l'élément sélectionné visible.
  useEffect(() => {
    elementOf(anchor)?.scrollIntoView({ block: "nearest", inline: "nearest" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anchor, view]);

  /* ---------- clavier ---------- */
  const goUp = () => {
    if (!currentFolder) return;
    navigate(here(currentFolder.parentId), [currentFolder.id]);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if ((e.target as HTMLElement).closest("input, textarea")) return;
    const mod = e.metaKey || e.ctrlKey;
    const k = e.key;

    if (mod && k === "a") {
      e.preventDefault();
      select(visible.map((it) => it.id));
    } else if (k === "Escape") {
      select([]);
    } else if (mod && k === "ArrowUp") {
      e.preventDefault();
      goUp();
    } else if ((k === "Enter" || (mod && k === "ArrowDown")) && single) {
      e.preventDefault();
      open(single);
    } else if (k === " " && single) {
      e.preventDefault();
      quickLook(single);
    } else if ((k === "Delete" || k === "Backspace") && selectedItems.length) {
      e.preventDefault();
      askDelete(selectedItems);
    } else if (k.startsWith("Arrow")) {
      e.preventDefault();
      const cur = elementOf(anchor) ?? null;
      if (view === "columns" && !flat) {
        const col = cur?.closest<HTMLElement>("[data-column]");
        const colId = col?.dataset.column === "root" ? null : (col?.dataset.column ?? folderId);
        if (k === "ArrowLeft" && colId) return navigate(here(map.get(colId)?.parentId ?? null), [colId], true);
        if (k === "ArrowRight" && single?.type === "folder") {
          const first = childrenOf(single.id)[0];
          if (first) navigate(here(single.id), [first.id], true);
          return;
        }
        if (k === "ArrowUp" || k === "ArrowDown") {
          const order = idsIn(col ?? content.current?.querySelector(`[data-column]:last-of-type`));
          const i = anchor ? order.indexOf(anchor) : -1;
          const next = order[i < 0 ? 0 : Math.min(order.length - 1, Math.max(0, i + (k === "ArrowDown" ? 1 : -1)))];
          if (next) select([next]);
        }
        return;
      }
      const els = Array.from(content.current?.querySelectorAll<HTMLElement>("[data-item-id]") ?? []);
      const next = neighbor(els, cur, k)?.dataset.itemId;
      if (!next) return;
      if (e.shiftKey) {
        setSelected(new Set([...selected, next]));
        setAnchor(next);
      } else select([next]);
    }
  };

  /* ---------- menu contextuel ---------- */
  const [menuTargets, setMenuTargets] = useState<Item[]>([]);
  const onContextMenu = (e: React.MouseEvent) => {
    const id = (e.target as HTMLElement).closest<HTMLElement>("[data-item-id]")?.dataset.itemId;
    const item = id ? map.get(id) : undefined;
    if (!item) {
      select([]);
      setMenuTargets([]);
      return;
    }
    if (selected.has(item.id) && selected.size > 1) {
      setMenuTargets(selectedItems);
    } else {
      select([item.id]);
      setMenuTargets([item]);
    }
  };

  /* ---------- import ---------- */
  const fileInput = useRef<HTMLInputElement>(null);
  const uploadTarget = folderId;
  const startUpload = (list: FileList | File[] | null) => {
    if (!list?.length || !allowCreate()) return;
    void upload([...list], uploadTarget, space);
  };

  // Glisser des fichiers depuis l'ordinateur n'importe où dans la fenêtre.
  const [dragging, setDragging] = useState(false);
  useEffect(() => {
    let depth = 0;
    const hasFiles = (e: DragEvent) => Boolean(e.dataTransfer?.types.includes("Files"));
    const enter = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      depth++;
      setDragging(true);
    };
    const leave = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      depth = Math.max(0, depth - 1);
      if (!depth) setDragging(false);
    };
    const over = (e: DragEvent) => hasFiles(e) && e.preventDefault();
    const drop = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      depth = 0;
      setDragging(false);
      startUpload(e.dataTransfer?.files ?? null);
    };
    window.addEventListener("dragenter", enter);
    window.addEventListener("dragleave", leave);
    window.addEventListener("dragover", over);
    window.addEventListener("drop", drop);
    return () => {
      window.removeEventListener("dragenter", enter);
      window.removeEventListener("dragleave", leave);
      window.removeEventListener("dragover", over);
      window.removeEventListener("drop", drop);
    };
  });

  /* ---------- rendu ---------- */
  const title = inTrash
    ? t("browser.trash")
    : query
      ? t("browser.resultsFor", { query })
      : (currentFolder?.name ?? rootTitle);
  const viewProps = { map, selected, dropTarget, bind };

  let body: React.ReactNode;
  if (isLoading) body = <LoadingIcons />;
  else if (isError)
    body = (
      <EmptyState
        title={t("browser.loadError")}
        text={(error as Error)?.message ?? t("browser.serverDown")}
        action={<Button onClick={() => refetch()}>{t("common:actions.retry")}</Button>}
      />
    );
  else if (visible.length === 0 && view !== "columns")
    body = query ? (
      <EmptyState title={t("common:states.noResults")} text={t("browser.noResultsText")} />
    ) : (
      <EmptyState
        title={t("browser.emptyFolder")}
        text={canCreate ? t("browser.emptyHint") : t("browser.emptyReadOnly")}
        action={
          canCreate ? (
            <Button onClick={() => fileInput.current?.click()}>
              <Upload /> {t("browser.importFiles")}
            </Button>
          ) : undefined
        }
      />
    );
  else if (view === "icons") body = <IconsView {...viewProps} items={visible} iconSize={72} />;
  else
    body = (
      <ColumnsView {...viewProps} columns={columns} preview={columnPreview} onOpen={open} onQuickLook={quickLook} />
    );

  return (
    <>
      <PageStack className="h-[calc(100svh-4.5rem)] min-h-[460px] gap-0 pb-0">
        {/* Contenu centré dans le conteneur de page, comme la fenêtre « Déposer ». */}
        <div className="flex min-h-0 page-container flex-1 flex-col">
          {/* ---------- espaces : documents partagés / privés (l'adhérent seulement) ---------- */}
          {seePrivate && (
            <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-1 border-b pt-4">
              <Tabs value={space} onValueChange={(v) => navigate(folderLoc(null, v as DocSpace, inTrash))}>
                <TabsList variant="line" className="h-auto gap-6 rounded-none p-0">
                  <TabsTrigger value="shared" className="flex-none px-1 pb-3">
                    <Users /> {labels.spaceLabel("shared")}
                  </TabsTrigger>
                  <TabsTrigger value="private" className="flex-none px-1 pb-3">
                    <Lock /> {labels.spaceLabel("private")}
                  </TabsTrigger>
                </TabsList>
              </Tabs>
              <p className="text-muted-foreground flex items-center gap-1.5 pb-3 text-xs">
                {space === "private" && <Lock className="size-3" />}
                {labels.spaceDescription(space)}
              </p>
            </div>
          )}

          {/* ---------- barre d'outils ---------- */}
          <div className="flex flex-wrap items-center gap-1 border-b py-3">
            <div ref={crumbsScroller} className="no-scrollbar min-w-0 flex-1 overflow-x-auto">
              <h1 className="sr-only">{title}</h1>
              <Breadcrumb>
                <BreadcrumbList className="flex-nowrap text-base whitespace-nowrap sm:gap-1.5">
                  {inTrash ? (
                    <>
                      <BreadcrumbItem>
                        <BreadcrumbLink
                          render={<button type="button" />}
                          onClick={() => navigate(here(null))}
                          aria-label={rootTitle}
                          title={rootTitle}
                          className="flex items-center rounded px-1"
                        >
                          {space === "private" ? <Lock className="size-4" /> : <House className="size-4" />}
                        </BreadcrumbLink>
                      </BreadcrumbItem>
                      <BreadcrumbSeparator />
                      <BreadcrumbItem>
                        <BreadcrumbPage className="px-1 font-semibold">{t("browser.trash")}</BreadcrumbPage>
                      </BreadcrumbItem>
                    </>
                  ) : query ? (
                    <BreadcrumbItem>
                      <BreadcrumbPage className="font-semibold">{title}</BreadcrumbPage>
                    </BreadcrumbItem>
                  ) : (
                    // À la racine, rien à afficher : le fil d'Ariane n'apparaît que dans un sous-dossier.
                    currentPath.length > 0 &&
                    [{ id: null, name: rootTitle }, ...currentPath].map((c, i, all) => (
                      <Fragment key={c.id ?? "root"}>
                        {i > 0 && <BreadcrumbSeparator />}
                        <BreadcrumbItem>
                          {i === all.length - 1 ? (
                            <BreadcrumbPage className="px-1 font-semibold">{c.name}</BreadcrumbPage>
                          ) : (
                            <BreadcrumbLink
                              render={<button type="button" />}
                              onClick={() => navigate(here(c.id))}
                              {...dropZone(c.id)}
                              aria-label={c.id ? undefined : rootTitle}
                              title={c.id ? undefined : rootTitle}
                              className={cn(
                                "flex items-center rounded px-1",
                                dropTarget === (c.id ?? "root") && "bg-primary/15 text-foreground",
                              )}
                            >
                              {c.id ? (
                                c.name
                              ) : space === "private" ? (
                                <Lock className="size-4" />
                              ) : (
                                <House className="size-4" />
                              )}
                            </BreadcrumbLink>
                          )}
                        </BreadcrumbItem>
                      </Fragment>
                    ))
                  )}
                </BreadcrumbList>
              </Breadcrumb>
            </div>

            {!inTrash && (
              <>
                <ToggleGroup
                  value={[view]}
                  onValueChange={(v) => v[0] && changeView(v[0] as FinderView)}
                  aria-label={t("browser.presentation")}
                >
                  {VIEWS.map(({ value, icon: Icon }) => (
                    <ToggleGroupItem
                      key={value}
                      value={value}
                      aria-label={t(`browser.views.${value}`)}
                      title={t(`browser.views.${value}`)}
                      size="sm"
                    >
                      <Icon />
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>

                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={t("browser.sort")}
                        title={t("browser.sortByHint")}
                      />
                    }
                  >
                    <ArrowUpDown />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-52">
                    <DropdownMenuGroup>
                      <DropdownMenuLabel>{t("browser.sortBy")}</DropdownMenuLabel>
                      <DropdownMenuRadioGroup
                        value={sort.key}
                        onValueChange={(k) => setSort((s) => ({ ...s, key: k as SortKey }))}
                      >
                        {SORT_KEYS.map((k) => (
                          <DropdownMenuRadioItem key={k} value={k}>
                            {labels.sort(k)}
                          </DropdownMenuRadioItem>
                        ))}
                      </DropdownMenuRadioGroup>
                    </DropdownMenuGroup>
                    <DropdownMenuSeparator />
                    <DropdownMenuRadioGroup
                      value={sort.desc ? "desc" : "asc"}
                      onValueChange={(v) => setSort((s) => ({ ...s, desc: v === "desc" }))}
                    >
                      <DropdownMenuRadioItem value="asc">{t("browser.ascending")}</DropdownMenuRadioItem>
                      <DropdownMenuRadioItem value="desc">{t("browser.descending")}</DropdownMenuRadioItem>
                    </DropdownMenuRadioGroup>
                  </DropdownMenuContent>
                </DropdownMenu>

                {canCreate && (
                  <>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={t("browser.newFolder")}
                      title={t("browser.newFolder")}
                      onClick={() => allowCreate() && setNameDialog({ mode: "create" })}
                    >
                      <FolderPlus />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={t("common:actions.import")}
                      title={t("browser.importHint")}
                      onClick={() => fileInput.current?.click()}
                    >
                      <Upload />
                    </Button>
                  </>
                )}
                <input
                  ref={fileInput}
                  type="file"
                  multiple
                  hidden
                  onChange={(e) => {
                    startUpload(e.target.files);
                    e.target.value = "";
                  }}
                />

                <label className="bg-muted/60 focus-within:ring-ring/50 ml-1 flex h-8 w-full items-center gap-1.5 rounded-md border px-2 focus-within:ring-[3px] sm:w-44 lg:w-56">
                  <Search className="text-muted-foreground size-3.5 shrink-0" />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      select([]);
                    }}
                    placeholder={t("common:actions.search")}
                    aria-label={t("browser.searchLabel")}
                    className="placeholder:text-muted-foreground h-full min-w-0 flex-1 bg-transparent text-sm outline-none"
                  />
                </label>
              </>
            )}

            {/* Corbeille : on y va d'un clic, ou on y glisse des éléments pour les supprimer. */}
            {canDelete && (
              <Button
                variant={inTrash ? "secondary" : "ghost"}
                size="sm"
                aria-pressed={inTrash}
                aria-label={
                  trashEntries.length ? t("browser.trashCount", { count: trashEntries.length }) : t("browser.trash")
                }
                title={inTrash ? t("browser.leaveTrash") : t("browser.trashHint")}
                onClick={() => navigate(inTrash ? here(null) : folderLoc(null, space, true))}
                onDragOver={(e) => {
                  if (inTrash || !e.dataTransfer.types.includes(DRAG_TYPE)) return;
                  e.preventDefault();
                  e.dataTransfer.dropEffect = "move";
                  setTrashOver(true);
                }}
                onDragLeave={() => setTrashOver(false)}
                onDrop={(e) => {
                  const raw = e.dataTransfer.getData(DRAG_TYPE);
                  setTrashOver(false);
                  if (!raw) return;
                  e.preventDefault();
                  askDelete(raw.split(",").flatMap((id) => map.get(id) ?? []));
                }}
                className={cn(
                  "relative ml-1 gap-1.5 transition-transform",
                  trashOver && "bg-destructive/15 text-destructive ring-destructive/40 scale-110 ring-2",
                )}
              >
                <Trash2 className={cn("transition-transform", trashOver && "-rotate-12")} />
                <span className="hidden lg:inline">{t("browser.trash")}</span>
                {trashEntries.length > 0 && (
                  <span className="bg-muted-foreground/15 rounded-full px-1.5 text-[11px] leading-5 font-semibold tabular-nums">
                    {trashEntries.length}
                  </span>
                )}
              </Button>
            )}
          </div>

          {inTrash ? (
            <div className="min-h-0 flex-1 overflow-y-auto">
              <TrashView
                key={space}
                space={space}
                onShow={(folderId, itemId) => navigate(folderLoc(folderId, space), [itemId])}
              />
            </div>
          ) : (
            <div className="flex min-h-0 flex-1">
              {/* ---------- contenu ---------- */}
              <ContextMenu>
                <ContextMenuTrigger
                  ref={content}
                  role="listbox"
                  aria-multiselectable
                  aria-label={title}
                  tabIndex={0}
                  onKeyDown={onKeyDown}
                  onClick={() => select([])}
                  onContextMenu={onContextMenu}
                  className={cn("min-w-0 flex-1 outline-none", {
                    "overflow-hidden": view === "columns",
                    "overflow-y-auto": view !== "columns",
                  })}
                >
                  {body}
                </ContextMenuTrigger>
                <ContextMenuContent className="w-56">
                  {menuTargets.length === 0 ? (
                    <>
                      <ContextMenuItem onClick={() => allowCreate() && setNameDialog({ mode: "create" })}>
                        <FolderPlus /> {t("browser.newFolder")}
                      </ContextMenuItem>
                      <ContextMenuItem onClick={() => fileInput.current?.click()}>
                        <Upload /> {t("contextMenu.importFiles")}
                      </ContextMenuItem>
                      <ContextMenuSeparator />
                      <ContextMenuGroup>
                        <ContextMenuLabel>{t("browser.presentation")}</ContextMenuLabel>
                        <ContextMenuRadioGroup value={view} onValueChange={(v) => changeView(v as FinderView)}>
                          {VIEWS.map(({ value, icon: Icon }) => (
                            <ContextMenuRadioItem key={value} value={value}>
                              <Icon /> {t(`browser.views.${value}`)}
                            </ContextMenuRadioItem>
                          ))}
                        </ContextMenuRadioGroup>
                      </ContextMenuGroup>
                      <ContextMenuSeparator />
                      <ContextMenuGroup>
                        <ContextMenuLabel>{t("browser.sortBy")}</ContextMenuLabel>
                        <ContextMenuRadioGroup
                          value={sort.key}
                          onValueChange={(k) => setSort((s) => ({ ...s, key: k as SortKey }))}
                        >
                          {SORT_KEYS.map((k) => (
                            <ContextMenuRadioItem key={k} value={k}>
                              {labels.sort(k)}
                            </ContextMenuRadioItem>
                          ))}
                        </ContextMenuRadioGroup>
                      </ContextMenuGroup>
                    </>
                  ) : menuTargets.length === 1 ? (
                    (() => {
                      const role = tierRoleForFolder(menuTargets[0], spaceMap);
                      const allowed = role ? can(role === "client" ? "ventes" : "achats", "read") : false;
                      return (
                        <ItemContextMenu
                          item={menuTargets[0]}
                          tierRole={allowed ? role : null}
                          onOpen={open}
                          onViewTier={openTier}
                          onQuickLook={quickLook}
                          onRename={(item) => allowUpdate() && setNameDialog({ mode: "rename", item })}
                          onMove={
                            isMovable(spaceMap, menuTargets[0])
                              ? (item) => allowUpdate() && setMoveItem(item)
                              : undefined
                          }
                          onDelete={canTrash(menuTargets[0]) ? (item) => askDelete([item]) : undefined}
                        />
                      );
                    })()
                  ) : (
                    <>
                      <ContextMenuGroup>
                        <ContextMenuLabel>{t("contextMenu.selected", { count: menuTargets.length })}</ContextMenuLabel>
                      </ContextMenuGroup>
                      <ContextMenuSeparator />
                      <ContextMenuItem variant="destructive" onClick={() => askDelete(menuTargets)}>
                        <Trash2 /> {t("contextMenu.trashItems", { count: menuTargets.length })}
                      </ContextMenuItem>
                    </>
                  )}
                </ContextMenuContent>
              </ContextMenu>
            </div>
          )}
        </div>
      </PageStack>

      {/* superposition pendant le glisser-déposer de fichiers */}
      {dragging && (
        <div className="border-primary bg-primary/10 text-primary pointer-events-none fixed inset-2 z-40 grid place-items-center rounded-2xl border-[3px] border-dashed text-2xl font-bold backdrop-blur-[1px]">
          {t("browser.dropToImport", { folder: (uploadTarget ? map.get(uploadTarget)?.name : INBOX_NAME) ?? "" })}
        </div>
      )}

      {/* progression de l'import */}
      {uploadState && (
        <div
          className="bg-popover fixed right-4 bottom-4 z-50 w-[min(320px,calc(100%-2rem))] rounded-xl border p-4 shadow-xl"
          role="status"
        >
          <div className="mb-2 flex justify-between gap-3 text-sm">
            <span className="truncate font-medium">
              {uploadState.done < uploadState.total ? uploadState.current : t("browser.importDone")}
            </span>
            <span className="text-muted-foreground shrink-0 tabular-nums">
              {Math.min(uploadState.done + 1, uploadState.total)}/{uploadState.total}
            </span>
          </div>
          <Progress value={uploadState.percent} />
        </div>
      )}

      <NewFolderDialog
        open={nameDialog?.mode === "create"}
        onOpenChange={(o) => !o && setNameDialog(null)}
        parentId={uploadTarget}
        parentName={currentFolder?.name ?? rootTitle}
        space={space}
        root={folderId ? currentPath[0] : undefined}
        siblings={(childrenMap.get(uploadTarget) ?? []).map((it) => it.name)}
        usedBases={(childrenMap.get(null) ?? []).flatMap((it) =>
          it.type === "folder" && it.folderType ? [it.folderType] : [],
        )}
        onCreated={(created) => select(created.map((it) => it.id))}
      />

      <NameDialog
        open={nameDialog?.mode === "rename"}
        onOpenChange={(o) => !o && setNameDialog(null)}
        title={t("browser.rename")}
        submitLabel={t("browser.rename")}
        initialName={nameDialog?.mode === "rename" ? nameDialog.item.name : ""}
        takenNames={
          nameDialog?.mode === "rename"
            ? (childrenMap.get(nameDialog.item.parentId) ?? [])
                .filter((it) => it.id !== nameDialog.item.id)
                .map((it) => it.name)
            : []
        }
        onSubmit={(name) =>
          nameDialog?.mode === "rename"
            ? updateItem.mutateAsync({ id: nameDialog.item.id, patch: { name } })
            : Promise.resolve()
        }
      />

      <MoveDialog
        item={moveItem}
        map={spaceMap}
        onOpenChange={(o) => !o && setMoveItem(null)}
        onMove={async (item, target) => {
          await updateItem.mutateAsync(
            { id: item.id, patch: { parentId: target } },
            { onSuccess: () => toast.success(t("browser.moved")) },
          );
          await syncMovedTierFolder(item, target);
        }}
      />

      {tierSheet && (
        <TierFormSheet
          key={tierSheet.key}
          open
          tier={tierSheet.tier}
          defaultRole={tierSheet.role}
          initialName={tierSheet.folderName}
          existing={allTiers}
          onClose={() => setTierSheet(null)}
          onSave={async (draft) => {
            try {
              if (tierSheet.tier) {
                await updateTier(tierSheet.tier.id, draft);
                toast.success(t("toasts.documentSaved"));
              } else {
                await addTier(draft);
                toast.success(t("toasts.documentSaved"));
              }
            } catch (err) {
              toast.error((err as Error).message);
              return false;
            }
          }}
        />
      )}

      <DocumentViewer items={previewList} index={previewIndex} onIndexChange={setPreviewIndex} editable={canUpdate} />
    </>
  );
}
