"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { signOut } from "@casier/account/lib/profile-store";

import { type LoaderStep, SessionLoader } from "./session-loader";
import { useFrozenTranslation } from "./use-frozen-translation";

/**
 * Transition de déconnexion, en une étape de nettoyage puis la validation : vide les données en cache, ferme la
 * session et prépare l'écran de connexion, puis y revient.
 * `firstName` est lu à l'ouverture : une fois la session fermée, le profil n'est plus celui de l'utilisateur.
 */
export function SignOutLoader({ firstName }: { firstName: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { t } = useFrozenTranslation();
  const [steps] = useState<LoaderStep[]>(() => [
    {
      label: t("signOut.steps.clean"),
      run: async () => {
        await queryClient.cancelQueries();
        queryClient.clear();
        signOut();
        router.prefetch("/login");
      },
      ms: 1200,
    },
  ]);

  return (
    <SessionLoader
      tone="out"
      title={t("signOut.title", { name: firstName })}
      subtitle={t("signOut.subtitle")}
      steps={steps}
      doneLabel={t("signOut.done")}
      onDone={() => router.replace("/login")}
    />
  );
}
