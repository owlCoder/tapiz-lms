import { useEffect, useReducer } from "react";
import type { FormResponseStatsDto } from "../models/FormResponseStats";
import { formService } from "../services/formService";

type State =
  | { status: "loading" }
  | { status: "ok"; stats: FormResponseStatsDto }
  | { status: "error" };

type Action =
  | { type: "ok"; stats: FormResponseStatsDto }
  | { type: "error" };

function reducer(_: State, action: Action): State {
  if (action.type === "ok") return { status: "ok", stats: action.stats };
  return { status: "error" };
}

export function usePublicFormStats(token: string | undefined) {
  const [state, dispatch] = useReducer(reducer, { status: "loading" });

  useEffect(() => {
    if (!token) return;
    let active = true;

    void formService.getPublicStats(token)
      .then((res) => { if (active) dispatch({ type: "ok", stats: res.data }); })
      .catch(() => { if (active) dispatch({ type: "error" }); });

    return () => { active = false; };
  }, [token]);

  return {
    stats: state.status === "ok" ? state.stats : null,
    loading: state.status === "loading",
    notFound: state.status === "error",
  };
}
