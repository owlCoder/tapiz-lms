import type { SolverActivity, SolverDiagnostic } from "./TimetableOptimizer";

/**
 * Static pre-solve checks — run before ever invoking HiGHS. These catch the most common
 * infeasibility causes with a precise, attributable message instead of a generic "no solution"
 * from the solver. If none of these fire and HiGHS still reports infeasible, the caller falls
 * back to reporting the raw solver diagnostics (see `buildFallbackDiagnostic` below) — a full
 * constraint-relaxation search loop is left as a documented follow-up (see plan's "explicitly
 * out of scope" section), not silently promised and skipped.
 */
export function runStaticDiagnostics(activities: SolverActivity[], unplaceable: string[]): SolverDiagnostic[] {
  const diagnostics: SolverDiagnostic[] = [];

  if (unplaceable.length > 0) {
    const bySubject = new Map<string, string[]>();
    for (const occurrenceId of unplaceable) {
      const activity = activities.find((a) => a.occurrenceId === occurrenceId);
      const key = activity ? `${activity.subjectId}:${activity.sessionType}` : occurrenceId;
      const list = bySubject.get(key) ?? [];
      list.push(occurrenceId);
      bySubject.set(key, list);
    }
    for (const [, occurrenceIds] of bySubject) {
      diagnostics.push({
        code: "NO_CANDIDATE_SLOT",
        message: `Za ${occurrenceIds.length === 1 ? "jedan termin" : occurrenceIds.length + " termina"} ne postoji nijedna odgovarajuća prostorija ni vreme. Kapacitet, tip prostorije ili dostupnost nastavnika isključuju sve opcije.`,
        entityIds: occurrenceIds,
        suggestions: [
          "Proverite da li postoji prostorija odgovarajućeg tipa i kapaciteta",
          "Proverite dostupnost nastavnika za ovaj predmet",
          "Razmotrite dozvoljavanje dodatnih termina (npr. subota)",
        ],
      });
    }
  }

  const lockedByActivity = new Map(activities.filter((a) => a.locked).map((a) => [a.occurrenceId, a.locked!]));
  const lockedSlots = new Map<string, string[]>();
  for (const [occurrenceId, locked] of lockedByActivity) {
    const key = `${locked.slotId}::${locked.roomId ?? "none"}`;
    const list = lockedSlots.get(key) ?? [];
    list.push(occurrenceId);
    lockedSlots.set(key, list);
  }
  for (const [, occurrenceIds] of lockedSlots) {
    if (occurrenceIds.length > 1) {
      diagnostics.push({
        code: "LOCKED_ENTRY_CONFLICT",
        message: "Dva zaključana termina zauzimaju istu prostoriju u isto vreme. Ponovno generisanje ne može da ih razdvoji.",
        entityIds: occurrenceIds,
        suggestions: ["Otključajte jedan od termina ili mu ručno promenite prostoriju i vreme pre ponovnog generisanja"],
      });
    }
  }

  return diagnostics;
}

/** Wraps a raw HiGHS `infeasible` result when no static check explains it. */
export function buildFallbackDiagnostic(): SolverDiagnostic[] {
  return [{
    code: "SOLVER_INFEASIBLE",
    message: "Raspored nije pronađen. Previše ograničenja se sudara (prostorije, nastavnici ili grupe). Oslobodite zaključane termine ili smanjite broj zahteva.",
    entityIds: [],
    suggestions: [
      "Otključajte neke termine i pokušajte ponovo",
      "Smanjite broj traženih grupa po predmetu",
      "Dodajte prostorije ili proširite dostupnost nastavnika",
    ],
  }];
}
