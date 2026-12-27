import { BaseModal, Button, FormError, Select, Users, X } from "@tapizlabs/ui";
import { PageLoadingState } from "../ui/skeleton/PageLoadingState";
import { AccessShareRow } from "./AccessShareRow";
import type { AccessShare, AccessShareLabels } from "./accessShare.types";

interface AccessShareDialogProps<P extends string> {
  open: boolean;
  labels: AccessShareLabels;
  /** `null` while loading; left out when current shares cannot be listed. */
  shares?: AccessShare[] | null;
  loadError?: boolean;
  candidates: { id: number; label: string }[];
  permissions: { value: P; label: string }[];
  assistantId: number | null;
  permission: P;
  busy: boolean;
  removingId: number | null;
  onAssistantChange: (id: number | null) => void;
  onPermissionChange: (permission: P) => void;
  onSubmit: () => void;
  onRemove: (assistantId: number) => void;
  onClose: () => void;
}

/** Who can get at one item, and a line for letting another member of the subject in. */
export function AccessShareDialog<P extends string>({
  open,
  labels,
  shares,
  loadError = false,
  candidates,
  permissions,
  assistantId,
  permission,
  busy,
  removingId,
  onAssistantChange,
  onPermissionChange,
  onSubmit,
  onRemove,
  onClose,
}: AccessShareDialogProps<P>) {
  return (
    <BaseModal
      isOpen={open}
      onClose={onClose}
      size="md"
      icon={<Users size={18} />}
      title={labels.title}
      subtitle={labels.subtitle}
      footer={(
        <>
          <Button variant="secondary" icon={<X size={15} />} onClick={onClose}>{labels.cancel}</Button>
          <Button variant="primary" icon={<Users size={15} />} loading={busy} disabled={assistantId === null || shares === null || loadError} onClick={onSubmit}>
            {labels.confirm}
          </Button>
        </>
      )}
    >
      <div className="space-y-4 text-left">
        {shares !== undefined && (
          <section>
            <h3 className="label">{labels.sharedWith}</h3>
            {loadError ? (
              <FormError message={labels.loadError} />
            ) : shares === null ? (
              <PageLoadingState size="compact" />
            ) : shares.length === 0 ? (
              <p className="text-sm text-txt-3">{labels.noShares}</p>
            ) : (
              <ul className="space-y-1.5">
                {shares.map((share) => (
                  <AccessShareRow key={share.assistantId} share={share} removeLabel={labels.remove} removing={removingId === share.assistantId} onRemove={() => onRemove(share.assistantId)} />
                ))}
              </ul>
            )}
          </section>
        )}

        <label className="block">
          <span className="label">{labels.member}</span>
          <Select value={assistantId ?? ""} onChange={(event) => onAssistantChange(Number(event.target.value) || null)} aria-label={labels.member}>
            <option value="">{labels.choose}</option>
            {candidates.map((candidate) => <option key={candidate.id} value={candidate.id}>{candidate.label}</option>)}
          </Select>
        </label>
        <label className="block">
          <span className="label">{labels.permission}</span>
          <Select value={permission} onChange={(event) => onPermissionChange(event.target.value as P)} aria-label={labels.permission}>
            {permissions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </Select>
        </label>
        {labels.hint && <p className="text-xs text-txt-4">{labels.hint}</p>}
      </div>
    </BaseModal>
  );
}
