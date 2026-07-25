// Assistant-facing widget: shows/regenerates the subject's student self-enrollment code.
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Copy, Check, Key, RefreshCw } from "@tapizlabs/ui";
import type { Subject } from "../../../shared/models/Subject";
import { useRegenerateEnrollCode } from "../hooks/useSubjectQueries";

export function EnrollCodeCard({ subject }: { subject: Subject }) {
  const { t } = useTranslation("subjects");
  const regenerate = useRegenerateEnrollCode(subject.id);
  const [copied, setCopied] = useState(false);

  if (!subject.allowSelfEnrollment) return null;

  const code = regenerate.data?.enrollCode ?? subject.enrollCode ?? null;

  const handleCopy = async () => {
    if (!code) return;
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border bg-ink-200 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-tint-lavender text-primary-300">
          <Key size={16} />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-txt-1">{t("enrollCode.title")}</p>
          <p className="text-xs text-txt-4">{t("enrollCode.description")}</p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        {code ? (
          <div className="flex h-8 items-center gap-1.5 rounded-md border border-border-hi bg-ink-300 pl-2.5 pr-1">
            <span className="font-mono text-xs-plus font-semibold tracking-wider text-txt-1">{code}</span>
            <button
              type="button"
              onClick={handleCopy}
              title={copied ? t("enrollCode.copied") : t("enrollCode.copy")}
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-ink-400 text-txt-3 transition-colors hover:text-txt-1"
            >
              {copied ? <Check size={13} className="text-primary-300" /> : <Copy size={13} />}
            </button>
          </div>
        ) : (
          <span className="text-xs text-txt-4">{t("enrollCode.none")}</span>
        )}
        <Button
          variant="primary"
          size="xs"
          className="h-8"
          loading={regenerate.isPending}
          icon={<RefreshCw size={13} />}
          onClick={() => regenerate.mutate()}
        >
          {t("enrollCode.generate")}
        </Button>
      </div>
    </div>
  );
}
