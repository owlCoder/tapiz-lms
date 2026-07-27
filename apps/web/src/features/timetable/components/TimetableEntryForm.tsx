import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import type { TimetableEntryDto, TimetableParityWeek, TimetableSessionType } from "@tapizlabs/sdk/timetable";
import { resourceBookingService } from "@tapizlabs/sdk/resource-booking";
import { facultyManagerService, type FMAssistantRow, type FMDepartmentSubject } from "../../facultyManager";
import { useCreateTimetableEntry, useUpdateTimetableEntry } from "../hooks/useTimetable";
import { useApiError } from "../../../shared/hooks/useApiError";
import { Button, FormError, Select, SidePanel } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { adminInputClass as iS, Field } from "../../admin";

const SESSION_TYPES: TimetableSessionType[] = ["lecture", "exercise_computer", "exercise_auditory", "other"];
const PARITY_WEEKS: TimetableParityWeek[] = ["all", "odd", "even"];
const DAYS = [1, 2, 3, 4, 5, 6, 7];

interface TimetableEntryFormProps {
  versionId: number;
  entry: TimetableEntryDto | null;
  isOpen: boolean;
  onDone: (ok: boolean) => void;
}

export function TimetableEntryForm({ versionId, entry, isOpen, onDone }: TimetableEntryFormProps) {
  const { t } = useTranslation("timetable");
  const { resolveApiError } = useApiError();

  const { data: subjects = [] } = useQuery<FMDepartmentSubject[]>({
    queryKey: ["facultyManager", "departmentSubjects"],
    queryFn: () => facultyManagerService.getDepartmentSubjects().then((r) => r.data),
  });
  const { data: assistants = [] } = useQuery<FMAssistantRow[]>({
    queryKey: ["facultyManager", "assistants"],
    queryFn: () => facultyManagerService.getAssistants().then((r) => r.data),
  });
  const { data: rooms = [] } = useQuery({
    queryKey: ["resource-booking", "rooms"],
    queryFn: () => resourceBookingService.listRooms().then((r) => r.data),
  });

  const isEdit = entry != null;

  const [subjectId, setSubjectId] = useState("");
  const [roomId, setRoomId] = useState("");
  const [dayOfWeek, setDayOfWeek] = useState("1");
  const [startTime, setStartTime] = useState("08:00");
  const [endTime, setEndTime] = useState("09:30");
  const [sessionType, setSessionType] = useState<TimetableSessionType>("lecture");
  const [groupLabel, setGroupLabel] = useState("");
  const [parityWeek, setParityWeek] = useState<TimetableParityWeek>("all");
  const [note, setNote] = useState("");
  const [instructorIds, setInstructorIds] = useState<number[]>([]);
  const [error, setError] = useState<string | null>(null);

  const [prevOpen, setPrevOpen] = useState(isOpen);
  if (isOpen !== prevOpen) {
    setPrevOpen(isOpen);
    if (isOpen) {
      setSubjectId(entry?.subjectId != null ? String(entry.subjectId) : (subjects[0] ? String(subjects[0].id) : ""));
      setRoomId(entry?.roomId != null ? String(entry.roomId) : "");
      setDayOfWeek(entry ? String(entry.dayOfWeek) : "1");
      setStartTime(entry?.startTime?.slice(0, 5) ?? "08:00");
      setEndTime(entry?.endTime?.slice(0, 5) ?? "09:30");
      setSessionType(entry?.sessionType ?? "lecture");
      setGroupLabel(entry?.groupLabel ?? "");
      setParityWeek(entry?.parityWeek ?? "all");
      setNote(entry?.note ?? "");
      setInstructorIds(entry?.instructorIds ?? []);
      setError(null);
    }
  }

  const { mutate: create, isPending: creating } = useCreateTimetableEntry();
  const { mutate: update, isPending: updating } = useUpdateTimetableEntry();
  const isPending = creating || updating;

  const handleSubmit = () => {
    setError(null);
    if (!subjectId) { setError(t("entryForm.subjectRequired")); return; }
    if (endTime <= startTime) { setError(t("entryForm.timeOrderInvalid")); return; }

    const data = {
      subjectId: Number(subjectId),
      roomId: roomId ? Number(roomId) : null,
      dayOfWeek: Number(dayOfWeek),
      startTime,
      endTime,
      sessionType,
      groupLabel: groupLabel.trim(),
      parityWeek,
      note: note.trim(),
      instructorIds,
    };

    if (isEdit) {
      update({ entryId: entry.id, data }, {
        onSuccess: () => onDone(true),
        onError: (err) => setError(resolveApiError(err, t("entryForm.updateError"))),
      });
    } else {
      create({ versionId, data }, {
        onSuccess: () => onDone(true),
        onError: (err) => setError(resolveApiError(err, t("entryForm.createError"))),
      });
    }
  };

  return (
    <SidePanel
      isOpen={isOpen}
      onClose={() => onDone(false)}
      title={isEdit ? t("entryForm.editTitle") : t("entryForm.createTitle")}
      subtitle={t("entryForm.subtitle")}
      icon={isEdit ? <Icon.Edit size={18} className="text-primary-300" /> : <Icon.Plus size={18} className="text-primary-300" />}
      closeLabel={t("form.cancel")}
      footer={
        <div className="flex gap-2">
          <Button type="button" fullWidth icon={<Icon.Check size={14} />} loading={isPending} onClick={handleSubmit}>
            {isPending ? t("form.saving") : t("form.save")}
          </Button>
          <Button type="button" variant="secondary" fullWidth icon={<Icon.X size={14} />} onClick={() => onDone(false)}>
            {t("form.cancel")}
          </Button>
        </div>
      }
    >
      <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }} className="space-y-4">
        <Field label={t("entryForm.subjectLabel")}>
          <Select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className={iS}>
            <option value="">{t("entryForm.selectSubject")}</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </Select>
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label={t("entryForm.dayLabel")}>
            <Select value={dayOfWeek} onChange={(e) => setDayOfWeek(e.target.value)} className={iS}>
              {DAYS.map((d) => (
                <option key={d} value={d}>{t(`day.${d}`)}</option>
              ))}
            </Select>
          </Field>
          <Field label={t("entryForm.sessionTypeLabel")}>
            <Select value={sessionType} onChange={(e) => setSessionType(e.target.value as TimetableSessionType)} className={iS}>
              {SESSION_TYPES.map((st) => (
                <option key={st} value={st}>{t(`sessionType.${st}`)}</option>
              ))}
            </Select>
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label={t("entryForm.startTimeLabel")}>
            <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className={iS} />
          </Field>
          <Field label={t("entryForm.endTimeLabel")}>
            <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className={iS} />
          </Field>
        </div>

        <Field label={t("entryForm.roomLabel")}>
          <Select value={roomId} onChange={(e) => setRoomId(e.target.value)} className={iS}>
            <option value="">{t("entryForm.noRoom")}</option>
            {rooms.map((r) => (
              <option key={r.id} value={r.id}>{r.name}</option>
            ))}
          </Select>
        </Field>

        <Field label={t("entryForm.instructorsLabel")}>
          <Select
            multiple
            value={instructorIds.map(String)}
            onChange={(e) => setInstructorIds(Array.from(e.target.selectedOptions, (o) => Number(o.value)))}
            className={iS}
            size={Math.min(4, Math.max(2, assistants.length))}
          >
            {assistants.map((a) => (
              <option key={a.id} value={a.id}>{a.firstName} {a.lastName}</option>
            ))}
          </Select>
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label={t("entryForm.groupLabelLabel")}>
            <input type="text" value={groupLabel} onChange={(e) => setGroupLabel(e.target.value)} className={iS} maxLength={100} placeholder={t("entryForm.groupLabelPlaceholder")} />
          </Field>
          <Field label={t("entryForm.parityWeekLabel")}>
            <Select value={parityWeek} onChange={(e) => setParityWeek(e.target.value as TimetableParityWeek)} className={iS}>
              {PARITY_WEEKS.map((p) => (
                <option key={p} value={p}>{t(`parityWeek.${p}`)}</option>
              ))}
            </Select>
          </Field>
        </div>

        <Field label={t("entryForm.noteLabel")}>
          <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} className={iS} maxLength={1000} />
        </Field>

        <FormError message={error} />
      </form>
    </SidePanel>
  );
}
