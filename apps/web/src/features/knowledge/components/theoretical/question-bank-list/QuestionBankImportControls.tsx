import { useTranslation } from "react-i18next";
import { FileUpload, X } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";
import type { QuestionBankImportControlsProps } from "./types";

export function QuestionBankImportControls({
  bankName,
  importedQuestionsCount,
  fileInputRef,
  onBankNameChange,
  onClear,
  onFileChange,
}: QuestionBankImportControlsProps) {
  const { t } = useTranslation("knowledge");

  return (
    <div>
      <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-txt-4">
        {t("banks.nameLabel")}
      </label>
      <input
        ref={fileInputRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={onFileChange}
      />
      <div className="flex items-stretch gap-2">
        <input
          value={bankName}
          onChange={(event) => onBankNameChange(event.target.value)}
          className="h-9 min-w-0 flex-2 border border-border-hi bg-ink-400 px-3 text-sm text-txt-1 outline-none focus:border-primary-300"
          placeholder={t("banks.namePlaceholder")}
        />
        <Button
          variant="primary"
          size="sm"
          icon={<FileUpload size={14} />}
          className="flex-1 justify-center whitespace-nowrap"
          onClick={() => fileInputRef.current?.click()}
        >
          {t("banks.import")}
        </Button>
        <Button
          variant="secondary"
          size="sm"
          icon={<X size={14} />}
          className="shrink-0 whitespace-nowrap"
          onClick={onClear}
          disabled={importedQuestionsCount === 0 && !bankName}
        >
          {t("examDraw.resetInputs")}
        </Button>
      </div>
    </div>
  );
}

