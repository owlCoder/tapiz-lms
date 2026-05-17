import { ChevronRight } from "../../../../shared/components/icons";

export function StudentsStep({ subjectName, onNext }: { subjectName: string; onNext: () => void }) {
  const steps = [
    {
      step: "1",
      text: (
        <>
          Student se registruje na <strong>/register</strong> stranici koristeći broj indeksa, smer i godinu upisa.
        </>
      ),
    },
    {
      step: "2",
      text: (
        <>
          Otvorite <strong>Predmeti ? {subjectName} ? Upis studenta</strong> i unesite studenta ručno.
        </>
      ),
    },
    {
      step: "3",
      text: (
        <>
          Za pregled i upravljanje svim nalozima koristite <strong>Studenti ? Pregled</strong>.
        </>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="rounded-lg">
        {steps.map(({ step, text }) => (
          <div key={step} className="flex gap-3 p-4 bg-primary-50 rounded-lg mb-1.5">
            <div className="w-6 h-6 rounded-full bg-primary-100 text-primary-700 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
              {step}
            </div>
            <p className="text-sm text-gray-700 leading-relaxed">{text}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="p-3 rounded-xl bg-primary-50 border border-primary-100">
          <p className="text-xs font-semibold text-gray-700 mb-0.5">Registracija studenta</p>
          <p className="text-[10px] text-gray-500 font-mono">/register</p>
        </div>
        <div className="p-3 rounded-xl bg-primary-50 border border-primary-100">
          <p className="text-xs font-semibold text-gray-700 mb-0.5">Upis na predmet</p>
          <p className="text-[10px] text-gray-500">Predmeti ? Upis</p>
        </div>
      </div>

      <button onClick={onNext} className="btn-primary w-full flex items-center justify-center gap-2">
        Razumem, nastavi <ChevronRight size={16} />
      </button>
    </div>
  );
}