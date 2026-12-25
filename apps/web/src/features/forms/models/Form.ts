import { FormQuestion } from "./FormQuestion";

/** Effective permission the current assistant has on a form. owner > edit > view. */
type FormPermission = "owner" | "edit" | "view";
/** Permission granted when sharing. */
export type FormSharePermission = "view" | "edit";

export interface Form {
  id: number;
  assistantId: number;
  title: string;
  description: string | null;
  publicToken: string;
  isActive: boolean;
  isResultsPublic: boolean;
  openAt?: string | null;
  closeAt?: string | null;
  createdAt: string;
  updatedAt?: string;
  responses?: number;
  subjectId: number | null;
  permission: FormPermission;
  questions?: FormQuestion[];
}
