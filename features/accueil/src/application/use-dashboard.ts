import { useCurrentCompany } from "@casier/account/lib/current-company";
import { useEmails } from "@casier/email/application/use-emails";
import { useMessagerie } from "@casier/messagerie/application/use-messagerie";

/** Compteurs des raccourcis de l'accueil : e-mails et messages non lus (les blocs chargent leurs propres données). */
export function useDashboard() {
  const company = useCurrentCompany();
  const { unreadCount: unreadMessages } = useMessagerie({ companyId: company.id });
  const { unreadCount: unreadEmails } = useEmails();
  return { unreadMessages, unreadEmails };
}
