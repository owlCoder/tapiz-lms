// Global maintenance mode — stores expiry in localStorage so it survives refresh.
import { useState, useEffect, ReactNode, useCallback } from "react";
import { Ctx } from "../hooks/maintance/useMaintanceHook";



const KEY = "maintenance";

function readStorage(): { expiresAt: number; activatedBy: number } | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const obj = JSON.parse(raw);
    if (obj.expiresAt > Date.now()) return obj;
    localStorage.removeItem(KEY);
    return null;
  } catch { return null; }
}

export function MaintenanceProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<{ expiresAt: number; activatedBy: number } | null>(readStorage);

  // Auto-expire: tick every 10s
  useEffect(() => {
    const id = setInterval(() => {
      setData((d) => {
        if (d && d.expiresAt <= Date.now()) {
          localStorage.removeItem(KEY);
          return null;
        }
        return d;
      });
    }, 10_000);
    return () => clearInterval(id);
  }, []);

  const start = useCallback((minutes: number, byUserId: number) => {
    const obj = { expiresAt: Date.now() + minutes * 60_000, activatedBy: byUserId };
    localStorage.setItem(KEY, JSON.stringify(obj));
    setData(obj);
  }, []);

  const stop = useCallback(() => {
    localStorage.removeItem(KEY);
    setData(null);
  }, []);

  return (
    <Ctx.Provider value={{
      isActive: !!data,
      expiresAt: data?.expiresAt ?? null,
      activatedBy: data?.activatedBy ?? null,
      start,
      stop,
    }}>
      {children}
    </Ctx.Provider>
  );
}