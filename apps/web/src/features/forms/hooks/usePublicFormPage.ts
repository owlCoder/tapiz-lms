import { useEffect, useState } from "react";
import type { Form } from "../models";
import { formService } from "@tapizlabs/sdk/forms";
import type { PublicFormAnswers, PublicFormErrors } from "../components/public-form";
import { evaluateCondition, getPublicFormStatus, isValidPublicForm } from "../components/public-form";

type UsePublicFormPageOptions = {
  requiredMessage: string;
  submitErrorMessage: string;
  token?: string;
};

export function usePublicFormPage({ requiredMessage, submitErrorMessage, token }: UsePublicFormPageOptions) {
  const [form, setForm] = useState<Form | null>(null);
  const [loading, setLoading] = useState(Boolean(token));
  const [notFound, setNotFound] = useState(!token);
  const [answers, setAnswers] = useState<PublicFormAnswers>({});
  const [errors, setErrors] = useState<PublicFormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    if (!token) return;

    formService
      .getPublic(token)
      .then((response) => {
        if (isValidPublicForm(response.data)) setForm(response.data);
        else setNotFound(true);
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [token]);

  const setAnswer = (questionId: number, value: string | string[]) => {
    setAnswers((current) => ({ ...current, [questionId]: value }));
    if (errors[questionId]) {
      setErrors((current) => {
        const next = { ...current };
        delete next[questionId];
        return next;
      });
    }
  };

  const validate = () => {
    if (!form) return false;
    const nextErrors: PublicFormErrors = {};
    for (const question of form.questions ?? []) {
      if (!question.required || !question.id || !evaluateCondition(question.condition, answers)) continue;
      const value = answers[question.id];
      if (!value || (Array.isArray(value) ? value.length === 0 : value.trim() === "")) {
        nextErrors[question.id] = requiredMessage;
      }
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate() || !token) return;
    setSubmitting(true);
    setSubmitError("");
    try {
      await formService.submitPublic(token, answers);
      setSubmitted(true);
    } catch {
      setSubmitError(submitErrorMessage);
    } finally {
      setSubmitting(false);
    }
  };

  return {
    answers,
    errors,
    form,
    formStatus: form ? getPublicFormStatus(form) : "closed",
    loading,
    notFound,
    submitted,
    submitting,
    submitError,
    handleSubmit,
    setAnswer,
  };
}
