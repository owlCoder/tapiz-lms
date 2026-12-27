import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { attendanceService } from "@tapizlabs/sdk/attendance";
import { qk } from "../../../../shared/queryKeys";
import { buildQrDataUrl } from "../../../../utils/qrDataUrl";

// Fetch a new token this long before the shown one expires, so it is never stale.
const REFRESH_MARGIN_S = 30;

/** The student's short-lived identity code, renewed while it is on screen. */
export function useMyQrCode() {
  const [now, setNow] = useState(() => Date.now());
  const { data, isError, dataUpdatedAt } = useQuery({
    queryKey: qk.myQrToken(),
    queryFn: () => attendanceService.myQrToken().then((response) => response.data),
    refetchInterval: (query) => Math.max((query.state.data?.expiresIn ?? 120) - REFRESH_MARGIN_S, 15) * 1000,
    refetchIntervalInBackground: false,
    staleTime: 0,
  });

  const token = data?.token;
  const image = useMemo(() => (token ? buildQrDataUrl(token) : null), [token]);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const secondsLeft = data ? Math.max(0, Math.ceil((dataUpdatedAt + data.expiresIn * 1000 - now) / 1000)) : null;
  return { image, secondsLeft, isError };
}
