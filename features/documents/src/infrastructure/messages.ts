import { i18n } from "@casier/core/i18n";

import type { MessageParam, MessageRef } from "../domain/errors";
import type {} from "../i18n/messages";

/*
 * Traduction des messages désignés par une clé (`MessageRef`, `domain/errors.ts`), hors de React : la langue est celle
 * que `LocaleProvider` donne à l'instance i18next. Une variable qui est elle-même un message est traduite d'abord.
 */

type LooseT = (key: string, options?: Record<string, unknown>) => string;

export function messageText(ref: MessageRef): string {
  // Clés construites à l'exécution (codes du serveur) : le typage fin de `t` ne s'applique pas ici.
  const t = i18n.getFixedT(null, "documents") as unknown as LooseT;
  const params = Object.fromEntries(Object.entries(ref.params ?? {}).map(([name, value]) => [name, paramText(value)]));
  return t(ref.key, params);
}

const paramText = (value: MessageParam) => (typeof value === "object" ? messageText(value) : value);

/**
 * Texte d'une erreur de l'API (`{ error, code, params }`, `server/http.ts`) : traduit si le code est connu, sinon le
 * message français du serveur ; `undefined` sans l'un ni l'autre.
 */
export function apiErrorText(body: unknown): string | undefined {
  const { error, code, params } = (body ?? {}) as {
    error?: string;
    code?: string;
    params?: Record<string, MessageParam>;
  };
  const key = `serverErrors.${code}`;
  if (code && i18n.exists(key, { ns: "documents" })) return messageText({ key, params });
  return error;
}
