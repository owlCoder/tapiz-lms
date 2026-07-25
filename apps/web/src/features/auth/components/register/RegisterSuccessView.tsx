import { CheckCircle } from "@tapizlabs/ui";

interface RegisterSuccessViewProps {
  t: (key: string) => string;
}

export function RegisterSuccessView({ t }: RegisterSuccessViewProps) {
  return (
    <div className="min-h-screen bg-ink-100 flex items-center justify-center p-4">
      <div className="rounded-lg bg-ink-200 border border-border border-t-[3px] border-t-signal-400 p-[40px_32px] w-full max-w-100 text-center animate-scale-in">
        <div className="w-14 h-14 bg-signal-400 grid place-items-center mx-auto mb-5 text-black">
          <CheckCircle size={28} />
        </div>

        <div className="kicker text-primary-300 mb-2">{t("register.accountCreated")}</div>
        <h2 className="font-display text-2xl font-bold tracking-[-0.03em] mb-2 text-txt-1">{t("register.welcome")}</h2>
        <p className="text-xs-plus text-txt-2 mb-6">{t("register.successMessage")}</p>

        <div className="h-1 rounded-full bg-ink-400 relative overflow-hidden">
          <div className="absolute inset-0 bg-primary-300 animate-[progress-fill_2.8s_linear_both]" />
        </div>
      </div>
    </div>
  );
}

