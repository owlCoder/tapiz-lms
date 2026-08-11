import { createContext } from "react";

export interface PageLoadingScopeValue {
  claimBrandedLoader: (instanceId: string) => boolean;
}

export const PageLoadingScopeContext = createContext<PageLoadingScopeValue | null>(null);
