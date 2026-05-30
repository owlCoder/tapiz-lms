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
    submitErrorMessage: t("public.submitError", { defaultValue: "Greška pri slanju odgovora. Pokušajte ponovo." }),
  });

  if (publicForm.loading) return <PublicFormLoading />;

  if (publicForm.notFound || !publicForm.form) {
    return (
      <PublicFormUnavailable
        title={t("public.unavailableTitle", { defaultValue: "Forma nije dostupna" })}
        message={t("public.unavailableMessage", { defaultValue: "Ova forma ne postoji ili je deaktivirana." })}
      />
    );
  }

  if (publicForm.formStatus === "not-yet-open" || publicForm.formStatus === "closed") {
    return (
      <PublicFormUnavailable
        variant="warning"
        status={publicForm.formStatus}
        openAt={publicForm.form.openAt ?? undefined}
        title={t("public.closedTitle", { defaultValue: "Forma je zatvorena" })}
        message={publicForm.formStatus === "not-yet-open"
          ? t("public.opensAt", { defaultValue: "Forma se otvara" })
          : t("public.closedMessage", { defaultValue: "Ova forma trenutno ne prima odgovore." })}
      />
    );
  }

  if (publicForm.submitted) {
    return (
      <PublicFormUnavailable
        variant="success"
        title={t("public.thankYou", { defaultValue: "Hvala!" })}
        message={t("public.submitSuccess", { defaultValue: "Vaš odgovor je uspešno poslat." })}
      />
    );
  }

  return (
    <PublicFormContent
      answers={publicForm.answers}
      errors={publicForm.errors}
      form={publicForm.form}
      numberPlaceholder={t("public.numberPlaceholder")}
      selectPlaceholder={t("public.selectPlaceholder", { defaultValue: "— Izaberite opciju —" })}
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
