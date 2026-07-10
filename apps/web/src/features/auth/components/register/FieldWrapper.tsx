import { ChevronDown } from "@tapizlabs/ui";

export function FieldWrapper({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="relative">
      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-txt-3 pointer-events-none z-10 [&>svg]:size-4">{icon}</span>
      {children}
    </div>
  );
}

export function SelectWrapper({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="relative">
      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-txt-3 pointer-events-none z-10 [&>svg]:size-4">{icon}</span>
      {children}
      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-txt-3 pointer-events-none [&>svg]:size-4"><ChevronDown /></span>
    </div>
  );
}

