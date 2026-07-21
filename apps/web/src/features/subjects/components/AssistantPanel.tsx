import { useState, useRef, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useSubjectAssistants, useAddAssistant, useRemoveAssistant, useAllAssistants } from "../hooks/useSubjectQueries";
import { Button } from "@tapizlabs/ui";
import { Skeleton } from "@tapizlabs/ui";
import { UserMinus, Users, X } from "@tapizlabs/ui";

interface AssistantPanelProps {
  subjectId: number;
  subjectName: string;
  isOwner: boolean;
  onShowToast: (msg: string, ok: boolean) => void;
}

export function AssistantPanel({
  subjectId,
  subjectName,
  isOwner,
  onShowToast,
}: AssistantPanelProps) {
  const { t } = useTranslation("subjects");
  const [inputValue, setInputValue] = useState("");
  const [selectedEmail, setSelectedEmail] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const { data: assistants = [], isLoading } = useSubjectAssistants(subjectId);
  const { data: allAssistants = [] } = useAllAssistants();

  const addMutation = useAddAssistant(subjectId);
  const removeMutation = useRemoveAssistant(subjectId);

  const enrolledIds = new Set(assistants.map((a) => a.id));

  const filtered = inputValue.trim().length > 0
    ? allAssistants.filter(
        (a) =>
          !enrolledIds.has(a.id) &&
          (a.email.toLowerCase().includes(inputValue.toLowerCase()) ||
            `${a.firstName} ${a.lastName}`.toLowerCase().includes(inputValue.toLowerCase()))
      )
    : [];

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelect = (email: string) => {
    setIsOpen(false);
    addMutation.mutate(email, {
      onSuccess: () => {
        setInputValue("");
        setSelectedEmail("");
        onShowToast(t("assistants.toastAdded"), true);
      },
      onError: (err: Error) => {
        onShowToast(
          err.message === "NOT_FOUND"
            ? t("assistants.toastNotFound")
            : t("assistants.toastAddError"),
          false
        );
      },
    });
  };

  const handleInputChange = (value: string) => {
    setInputValue(value);
    setSelectedEmail("");
    setIsOpen(true);
  };

  const handleAdd = async () => {
    const email = selectedEmail || inputValue.trim().toLowerCase();
    if (!email) return;
    addMutation.mutate(email, {
      onSuccess: () => {
        setInputValue("");
        setSelectedEmail("");
        onShowToast(t("assistants.toastAdded"), true);
      },
      onError: (err: Error) => {
        onShowToast(
          err.message === "NOT_FOUND"
            ? t("assistants.toastNotFound")
            : t("assistants.toastAddError"),
          false
        );
      },
    });
  };

  const handleRemove = (assistantId: number) => {
    removeMutation.mutate(assistantId, {
      onSuccess: () => onShowToast(t("assistants.toastRemoved"), true),
      onError: () => onShowToast(t("assistants.toastRemoveError"), false),
    });
  };


  return (
    <div className="rounded-lg card space-y-4 border border-border bg-ink-100" style={{ animation: "var(--animate-fade-in-up)" }}>
      <div className="flex items-center gap-2.5">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-tint-lavender text-primary-300">
          <Users size={16} />
        </span>
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-txt-1">{t("assistants.title")}</h3>
          <p className="truncate text-xs text-primary-300">{subjectName}</p>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="flex items-center justify-between rounded-xl border border-border bg-ink-200 px-3 py-2"
            >
              <div className="flex items-center gap-3">
                <Skeleton className="w-8 h-8 rounded-lg shrink-0" />
                <div className="space-y-1.5">
                  <Skeleton className="h-3.5 w-36" />
                  <Skeleton className="h-3 w-24" />
                </div>
              </div>
              <Skeleton className="h-7 w-16 rounded-lg" />
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-2">
          {assistants.map((a) => (
            <div
              key={a.id}
              className="flex items-center justify-between rounded-xl border border-border bg-ink-200 px-3 py-2"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-[color-mix(in_srgb,var(--color-primary-300)_14%,var(--color-ink-100))]">
                  <span className="text-xs font-bold text-primary-300">
                    {a.firstName[0]}
                    {a.lastName[0]}
                  </span>
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-txt-1">
                    {a.firstName} {a.lastName}
                  </p>
                  <p className="truncate text-xs text-txt-2">{a.email}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0 ml-2">
                {a.isOwner ? (
                  <span className="rounded-full bg-[color-mix(in_srgb,var(--color-primary-300)_16%,var(--color-ink-100))] px-2 py-0.5 text-xs font-semibold text-primary-300">
                    {t("assistants.owner")}
                  </span>
                ) : isOwner ? (
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => handleRemove(a.id)}
                    loading={removeMutation.isPending && removeMutation.variables === a.id}
                    icon={<UserMinus size={14} />}
                  >
                    {t("assistants.remove")}
                  </Button>
                ) : (
                  <span className="rounded-full bg-ink-100 px-2 py-0.5 text-xs text-txt-3">
                    {t("assistants.coAssistant")}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {isOwner && (
        <div className="border-t border-border pt-2">
          <label className="mb-1 block text-xs font-semibold text-txt-2">
            {t("assistants.addLabel")}
          </label>
          <p className="mb-2 text-xs text-txt-3">
            {t("assistants.addHint")}
          </p>
          <div ref={containerRef} className="relative">
            <input
              type="text"
              value={inputValue}
              onChange={(e) => handleInputChange(e.target.value)}
              onFocus={() => inputValue.trim().length > 0 && setIsOpen(true)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleAdd();
                if (e.key === "Escape") setIsOpen(false);
              }}
              placeholder={t("assistants.searchPlaceholder")}
              className="w-full input-field pr-8"
              autoComplete="off"
            />
            {inputValue && (
              <button
                type="button"
                onMouseDown={(e) => { e.preventDefault(); setInputValue(""); setSelectedEmail(""); setIsOpen(false); }}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-txt-4 hover:text-txt-2 transition-colors"
              >
                <X size={14} />
              </button>
            )}
            {isOpen && filtered.length > 0 && (
              <ul className="absolute z-50 mt-1 max-h-52 w-full overflow-y-auto rounded-xl border border-border-hi bg-ink-100 shadow-lg">
                {filtered.map((a) => (
                  <li
                    key={a.id}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleSelect(a.email);
                    }}
                    className="flex cursor-pointer items-center gap-3 px-3 py-2 hover:bg-ink-200"
                  >
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-border bg-[color-mix(in_srgb,var(--color-primary-300)_14%,var(--color-ink-100))]">
                      <span className="text-xs font-bold text-primary-300">
                        {a.firstName[0]}
                        {a.lastName[0]}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-txt-1">
                        {a.firstName} {a.lastName}
                      </p>
                      <p className="truncate text-xs text-txt-2">{a.email}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <p className="mt-1.5 text-xs text-txt-3">{t("assistants.selectHint")}</p>
        </div>
      )}
    </div>
  );
}


