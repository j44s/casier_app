"use client";

import { Briefcase, Camera, ImageUp, Mail, Phone, Trash2 } from "lucide-react";
import { useRef } from "react";
import { toast } from "sonner";

import { fullNameOf, type Profile } from "@casier/account/lib/profile-store";
import { ProfileAvatar } from "@casier/account/components/user-avatar";
import { Button } from "@casier/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@casier/ui/components/dropdown-menu";
import { useTranslation } from "@casier/ui/hooks/use-i18n";

import { PHOTO_MAX_BYTES, PHOTO_SIZE } from "../domain/profile";

/** Photo carrée recadrée au centre et réduite, pour tenir dans le navigateur. */
async function toAvatar(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = PHOTO_SIZE;
  canvas
    .getContext("2d")!
    .drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, PHOTO_SIZE, PHOTO_SIZE);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.85);
}

/** Bandeau : photo (importer, changer, supprimer), nom et coordonnées. */
export function ProfileHero({
  profile,
  onUpdate,
}: {
  profile: Profile;
  onUpdate: (patch: Partial<Profile>) => boolean;
}) {
  const { t } = useTranslation(["profil", "common"]);
  const fileRef = useRef<HTMLInputElement>(null);

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) return void toast.error(t("hero.notAnImage"));
    if (file.size > PHOTO_MAX_BYTES) return void toast.error(t("hero.tooHeavy"));
    try {
      const avatar = await toAvatar(file);
      if (onUpdate({ avatar })) toast.success(t("hero.photoUpdated"));
      else toast.error(t("hero.cannotSave"));
    } catch {
      toast.error(t("hero.unreadable"));
    }
  };

  return (
    <section className="bg-card overflow-hidden rounded-2xl border">
      <div
        className="h-28 sm:h-36"
        style={{
          background: `radial-gradient(120% 140% at 0% 0%, oklch(0.75 0.13 ${profile.hue}) 0%, transparent 60%), radial-gradient(120% 140% at 100% 100%, oklch(0.7 0.14 ${(profile.hue + 60) % 360}) 0%, transparent 55%), oklch(0.6 0.12 ${(profile.hue + 30) % 360})`,
        }}
        aria-hidden
      />
      <div className="flex flex-wrap items-end gap-x-6 gap-y-4 px-6 pb-6">
        <div className="relative -mt-12 sm:-mt-14">
          <ProfileAvatar
            profile={profile}
            className="ring-card size-24 ring-4 sm:size-28"
            fallbackClassName="text-3xl"
          />
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  size="icon-sm"
                  variant="secondary"
                  className="ring-card absolute right-0 bottom-0 rounded-full shadow ring-2"
                  aria-label={t("hero.editPhoto")}
                />
              }
            >
              <Camera />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-52">
              <DropdownMenuItem onClick={() => fileRef.current?.click()}>
                <ImageUp /> {profile.avatar ? t("hero.changePhoto") : t("hero.importPhoto")}
              </DropdownMenuItem>
              {profile.avatar && (
                <DropdownMenuItem
                  variant="destructive"
                  onClick={() => {
                    onUpdate({ avatar: null });
                    toast.success(t("hero.photoDeleted"));
                  }}
                >
                  <Trash2 /> {t("hero.deletePhoto")}
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              void onFile(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </div>

        <div className="min-w-0 flex-1">
          <h1 className="truncate text-2xl font-bold tracking-tight sm:text-3xl">{fullNameOf(profile)}</h1>
          <div className="text-muted-foreground mt-2 flex flex-wrap gap-x-5 gap-y-1.5 text-sm">
            {profile.jobTitle && (
              <span className="flex items-center gap-1.5">
                <Briefcase className="size-4" /> {profile.jobTitle}
              </span>
            )}
            <span className="flex min-w-0 items-center gap-1.5">
              <Mail className="size-4 shrink-0" /> <span className="truncate">{profile.email}</span>
            </span>
            {profile.phone && (
              <span className="flex items-center gap-1.5">
                <Phone className="size-4" /> {profile.phone}
              </span>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
