"use client";

import { Tag } from "lucide-react";

import { Button } from "@casier/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@casier/ui/components/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@casier/ui/components/tooltip";
import { useTranslation } from "@casier/ui/hooks/use-i18n";

import { useEmailSettings } from "../application/use-email-settings";
import { useEmails } from "../application/use-emails";
import type { Email } from "../domain/email";
import { LabelDot } from "./label-chip";

/** Menu « Libellés » : coché si tous les messages concernés ont le libellé. */
export function LabelMenu({
  emails,
  onManage,
}: {
  emails: Email[];
  /** Ouvre les réglages des libellés. */
  onManage?: () => void;
}) {
  const { t } = useTranslation(["email", "common"]);
  const { settings } = useEmailSettings();
  const { setLabel } = useEmails();
  const ids = emails.map((e) => e.id);
  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger
          render={
            <DropdownMenuTrigger
              render={
                <Button variant="ghost" size="icon-sm" aria-label={t("labelMenu.title")} disabled={!emails.length} />
              }
            />
          }
        >
          <Tag />
        </TooltipTrigger>
        <TooltipContent>{t("labelMenu.title")}</TooltipContent>
      </Tooltip>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel>{t("labelMenu.title")}</DropdownMenuLabel>
          {settings.labels.map((l) => {
            const on = emails.length > 0 && emails.every((e) => e.labels.includes(l.id));
            return (
              <DropdownMenuCheckboxItem key={l.id} checked={on} onCheckedChange={(v) => setLabel(ids, l.id, v)}>
                <LabelDot hue={l.hue} />
                {l.name}
              </DropdownMenuCheckboxItem>
            );
          })}
        </DropdownMenuGroup>
        {onManage && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={onManage}>{t("labelMenu.manage")}</DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
