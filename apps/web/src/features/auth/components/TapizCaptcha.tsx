import { useState } from "react";
import {
  Mail,
  Edit,
  Book,
  Trophy,
  Calendar,
  BarChart,
  Clipboard,
  CheckCircle,
} from "../../../shared/components/icons";

type CaptchaIcon = {
  id: string;
  label: string;
  icon: React.ReactNode;
};

const ALL_ICONS: CaptchaIcon[] = [
  { id: "pencil",     label: "Olovka",   icon: <Edit size={28}      className="w-7 h-7" /> },
  { id: "book",       label: "Knjiga",   icon: <Book size={28}      className="w-7 h-7" /> },
  { id: "graduation", label: "Trofej",   icon: <Trophy size={28}    className="w-7 h-7" /> },
  { id: "calendar",   label: "Kalendar", icon: <Calendar size={28}  className="w-7 h-7" /> },
  { id: "chart",      label: "Grafikon", icon: <BarChart size={28}  className="w-7 h-7" /> },
  { id: "clipboard",  label: "Tabla",    icon: <Clipboard size={28} className="w-7 h-7" /> },
  { id: "mail",       label: "Pošta",    icon: <Mail size={28}      className="w-7 h-7" /> },
];

function shuffle<T>(arr: T[]): T[] {
  return [...arr].sort(() => Math.random() - 0.5);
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
  const [challenge, setChallenge] = useState(() => buildCaptcha());
  const [selected, setSelected] = useState<string | null>(null);
  const [verified, setVerified] = useState(false);
  const [wrongAnim, setWrongAnim] = useState(false);

  const handleSelect = (id: string) => {
    if (verified) return;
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
      className="rounded-xl border border-gray-200 bg-gray-50 p-4"
      style={{ animation: "var(--animate-fade-in-up)", animationDelay: "260ms" }}
    >
      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">
        Provera sigurnosti
      </p>
      {verified ? (
        <div className="flex items-center gap-2 py-2 text-green-600">
          <CheckCircle size={20} />
          <span className="text-sm font-medium">Verifikacija uspešna</span>
        </div>
      ) : (
        <>
          <p className="text-sm text-gray-700 mb-3">
            Izaberite:{" "}
            <span className="font-bold text-primary-700">{challenge.target.label}</span>
          </p>
          <div
            className={`grid grid-cols-4 gap-2 ${wrongAnim ? "shake-captcha" : ""}`}
            style={wrongAnim ? { animation: "var(--animate-shake)" } : undefined}
          >
            {challenge.displayed.map((icon) => {
              const isSelected = selected === icon.id;
              const isWrong = isSelected && !verified;
              return (
                <button
                  key={icon.id}
                  type="button"
                  onClick={() => handleSelect(icon.id)}
                  className={`flex flex-col items-center justify-center gap-1 rounded-lg border-2 p-3 transition-all duration-150 cursor-pointer
                    ${isWrong
                      ? "border-red-400 bg-red-50 text-red-500"
                      : "border-gray-200 bg-white text-gray-600 hover:border-primary-400 hover:bg-primary-50 hover:text-primary-700"
                    }`}
                >
                  <div className="text-current">{icon.icon}</div>
                  <span className="text-[10px] font-medium leading-none text-center">{icon.label}</span>
                </button>
              );
            })}
          </div>
          <p className="text-[11px] text-gray-400 mt-2">
            Tapiz sistem verifikacije: Odaberite tačnu ikonu
          </p>
        </>
      )}
    </div>
  );
}
