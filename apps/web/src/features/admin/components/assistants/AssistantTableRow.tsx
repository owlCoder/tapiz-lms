import { Users, UserCheck, UserMinus, Gear } from "../../../../shared/components/icons";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { PlanBadge, StatusBadge } from "../shared";
import { PlanFormCell } from "./PlanFormCell";
import { InstitutionFormCell } from "./InstitutionFormCell";

export interface AssistantRow {
  id: number; firstName: string; lastName: string; email: string;
  isActive: boolean; plan: string; facultyId: number | null; universityId: number | null;
}

interface University { id: number; name: string; shortName: string; }
interface Faculty { id: number; name: string; shortName: string; }

export type ActiveRow = { type: "plan"; a: AssistantRow } | { type: "inst"; a: AssistantRow } | null;

interface Props {
  a: AssistantRow;
  activeRow: ActiveRow;
  planForm: { plan: string; planExpiresAt: string };
  onPlanFormChange: (f: { plan: string; planExpiresAt: string }) => void;
  instForm: { universityId: number | ""; facultyId: number | "" };
  onInstFormChange: (f: { universityId: number | ""; facultyId: number | "" }) => void;
  universities: University[];
  instFaculties: Faculty[];
  onPlan: (a: AssistantRow) => void;
  onInst: (a: AssistantRow) => void;
  onToggleActive: (a: AssistantRow) => void;
  onSavePlan: () => void;
  onSaveInst: () => void;
  onCancel: () => void;
  planPending: boolean;
  instPending: boolean;
}

export function AssistantTableRow({ a, activeRow, planForm, onPlanFormChange, instForm, onInstFormChange, universities, instFaculties, onPlan, onInst, onToggleActive, onSavePlan, onSaveInst, onCancel, planPending, instPending }: Props) {
  const isPlanOpen = activeRow?.type === "plan" && activeRow.a.id === a.id;
  const isInstOpen = activeRow?.type === "inst" && activeRow.a.id === a.id;
  const isActive = isPlanOpen || isInstOpen;

  return (
    <>
      <tr className={`border-t border-border transition-colors ${isActive ? "bg-ink-200" : "hover:bg-ink-300/50"}`}>
        <td className="px-4 py-3 font-semibold text-txt-1 text-[13px]">{a.firstName} {a.lastName}</td>
        <td className="px-4 py-3 text-txt-3 font-mono text-[11px]">{a.email}</td>
        <td className="px-4 py-3"><PlanBadge plan={a.plan} /></td>
        <td className="px-4 py-3"><StatusBadge active={a.isActive} /></td>
        <td className="px-4 py-3">
          <div className="flex gap-1.5 flex-wrap">
            <Button variant={isPlanOpen ? "primary" : "outline-secondary"} size="xs" icon={<Gear size={12} />} onClick={() => isPlanOpen ? onCancel() : onPlan(a)}>Plan</Button>
            <Button variant={isInstOpen ? "primary" : "outline-secondary"} size="xs" icon={<Users size={12} />} onClick={() => isInstOpen ? onCancel() : onInst(a)}>Institucija</Button>
            <Button
              variant={a.isActive ? "outline-danger" : "outline-success"} size="xs"
              icon={a.isActive ? <UserMinus size={12} /> : <UserCheck size={12} />}
              onClick={() => onToggleActive(a)}>
              {a.isActive ? "Deaktiviraj" : "Aktiviraj"}
            </Button>
          </div>
        </td>
      </tr>
      {isPlanOpen && (
        <tr className="border-t border-primary-300/30">
          <PlanFormCell form={planForm} onChange={onPlanFormChange} onSave={onSavePlan} onCancel={onCancel} isPending={planPending} />
        </tr>
      )}
      {isInstOpen && (
        <tr className="border-t border-signal-400/30">
          <InstitutionFormCell universities={universities} faculties={instFaculties} form={instForm} onChange={onInstFormChange} onSave={onSaveInst} onCancel={onCancel} isPending={instPending} />
        </tr>
      )}
    </>
  );
}
