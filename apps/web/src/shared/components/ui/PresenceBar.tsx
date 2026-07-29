import { useTranslation } from "react-i18next";
import { Avatar } from "@tapizlabs/ui";
import type { PresenceMember } from "../../hooks/useRealtimePresence";

interface Props {
  members: PresenceMember[];
  /**
   * i18n namespace holding the `presence.*` keys. Docs and Decks each own their own namespace, so
   * the bar takes it rather than hard-coding one.
   */
  namespace: string;
}

/** Avatars are overlapped, so a busy document stays a fixed-width cluster instead of a long row. */
const MAX_VISIBLE = 4;

/**
 * Who is in this document/deck right now, as a compact avatar cluster.
 *
 * The editor is marked with a ring rather than a separate list, because "who is here" and "who is
 * typing" are the same question asked twice - one cluster answers both without taking header space.
 * Renders nothing when the user is alone: an avatar of just yourself is noise.
 */
export function PresenceBar({ members, namespace }: Props) {
  const { t } = useTranslation(namespace);

  if (members.length <= 1) return null;

  // Editor first, then the rest: the person changing the content is the one worth seeing.
  const ordered = [...members].sort((a, b) => Number(b.editing) - Number(a.editing));
  const visible = ordered.slice(0, MAX_VISIBLE);
  const overflow = ordered.length - visible.length;

  return (
    <div
      className="flex items-center gap-1.5"
      aria-label={t("presence.label", { count: members.length })}
    >
      {/*
        Sized up from `xs` and given a contrasting outline: at the previous size the initials were
        barely legible against the dark header bar, and a `ring-ink-200` matching the bar behind it
        read as no ring at all, so overlapping avatars merged into one shape. The ring now uses the
        bar's own colour as a *separator* between overlapping avatars while the editor gets the
        primary accent plus a soft halo, which is what makes "who is typing" readable at a glance.
      */}
      <span className="flex items-center -space-x-2">
        {visible.map((member) => (
          <span
            key={member.assistantId}
            title={
              member.editing
                ? t("presence.editingBy", { name: member.name })
                : t("presence.viewingBy", { name: member.name })
            }
            className={`inline-flex rounded-full ring-2 transition-all ${
              member.editing ? "tapiz-presence-editing z-10 ring-primary-300" : "ring-ink-100"
            }`}
          >
            <Avatar name={member.name} size="sm" />
          </span>
        ))}
        {overflow > 0 ? (
          <span
            title={ordered.slice(MAX_VISIBLE).map((member) => member.name).join(", ")}
            className="inline-flex h-8 min-w-8 items-center justify-center rounded-full bg-ink-300 px-1 text-2xs font-semibold text-txt-2 ring-2 ring-ink-100"
          >
            +{overflow}
          </span>
        ) : null}
      </span>
    </div>
  );
}
