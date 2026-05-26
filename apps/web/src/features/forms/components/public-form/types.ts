export type PublicFormAnswer = string | string[];
export type PublicFormAnswers = Record<string, PublicFormAnswer>;
export type PublicFormErrors = Record<string, string>;
export type PublicFormStatus = "open" | "not-yet-open" | "closed";
