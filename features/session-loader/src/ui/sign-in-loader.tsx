"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { signIn, useProfile } from "@casier/account/lib/profile-store";
import type { DemoAccount } from "@casier/core/demo-accounts";
import type { EnvironmentId } from "@casier/core/environments";
import type { Role } from "@casier/core/roles";
import { landingPath } from "@casier/core/routes";
import { documentsApi as api, itemsKey } from "@casier/documents/application/use-items";

import { type LoaderStep, SessionLoader } from "./session-loader";
import { useFrozenTranslation } from "./use-frozen-translation";

/**
 * Transition après une connexion réussie, en 3 étapes puis la validation : ouvre la session (compte, environnement
 * et rôle choisis), précharge les documents, prépare l'accueil, puis arrive sur la page d'arrivée du rôle (l'accueil,
 * les fichiers pour l'invité).
 */
export function SignInLoader({
  account,
  environment,
  role,
}: {
  account: DemoAccount;
  environment: EnvironmentId;
  /** Rôle choisi à la connexion (personne qui en a plusieurs) ; absent : celui de l'entreprise favorite. */
  role?: Role;
}) {
  const router = useRouter();
  // Rôle de la session ouverte à la première étape (relu à chaque rendu).
  const { profile } = useProfile();
  const queryClient = useQueryClient();
  const { t } = useFrozenTranslation();
  const [steps] = useState<LoaderStep[]>(() => [
    { label: t("signIn.steps.access"), run: () => signIn(account.id, environment, role), ms: 800 },
    {
      label: t("signIn.steps.space"),
      // Les documents dépendent du compte (cookie posé à l'étape 1) : l'écran Fichiers s'ouvrira sans attente.
      run: () => queryClient.prefetchQuery({ queryKey: itemsKey, queryFn: api.list }),
      ms: 900,
    },
    { label: t("signIn.steps.dashboard"), run: () => router.prefetch("/"), ms: 800 },
  ]);

  return (
    <SessionLoader
      tone="in"
      title={t("signIn.title", { name: account.firstName })}
      subtitle={t("signIn.subtitle")}
      steps={steps}
      doneLabel={t("signIn.done")}
      // replace : le bouton « Précédent » ne ramène pas sur l'écran de connexion.
      onDone={() => router.replace(landingPath(profile.role))}
    />
  );
}
