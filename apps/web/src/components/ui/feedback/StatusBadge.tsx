import { useEffect, useState } from "react";
import apiClient from "../../../services/apiClient";
import { Alert, CheckCircle } from "../../icons";
import { StatusModal } from "../../healthcheck/StatusModal";

export default function StatusBadge() {
  const [healthy, setHealthy] = useState<boolean | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    const fetchHealth = async () => {
      try {
        const res = await apiClient.get<{ status: string }>("/health");
        setHealthy(res.data.status === "healthy");
      } catch {
        setHealthy(false);
      }
    };
    fetchHealth();
    const interval = setInterval(fetchHealth, 120000);
    return () => clearInterval(interval);
  }, []);

  if (healthy === null) return null;

  return (
    <>
      <button
        onClick={() => setModalOpen(true)}
        className={`
          group inline-flex items-center gap-2 px-3 py-1.5 rounded-full
          text-xs font-medium transition-all duration-200
          shadow-sm hover:shadow-md active:scale-95
          ${healthy 
            ? "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100" 
            : "bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100"
          }
        `}
      >
        <span className="relative flex h-2 w-2">
          <span className={`
            animate-ping absolute inline-flex h-full w-full rounded-full opacity-75
            ${healthy ? "bg-emerald-400" : "bg-amber-400"}
          `} />
          <span className={`
            relative inline-flex rounded-full h-2 w-2
            ${healthy ? "bg-emerald-500" : "bg-amber-500"}
          `} />
        </span>
        {healthy ? (
          <>
            <CheckCircle size={12} />
            <span>Sistem OK</span>
          </>
        ) : (
          <>
            <Alert size={12} />
            <span>Problem</span>
          </>
        )}
      </button>
      <StatusModal isOpen={modalOpen} onClose={() => setModalOpen(false)} />
    </>
  );
}