import { Book, Users, Calendar, QrCode, ChevronRight } from "../../../../shared/components/icons";

export function WelcomeStep({ onNext }: { onNext: () => void }) {
  const features = [
    { icon: Book, label: "Predmeti", desc: "Organizujte nastavu po predmetima" },
    { icon: Users, label: "Studenti", desc: "Upravljajte studentima i upisom" },
    { icon: Calendar, label: "Termini i prisustvo", desc: "Pratite prisustvo po terminima" },
    { icon: QrCode, label: "QR skeniranje", desc: "Brza evidencija prisustva" },
  ];

  return (
    <div className="space-y-6">
      <div className="rounded-xl bg-primary-50 border border-primary-100 p-5">
        <p className="text-sm text-primary-800 leading-relaxed">
          Tapiz je platforma za evidenciju i analitiku prisustva studenata.
          Ovaj vodič provodi vas kroz osnovna podešavanja za prvi predmet.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {features.map(({ icon: Icon, label, desc }) => (
          <div key={label} className="p-3 rounded-xl bg-gray-50 border border-gray-100">
            <div className="flex items-center gap-2 mb-1">
              <Icon size={14} className="text-primary-600 shrink-0" />
              <p className="text-xs font-semibold text-gray-800">{label}</p>
            </div>
            <p className="text-[10px] text-gray-500 leading-snug">{desc}</p>
          </div>
        ))}
      </div>

      <button
        onClick={onNext}
        className="btn-primary w-full flex items-center justify-center gap-2"
      >
        Pokrenite Tapiz vodič <ChevronRight size={16} />
      </button>
    </div>
  );
}