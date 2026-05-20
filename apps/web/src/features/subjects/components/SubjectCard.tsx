import { memo } from "react";
import { useTranslation } from "react-i18next";
import type { Subject } from "../../../shared/models/Subject";
import { CheckCircle, Edit, EyeOff } from "../../../shared/components/icons";
import { Tooltip } from "../../../shared/components/ui/Tooltip";

interface DragHandleProps {
  onMouseDown?: React.MouseEventHandler;
  onTouchStart?: React.TouchEventHandler;
  [key: string]: unknown;
}

interface Props {
  subject: Subject;
  isSelected: boolean;
  dragHandleProps?: DragHandleProps;
  isDragging?: boolean;
  onSelect: () => void;
  onEdit?: () => void;
  onDeactivate?: () => void;
  onActivate?: () => void;
  onToggleSelfEnrollment?: (enabled: boolean) => void;
  onMouseEnter?: () => void;
}

export const SubjectCard = memo(function SubjectCard({
  subject, isSelected, dragHandleProps, isDragging,
  onSelect, onEdit, onDeactivate, onActivate, onToggleSelfEnrollment, onMouseEnter,
}: Props) {
  const { t } = useTranslation("subjects");
  return (
    <div
      onClick={onSelect}
      onMouseEnter={(e) => {
        onMouseEnter?.();
        if (!isSelected && !isDragging) (e.currentTarget as HTMLElement).style.borderColor = "var(--color-primary-300)";
      }}
      onMouseLeave={(e) => {
        if (!isSelected && !isDragging) (e.currentTarget as HTMLElement).style.borderColor = "var(--color-border)";
      }}
      style={{
        background: !subject.isActive ? "var(--color-ink-100)" : "var(--color-ink-200)",
        border: isSelected || isDragging
          ? "2px solid var(--color-primary-300)"
          : "1px solid var(--color-border)",
        padding: "10px 12px",
        cursor: "pointer",
        opacity: !subject.isActive ? 0.65 : 1,
        transition: "border-color 0.12s ease",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>

        {/* Drag handle */}
        {dragHandleProps && (
          <div
            {...dragHandleProps}
            onClick={(e) => e.stopPropagation()}
            title={t("list.dragTooltip")}
            style={{
              flexShrink: 0,
              cursor: "grab",
              color: "var(--color-txt-4)",
              padding: "2px",
              marginLeft: -2,
              userSelect: "none",
            }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
              <rect x="8" y="4" width="2.5" height="2.5"/><rect x="13.5" y="4" width="2.5" height="2.5"/>
              <rect x="8" y="10.75" width="2.5" height="2.5"/><rect x="13.5" y="10.75" width="2.5" height="2.5"/>
              <rect x="8" y="17.5" width="2.5" height="2.5"/><rect x="13.5" y="17.5" width="2.5" height="2.5"/>
            </svg>
          </div>
        )}

        {/* Info */}
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{
              fontFamily: "var(--font-mono)",
              fontSize: 10,
              fontWeight: 700,
              letterSpacing: "0.06em",
              padding: "1px 6px",
              border: "1px solid rgba(94,231,255,0.3)",
              background: "rgba(94,231,255,0.06)",
              color: "var(--color-primary-300)",
              flexShrink: 0,
            }}>
              {subject.code}
            </span>
            <span style={{
              fontSize: 13,
              fontWeight: 500,
              color: "var(--color-txt-1)",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}>
              {subject.name}
            </span>
          </div>
          {(subject.academicYear || !subject.isActive) && (
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 2 }}>
              {subject.academicYear && (
                <span style={{ fontFamily: "var(--font-mono)", fontSize: 9, color: "var(--color-txt-4)" }}>
                  {subject.academicYear}
                </span>
              )}
              {!subject.isActive && (
                <span style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: 9,
                  letterSpacing: "0.12em",
                  textTransform: "uppercase",
                  padding: "1px 5px",
                  border: "1px solid var(--color-border-hi)",
                  color: "var(--color-txt-3)",
                }}>
                  {t("card.inactive")}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Actions */}
        <div style={{ display: "flex", alignItems: "center", gap: 4, flexShrink: 0 }} onClick={(e) => e.stopPropagation()}>

          {/* Threshold badge */}
          <Tooltip text={t("card.absenceTooltip")}>
            <span
              className="hidden xs:inline"
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: 9,
                color: "var(--color-txt-3)",
                border: "1px solid var(--color-border)",
                padding: "1px 6px",
                whiteSpace: "nowrap",
              }}
            >
              ={subject.absenceThreshold} izost.
            </span>
          </Tooltip>

          {/* Self-enrollment toggle */}
          {onToggleSelfEnrollment && (
            <Tooltip
              text={subject.allowSelfEnrollment
                ? t("card.selfEnrollOn")
                : t("card.selfEnrollOff")}
            >
              <button
                onClick={() => onToggleSelfEnrollment(!subject.allowSelfEnrollment)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 5,
                  padding: "4px 8px",
                  fontSize: 11,
                  fontWeight: 600,
                  cursor: "pointer",
                  border: subject.allowSelfEnrollment
                    ? "1px solid rgba(77,214,163,0.35)"
                    : "1px solid var(--color-border-hi)",
                  background: subject.allowSelfEnrollment
                    ? "rgba(77,214,163,0.08)"
                    : "transparent",
                  color: subject.allowSelfEnrollment
                    ? "var(--color-good)"
                    : "var(--color-txt-3)",
                  transition: "all 0.12s ease",
                }}
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
                  <circle cx="9" cy="7" r="4"/>
                  <line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/>
                </svg>
                <span className="hidden md:inline">{t("card.enroll")}</span>
                <span style={{
                  display: "none",
                  width: 5,
                  height: 5,
                  background: subject.allowSelfEnrollment ? "var(--color-good)" : "var(--color-border-hi)",
                  flexShrink: 0,
                }} className="hidden md:block" />
              </button>
            </Tooltip>
          )}

          {onEdit && (
            <Tooltip text={t("card.editTooltip")} align="right">
              <button
                onClick={onEdit}
                style={{
                  padding: "5px",
                  color: "var(--color-txt-4)",
                  background: "transparent",
                  border: "none",
                  cursor: "pointer",
                  display: "flex",
                  transition: "color 0.12s ease",
                }}
                onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = "var(--color-primary-300)"}
                onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = "var(--color-txt-4)"}
              >
                <Edit size={15} />
              </button>
            </Tooltip>
          )}
          {onDeactivate && (
            <Tooltip text={t("card.archiveTooltip")} align="right">
              <button
                onClick={onDeactivate}
                style={{
                  padding: "5px",
                  color: "var(--color-txt-4)",
                  background: "transparent",
                  border: "none",
                  cursor: "pointer",
                  display: "flex",
                  transition: "color 0.12s ease",
                }}
                onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = "var(--color-warn)"}
                onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = "var(--color-txt-4)"}
              >
                <EyeOff size={15} />
              </button>
            </Tooltip>
          )}
          {onActivate && (
            <Tooltip text={t("card.activateTooltip")} align="right">
              <button
                onClick={onActivate}
                style={{
                  padding: "5px",
                  color: "var(--color-txt-4)",
                  background: "transparent",
                  border: "none",
                  cursor: "pointer",
                  display: "flex",
                  transition: "color 0.12s ease",
                }}
                onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = "var(--color-good)"}
                onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = "var(--color-txt-4)"}
              >
                <CheckCircle size={14} />
              </button>
            </Tooltip>
          )}
        </div>
      </div>
    </div>
  );
});
