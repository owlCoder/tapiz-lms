import { InfoBanner } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { AgendaPanel } from "../../../shared/components/ui/days/AgendaPanel";
import { DayStrip } from "../../../shared/components/ui/days/DayStrip";
import { useDaySelection } from "../../../shared/components/ui/days/useDaySelection";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { useAuth } from "../../auth";
import { useStudentMe } from "../../students";
import { useStudentHome } from "../hooks/useStudentHome";
import { nextEvent } from "../models/events";
import { NewsPanel } from "./NewsPanel";
import { StudentAgendaRow } from "./StudentAgendaRow";
import { StudentNowPanel } from "./StudentNowPanel";
import { StudentTitle } from "./StudentTitle";
import { SubjectsPanel } from "./SubjectsPanel";
import { WaitingPanel } from "./WaitingPanel";

/** The student's first screen: the days, what comes next, what to do now and how each subject stands. */
export function StudentHome() {
  const { t } = useNamespace("dashboard");
  const { user } = useAuth();
  const { data: profile } = useStudentMe();
  const { now, today, selected, offset, select, move } = useDaySelection();
  const home = useStudentHome(now, offset);

  if (home.isLoading) return <PageLoadingState />;

  return (
    <div className="flex flex-col gap-3.5">
      <div data-help="title">
        <StudentTitle now={now} firstName={profile?.firstName || user?.firstName || t("student.greetingFallback")} />
      </div>
      {home.failed && <InfoBanner variant="warn" text={t("studentHome.loadError")} />}
      {/* One column on a phone, in the order a student needs it; the days go across the top once there is room. */}
      <div className="grid items-start gap-3.5 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div data-help="days" className="order-4 min-w-0 xl:order-first xl:col-span-2">
          <DayStrip today={today} selected={selected} offset={offset} events={home.events} onSelect={select} onMove={move} onToday={() => move(0)} />
        </div>
        <div className="contents xl:flex xl:min-w-0 xl:flex-col xl:gap-3.5">
          <div data-help="agenda" className="order-5 grid min-w-0">
            <AgendaPanel events={home.events} from={selected} today={today} phoneDays={3} allHref="/dashboard/agenda" renderRow={(event, onToday) => <StudentAgendaRow event={event} today={onToday} />} />
          </div>
          <div data-help="news" className="order-6 hidden min-w-0 sm:grid"><NewsPanel /></div>
        </div>
        <div className="contents xl:flex xl:min-w-0 xl:flex-col xl:gap-3.5">
          <div data-help="now" className="order-1 grid min-w-0"><StudentNowPanel open={home.open} next={nextEvent(home.events, now)} /></div>
          <div data-help="waiting" className="order-2 grid min-w-0"><WaitingPanel events={home.events} now={now} exams={home.examsToRegister} underCondition={home.underCondition} /></div>
          <div data-help="subjects" className="order-3 grid min-w-0 gap-3.5"><SubjectsPanel rows={home.rows} /></div>
        </div>
      </div>
    </div>
  );
}
