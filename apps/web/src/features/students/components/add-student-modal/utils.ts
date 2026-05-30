import { generateEmail } from "../../../../utils/register";
import type { AddStudentForm, AddStudentPayload } from "./types";

export function createDefaultForm(): AddStudentForm {
  return {
    smer: "PR",
    indexNumber: "",
    enrollmentYear: String(new Date().getFullYear()),
    grupa: "",
    lastName: "",
    firstName: "",
    email: "",
    password: "",
  };
}

export function getAutoEmail(form: AddStudentForm) {
  return generateEmail(form.lastName, form.smer, form.indexNumber, form.enrollmentYear);
}

export function toPayload(form: AddStudentForm): AddStudentPayload {
  return {
    smer: form.smer,
    indexNumber: parseInt(form.indexNumber, 10),
    enrollmentYear: parseInt(form.enrollmentYear, 10),
    lastName: form.lastName.trim(),
    firstName: form.firstName.trim(),
    email: form.email.trim().toLowerCase(),
    password: form.password,
    grupa: form.grupa.trim() ? parseInt(form.grupa, 10) : null,
  };
}
