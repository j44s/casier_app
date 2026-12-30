"use client";

import { ImagePlus, RefreshCw, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@casier/ui/components/button";
import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import type {} from "../i18n/messages";

const ACCEPTED = ["image/png", "image/jpeg", "image/svg+xml", "image/webp"];
const MAX_BYTES = 2 * 1024 * 1024;
/** Taille maximale enregistrée (px) : le logo est copié dans chaque document, il doit rester léger. */
const MAX_WIDTH = 480;
const MAX_HEIGHT = 240;

/** Image réduite à 480 × 240 px au plus, en data URL (WebP, transparence gardée). */
async function readLogo(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const width = img.naturalWidth || MAX_WIDTH;
    const height = img.naturalHeight || MAX_HEIGHT;
    const scale = Math.min(1, MAX_WIDTH / width, MAX_HEIGHT / height);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/webp", 0.92);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Logo de l'émetteur, à côté des propriétés d'en-tête : une zone à cliquer ou où déposer une image tant qu'il n'y en
 * a pas, puis le logo dans un cadre de la même taille (fond de carte, clair ou sombre) avec « Changer » et
 * « Retirer ». Le module enregistre aussi le logo sur la fiche de l'entreprise (prochains documents).
 */
export function LogoField({
  logo,
  name,
  onChange,
  readOnly,
}: {
  logo: string;
  name: string;
  onChange: (logo: string) => void;
  readOnly?: boolean;
}) {
  const { t } = useTranslation(["facturier"]);
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);

  const take = async (file: File | undefined) => {
    if (!file) return;
    if (!ACCEPTED.includes(file.type)) return void toast.error(t("logo.badType"));
    if (file.size > MAX_BYTES) return void toast.error(t("logo.tooBig"));
    try {
      onChange(await readLogo(file));
    } catch {
      toast.error(t("logo.badType"));
    }
  };

  const picker = (
    <input
      ref={input}
      type="file"
      accept={ACCEPTED.join(",")}
      className="sr-only"
      tabIndex={-1}
      aria-hidden
      onChange={(e) => {
        void take(e.target.files?.[0]);
        e.target.value = "";
      }}
    />
  );

  if (logo) {
    return (
      <div className="group/logo bg-card relative flex h-24 w-fit max-w-full items-center justify-center rounded-lg border p-3 sm:h-full sm:min-h-28 sm:w-48">
        {/* eslint-disable-next-line @next/next/no-img-element -- data URL enregistrée dans le document */}
        <img src={logo} alt={t("logo.alt", { name })} className="max-h-full max-w-full object-contain" />
        {!readOnly && (
          <div className="bg-background/85 absolute inset-0 flex items-center justify-center gap-1 rounded-lg opacity-0 backdrop-blur-[2px] transition-opacity group-hover/logo:opacity-100 focus-within:opacity-100">
            <Button variant="ghost" size="xs" onClick={() => input.current?.click()}>
              <RefreshCw /> {t("logo.change")}
            </Button>
            <Button variant="ghost" size="icon-xs" aria-label={t("logo.remove")} onClick={() => onChange("")}>
              <Trash2 />
            </Button>
          </div>
        )}
        {picker}
      </div>
    );
  }

  if (readOnly) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => input.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          void take(e.dataTransfer.files[0]);
        }}
        className={cn(
          "text-muted-foreground hover:text-foreground hover:bg-muted/40 flex h-24 w-full flex-col items-center justify-center gap-1 rounded-lg border border-dashed px-3 text-center transition-colors sm:h-full sm:min-h-28 sm:w-48",
          over && "border-primary bg-primary/5 text-foreground",
        )}
      >
        <ImagePlus className="size-5" />
        <span className="text-sm font-medium">{over ? t("logo.drop") : t("logo.add")}</span>
        <span className="text-xs">{t("logo.hint")}</span>
      </button>
      {picker}
    </>
  );
}
