import { useEffect, useMemo, useRef } from "react";
import { UserMinus, X } from "../../../../shared/components/icons";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { adminInputClass as inputClassName } from "../../../admin";
import type { FMAssistantRow } from "./types";

interface FMChairAssistantsPanelProps {
  selectedChairId: number;
  selectedChairName: string;
  title: string;
  searchPlaceholder: string;
  emptyLabel: string;
  unassignLabel: string;
  assistants: FMAssistantRow[];
  searchInput: string;
  searchOpen: boolean;
  unassigning: boolean;
  onSearchInputChange: (value: string) => void;
  onSearchOpenChange: (value: boolean) => void;
  onClearSearch: () => void;
  onAssignAssistant: (assistantId: number) => void;
  onUnassignAssistant: (assistantId: number) => void;
}

export function FMChairAssistantsPanel({
  selectedChairId,
  selectedChairName,
  title,
  searchPlaceholder,
  emptyLabel,
  unassignLabel,
  assistants,
  searchInput,
  searchOpen,
  unassigning,
  onSearchInputChange,
  onSearchOpenChange,
  onClearSearch,
  onAssignAssistant,
  onUnassignAssistant,
}: FMChairAssistantsPanelProps) {
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        onSearchOpenChange(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [onSearchOpenChange]);

  const chairAssistants = useMemo(
    () => assistants.filter((assistant) => assistant.chairId === selectedChairId),
    [assistants, selectedChairId]
  );
  const unassignedAssistants = useMemo(
    () => assistants.filter((assistant) => assistant.chairId !== selectedChairId),
    [assistants, selectedChairId]
  );
  const searchFiltered = useMemo(() => {
    if (!searchInput.trim()) return [];
    const query = searchInput.toLowerCase();
    return unassignedAssistants.filter(
      (assistant) =>
        `${assistant.firstName} ${assistant.lastName}`.toLowerCase().includes(query) ||
        assistant.email.toLowerCase().includes(query)
    );
  }, [searchInput, unassignedAssistants]);

  return (
    <section className="animate-fade-in-up">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[.12em] text-txt-4">
          {title} · {selectedChairName}
        </h3>
      </div>
      <div className="space-y-4 border border-border bg-ink-200 p-4">
        <div ref={searchRef} className="relative">
          <input
            type="text"
            className={inputClassName}
            value={searchInput}
            placeholder={searchPlaceholder}
            onChange={(event) => {
              onSearchInputChange(event.target.value);
              onSearchOpenChange(true);
            }}
            onFocus={() => searchInput.trim() && onSearchOpenChange(true)}
            onKeyDown={(event) => {
              if (event.key === "Escape") onSearchOpenChange(false);
            }}
            autoComplete="off"
          />
          {searchInput && (
            <button
              type="button"
              onMouseDown={(event) => {
                event.preventDefault();
                onClearSearch();
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-txt-4 transition-colors hover:text-txt-2"
            >
              <X size={14} />
            </button>
          )}
          {searchOpen && searchFiltered.length > 0 && (
            <ul className="absolute z-50 mt-1 max-h-52 w-full overflow-y-auto border border-border bg-ink-100 shadow-lg">
              {searchFiltered.map((assistant) => (
                <li
                  key={assistant.id}
                  onMouseDown={(event) => {
                    event.preventDefault();
                    onSearchOpenChange(false);
                    onSearchInputChange("");
                    onAssignAssistant(assistant.id);
                  }}
                  className="flex cursor-pointer items-center gap-3 border-b border-border px-3 py-2.5 hover:bg-ink-300 last:border-b-0"
                >
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center bg-primary-300/15 font-mono text-[10px] font-bold text-primary-300">
                    {assistant.firstName[0]}{assistant.lastName[0]}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold text-txt-1">
                      {assistant.firstName} {assistant.lastName}
                    </p>
                    <p className="truncate font-mono text-[11px] text-txt-4">{assistant.email}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {chairAssistants.length === 0 ? (
          <p className="py-4 text-center font-mono text-sm text-txt-4">{emptyLabel}</p>
        ) : (
          <div className="space-y-1">
            {chairAssistants.map((assistant) => (
              <div key={assistant.id} className="flex items-center justify-between gap-2 border border-border bg-ink-100 px-3 py-2.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center bg-primary-300/15 font-mono text-[10px] font-bold text-primary-300">
                    {assistant.firstName[0]}{assistant.lastName[0]}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold text-txt-1">
                      {assistant.firstName} {assistant.lastName}
                    </p>
                    <p className="truncate font-mono text-[11px] text-txt-4">{assistant.email}</p>
                  </div>
                </div>
                <Button
                  variant="outline-danger"
                  size="xs"
                  icon={<UserMinus size={12} />}
                  loading={unassigning}
                  onClick={() => onUnassignAssistant(assistant.id)}
                >
                  {unassignLabel}
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
