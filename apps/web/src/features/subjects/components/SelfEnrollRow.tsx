import { useState } from "react";
import { Button, Check, Copy, RefreshCw, Switch } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import type { Subject } from "../../../shared/models/Subject";
import { useRegenerateEnrollCode } from "../hooks/useSubjectQueries";

interface SelfEnrollRowProps {
  subject: Subject;
  onToggle: (enabled: boolean) => void;
}

/** Whether students may join on their own, and the code they join with. */
export function SelfEnrollRow({ subject, onToggle }: SelfEnrollRowProps) {
  const { t } = useNamespace("subjects");
  const regenerate = useRegenerateEnrollCode(subject.id);
  const [copied, setCopied] = useState(false);
  const code = regenerate.data?.enrollCode ?? subject.enrollCode ?? null;

  const copy = async () => {
    if (!code) return;
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-(--tapiz-card-border) px-4 py-3">
      <Switch
        checked={subject.allowSelfEnrollment}
        onChange={onToggle}
        label={t("selfEnrollRow.title")}
        description={t(subject.allowSelfEnrollment ? "selfEnrollRow.on" : "selfEnrollRow.off")}
        className="min-w-0 flex-1 basis-64 justify-start! [&>button]:order-first"
      />
      {subject.allowSelfEnrollment && (
        <div className="flex flex-wrap items-center gap-2">
          {code && (
            <>
              <span className="rounded-md bg-ink-300 px-3 py-1.5 font-mono text-sm font-semibold tracking-wider text-txt-1">{code}</span>
              <Button size="sm" variant="secondary" icon={copied ? <Check size={15} /> : <Copy size={15} />} onClick={() => void copy()}>
                {t(copied ? "enrollCode.copied" : "enrollCode.copy")}
              </Button>
            </>
          )}
          <Button size="sm" variant="secondary" icon={<RefreshCw size={15} />} loading={regenerate.isPending} onClick={() => regenerate.mutate()}>
            {t("enrollCode.generate")}
          </Button>
        </div>
      )}
    </div>
  );
}
