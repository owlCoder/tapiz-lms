import { Session } from "../models/sessions/Session";

export interface DataState {
  loading: boolean;
  sessions: Session[];
  pageSearch: string;
}

export type DataAction =
  | { type: "FETCH_START" }
  | { type: "FETCH_SUCCESS"; payload: Session[] }
  | { type: "FETCH_ERROR" }
  | { type: "SET_PAGE_SEARCH"; payload: string };
