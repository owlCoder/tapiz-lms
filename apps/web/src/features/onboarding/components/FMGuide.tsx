import { createPortal } from "react-dom";
import { X, Users, ActivityMenu, Layers, Shield, FingerprintIcon } from "../../../shared/components/icons";

interface Props { open: boolean; onClose: () => void; }

const SECTIONS = [
  { icon: <Users size={16} />, title: "Asistenti", desc: "Upravljajte nastavnim osobljem: dodajte nove asistente, uređujte podatke i aktivirajte/deaktivirajte naloge." },
  { icon: <ActivityMenu size={16} />, title: "Studenti", desc: "Pregledajte studente na vašem fakultetu, aktivirajte ih i deaktivirajte po potrebi." },
  { icon: <Layers size={16} />, title: "Departmani i katedre", desc: "Organizujte strukturu fakulteta — kreirajte departmane i katedre kojima se dodeljuju asistenti." },
  { icon: <Shield size={16} />, title: "Bezbednost naloga", desc: "Vaš nalog zahteva dvofaktorsku autentifikaciju (TOTP). Čuvajte kôdove za oporavak na sigurnom mestu." },
  { icon: <FingerprintIcon size={16} />, title: "Podešavanja", desc: "Promenite lične podatke, lozinku ili pregledajte aktivne sesije u sekciji Podešavanja." },
];

export function FMGuide({ open, onClose }: Props) {
  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 px-4" style={{ background: "rgba(0,0,0,0.7)" }}>
      <div className="w-full max-w-lg bg-ink-200 border border-border flex flex-col" style={{ maxHeight: "80vh" }}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-border shrink-0">
          <div>
            <div className="font-mono text-[9px] tracking-[.18em] uppercase text-primary-300 mb-0.5">TAPIZ LMS · FACULTY MANAGER</div>
            <div className="font-display font-bold text-sm text-txt-1">eUputstvo — Panel menadžera fakulteta</div>
          </div>
          <button onClick={onClose} className="text-txt-4 hover:text-txt-1 bg-none border-none cursor-pointer p-1">
            <X size={18} />
          </button>
        </div>

        <div className="overflow-y-auto p-5 space-y-4">
          <p className="font-mono text-xs text-txt-3 leading-relaxed">
            Kao menadžer fakulteta upravljate osobljem i studentima unutar vašeg fakulteta. Ispod je pregled ključnih funkcija.
          </p>

          {SECTIONS.map(({ icon, title, desc }) => (
            <div key={title} className="flex gap-3 p-3.5 border border-border bg-ink-300">
              <div className="w-8 h-8 bg-ink-400 border border-border-hi flex items-center justify-center text-primary-300 shrink-0">
                {icon}
              </div>
              <div>
                <div className="font-display font-semibold text-sm text-txt-1 mb-0.5">{title}</div>
                <div className="font-mono text-[11px] text-txt-3 leading-relaxed">{desc}</div>
              </div>
            </div>
          ))}

          <div className="border border-warn/40 bg-warn/5 p-3.5">
            <div className="font-mono text-[10px] tracking-[.1em] uppercase text-warn mb-1">Napomena</div>
            <p className="font-mono text-[11px] text-txt-3 leading-relaxed">
              Akcije koje vršite primenjuju se isključivo na asistente i studente vašeg fakulteta. Za promene na nivou institucije obratite se super administratoru.
            </p>
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-border shrink-0">
          <button onClick={onClose} className="btn-secondary w-full text-sm">Zatvori</button>
        </div>
      </div>
    </div>,
    document.body
  );
}
