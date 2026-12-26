import { useQuery } from "@tanstack/react-query";
import { agendaService } from "@tapizlabs/sdk/agenda";
import type { AgendaDto } from "@tapizlabs/sdk/contracts";
import { qk } from "@/shared/queryKeys";

export function useMyAgenda() {
  return useQuery<AgendaDto>({ queryKey: qk.agendaMy(), queryFn: () => agendaService.my().then((response) => response.data) });
}

/** Everything dated within the next `days` (the API allows at most 31). Keyed by day, not by instant. */
export function useUpcomingAgenda(days = 31) {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date(start.getTime() + days * 24 * 60 * 60 * 1000);
  const range = { start: start.toISOString(), end: end.toISOString() };
  return useQuery<AgendaDto>({
    queryKey: [...qk.agendaMy(), range.start, days],
    queryFn: () => agendaService.my(range).then((response) => response.data),
    staleTime: 60 * 1000,
  });
}
