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
        message: `${occurrenceIds.length} termin(a) nema nijednu odgovarajuću salu/slot (kapacitet, tip sale, ili dostupnost nastavnika/sale isključuju sve opcije).`,
        entityIds: occurrenceIds,
        suggestions: [
          "Proveriti da li postoji sala odgovarajućeg tipa i kapaciteta",
          "Proveriti dostupnost nastavnika za ovaj predmet",
          "Razmotriti dozvoljavanje dodatnih termina (npr. subota)",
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
        message: "Dva zaključana termina zauzimaju isti slot/salu — regeneracija ne može da ih razdvoji.",
        entityIds: occurrenceIds,
        suggestions: ["Otključati jedan od termina ili mu ručno promeniti salu/vreme pre ponovnog generisanja"],
      });
    }
  }

  return diagnostics;
}

/** Wraps a raw HiGHS `infeasible` result when no static check explains it. */
export function buildFallbackDiagnostic(): SolverDiagnostic[] {
  return [{
    code: "SOLVER_INFEASIBLE",
    message: "Rešenje nije pronađeno — previše ograničenja se sudara (sale, nastavnici, ili grupe). Pokušajte da oslobodite zaključane termine ili smanjite broj zahteva.",
    entityIds: [],
    suggestions: [
      "Otključati neke termine i pokušati ponovo",
      "Smanjiti broj traženih grupa po predmetu",
      "Dodati dodatne sale ili proširiti dostupnost nastavnika",
    ],
  }];
}
