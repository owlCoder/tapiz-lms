import { Avatar, Button, X } from "@tapizlabs/ui";
import type { AccessShare } from "./accessShare.types";

interface AccessShareRowProps {
  share: AccessShare;
  removeLabel: string;
  removing: boolean;
  onRemove: () => void;
}

export function AccessShareRow({ share, removeLabel, removing, onRemove }: AccessShareRowProps) {
  return (
    <li className="flex items-center gap-3 rounded-lg border border-(--tapiz-card-border) py-1.5 pr-1.5 pl-3">
      <Avatar name={share.name} size="sm" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-txt-1">{share.name}</p>
        <p className="truncate text-xs text-txt-4">{share.email} · {share.permissionLabel}</p>
      </div>
      <Button variant="ghost" size="sm" icon={<X size={15} />} title={removeLabel} aria-label={`${removeLabel}: ${share.name}`} loading={removing} onClick={onRemove} />
    </li>
  );
}
