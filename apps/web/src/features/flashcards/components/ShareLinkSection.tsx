import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ConfirmDialog, Copy, InfoBanner, Link2, X } from "@tapizlabs/ui";
import { useToast } from "../../../shared/hooks/useToast";
import {
  useCreateFlashcardShareLink,
  useFlashcardShareLink,
  useRevokeFlashcardShareLink,
} from "../hooks/useFlashcards";

interface ShareLinkSectionProps {
  setId: number;
}

export function ShareLinkSection({ setId }: ShareLinkSectionProps) {
  const { t } = useTranslation("flashcards");
  const { showToast } = useToast();
  const { data: link, isLoading } = useFlashcardShareLink(setId);
  const { mutate: createLink, isPending: isCreating } = useCreateFlashcardShareLink(setId);
  const { mutate: revokeLink, isPending: isRevoking } = useRevokeFlashcardShareLink(setId);
  const [copied, setCopied] = useState(false);
  const [confirmRevoke, setConfirmRevoke] = useState(false);

  const publicUrl = link ? `${window.location.origin}/public/flashcard-sets/${link.token}` : null;

  const copyLink = async () => {
    if (!publicUrl) return;
    await navigator.clipboard.writeText(publicUrl);
    setCopied(true);
    showToast(t("share.copied"), true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-3 rounded-xl border border-border/60 bg-ink-200/60 p-3">
      <span className="flex items-center gap-2 text-sm font-medium text-txt-2">
        <Link2 size={14} className="text-primary-300" />
        {t("detail.share")}
      </span>

      <InfoBanner text={t("share.info")} />

      {!isLoading && !link && (
        <Button variant="primary" size="sm" icon={<Link2 size={13} />} loading={isCreating} onClick={() => createLink(null)}>
          {t("share.generate")}
        </Button>
      )}

      {link && publicUrl && (
        <div className="flex items-center gap-2 rounded-lg border border-border-hi bg-ink-300 px-3 py-2">
          <span className="min-w-0 flex-1 truncate text-xs text-txt-2">{publicUrl}</span>
          <Button size="xs" variant="secondary" icon={<Copy size={12} />} onClick={copyLink}>
            {copied ? t("share.copiedShort") : t("share.copy")}
          </Button>
          <Button
            size="xs"
            variant="danger"
            icon={<X size={12} />}
            loading={isRevoking}
            onClick={() => setConfirmRevoke(true)}
            title={t("share.revoke")}
          />
        </div>
      )}

      {/* Revoking is irreversible and breaks every already-shared URL (a new link gets a different
          token), and the button sits right next to Copy — so it confirms first. */}
      {confirmRevoke && (
        <ConfirmDialog
          title={t("share.revokeTitle")}
          description={t("share.revokeDescription")}
          confirmLabel={t("share.revoke")}
          danger
          icon={<X size={16} />}
          loading={isRevoking}
          onConfirm={() => revokeLink(undefined, { onSettled: () => setConfirmRevoke(false) })}
          onCancel={() => setConfirmRevoke(false)}
        />
      )}
    </div>
  );
}
