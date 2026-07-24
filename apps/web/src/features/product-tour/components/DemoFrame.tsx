import type { ReactNode } from "react";
import { Monitor } from "@tapizlabs/ui";

export function DemoFrame({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="lp-tour-frame">
      <div className="lp-tour-frame-bar">
        <span className="lp-tour-frame-dots" aria-hidden="true">
          <i /><i /><i />
        </span>
        <span className="lp-tour-frame-title">
          <Monitor size={13} aria-hidden="true" />
          {title}
        </span>
      </div>
      <div className="lp-tour-frame-body tapiz-app-scope">
        {children}
      </div>
    </div>
  );
}
