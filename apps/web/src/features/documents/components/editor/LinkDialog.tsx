import { useState } from "react";
import { useTranslation } from "react-i18next";
import { BaseModal, Button, ExternalLink, FormError, Input, Check, X, Trash } from "@tapizlabs/ui";

/**
 * Schemes the editor may produce, mirroring the server sanitizer's `ALLOWED_LINK_SCHEMES`.
 * Anything else is rejected here so the user is told immediately, rather than saving happily and
 * losing the link when the server strips it.
 */
const ALLOWED_SCHEMES = ["http:", "https:", "mailto:"];

/** Bare `tapiz.rs/x` reads as a URL to a person, so assume https rather than rejecting it. */
function normalizeHref(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const candidate = /^[a-z][a-z0-9+.-]*:/i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const url = new URL(candidate);
    if (!ALLOWED_SCHEMES.includes(url.protocol)) return null;
    // A scheme with no host is not a destination ("https://", "mailto:").
    if (url.protocol === "mailto:") return url.href.length > "mailto:".length ? url.href : null;
    return url.hostname ? url.href : null;
  } catch {
    return null;
  }
}

interface LinkDialogProps {
  isOpen: boolean;
  /** Existing href when editing a link, empty when creating one. */
  initialHref: string;
  /** Text the link will wrap; read-only, shown so the user knows what they are linking. */
  selectedText: string;
  onClose: () => void;
  onSubmit: (href: string) => void;
  onRemove: () => void;
}

export function LinkDialog(props: LinkDialogProps) {
  // Not rendered at all while closed, and remounted on each open via the key below, so the form
  // state starts from the current props instead of needing an effect to resync it.
  if (!props.isOpen) return null;
  return <LinkDialogForm key={props.initialHref} {...props} />;
}

function LinkDialogForm({
  isOpen, initialHref, selectedText, onClose, onSubmit, onRemove,
}: LinkDialogProps) {
  const { t } = useTranslation("documents");
  const [href, setHref] = useState(initialHref);
  const [error, setError] = useState<string | null>(null);

  const submit = () => {
    const normalized = normalizeHref(href);
    if (!normalized) {
      setError(t("link.invalid"));
      return;
    }
    onSubmit(normalized);
  };

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title={initialHref ? t("link.editTitle") : t("link.addTitle")}
      subtitle={selectedText ? t("link.subtitle", { text: selectedText }) : t("link.subtitleEmpty")}
      icon={<ExternalLink size={18} />}
      size="md"
      xShown
    >
      <div className="flex flex-col gap-3">
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-txt-3">{t("link.urlLabel")}</span>
          <Input
            value={href}
            autoFocus
            placeholder={t("link.urlPlaceholder")}
            onChange={(event) => {
              setHref(event.target.value);
              if (error) setError(null);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                submit();
              }
            }}
          />
        </label>

        {error ? <FormError message={error} /> : null}

        <div className="flex items-center justify-end gap-2 pt-1">
          {initialHref ? (
            <Button icon={<Trash size={16} />} variant="ghost" onClick={onRemove} className="mr-auto">
              {t("link.remove")}
            </Button>
          ) : null}
          <Button icon={<X size={16} />} variant="secondary" onClick={onClose}>{t("link.cancel")}</Button>
          <Button icon={<Check size={16} />} onClick={submit}>{initialHref ? t("link.save") : t("link.add")}</Button>
        </div>
      </div>
    </BaseModal>
  );
}
