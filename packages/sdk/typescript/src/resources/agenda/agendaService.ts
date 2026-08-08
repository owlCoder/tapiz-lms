import apiClient from "../../client/apiClient";
import type { AgendaDto, AgendaRange } from "../../contracts/agenda/models/AgendaDto";

/** Student agenda facade. Kept hand-written until the next contract SDK regeneration. */
export const agendaService = {
  my: (range: AgendaRange = {}) => apiClient.get<AgendaDto>("/agenda/my", { params: range }),
};
