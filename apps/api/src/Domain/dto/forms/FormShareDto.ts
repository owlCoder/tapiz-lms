import { FormSharePermission } from "./FormPermission";

/** Payload to share a form with another assistant. */
export interface ShareFormDto {
  assistantId: number;
  permission: FormSharePermission;
}

/** A single assistant a form is shared with, for the owner's share list. */
export interface FormShareDto {
  assistantId: number;
  firstName: string;
  lastName: string;
  email: string;
  permission: FormSharePermission;
}
