// Public survey form page accessible via a token link without authentication.
import { useTranslation } from "react-i18next";
import { useParams } from "react-router-dom";
import {
  PublicFormContent,
  PublicFormLoading,
  PublicFormUnavailable,
  usePublicFormPage,
} from "../../features/forms";

export default function PublicFormPage() {
  const { t } = useTranslation("forms");
  const { token } = useParams<{ token: string }>();
  const publicForm = usePublicFormPage({
    token,
    requiredMessage: t("public.requiredField"),
    submitErrorMessage: t("public.submitError"),
  });

  if (publicForm.loading) return <PublicFormLoading />;

  if (publicForm.notFound || !publicForm.form) {
    return (
      <PublicFormUnavailable
        title={t("public.unavailableTitle")}
        message={t("public.unavailableMessage")}
      />
    );
  }

  if (publicForm.formStatus === "not-yet-open" || publicForm.formStatus === "closed") {
    return (
      <PublicFormUnavailable
        variant="warning"
        status={publicForm.formStatus}
        openAt={publicForm.form.openAt ?? undefined}
        title={t("public.closedTitle")}
        message={publicForm.formStatus === "not-yet-open"
          ? t("public.opensAt")
          : t("public.closedMessage")}
      />
    );
  }

  if (publicForm.submitted) {
    return (
      <PublicFormUnavailable
        variant="success"
        title={t("public.thankYou")}
        message={t("public.submitSuccess")}
      />
    );
  }

  return (
    <PublicFormContent
      answers={publicForm.answers}
      errors={publicForm.errors}
      form={publicForm.form}
      numberPlaceholder={t("public.numberPlaceholder")}
      selectPlaceholder={t("public.selectPlaceholder")}
      submitError={publicForm.submitError}
      submitLabel={t("public.submit")}
      submitting={publicForm.submitting}
      submittingLabel={t("public.submitting")}
      textPlaceholder={t("public.textPlaceholder")}
      openUntilLabel={t("public.openUntil")}
      onAnswerChange={publicForm.setAnswer}
      onSubmit={publicForm.handleSubmit}
    />
  );
}
