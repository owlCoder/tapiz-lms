import { useState } from "react";
import {
  Mail, Edit, Book, Trophy, Calendar, BarChart, Clipboard, CheckCircle,
  Lock, Bell, Clock, RefreshCw,
} from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";

type CaptchaIcon = {
  id: string;
  icon: React.ReactNode;
};

const ALL_ICONS: CaptchaIcon[] = [
  { id: "pencil",     icon: <Edit size={28}      className="w-7 h-7" /> },
  { id: "book",       icon: <Book size={28}      className="w-7 h-7" /> },
  { id: "graduation", icon: <Trophy size={28}    className="w-7 h-7" /> },
  { id: "calendar",   icon: <Calendar size={28}  className="w-7 h-7" /> },
  { id: "chart",      icon: <BarChart size={28}  className="w-7 h-7" /> },
  { id: "clipboard",  icon: <Clipboard size={28} className="w-7 h-7" /> },
  { id: "mail",       icon: <Mail size={28}      className="w-7 h-7" /> },
  { id: "lock",       icon: <Lock size={28}      className="w-7 h-7" /> },
  { id: "bell",       icon: <Bell size={28}      className="w-7 h-7" /> },
  { id: "clock",      icon: <Clock size={28}     className="w-7 h-7" /> },
];

/** Unbiased Fisher–Yates shuffle (Array.sort with a random comparator is biased). */
function shuffle<T>(arr: T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function buildCaptcha() {
  const shuffled = shuffle(ALL_ICONS);
  const target = shuffled[0];
  const displayed = shuffle(shuffled.slice(0, 4));
  return { target, displayed };
}

interface Props {
  onVerified: () => void;
}

export function TapizCaptcha({ onVerified }: Props) {
  const { t } = useNamespace("auth");
  const [challenge, setChallenge] = useState(() => buildCaptcha());
  const [selected, setSelected] = useState<string | null>(null);
  const [verified, setVerified] = useState(false);
  const [wrongAnim, setWrongAnim] = useState(false);

  const regenerate = () => {
    if (verified) return;
    setSelected(null);
    setChallenge(buildCaptcha());
  };

  const handleSelect = (id: string) => {
    if (verified || wrongAnim) return;
    setSelected(id);
    if (id === challenge.target.id) {
      setVerified(true);
      onVerified();
    } else {
      setWrongAnim(true);
      setTimeout(() => {
        setWrongAnim(false);
        setSelected(null);
        setChallenge(buildCaptcha());
      }, 700);
    }
  };

  return (
    <div
      className="rounded-xl border border-border bg-ink-100 p-4"
      style={{ animation: "var(--animate-fade-in-up)", animationDelay: "260ms" }}
    >
      <div className="mb-1 flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-txt-2">
          {t("captcha.title")}
        </p>
        {!verified && (
          <button
            type="button"
            onClick={regenerate}
            title={t("captcha.footer")}
            className="flex h-6 w-6 items-center justify-center rounded-md text-txt-4 transition-colors hover:bg-ink-200 hover:text-txt-2"
          >
            <RefreshCw size={13} />
          </button>
        )}
      </div>
      {verified ? (
        <div className="flex items-center gap-2 py-2 text-good">
          <CheckCircle size={20} />
          <span className="text-sm font-medium">{t("captcha.verified")}</span>
        </div>
      ) : (
        <>
          <p className="text-sm text-txt-1 mb-3">
            {t("captcha.prompt")}{" "}
            <span className="font-bold text-primary-300">{t(`captcha.icons.${challenge.target.id}`)}</span>
          </p>
          <div
            className={`grid grid-cols-4 gap-2 ${wrongAnim ? "shake-captcha" : ""}`}
            style={wrongAnim ? { animation: "var(--animate-shake)" } : undefined}
          >
            {challenge.displayed.map((icon) => {
              const isSelected = selected === icon.id;
              const isWrong = isSelected && !verified;
              return (
                // Recognition happens by glyph alone - no visible caption that would
                // hand out the answer; the accessible name stays for screen readers.
                <button
                  key={icon.id}
                  type="button"
                  onClick={() => handleSelect(icon.id)}
                  aria-label={t(`captcha.icons.${icon.id}`)}
                  className={`flex items-center justify-center rounded-lg border-2 p-3.5 transition-all duration-150 cursor-pointer
                    ${isWrong
                      ? "border-warn/40 bg-warn/10 text-warn"
                      : "border-border bg-ink-100 text-txt-2 hover:border-primary-400 hover:bg-(--tapiz-selected-soft) hover:text-txt-1"
                    }`}
                >
                  <div className="text-current">{icon.icon}</div>
                </button>
              );
            })}
          </div>
          <p className="text-2xs text-txt-3 mt-2">
            {t("captcha.footer")}
          </p>
        </>
      )}
    </div>
  );
}
