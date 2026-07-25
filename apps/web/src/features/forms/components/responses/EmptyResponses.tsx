import { useNamespace } from '../../../../i18n/useNamespace';
import { Button } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";

interface EmptyResponsesProps {
  onCopyLink: () => void;
}

export function EmptyResponses({ onCopyLink }: EmptyResponsesProps) {
  const { t } = useNamespace('forms');
  return (
    <div className="relative overflow-hidden rounded-2xl border border-border/55 bg-ink-100/45 px-6 py-16 text-center text-txt-3">
      <div aria-hidden className="absolute -right-8 -top-8 size-28 rotate-12 rounded-3xl border-2 border-primary-300/7" />
      <div className="mb-4 flex justify-center">
        <span className="grid size-14 place-items-center rounded-2xl border border-primary-300/20 bg-primary-300/9 text-primary-300"><Icon.FormIcon size={24} /></span>
      </div>
      <p className="font-display text-base font-bold text-txt-1">{t("noResponses")}</p>
      <p className="mx-auto mb-5 mt-1 max-w-sm text-xs-plus leading-relaxed">{t("noResponsesHint")}</p>
      <Button variant="secondary" icon={<Icon.Copy size={14} />} onClick={onCopyLink}>
        {t("copyPublicLink")}
      </Button>
    </div>
  );
}
