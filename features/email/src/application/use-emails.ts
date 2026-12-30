import { useMemo } from "react";

import { useCurrentAccount } from "@casier/account/lib/profile-store";
import { useStore } from "@casier/ui/hooks/use-store";

import type { Email, FolderId, Person } from "../domain/email";
import * as box from "../domain/mailbox";
import { fetchIncoming, mailboxOf, sendMail, settingsStore } from "../infrastructure/email-repository";

/** Boîte e-mail du compte connecté, et les actions dessus (cas d'usage de l'écran). */
export function useEmails() {
  const account = useCurrentAccount();
  const me = useMemo<Person>(
    () => ({ name: `${account.firstName} ${account.lastName}`.trim(), email: account.email }),
    [account],
  );
  const store = mailboxOf(account.id, me);
  const { emails } = useStore(store);

  const actions = useMemo(() => {
    const patch = (ids: readonly string[], fn: (e: Email) => Email) => store.set((b) => box.updateEmails(b, ids, fn));
    return {
      markRead: (ids: readonly string[], read = true) => patch(ids, (e) => ({ ...e, read })),
      setStarred: (ids: readonly string[], starred: boolean) => patch(ids, (e) => ({ ...e, starred })),
      move: (ids: readonly string[], folder: FolderId) => patch(ids, box.moveTo(folder)),
      setLabel: (ids: readonly string[], labelId: string, on: boolean) =>
        patch(ids, (e) => box.toggleLabel(e, labelId, on)),
      /** Retire un libellé supprimé de tous les messages. */
      dropLabel: (labelId: string) =>
        store.set((b) => ({ ...b, emails: b.emails.map((e) => box.toggleLabel(e, labelId, false)) })),
      deleteForever: (ids: readonly string[]) => store.set((b) => box.removeEmails(b, ids)),
      /** Envoi (simulé), puis rangé dans « Envoyés ». */
      send: async (draft: box.Draft) => {
        await sendMail();
        const email = box.fromDraft(me, draft, new Date(), crypto.randomUUID());
        store.set((b) => box.addEmails(b, email));
        return email;
      },
      /** Relève : un nouveau message arrive, trié par les règles (et la réponse automatique part). */
      receive: async (): Promise<Email | null> => {
        const incoming = await fetchIncoming(store.get().received);
        const { email, replies } = box.receive(incoming, me, settingsStore.get(), new Date(), () =>
          crypto.randomUUID(),
        );
        store.set((b) => box.addEmails({ ...b, received: b.received + 1 }, email, ...replies));
        return email;
      },
      /** Applique les règles actuelles aux messages déjà reçus ; renvoie le nombre de messages modifiés. */
      applyRulesToAll: () => {
        const { box: next, changed } = box.applyRulesToAll(store.get(), settingsStore.get());
        store.set(next);
        return changed;
      },
    };
  }, [store, me]);

  const unreadCount = useMemo(() => box.unreadInInbox(emails), [emails]);

  return { emails, me, unreadCount, ...actions };
}

/** Carnet d'adresses proposé à la saisie des destinataires. */
export { contacts } from "../infrastructure/email-repository";
