import { useNamespace } from '../../../../i18n/useNamespace';

import { Eye, EyeOff, LockIcon } from "../../../../shared/components/icons";
import { type RegisterForm, passwordStrength } from "../../../../utils/register";

export function Step2({ form, set, showPw, setShowPw, showConfirm, setShowConfirm }: {
  form: RegisterForm; set: (k: string, v: string) => void;
  showPw: boolean; setShowPw: (v: boolean) => void;
  showConfirm: boolean; setShowConfirm: (v: boolean) => void;
}) {
  const { t } = useNamespace('auth');
  const strength = form.password.length > 0 ? passwordStrength(form.password) : null;
  return (
    <div className="space-y-4" style={{ animation: "fade-in-up 0.3s ease both" }}>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">{t("auth.resetPassword.newPassword")}</label>
        <div className="relative">
          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"><LockIcon /></span>
          <input type={showPw ? "text" : "password"} className="input-field pl-10 pr-10" placeholder={t("auth.resetPassword.minChars", "Min. 6 characters")} value={form.password} onChange={e => set("password", e.target.value)} autoFocus autoComplete="new-password" />
          <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors" tabIndex={-1}>
            {showPw ? <EyeOff /> : <Eye />}
          </button>
        </div>
        {strength && (
          <div className="mt-2">
            <div className="flex gap-1">
              {[1,2,3,4].map(lvl => (
                <div key={lvl} className={`h-1 flex-1 rounded-full transition-all ${lvl <= strength.level ? strength.color : "bg-gray-100"}`} />
              ))}
            </div>
            <p className="text-xs text-gray-400 mt-1">{strength.label}</p>
          </div>
        )}
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">{t("auth.resetPassword.confirmPassword")}</label>
        <div className="relative">
          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"><LockIcon /></span>
          <input type={showConfirm ? "text" : "password"}
            className={`input-field pl-10 pr-10 transition-colors ${form.confirmPassword && form.password !== form.confirmPassword ? "border-red-300" : form.confirmPassword && form.password === form.confirmPassword ? "border-emerald-400" : ""}`}
            placeholder={t("auth.register.fields.repeatPassword", "Repeat password")} value={form.confirmPassword} onChange={e => set("confirmPassword", e.target.value)} autoComplete="new-password" />
          <button type="button" onClick={() => setShowConfirm(!showConfirm)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors" tabIndex={-1}>
            {showConfirm ? <EyeOff /> : <Eye />}
          </button>
        </div>
      </div>
    </div>
  );
}
