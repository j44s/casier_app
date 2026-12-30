"use client";

import { Building2 } from "lucide-react";
import { useMemo, useState } from "react";

import { COMPANIES } from "@casier/core/companies";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@casier/ui/components/select";
import { useTranslation } from "@casier/ui/hooks/use-i18n";

import { useMessagerie } from "../application/use-messagerie";
import { unreadOf } from "../domain/conversation";
import { type Filter, Inbox } from "./inbox";

const ALL = "toutes";

/**
 * Messagerie vue du cabinet (collaborateurs) : les conversations de toutes les entreprises,
 * filtrables par entreprise. Les réponses partent au nom de l'interlocuteur de la conversation,
 * et ouvrir une conversation marque les messages de l'entreprise comme lus (« Lu » de son côté).
 */
export function CabinetInbox() {
  const { t } = useTranslation("messagerie");
  const [companyId, setCompanyId] = useState<string>(ALL);
  const [filter, setFilter] = useState<Filter>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { conversations: all } = useMessagerie({ perspective: "cabinet" });
  const { conversations, unreadCount, typing } = useMessagerie({
    perspective: "cabinet",
    companyId: companyId === ALL ? null : companyId,
  });

  // Non lus par entreprise, affichés dans le filtre.
  const unreadByCompany = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of all) counts.set(c.companyId, (counts.get(c.companyId) ?? 0) + unreadOf(c, "cabinet"));
    return counts;
  }, [all]);
  const totalUnread = [...unreadByCompany.values()].reduce((a, b) => a + b, 0);

  const options = [
    { value: ALL, label: t("cabinetInbox.allCompanies"), unread: totalUnread },
    ...COMPANIES.map((c) => ({ value: c.id, label: c.name, unread: unreadByCompany.get(c.id) ?? 0 })),
  ];

  return (
    <Inbox
      perspective="cabinet"
      className="h-[calc(100svh-13rem)] min-h-[520px] flex-none"
      conversations={conversations}
      unreadCount={unreadCount}
      typing={typing}
      selectedId={selectedId}
      onSelect={setSelectedId}
      filter={filter}
      onFilterChange={setFilter}
      emptyHint={t("cabinetInbox.emptyHint")}
      filters={
        <Select
          items={options}
          value={companyId}
          onValueChange={(v) => {
            setCompanyId(v ?? ALL);
            setSelectedId(null);
          }}
        >
          <SelectTrigger className="w-full" aria-label={t("cabinetInbox.company")}>
            <Building2 className="text-muted-foreground" />
            <SelectValue />
          </SelectTrigger>
          {/* Liste sous le champ, sans recouvrir la valeur choisie. */}
          <SelectContent alignItemWithTrigger={false}>
            {options.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                <span className="flex-1">{o.label}</span>
                {o.unread > 0 && (
                  <span className="bg-primary text-primary-foreground grid h-4 min-w-4 place-items-center rounded-full px-1 text-[10px] font-semibold tabular-nums">
                    {o.unread}
                  </span>
                )}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      }
    />
  );
}
