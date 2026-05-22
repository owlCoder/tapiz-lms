import { useNamespace } from '../../../i18n/useNamespace'
import { useState, useRef, useEffect } from 'react'
import { useLanguage, type Language } from '../../hooks/useLanguage'
import { Globe } from '../icons'

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2.5" strokeLinecap="round"
      style={{ transform: open ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.18s' }}
    >
      <polyline points="6 9 12 15 18 9" />
    </svg>
  )
}

interface Option {
  value: Language
  label: string
  short: string
}

interface LanguageSwitcherProps {
  variant?: 'full' | 'compact'
  /** sidebar-collapsed: show only short code, no label */
  collapsed?: boolean
}

const dropdownStyle: React.CSSProperties = {
  background: 'var(--color-ink-200)',
  border: '1px solid var(--color-border-hi)',
  borderTop: '2px solid var(--color-primary-300)',
  boxShadow: '0 16px 48px -8px rgba(0,0,0,0.45)',
}

function OptionRow({ opt, language, onSelect }: { opt: Option; language: Language; onSelect: () => void }) {
  const active = opt.value === language
  return (
    <button
      onClick={onSelect}
      className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-sm text-left transition-colors duration-100"
      style={{
        color: active ? 'var(--color-primary-300)' : 'var(--color-txt-2)',
        background: active ? 'rgba(94,231,255,0.06)' : 'transparent',
      }}
    >
      <span className="font-mono text-xs font-bold w-6 shrink-0">{opt.short}</span>
      <span>{opt.label}</span>
      {active && (
        <svg className="ml-auto" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
          <polyline points="20 6 9 17 4 12" />
        </svg>
      )}
    </button>
  )
}

export function LanguageSwitcher({ variant = 'full', collapsed = false }: LanguageSwitcherProps) {
  const { t } = useNamespace('common')
  const { language, setLanguage } = useLanguage()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  const OPTIONS: Option[] = [
    { value: 'sr',      label: t('language.sr'),      short: t('language.srShort') },
    { value: 'sr-Cyrl', label: t('language.srCyrl'),  short: t('language.srCyrlShort') },
    { value: 'en',      label: t('language.en'),       short: t('language.enShort') },
    { value: 'hu',      label: t('language.hu'),       short: t('language.huShort') },
    { value: 'fr',      label: t('language.fr'),       short: t('language.frShort') },
  ]

  const current = OPTIONS.find(o => o.value === language) ?? OPTIONS[0]

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onClickOutside)
    return () => document.removeEventListener('mousedown', onClickOutside)
  }, [])

  // Compact sidebar-collapsed variant: globe badge only, dropdown opens upward
  if (collapsed) {
    return (
      <div ref={ref} className="relative flex justify-center">
        <button
          onClick={() => setOpen(o => !o)}
          title={t('language.label')}
          className="flex items-center justify-center w-8 h-8 rounded-md transition-colors duration-150"
          style={{ color: 'var(--color-txt-3)', background: open ? 'var(--color-ink-300)' : 'transparent' }}
        >
          <Globe size={15} />
        </button>
        {open && (
          <div
            className="absolute bottom-full mb-1 left-1/2 -translate-x-1/2 z-50 min-w-40 overflow-hidden"
            style={dropdownStyle}
          >
            {OPTIONS.map(opt => (
              <OptionRow key={opt.value} opt={opt} language={language} onSelect={() => { setLanguage(opt.value); setOpen(false) }} />
            ))}
          </div>
        )}
      </div>
    )
  }

  // Compact variant: used in sidebar bottom bar and mobile drawer account section
  if (variant === 'compact') {
    return (
      <div ref={ref} className="relative">
        <button
          onClick={() => setOpen(o => !o)}
          title={t('language.label')}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-mono font-semibold transition-colors duration-150"
          style={{ color: 'var(--color-txt-3)', background: open ? 'var(--color-ink-300)' : 'transparent' }}
        >
          <Globe size={14} />
          <span className="font-mono text-xs font-bold">{current.short}</span>
          <ChevronIcon open={open} />
        </button>
        {open && (
          <div
            className="absolute bottom-full mb-1 left-0 z-50 min-w-40 overflow-hidden"
            style={dropdownStyle}
          >
            {OPTIONS.map(opt => (
              <OptionRow key={opt.value} opt={opt} language={language} onSelect={() => { setLanguage(opt.value); setOpen(false) }} />
            ))}
          </div>
        )}
      </div>
    )
  }

  // Full variant: used in landing navbar
  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(o => !o)}
        className="flex items-center gap-1.5 px-2.5 py-1.5 text-sm transition-colors duration-150"
        style={{ color: open ? 'var(--color-txt-1)' : 'var(--color-txt-3)', background: 'transparent', border: 'none', cursor: 'pointer' }}
      >
        <Globe size={14} />
        <span className="font-mono text-xs font-bold">{current.short}</span>
        <ChevronIcon open={open} />
      </button>
      {open && (
        <div
          className="absolute top-full right-0 mt-2 z-50 min-w-40 overflow-hidden"
          style={dropdownStyle}
        >
          {OPTIONS.map(opt => (
            <OptionRow key={opt.value} opt={opt} language={language} onSelect={() => { setLanguage(opt.value); setOpen(false) }} />
          ))}
        </div>
      )}
    </div>
  )
}
