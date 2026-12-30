"use client";

import { useState } from "react";

import { Button } from "@casier/ui/components/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@casier/ui/components/dialog";
import { Input } from "@casier/ui/components/input";
import { Label } from "@casier/ui/components/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@casier/ui/components/select";
import { Textarea } from "@casier/ui/components/textarea";
import { useTranslation } from "@casier/ui/hooks/use-i18n";

import { contacts } from "../application/use-messagerie";

const CONTACTS = contacts();
const OPTIONS = CONTACTS.map((c) => ({ value: c.id, label: `${c.name} · ${c.role}` }));

/** Nouvelle conversation : interlocuteur du cabinet, objet et premier message. */
export function NewConversationDialog({
  open,
  onOpenChange,
  onCreate,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreate: (contactId: string, subject: string, text: string) => void;
}) {
  const { t } = useTranslation(["messagerie", "common"]);
  const [contactId, setContactId] = useState<string | null>(CONTACTS[0]!.id);
  const [subject, setSubject] = useState("");
  const [text, setText] = useState("");
  const valid = contactId && subject.trim() && text.trim();

  const close = (o: boolean) => {
    onOpenChange(o);
    if (!o) {
      setSubject("");
      setText("");
    }
  };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="sm:max-w-lg">
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!valid) return;
            onCreate(contactId, subject.trim(), text.trim());
            close(false);
          }}
        >
          <div className="grid gap-1">
            <DialogTitle>{t("newConversation.button")}</DialogTitle>
            <DialogDescription>{t("newConversation.description")}</DialogDescription>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="msg-contact">{t("newConversation.recipient")}</Label>
            <Select items={OPTIONS} value={contactId} onValueChange={setContactId}>
              <SelectTrigger id="msg-contact" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="msg-subject">{t("newConversation.subject")}</Label>
            <Input
              id="msg-subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder={t("newConversation.subjectPlaceholder")}
              maxLength={120}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="msg-text">{t("newConversation.message")}</Label>
            <Textarea id="msg-text" value={text} onChange={(e) => setText(e.target.value)} rows={4} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => close(false)}>
              {t("common:actions.cancel")}
            </Button>
            <Button type="submit" disabled={!valid}>
              {t("newConversation.send")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
