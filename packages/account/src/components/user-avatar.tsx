"use client";

import { Avatar, AvatarFallback, AvatarImage } from "@casier/ui/components/avatar";
import { initialsOf, type Profile, useProfile } from "../lib/profile-store";
import { cn } from "@casier/ui/lib/utils";

/** Avatar d'un profil : photo si elle existe, sinon initiales sur la teinte choisie. */
export function ProfileAvatar({
  profile,
  className,
  fallbackClassName,
}: {
  profile: Pick<Profile, "firstName" | "lastName" | "avatar" | "hue">;
  className?: string;
  fallbackClassName?: string;
}) {
  return (
    <Avatar className={className}>
      {profile.avatar && <AvatarImage src={profile.avatar} alt="" />}
      <AvatarFallback
        className={cn("font-semibold text-white", fallbackClassName)}
        style={{ background: `oklch(0.55 0.17 ${profile.hue})` }}
      >
        {initialsOf(profile)}
      </AvatarFallback>
    </Avatar>
  );
}

/** Avatar de l'utilisateur connecté. */
export function UserAvatar(props: { className?: string; fallbackClassName?: string }) {
  const { profile } = useProfile();
  return <ProfileAvatar profile={profile} {...props} />;
}
