import { useTranslation } from "react-i18next";
import { FileUpload, Input } from "@tapizlabs/ui";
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
      <label className="mb-1.5 block text-xs font-semibold text-txt-4">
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
        <Input
          value={bankName}
          onChange={(event) => onBankNameChange(event.target.value)}
          className="h-9 min-w-0 flex-2"
          placeholder={t("banks.namePlaceholder")}
        />
        <Button
          variant="secondary"
          size="sm"
          icon={<FileUpload size={14} />}
          className="flex-1 justify-center whitespace-nowrap"
          onClick={() => fileInputRef.current?.click()}
        >
          {t("banks.import")}
        </Button>
      </div>
      {importedQuestionsCount > 0 && (
        <button
          type="button"
          onClick={onClear}
          className="mt-2 text-xs font-medium text-txt-4 underline decoration-dotted underline-offset-2 hover:text-txt-2"
        >
          {t("examDraw.resetInputs")}
        </button>
      )}
    </div>
  );
}

