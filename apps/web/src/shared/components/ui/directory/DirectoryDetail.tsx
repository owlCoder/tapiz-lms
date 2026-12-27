import { Button, ChevronLeft, StatusBadge } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { DirectoryFacts } from "./DirectoryFacts";
import type { DirectoryPerson } from "./directory.types";

interface DirectoryDetailProps {
  person: DirectoryPerson;
  /** A phone's way back to the list. */
  onBack: () => void;
}

/** One account: who it is, what is known about it, and what can be done with it. */
export function DirectoryDetail({ person, onBack }: DirectoryDetailProps) {
  const { t } = useNamespace("admin");

  return (
    <article className="flex min-h-0 flex-1 flex-col">
      <div className="px-4 pt-3 lg:hidden">
        <Button variant="ghost" size="sm" icon={<ChevronLeft size={16} />} onClick={onBack}>{t("directory.back")}</Button>
      </div>
      <header className="flex shrink-0 items-center gap-3 border-b border-(--tapiz-card-border) p-4">
        <span aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-2xl bg-(--tapiz-accent) text-base font-bold text-(--tapiz-on-accent) uppercase">
          {person.firstName.charAt(0)}{person.lastName.charAt(0)}
        </span>
        <span className="min-w-0 flex-1">
          <h2 className="text-base font-bold wrap-break-word text-txt-1">{person.firstName} {person.lastName}</h2>
          <p className="truncate text-xs text-txt-2" title={person.email}>{person.email}</p>
        </span>
        <StatusBadge variant={person.active ? "active" : "inactive"} label={t(person.active ? "shared.status.active" : "shared.status.inactive")} />
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {person.facts.length > 0 && <DirectoryFacts facts={person.facts} />}
        {person.extra ? <div key={person.id}>{person.extra}</div> : null}
      </div>
      <footer className="grid shrink-0 grid-cols-[repeat(auto-fit,minmax(8.5rem,1fr))] gap-2 border-t border-(--tapiz-card-border) p-3">
        {person.actions.map((action) => (
          <Button key={action.key} variant={action.danger ? "danger" : action.primary ? "primary" : "secondary"} icon={action.icon} onClick={action.onSelect} fullWidth>
            {action.label}
          </Button>
        ))}
      </footer>
    </article>
  );
}
