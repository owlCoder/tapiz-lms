// Settings section that checks for and applies app updates.
import { useState, useCallback } from "react";
import { Book, CheckCircle, Info, RefreshCw } from "../../icons";
import { Card } from "./AccountSection";

declare const __APP_VERSION__: string;
const APP_VERSION = __APP_VERSION__;
const RELEASE_DATE = "25.04.2026";
const RELEASE_NAME = "R.2";

const LATEST_FEATURES = [
  { icon: Book, text: "Nova arhitektura i UI/UX" },
];

export function UpdateCheckPage() {
  const [status, setStatus] = useState<"idle" | "checking" | "success">("idle");
  const [progress, setProgress] = useState(0);

  const startCheck = useCallback(() => {
    setStatus("checking");
    setProgress(0);

    const duration = Math.floor(Math.random() * 7000) + 3000;
    const startTime = Date.now();

    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const percent = Math.min((elapsed / duration) * 100, 99);
      setProgress(percent);
    }, 50);

    setTimeout(() => {
      clearInterval(interval);
      setProgress(100);
      setStatus("success");
    }, duration);
  }, []);

  return (
    <Card className="p-6 flex flex-col items-center justify-center text-center animate-fade-in-up">
      <div className="w-full max-w-lg">
        {/* Icon */}
        <div className="flex justify-center mb-5">
          <div
            className={`relative w-20 h-20 rounded-full flex items-center justify-center transition-all duration-300 bg-primary-100 text-primary-700`}
          >
            {status === "success" ? (
              <CheckCircle className="w-10 h-10 animate-scale-in" />
            ) : (
              <RefreshCw
                className={`w-10 h-10 ${status === "checking" ? "animate-spin" : ""}`}
              />
            )}
          </div>
        </div>

        {/* Title */}
        <h2 className="text-xl font-bold text-gray-900 mb-2">
          {status === "success"
            ? "Aplikacija je ažurna"
            : "Provera ažuriranja"}
        </h2>

        {/* Description */}
        <p className="text-sm text-gray-600 mb-6">
          {status === "idle" && (
            <>
              Redovnim ažuriranjem Tapiz sistema obezbeđujete najnovije bezbednosne zakrpe,
              optimizacije performansi i poboljšanja korisničkog iskustva.
              <br /><br />
              Kliknite na dugme da proverite da li je dostupna nova verzija.
            </>
          )}
          {status === "checking" && "Provera servera za najnoviju verziju..."}
          {status === "success" && "Već koristite poslednju dostupnu verziju Tapiz."}
        </p>

        {/* Progress bar */}
        {status === "checking" && (
          <div className="w-full bg-gray-200 rounded-full h-2.5 mb-6 overflow-hidden shadow-inner">
            <div
              className="bg-primary-600 h-2.5 rounded-full transition-all duration-75 ease-linear"
              style={{ width: `${progress}%` }}
            />
          </div>
        )}

        {/* Success details */}
        {status === "success" && (
          <div className="mt-6 space-y-4 animate-fade-in-up">
            <div className="card p-4 text-left">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-lg bg-primary-100 flex items-center justify-center">
                  <Info className="w-5 h-5 text-primary-700" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-gray-900">
                      Verzija {APP_VERSION}
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-primary-100 text-primary-700 font-medium">
                      {RELEASE_NAME}
                    </span>
                  </div>
                  <p className="text-xs text-gray-600 mt-0.5">
                    Objavljeno: {RELEASE_DATE}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Šta je novo
                </p>
                <ul className="space-y-2.5">
                  {LATEST_FEATURES.map((feature, idx) => {
                    const Icon = feature.icon;
                    return (
                      <li key={idx} className="flex items-start gap-3">
                        <Icon className="w-4 h-4 text-primary-600 mt-0.5 shrink-0" />
                        <span className="text-sm text-gray-800 leading-relaxed">
                          {feature.text}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* Button */}
        <div className={`${status === "idle" ? "mt-14" : "mt-4"}`}>
          <button
            onClick={startCheck}
            disabled={status === "checking"}
            className={`
              w-full btn-primary justify-center! gap-2 py-3! rounded-xl!
              transition-all duration-200
              ${status === "checking"
                ? "opacity-60 cursor-not-allowed bg-gray-400! shadow-none!"
                : "active:scale-[0.98]"
              }
            `}
          >
            {status === "checking" ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                Provera u toku...
              </>
            ) : (
              <>
                <RefreshCw className="w-4 h-4" />
                Provera ažuriranja
              </>
            )}
          </button>
        </div>
      </div>
    </Card>
  );
}