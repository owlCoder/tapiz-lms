// Step-by-step passkey enrolment: name the key, choose where it lives, then confirm.
import { useState } from "react";
import { ArrowLeft, ArrowRight, Button, Check, FormError, Key, Laptop, Smartphone, X } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";

type Step = "name" | "place" | "confirm";
type Placement = "this-device" | "phone";

interface Props {
  busy: boolean;
  error: string | null;
  onRegister: (label: string) => void | Promise<void>;
  onErrorClear: () => void;
  onCancel: () => void;
}

/**
 * The browser shows its own system prompt, but it appears with no lead-up and offers a phone
 * option whose extra requirements (both devices nearby, Bluetooth on) it never states. Walking
 * through naming and placement first means the system prompt arrives expected rather than as an
 * interruption, and the phone path gets its caveats before the QR code rather than after it fails.
 */
export function PasskeySetupWizard({ busy, error, onRegister, onErrorClear, onCancel }: Props) {
  const { t } = useNamespace("dashboard");
  const [step, setStep] = useState<Step>("name");
  const [label, setLabel] = useState("");
  const [placement, setPlacement] = useState<Placement>("this-device");

  const STEPS: { id: Step; label: string }[] = [
    { id: "name", label: t("passkeys.wizard.stepName") },
    { id: "place", label: t("passkeys.wizard.stepPlace") },
    { id: "confirm", label: t("passkeys.wizard.stepConfirm") },
  ];
  const stepIndex = STEPS.findIndex((s) => s.id === step);
  const trimmed = label.trim();

  return (
    <div>
      <ol className="grid grid-cols-3 gap-1.5 rounded-2xl border border-border/70 bg-ink-100/45 p-1.5">
        {STEPS.map((s, i) => (
          <li
            key={s.id}
            aria-current={i === stepIndex ? "step" : undefined}
            className={`flex min-h-12 items-center gap-2 rounded-xl px-2.5 transition-[background-color,color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none sm:px-4 ${
              i === stepIndex ? "bg-ink-000 text-txt-1 shadow-sm" : "text-txt-3"
            }`}
          >
            <span
              aria-current={i === stepIndex ? "step" : undefined}
              className={`grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold transition-colors duration-300 motion-reduce:transition-none ${
                i < stepIndex
                  ? "bg-(--tapiz-selected) text-(--tapiz-selected-fg)"
                  : i === stepIndex
                    ? "bg-(--tapiz-bg-surface-muted) text-txt-2 ring-1 ring-(--tapiz-selected-border)"
                    : "bg-ink-200/70 text-txt-3"
              }`}
            >
              {i < stepIndex ? <Check size={12} /> : i + 1}
            </span>
            <span className="hidden truncate text-xs font-semibold sm:block">
              {s.label}
            </span>
          </li>
        ))}
      </ol>

      <div
        key={step}
        className="mt-4 border-t border-border/60 pt-5 animate-fade-in motion-reduce:animate-none sm:pt-6"
      >
        {step === "name" && (
        <div className="grid gap-5 lg:grid-cols-[minmax(13rem,0.32fr)_minmax(0,1fr)] lg:gap-8">
          <p className="text-xs-plus leading-relaxed text-txt-2">{t("passkeys.wizard.nameHelp")}</p>
          <div className="min-w-0">
            <label htmlFor="passkey-label" className="sr-only">
              {t("passkeys.wizard.stepName")}
            </label>
            <input
              id="passkey-label"
              value={label}
              autoFocus
              onChange={(e) => { setLabel(e.target.value); onErrorClear(); }}
              onKeyDown={(e) => { if (e.key === "Enter" && trimmed) setStep("place"); }}
              maxLength={100}
              placeholder={t("passkeys.labelPlaceholder")}
              className="min-h-12 w-full rounded-xl border border-border-hi bg-ink-000/65 px-4 text-sm text-txt-1 outline-none transition-[border-color,box-shadow] duration-200 focus:border-txt-1 focus-visible:ring-2 focus-visible:ring-primary-300/35 motion-reduce:transition-none"
            />
            <div className="mt-4 flex flex-col-reverse gap-2 border-t border-border/55 pt-4 sm:flex-row sm:justify-end">
              <Button className="w-full sm:w-auto sm:min-w-36" variant="secondary" icon={<X size={14} />} onClick={onCancel}>
                {t("passkeys.wizard.cancel")}
              </Button>
              <Button className="w-full sm:w-auto sm:min-w-40" variant="primary" iconRight={<ArrowRight size={14} />} disabled={!trimmed} onClick={() => setStep("place")}>
                {t("passkeys.wizard.next")}
              </Button>
            </div>
          </div>
        </div>
      )}

      {step === "place" && (
        <div className="grid gap-5 lg:grid-cols-[minmax(13rem,0.32fr)_minmax(0,1fr)] lg:gap-8">
          <p className="text-xs-plus leading-relaxed text-txt-2">{t("passkeys.wizard.placeHelp")}</p>

          <div className="min-w-0">
            <div role="radiogroup" aria-label={t("passkeys.wizard.stepPlace")} className="grid gap-3 md:grid-cols-2">
            {(["this-device", "phone"] as const).map((option) => {
              const active = placement === option;
              return (
                <button
                  key={option}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setPlacement(option)}
                  className={`flex items-start gap-3 rounded-xl border p-3 text-left transition-colors motion-reduce:transition-none focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-300/65 focus-visible:ring-offset-2 focus-visible:ring-offset-ink-100 ${
                    active
                      ? "border-(--tapiz-selected-border) bg-(--tapiz-selected-soft)"
                      : "border-border/55 bg-ink-200/40 hover:border-border"
                  }`}
                >
                  <span
                    className={`grid size-9 shrink-0 place-items-center rounded-lg ${
                      active ? "bg-(--tapiz-bg-surface-muted) text-txt-2" : "bg-ink-300/70 text-txt-4"
                    }`}
                  >
                    {option === "phone" ? <Smartphone size={16} /> : <Laptop size={16} />}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-txt-1">
                      {option === "phone" ? t("passkeys.wizard.phoneTitle") : t("passkeys.wizard.thisDeviceTitle")}
                    </span>
                    <span className="mt-0.5 block text-xs-plus leading-snug text-txt-2">
                      {option === "phone" ? t("passkeys.wizard.phoneDesc") : t("passkeys.wizard.thisDeviceDesc")}
                    </span>
                  </span>
                </button>
              );
            })}
            </div>

            <div className="mt-4 flex flex-col-reverse gap-2 border-t border-border/55 pt-4 sm:flex-row sm:justify-end">
              <Button className="w-full sm:w-auto sm:min-w-36" variant="secondary" icon={<ArrowLeft size={14} />} onClick={() => setStep("name")}>
                {t("passkeys.wizard.back")}
              </Button>
              <Button className="w-full sm:w-auto sm:min-w-40" variant="primary" iconRight={<ArrowRight size={14} />} onClick={() => setStep("confirm")}>
                {t("passkeys.wizard.next")}
              </Button>
            </div>
          </div>
        </div>
      )}

      {step === "confirm" && (
        <div className="grid gap-5 lg:grid-cols-[minmax(13rem,0.32fr)_minmax(0,1fr)] lg:gap-8">
          <p className="text-xs-plus leading-relaxed text-txt-2">
            {placement === "phone" ? t("passkeys.wizard.confirmPhone") : t("passkeys.wizard.confirmThisDevice")}
          </p>
          <div className="min-w-0">
            <div className="flex items-start gap-3 rounded-xl border border-border/55 bg-ink-200/40 p-3">
              <span className="tapiz-icon-tile grid size-9 shrink-0 place-items-center rounded-lg">
                <Key size={16} />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium text-txt-1">{trimmed}</span>
                <span className="mt-0.5 block text-xs-plus leading-snug text-txt-2">
                  {placement === "phone" ? t("passkeys.wizard.phoneTitle") : t("passkeys.wizard.thisDeviceTitle")}
                </span>
              </span>
            </div>

            {error ? <FormError message={error} /> : null}

            <div className="mt-4 flex flex-col-reverse gap-2 border-t border-border/55 pt-4 sm:flex-row sm:justify-end">
              <Button className="w-full sm:w-auto sm:min-w-36" variant="secondary" icon={<ArrowLeft size={14} />} disabled={busy} onClick={() => setStep("place")}>
                {t("passkeys.wizard.back")}
              </Button>
              <Button className="w-full sm:w-auto sm:min-w-44" variant="primary" icon={<Key size={14} />} disabled={busy} onClick={() => void onRegister(trimmed)}>
                {busy ? t("passkeys.adding") : t("passkeys.wizard.create")}
              </Button>
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
