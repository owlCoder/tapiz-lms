import { useEffect, useReducer } from "react";
import type { FormResponseStatsDto } from "../models/FormResponseStats";
import type { FormResponsesData } from "../models/FormResponsesData";
import { formService } from "@tapizlabs/sdk/resources/forms/formService";

type State =
  | { status: "loading" }
  | { status: "ok"; stats: FormResponseStatsDto; data: FormResponsesData | null }
  | { status: "error" };

type Action =
  | { type: "ok"; stats: FormResponseStatsDto; data: FormResponsesData | null }
  | { type: "error" };

function reducer(_: State, action: Action): State {
  if (action.type === "ok") return { status: "ok", stats: action.stats, data: action.data };
  return { status: "error" };
}

export function usePublicFormStats(token: string | undefined) {
  const [state, dispatch] = useReducer(reducer, { status: "loading" });

  useEffect(() => {
    if (!token) return;
    let active = true;

    void formService.getPublicResults(token)
      .then((res) => {
        if (active) dispatch({ type: "ok", stats: res.data.stats, data: res.data.data });
      })
      .catch(() => {
        if (active) dispatch({ type: "error" });
      });

    return () => { active = false; };
  }, [token]);

  return {
    stats: state.status === "ok" ? state.stats : null,
    data:  state.status === "ok" ? state.data  : null,
    loading: state.status === "loading",
    notFound: state.status === "error",
  };
}
