import { useQueries, useQuery } from "@tanstack/react-query";
import { agendaService } from "@tapizlabs/sdk/agenda";
import type { AgendaDto } from "@tapizlabs/sdk/contracts";
import { qk } from "@/shared/queryKeys";

export function useMyAgenda() {
  return useQuery<AgendaDto>({ queryKey: qk.agendaMy(), queryFn: () => agendaService.my().then((response) => response.data) });
}

/** Several ranges of the agenda at once; the API answers at most 31 days in one. */
export function useAgendaRanges(ranges: { start: string; end: string }[]) {
  return useQueries({
    queries: ranges.map((range) => ({
      queryKey: [...qk.agendaMy(), range.start, range.end],
      queryFn: (): Promise<AgendaDto> => agendaService.my(range).then((response) => response.data),
      staleTime: 60 * 1000,
    })),
  });
}
