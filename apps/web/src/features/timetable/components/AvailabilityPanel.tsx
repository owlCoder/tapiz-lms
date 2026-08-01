import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import type { TeacherAvailabilityDto, TeacherAvailabilityKind, RoomAvailabilityDto } from "@tapizlabs/sdk/timetable";
import { resourceBookingService } from "@tapizlabs/sdk/resource-booking";
import { facultyManagerService, type FMAssistantRow } from "../../facultyManager";
import {
  useCreateRoomAvailability,
  useCreateTeacherAvailability,
  useDeleteRoomAvailability,
  useDeleteTeacherAvailability,
  useRoomAvailability,
  useTeacherAvailability,
} from "../hooks/useTimetable";
import { useApiError } from "../../../shared/hooks/useApiError";
import { useToast } from "../../../shared/hooks/useToast";
import { Button, DataTable, FormError, Plus, Select, ToggleGroup, type Column } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { adminInputClass as iS, Field } from "../../admin";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { TableEmptyState } from "../../../shared/components/shared/TableEmptyState";

const DAYS = [1, 2, 3, 4, 5, 6, 7];
const TEACHER_KINDS: TeacherAvailabilityKind[] = ["unavailable", "preferred", "avoid"];

type Mode = "teacher" | "room";

export function AvailabilityPanel() {
  const { t } = useTranslation("timetable");
  const [mode, setMode] = useState<Mode>("teacher");

  return (
    <div className="space-y-4">
      <ToggleGroup
        options={[
          { value: "teacher", label: t("availability.teacherMode") },
          { value: "room", label: t("availability.roomMode") },
        ]}
        value={mode}
        onChange={(v) => setMode(v as Mode)}
      />
      {mode === "teacher" ? <TeacherAvailabilitySection /> : <RoomAvailabilitySection />}
    </div>
  );
}

function TeacherAvailabilitySection() {
  const { t } = useTranslation("timetable");
  const { showToast } = useToast();
  const { resolveApiError } = useApiError();

  const { data: assistants = [] } = useQuery<FMAssistantRow[]>({
    queryKey: ["facultyManager", "assistants"],
    queryFn: () => facultyManagerService.getAssistants().then((r) => r.data),
  });
  const [assistantId, setAssistantId] = useState("");

  const { data: windows = [], isLoading } = useTeacherAvailability(assistantId ? Number(assistantId) : 0);
  const { mutate: createWindow, isPending: creating } = useCreateTeacherAvailability();
  const { mutate: deleteWindow } = useDeleteTeacherAvailability();

  const [dayOfWeek, setDayOfWeek] = useState("1");
  const [startTime, setStartTime] = useState("08:00");
  const [endTime, setEndTime] = useState("20:00");
  const [kind, setKind] = useState<TeacherAvailabilityKind>("unavailable");
  const [error, setError] = useState<string | null>(null);

  const columns: Column<TeacherAvailabilityDto>[] = [
    { id: "day", header: t("table.day"), cell: (w) => <span className="text-xs font-semibold text-txt-2">{t(`day.${w.dayOfWeek}`)}</span> },
    { id: "time", header: t("table.time"), cell: (w) => <span className="text-xs text-txt-3">{w.startTime.slice(0, 5)}–{w.endTime.slice(0, 5)}</span> },
    { id: "kind", header: t("availability.kind"), cell: (w) => <span className="text-2xs font-semibold text-txt-4">{t(`availability.kind${capitalize(w.kind)}`)}</span> },
  ];

  const handleAdd = () => {
    setError(null);
    if (!assistantId) { setError(t("availability.teacherRequired")); return; }
    if (endTime <= startTime) { setError(t("entryForm.timeOrderInvalid")); return; }
    createWindow(
      { assistantId: Number(assistantId), dayOfWeek: Number(dayOfWeek), startTime, endTime, kind },
      { onError: (err) => setError(resolveApiError(err, t("availability.saveError"))) },
    );
  };

  return (
    <div className="space-y-4">
      <Field label={t("availability.selectTeacher")}>
        <Select value={assistantId} onChange={(e) => setAssistantId(e.target.value)} className={iS}>
          <option value="">{t("availability.selectTeacherPlaceholder")}</option>
          {assistants.map((a) => (
            <option key={a.id} value={a.id}>{a.firstName} {a.lastName}</option>
          ))}
        </Select>
      </Field>

      {assistantId && (
        <>
          <div className="grid grid-cols-2 gap-2 rounded-xl border border-border/50 bg-ink-300/25 p-3 sm:grid-cols-4">
            <Select value={dayOfWeek} onChange={(e) => setDayOfWeek(e.target.value)} className={iS}>
              {DAYS.map((d) => <option key={d} value={d}>{t(`day.${d}`)}</option>)}
            </Select>
            <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className={iS} />
            <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className={iS} />
            <Select value={kind} onChange={(e) => setKind(e.target.value as TeacherAvailabilityKind)} className={iS}>
              {TEACHER_KINDS.map((k) => <option key={k} value={k}>{t(`availability.kind${capitalize(k)}`)}</option>)}
            </Select>
          </div>
          <Button type="button" variant="secondary" size="sm" icon={<Plus size={13} />} loading={creating} onClick={handleAdd}>
            {t("availability.addWindow")}
          </Button>
          <FormError message={error} />

          {isLoading ? (
            <PageLoadingState />
          ) : (
            <DataTable<TeacherAvailabilityDto>
              data={windows}
              columns={columns}
              rowKey={(w) => String(w.id)}
              emptyState={<TableEmptyState surface={false} size="compact" glyph="schedule" message={t("availability.empty")} />}
              rowActions={(w) => (
                <div className="flex justify-end" onClick={(e) => e.stopPropagation()}>
                  <Button
                    type="button"
                    variant="outline-danger"
                    size="xs"
                    iconOnly
                    title={t("table.delete")}
                    icon={<Icon.Trash size={13} />}
                    onClick={() => deleteWindow({ assistantId: Number(assistantId), availabilityId: w.id }, {
                      onSuccess: () => showToast(t("delete.confirm"), true),
                    })}
                  />
                </div>
              )}
            />
          )}
        </>
      )}
    </div>
  );
}

function RoomAvailabilitySection() {
  const { t } = useTranslation("timetable");
  const { showToast } = useToast();
  const { resolveApiError } = useApiError();

  const { data: rooms = [] } = useQuery({
    queryKey: ["resource-booking", "rooms"],
    queryFn: () => resourceBookingService.listRooms().then((r) => r.data),
  });
  const [roomId, setRoomId] = useState("");

  const { data: windows = [], isLoading } = useRoomAvailability(roomId ? Number(roomId) : 0);
  const { mutate: createWindow, isPending: creating } = useCreateRoomAvailability();
  const { mutate: deleteWindow } = useDeleteRoomAvailability();

  const [dayOfWeek, setDayOfWeek] = useState("1");
  const [startTime, setStartTime] = useState("08:00");
  const [endTime, setEndTime] = useState("20:00");
  const [error, setError] = useState<string | null>(null);

  const columns: Column<RoomAvailabilityDto>[] = [
    { id: "day", header: t("table.day"), cell: (w) => <span className="text-xs font-semibold text-txt-2">{t(`day.${w.dayOfWeek}`)}</span> },
    { id: "time", header: t("table.time"), cell: (w) => <span className="text-xs text-txt-3">{w.startTime.slice(0, 5)}–{w.endTime.slice(0, 5)}</span> },
  ];

  const handleAdd = () => {
    setError(null);
    if (!roomId) { setError(t("availability.roomRequired")); return; }
    if (endTime <= startTime) { setError(t("entryForm.timeOrderInvalid")); return; }
    createWindow(
      { roomId: Number(roomId), dayOfWeek: Number(dayOfWeek), startTime, endTime },
      { onError: (err) => setError(resolveApiError(err, t("availability.saveError"))) },
    );
  };

  return (
    <div className="space-y-4">
      <Field label={t("availability.selectRoom")}>
        <Select value={roomId} onChange={(e) => setRoomId(e.target.value)} className={iS}>
          <option value="">{t("availability.selectRoomPlaceholder")}</option>
          {rooms.map((r) => (
            <option key={r.id} value={r.id}>{r.name}</option>
          ))}
        </Select>
      </Field>

      {roomId && (
        <>
          <div className="grid grid-cols-2 gap-2 rounded-xl border border-border/50 bg-ink-300/25 p-3 sm:grid-cols-3">
            <Select value={dayOfWeek} onChange={(e) => setDayOfWeek(e.target.value)} className={iS}>
              {DAYS.map((d) => <option key={d} value={d}>{t(`day.${d}`)}</option>)}
            </Select>
            <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className={iS} />
            <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className={iS} />
          </div>
          <Button type="button" variant="secondary" size="sm" icon={<Plus size={13} />} loading={creating} onClick={handleAdd}>
            {t("availability.addWindow")}
          </Button>
          <FormError message={error} />

          {isLoading ? (
            <PageLoadingState />
          ) : (
            <DataTable<RoomAvailabilityDto>
              data={windows}
              columns={columns}
              rowKey={(w) => String(w.id)}
              emptyState={<TableEmptyState surface={false} size="compact" glyph="building" message={t("availability.empty")} />}
              rowActions={(w) => (
                <div className="flex justify-end" onClick={(e) => e.stopPropagation()}>
                  <Button
                    type="button"
                    variant="outline-danger"
                    size="xs"
                    iconOnly
                    title={t("table.delete")}
                    icon={<Icon.Trash size={13} />}
                    onClick={() => deleteWindow({ roomId: Number(roomId), availabilityId: w.id }, {
                      onSuccess: () => showToast(t("delete.confirm"), true),
                    })}
                  />
                </div>
              )}
            />
          )}
        </>
      )}
    </div>
  );
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
