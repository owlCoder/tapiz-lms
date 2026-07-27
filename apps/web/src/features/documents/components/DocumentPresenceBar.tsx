import { useTranslation } from "react-i18next";
import { Avatar } from "@tapizlabs/ui";
import type { PresenceMember } from "../hooks/useDocumentPresence";

interface Props {
  members: PresenceMember[];
}

/** Avatars are overlapped, so a busy document stays a fixed-width cluster instead of a long row. */
const MAX_VISIBLE = 4;

/**
 * Who is in this document right now, as a compact avatar cluster.
 *
 * The editor is marked with a ring rather than a separate list, because "who is here" and "who is
 * typing" are the same question asked twice - one cluster answers both without taking header space.
 * Renders nothing when the user is alone: an avatar of just yourself is noise.
 */
export function DocumentPresenceBar({ members }: Props) {
  const { t } = useTranslation("documents");

  if (members.length <= 1) return null;

  // Editor first, then the rest: the person changing the document is the one worth seeing.
  const ordered = [...members].sort((a, b) => Number(b.editing) - Number(a.editing));
  const visible = ordered.slice(0, MAX_VISIBLE);
  const overflow = ordered.length - visible.length;

  return (
    <div
      className="flex items-center gap-1.5"
      aria-label={t("presence.label", { count: members.length })}
    >
      <span className="flex items-center -space-x-1.5">
        {visible.map((member) => (
          <span
            key={member.assistantId}
            title={
              member.editing
                ? t("presence.editingBy", { name: member.name })
                : t("presence.viewingBy", { name: member.name })
            }
            className={`inline-flex rounded-full ring-2 transition-colors ${
              member.editing ? "ring-primary-300" : "ring-ink-200"
            }`}
          >
            <Avatar name={member.name} size="xs" />
          </span>
        ))}
        {overflow > 0 ? (
          <span
            title={ordered.slice(MAX_VISIBLE).map((member) => member.name).join(", ")}
            className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-ink-100 px-1 text-3xs font-semibold text-txt-3 ring-2 ring-ink-200"
          >
            +{overflow}
          </span>
        ) : null}
      </span>
    </div>
  );
}
