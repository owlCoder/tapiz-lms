import { useState } from "react";
import { useTranslation } from "react-i18next";
import { BaseModal, Button, Input } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";

interface SpacingDialogProps {
  lineHeight: number;
  letterSpacing: number;
  onApply: (values: { lineHeight: number; letterSpacing: number }) => void;
  onClose: () => void;
}

const LINE_HEIGHT_MIN = 0.5;
const LINE_HEIGHT_MAX = 3;
const LETTER_SPACING_MIN = -20;
const LETTER_SPACING_MAX = 60;

function clamp(value: number, min: number, max: number, fallback: number): number {
  return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
}

/**
 * Exact spacing entry, reached from the "More..." row of either spacing menu.
 * Mirrors PowerPoint's Paragraph dialog: both spacing values in one place, typed
 * rather than dragged, applied only on confirm.
 */
export function SpacingDialog({
  lineHeight, letterSpacing, onApply, onClose,
}: SpacingDialogProps) {
  const { t } = useTranslation("slides");
  // Held as strings so the fields can be cleared mid-edit without snapping to 0.
  const [lineValue, setLineValue] = useState(String(lineHeight));
  const [letterValue, setLetterValue] = useState(String(letterSpacing));

  const nextLineHeight = clamp(Number(lineValue), LINE_HEIGHT_MIN, LINE_HEIGHT_MAX, lineHeight);
  const nextLetterSpacing = clamp(
    Number(letterValue), LETTER_SPACING_MIN, LETTER_SPACING_MAX, letterSpacing,
  );

  return (
    <BaseModal
      isOpen
      onClose={onClose}
      title={t("inspector.spacingDialogTitle")}
      subtitle={t("inspector.spacingDialogSubtitle")}
      icon={<Icon.AlignJustify size={18} />}
      size="md"
      footer={(
        <>
          <Button icon={<Icon.X size={16} />} variant="secondary" onClick={onClose}>
            {t("inspector.spacingCancel")}
          </Button>
          <Button
            icon={<Icon.Check size={16} />}
            variant="primary"
            onClick={() => {
              onApply({ lineHeight: nextLineHeight, letterSpacing: nextLetterSpacing });
              onClose();
            }}
          >
            {t("inspector.spacingApply")}
          </Button>
        </>
      )}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1.5">
          <span className="text-xs-plus font-medium text-txt-2">
            {t("inspector.lineHeight")}
          </span>
          <Input
            type="number"
            min={LINE_HEIGHT_MIN}
            max={LINE_HEIGHT_MAX}
            step={0.05}
            value={lineValue}
            onChange={(event) => setLineValue(event.target.value)}
            className="tabular-nums"
          />
          <span className="text-2xs text-txt-4">
            {t("inspector.lineHeightHint")}
          </span>
        </label>

        <label className="grid gap-1.5">
          <span className="text-xs-plus font-medium text-txt-2">
            {t("inspector.letterSpacing")}
          </span>
          <Input
            type="number"
            min={LETTER_SPACING_MIN}
            max={LETTER_SPACING_MAX}
            step={0.5}
            value={letterValue}
            onChange={(event) => setLetterValue(event.target.value)}
            className="tabular-nums"
          />
          <span className="text-2xs text-txt-4">
            {t("inspector.letterSpacingHint")}
          </span>
        </label>
      </div>

    </BaseModal>
  );
}
