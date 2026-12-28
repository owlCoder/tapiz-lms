import { AgendaPanel } from "../../../shared/components/ui/days/AgendaPanel";
import { DayStrip } from "../../../shared/components/ui/days/DayStrip";
import { useDaySelection } from "../../../shared/components/ui/days/useDaySelection";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { useTeacherOverview } from "../hooks/useTeacherOverview";
import { AgendaRow } from "./AgendaRow";
import { NowPanel } from "./NowPanel";
import { OverviewTitle } from "./OverviewTitle";
import { QueuePanel } from "./QueuePanel";
import { SubjectAttendancePanel } from "./SubjectAttendancePanel";
import { WorkCalendarPanel } from "./WorkCalendarPanel";

/** The teacher's first screen: the days, what comes next, what to do now and what waits. */
export function TeacherOverview({ firstName, onNotify }: { firstName: string; onNotify: () => void }) {
  const { now, today, selected, offset, select, move } = useDaySelection();
  const overview = useTeacherOverview();

  if (overview.isLoading) return <PageLoadingState />;

  return (
    <div className="flex flex-col gap-3.5">
      <OverviewTitle now={now} firstName={firstName} onNotify={onNotify} />
      <div data-help="days" className="grid min-w-0">
        <DayStrip today={today} selected={selected} offset={offset} events={overview.events} onSelect={select} onMove={move} onToday={() => move(0)} />
      </div>
      {/* One column until there is room for two. The card for attendance then comes first: it is the most used action. */}
      <div className="grid items-start gap-3.5 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="contents xl:flex xl:min-w-0 xl:flex-col xl:gap-3.5">
          <div data-help="agenda" className="order-2 grid min-w-0">
            <AgendaPanel events={overview.events} from={selected} today={today} renderRow={(event, onToday) => <AgendaRow event={event} today={onToday} />} />
          </div>
          <div data-help="calendar" className="order-4 grid min-w-0">
            <WorkCalendarPanel {...overview.calendar} today={today} />
          </div>
        </div>
        <div className="contents xl:flex xl:min-w-0 xl:flex-col xl:gap-3.5">
          <div data-help="now" className="order-1 grid min-w-0"><NowPanel session={overview.session} /></div>
          <div data-help="queue" className="order-3 grid min-w-0"><QueuePanel {...overview.waiting} /></div>
          <div data-help="subjects" className="order-5 grid min-w-0"><SubjectAttendancePanel rows={overview.rows} /></div>
        </div>
      </div>
    </div>
  );
}
