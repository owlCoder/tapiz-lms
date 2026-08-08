import { useQuery } from "@tanstack/react-query";
import { agendaService } from "@tapizlabs/sdk/agenda";
import type { AgendaDto } from "@tapizlabs/sdk/contracts";
import { qk } from "@/shared/queryKeys";

export function useMyAgenda() {
  return useQuery<AgendaDto>({ queryKey: qk.agendaMy(), queryFn: () => agendaService.my().then((response) => response.data) });
}
