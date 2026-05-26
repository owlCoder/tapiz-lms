import { useTranslation } from "react-i18next";
import { FileUpload, X } from "../../../../../shared/components/icons";
import { Button } from "../../../../../shared/components/ui/forms/Button";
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
    <div className="grid gap-3 lg:grid-cols-12">
      <div className="space-y-1 lg:col-span-5">
        <label className="text-xs font-semibold uppercase tracking-wide text-txt-4">
          {t("banks.nameLabel")}
        </label>
        <input
          value={bankName}
          onChange={(event) => onBankNameChange(event.target.value)}
          className="w-full border border-border-hi bg-ink-200 px-3 py-2 text-sm text-txt-1 outline-none"
          placeholder={t("banks.namePlaceholder")}
        />
      </div>

      <div className="flex flex-wrap items-end gap-2 lg:col-span-7 lg:justify-start">
        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={onFileChange}
        />
        <Button
          variant="secondary"
          size="sm"
          icon={<FileUpload size={13} />}
          className="w-full sm:w-1/2 lg:w-auto"
          onClick={() => fileInputRef.current?.click()}
        >
          {t("banks.import")}
        </Button>
        <Button
          variant="secondary"
          size="sm"
          icon={<X size={13} />}
          className="w-full sm:w-1/2 lg:w-auto"
          onClick={onClear}
          disabled={importedQuestionsCount === 0 && !bankName}
        >
          {t("examDraw.resetInputs")}
        </Button>
      </div>
    </div>
  );
}
