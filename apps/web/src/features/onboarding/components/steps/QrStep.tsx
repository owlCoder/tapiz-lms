import { useNavigate } from "react-router-dom";
import { CheckCircle, QrCode, Users, Activity, X } from "../../../../shared/components/icons";

export function QrStep({ onFinish }: { onFinish: () => void }) {
  const navigate = useNavigate();

  return (
    <div className="space-y-5">
      <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-5">
        <div className="flex items-center gap-2 mb-3">
          <CheckCircle size={16} className="text-emerald-600" />
          <p className="text-sm font-semibold text-emerald-800">Podešavanje završeno</p>
        </div>
        <p className="text-xs text-emerald-700 leading-relaxed">
          Uspešno ste kreirali predmet, upoznali se s upisom studenata i kreirali prvi termin.
          QR kod je automatski generisan i dostupan na stranici QR Kod.
        </p>
      </div>

      <div className="rounded-xl border border-gray-100 p-4">
        <p className="text-xs font-semibold text-gray-700 mb-2">Sledeći koraci</p>
        <ul className="space-y-2 text-xs text-gray-600">
          <li className="flex items-start gap-2">
            <QrCode size={13} className="text-primary-500 mt-0.5 shrink-0" />
            Otvorite <strong>QR Kod</strong> i podelite kod sa studentima.
          </li>
          <li className="flex items-start gap-2">
            <Users size={13} className="text-primary-500 mt-0.5 shrink-0" />
            Upišite studente na predmet putem <strong>Predmeti → Upis</strong>.
          </li>
          <li className="flex items-start gap-2">
            <Activity size={13} className="text-primary-500 mt-0.5 shrink-0" />
            Pratite prisustvo u realnom vremenu na <strong>Analitika</strong>.
          </li>
        </ul>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button
          onClick={() => { onFinish(); navigate("/assistant/qr"); }}
          className="btn-primary text-sm gap-2"
        >
          <QrCode size={16} />
          Prikaz QR
        </button>
        <button onClick={onFinish} className="btn-secondary text-sm gap-2">
          <X size={16} /> Zatvorite vodič
        </button>
      </div>
    </div>
  );
}