import { Badge, Button, ChevronRight, EmptyState, Icons, Surface } from "@tapizlabs/ui";
import { useNavigate } from "react-router-dom";
import { useNamespace } from "@/i18n/useNamespace";
import type { AgendaItemDto } from "@tapizlabs/sdk/contracts";
import { agendaTargetPath } from "../agendaTargetPath";
import { dateLocale } from "../../../utils/date";

const statusVariant = { upcoming: "muted", open: "info", closed: "muted", completed: "muted", registered: "success", submitted: "success", responded: "success" } as const;


export function AgendaList({ items }: { items: AgendaItemDto[] }) {
  const { t } = useNamespace("agenda");
  const navigate = useNavigate();
  const grouped = items.reduce<Map<string, AgendaItemDto[]>>((result, item) => {
    const date = new Date(item.startsAt).toLocaleDateString(dateLocale(), { weekday: "long", year: "numeric", month: "long", day: "numeric" });
    result.set(date, [...(result.get(date) ?? []), item]);
    return result;
  }, new Map());
  if (items.length === 0) return <EmptyState glyph="schedule" icon={Icons.calendar} title={t("empty.title")} description={t("empty.description")} size="large" />;

  return <div className="space-y-5">
    {Array.from(grouped, ([date, dayItems]) => <section key={date} className="space-y-2">
      <h2 className="px-1 text-sm font-semibold capitalize text-txt-2">{date}</h2>
      <Surface radius="xl" padding="none" className="overflow-hidden">
        {dayItems.map((item, index) => <div key={item.id} className={`flex flex-wrap items-center gap-3 p-3 ${index > 0 ? "border-t border-border/50" : ""}`}>
          <div className="min-w-20 text-sm font-medium text-txt-2">{new Date(item.startsAt).toLocaleTimeString(dateLocale(), { hour: "2-digit", minute: "2-digit" })}</div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-txt-1">{item.title}</p>
            <p className="truncate text-xs-plus text-txt-3">{item.subjectName ?? t(`kind.${item.kind}`)}{item.location ? ` · ${item.location}` : ""}</p>
          </div>
          <Badge variant={statusVariant[item.status]}>{t(`status.${item.status}`)}</Badge>
          <Button
            variant="ghost"
            size="sm"
            icon={<ChevronRight size={16} />}
            aria-label={t("openItem", { title: item.title })}
            className="size-11 shrink-0 border-0 bg-transparent p-0 text-txt-4 hover:border-0 hover:bg-transparent hover:text-primary-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-300 focus-visible:outline-offset-2 focus-visible:ring-0"
            onClick={() => navigate(agendaTargetPath(item))}
          />
        </div>)}
      </Surface>
    </section>)}
  </div>;
}
