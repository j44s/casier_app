"use client";

import { FolderOpen, LoaderCircle, Paperclip, SendHorizontal, Upload, X } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { useUploadFile } from "@casier/documents/application/use-upload";
import type { Item } from "@casier/documents/domain/item";
import { ExtensionIcon } from "@casier/documents/ui/file-icon";
import { Button } from "@casier/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@casier/ui/components/dropdown-menu";
import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import type { Attachment } from "../domain/conversation";
import { DocumentPicker } from "./document-picker";

type Draft = Attachment & { key: string; uploading?: boolean };

/**
 * Zone de saisie : Entrée envoie, Maj+Entrée va à la ligne.
 * Pièces jointes depuis « Fichiers », ou depuis l'ordinateur (importées dans « Documents à classer »).
 */
export function Composer({
  onSend,
  placeholder,
}: {
  onSend: (text: string, attachments: Attachment[]) => void;
  placeholder?: string;
}) {
  const { t } = useTranslation("messagerie");
  const uploadFile = useUploadFile();
  const [text, setText] = useState("");
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const textarea = useRef<HTMLTextAreaElement>(null);

  const uploading = drafts.some((d) => d.uploading);
  const canSend = !uploading && (text.trim() !== "" || drafts.length > 0);

  const attachItems = (items: Item[]) =>
    setDrafts((prev) => [
      ...prev,
      ...items
        .filter((it) => !prev.some((d) => d.itemId === it.id))
        .map((it) => ({ key: it.id, itemId: it.id, name: it.name, size: it.size })),
    ]);

  const uploadFiles = (list: FileList | null) => {
    for (const file of Array.from(list ?? [])) {
      const key = crypto.randomUUID();
      setDrafts((prev) => [...prev, { key, name: file.name, size: file.size, uploading: true }]);
      uploadFile(file, null, () => {})
        .then((item) => {
          setDrafts((prev) =>
            prev.map((d) => (d.key === key ? { key, itemId: item.id, name: item.name, size: item.size } : d)),
          );
        })
        .catch((err: Error) => {
          toast.error(t("composer.uploadError", { name: file.name, error: err.message }));
          setDrafts((prev) => prev.filter((d) => d.key !== key));
        });
    }
  };

  const send = () => {
    if (!canSend) return;
    onSend(
      text.trim(),
      drafts.map(({ itemId, name, size }) => ({ itemId, name, size })),
    );
    setText("");
    setDrafts([]);
    textarea.current?.focus();
  };

  return (
    <div className="bg-background border-t p-3">
      {drafts.length > 0 && (
        <ul className="mb-2 flex flex-wrap gap-2" aria-label={t("composer.attachments")}>
          {drafts.map((d) => (
            <li
              key={d.key}
              className="bg-muted animate-in fade-in-0 zoom-in-95 flex max-w-60 items-center gap-2 rounded-lg py-1 pr-1 pl-2 text-xs"
            >
              {d.uploading ? (
                <LoaderCircle
                  className="text-muted-foreground size-4 shrink-0 animate-spin"
                  aria-label={t("composer.uploading")}
                />
              ) : (
                <ExtensionIcon name={d.name} className="h-5 w-4" />
              )}
              <span className="truncate font-medium">{d.name}</span>
              <button
                type="button"
                onClick={() => setDrafts((prev) => prev.filter((x) => x.key !== d.key))}
                className="text-muted-foreground hover:text-foreground hover:bg-background grid size-5 shrink-0 place-items-center rounded"
                aria-label={t("composer.removeAttachment", { name: d.name })}
              >
                <X className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="bg-muted/40 focus-within:border-ring focus-within:ring-ring/50 flex items-end gap-1 rounded-xl border p-1.5 transition-shadow focus-within:ring-3">
        <DropdownMenu>
          <DropdownMenuTrigger
            render={<Button variant="ghost" size="icon" className="shrink-0" aria-label={t("composer.attach")} />}
          >
            <Paperclip />
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="start" className="w-60">
            <DropdownMenuItem onClick={() => setPickerOpen(true)}>
              <FolderOpen /> {t("composer.fromFiles")}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => fileInput.current?.click()}>
              <Upload /> {t("composer.fromComputer")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <textarea
          ref={textarea}
          rows={1}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              send();
            }
          }}
          placeholder={placeholder ?? t("composer.placeholder")}
          aria-label={t("composer.message")}
          className="field-sizing-content max-h-40 min-h-9 flex-1 resize-none bg-transparent px-1.5 py-2 text-sm outline-none"
        />

        <Button
          size="icon"
          onClick={send}
          disabled={!canSend}
          aria-label={t("composer.send")}
          className={cn("shrink-0 transition-transform", canSend && "hover:scale-105")}
        >
          <SendHorizontal />
        </Button>
      </div>
      <p className="text-muted-foreground mt-1.5 hidden px-1 text-[11px] sm:block">{t("composer.hint")}</p>

      <input
        ref={fileInput}
        type="file"
        multiple
        hidden
        onChange={(e) => {
          uploadFiles(e.target.files);
          e.target.value = "";
        }}
      />
      <DocumentPicker open={pickerOpen} onOpenChange={setPickerOpen} onPick={attachItems} />
    </div>
  );
}
