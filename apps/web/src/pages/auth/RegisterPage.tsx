import { useNamespace } from "../../i18n/useNamespace";
import { SEOHead } from "../../shared/components/seo/SEOHead";
import { useState } from "react";
import { Link } from "react-router-dom";

import { authService } from "@tapizlabs/sdk/auth";
import { STEPS, defaultForm, validateStep, generateEmail, type RegisterForm } from "../../utils/register";
import { AuthHeading, AuthLayout, PendingApprovalView, RegisterProgress, RegisterSidePanel, Step0StudyDetails, Step1, Step1Institution, Step2 } from "../../features/auth";
import { Check, ArrowLeft, ArrowRight, Faculty, GraduationCap, Lock, Shield, User } from "@tapizlabs/ui";
import { BotCheck, useBotCheck } from "../../features/auth/bot-check";
import { FormError } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";
import { useApiError } from "../../shared/hooks/useApiError";

const STEP_ICONS = [Faculty, GraduationCap, User, Shield];

export default function RegisterPage() {
  const { t } = useNamespace("auth");
  const { resolveApiError } = useApiError();
  const botCheck = useBotCheck();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<RegisterForm>(defaultForm);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const [emailManuallyEdited, setEmailManuallyEdited] = useState(false);
  const stepTitles = [t("register.steps.institution"), t("register.steps.study"), t("register.steps.personal"), t("register.steps.security")];
  const stepDescriptions = [
    t("register.stepDescriptions.institution"),
    t("register.stepDescriptions.study"),
    t("register.stepDescriptions.personal"),
    t("register.stepDescriptions.security"),
  ];

  const set = (k: string, v: string) => {
    setForm(p => {
      const next = { ...p, [k]: v };
      if (!emailManuallyEdited && ["lastName", "studyProgramShortName", "indexNumber", "enrollmentYear"].includes(k)) {
        const auto = generateEmail(
          k === "lastName" ? v : next.lastName,
          k === "studyProgramShortName" ? v : next.studyProgramShortName,
          k === "indexNumber" ? v : next.indexNumber,
          k === "enrollmentYear" ? v : next.enrollmentYear,
        );
        return { ...next, email: auto };
      }
      return next;
    });
  };

  const setEmail = (v: string) => {
    setEmailManuallyEdited(true);
    setForm(p => ({ ...p, email: v }));
  };


  const handleNext = () => { const err = validateStep(step, form); if (err) { setError(t(err)); return; } setError(""); setStep(s => s + 1); };
  const handleBack = () => { setError(""); setStep(s => s - 1); };

  const handleSubmit = async () => {
    const err = validateStep(3, form); if (err) { setError(t(err)); return; }
    setError(""); setLoading(true);
    try {
      const grupaNum = form.grupa.trim() ? parseInt(form.grupa) : null;
      const univId = form.universityId ? parseInt(form.universityId) : null;
      const facId = form.facultyId ? parseInt(form.facultyId) : null;
      await authService.register({ studyProgramId: parseInt(form.studyProgramId), indexNumber: parseInt(form.indexNumber), enrollmentYear: parseInt(form.enrollmentYear), lastName: form.lastName.trim(), firstName: form.firstName.trim(), email: form.email.trim().toLowerCase(), password: form.password, grupa: grupaNum, universityId: univId, facultyId: facId }, await botCheck.solution());
      setSuccess(true);
    } catch (err: unknown) {
      botCheck.renew();
      setError(resolveApiError(err, t("register.error"))); setLoading(false);
    }
  };

  if (success) return <PendingApprovalView t={t} />;

  const StepIcon = STEP_ICONS[step];
  const isLast = step === STEPS.length - 1;

  return (
    <>
    <SEOHead title="Registracija" description="Kreirajte nalog na Tapiz LMS platformi." canonical="/register" noIndex />
    <AuthLayout wide aside={<RegisterSidePanel step={step} stepsCount={STEPS.length} />}>
      <RegisterProgress step={step} total={STEPS.length} />
      <AuthHeading icon={<StepIcon size={22} />} title={stepTitles[step]} subtitle={stepDescriptions[step]} />

      <form
        noValidate
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (isLast) void handleSubmit();
          else handleNext();
        }}
      >
        <FormError message={error} />

        {step === 0 && <Step1Institution form={form} set={set} />}
        {step === 1 && <Step0StudyDetails form={form} set={set} />}
        {step === 2 && <Step1 form={form} set={set} setEmail={setEmail} />}
        {step === 3 && <Step2 form={form} set={set} />}
        {step === 3 && <BotCheck status={botCheck.status} onRetry={botCheck.renew} />}

        <div className="auth-actions">
          {step > 0 && (
            <Button type="button" variant="secondary" size="lg" onClick={handleBack} icon={<ArrowLeft size={16} />}>
              {t("register.back")}
            </Button>
          )}
          <div className="flex-1">
            {isLast ? (
              <Button type="submit" variant="primary" size="lg" fullWidth loading={loading} icon={<Check size={16} />}>
                {loading ? t("register.creating") : t("register.create")}
              </Button>
            ) : (
              <Button type="submit" variant="primary" size="lg" fullWidth iconRight={<ArrowRight size={16} />}>
                {t("register.next")}
              </Button>
            )}
          </div>
        </div>
      </form>

      <p className="auth-switch">
        {t("register.alreadyHaveAccount")}
        <Link to="/login" className="auth-textlink"><Lock size={15} />{t("register.signInLink")}</Link>
      </p>
    </AuthLayout>
    </>
  );
}
