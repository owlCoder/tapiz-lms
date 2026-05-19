import { useNamespace } from '../../../i18n/useNamespace';
import { useState, useRef, useEffect } from 'react'
import { useLanguage, type Language } from '../../../contexts/LanguageContext'

function TranslateIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 8h8M9 5v3M3 16l4.5-9 4.5 9M4.8 13.5h5.4" />
      <path d="M14 8l5 9M14 17l5-9" strokeWidth="0" />
      <path d="M15 13h5M17.5 8v10" strokeWidth="0" />
      <path d="M13 5h8M17 5v3" strokeWidth="1.4" />
      <path d="M14.5 17.5c1-1.5 2.5-3 4.5-3s2.5 1 4 3" />
    </svg>
  )
}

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

export function LanguageSwitcher({ variant = 'full', collapsed = false }: LanguageSwitcherProps) {
  const { t } = useNamespace('common')
  const { language, setLanguage } = useLanguage()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  const OPTIONS: Option[] = [
    { value: 'sr',      label: t('language.sr'),      short: t('language.srShort') },
    { value: 'sr-Cyrl', label: t('language.srCyrl'),  short: t('language.srCyrlShort') },
    { value: 'en',      label: t('language.en'),       short: t('language.enShort') },
  ]

  const current = OPTIONS.find(o => o.value === language) ?? OPTIONS[0]

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onClickOutside)
    return () => document.removeEventListener('mousedown', onClickOutside)
  }, [])

  // Compact sidebar-collapsed variant: show only short badge, dropdown opens up
  if (collapsed) {
    return (
      <div ref={ref} className="relative flex justify-center">
        <button
          onClick={() => setOpen(o => !o)}
          title={t('language.label')}
          className="flex items-center justify-center w-8 h-8 rounded-md text-xs font-mono font-semibold transition-colors duration-150"
          style={{ color: 'var(--color-txt-3)', background: open ? 'var(--color-ink-300)' : 'transparent' }}
        >
          {current.short}
        </button>
        {open && (
          <div
            className="absolute bottom-full mb-1 left-1/2 -translate-x-1/2 z-50 min-w-[120px] overflow-hidden"
            style={{ background: 'var(--color-ink-200)', border: '1px solid var(--color-border)', boxShadow: '0 8px 24px -4px rgba(0,0,0,0.4)' }}
          >
            {OPTIONS.map(opt => (
              <button
                key={opt.value}
                onClick={() => { setLanguage(opt.value); setOpen(false) }}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs text-left transition-colors duration-100"
                style={{
                  color: opt.value === language ? 'var(--color-primary-300)' : 'var(--color-txt-2)',
                  background: opt.value === language ? 'rgba(94,231,255,0.06)' : 'transparent',
                }}
              >
                <span className="font-mono font-semibold w-5 shrink-0">{opt.short}</span>
                <span>{opt.label}</span>
              </button>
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
          <TranslateIcon />
          <ChevronIcon open={open} />
        </button>
        {open && (
          <div
            className="absolute bottom-full mb-1 left-0 z-50 min-w-[152px] overflow-hidden"
            style={{ background: 'var(--color-ink-200)', border: '1px solid var(--color-border)', boxShadow: '0 8px 24px -4px rgba(0,0,0,0.4)' }}
          >
            {OPTIONS.map(opt => (
              <button
                key={opt.value}
                onClick={() => { setLanguage(opt.value); setOpen(false) }}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs text-left transition-colors duration-100"
                style={{
                  color: opt.value === language ? 'var(--color-primary-300)' : 'var(--color-txt-2)',
                  background: opt.value === language ? 'rgba(94,231,255,0.06)' : 'transparent',
                }}
              >
                <span className="font-mono font-semibold w-5 shrink-0">{opt.short}</span>
                <span>{opt.label}</span>
              </button>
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
        className="flex items-center gap-1 px-2.5 py-1.5 text-sm transition-colors duration-150"
        style={{ color: open ? 'var(--color-txt-1)' : 'var(--color-txt-3)', background: 'transparent', border: 'none', cursor: 'pointer' }}
      >
        <TranslateIcon size={14} />
        <ChevronIcon open={open} />
      </button>
      {open && (
        <div
          className="absolute top-full right-0 mt-2 z-50 min-w-40 overflow-hidden"
          style={{
            background: 'var(--color-ink-200)',
            border: '1px solid var(--color-border)',
            boxShadow: '0 16px 48px -8px rgba(0,0,0,0.45)',
          }}
        >
          <div className="h-px w-full" style={{ background: 'linear-gradient(90deg, transparent, var(--color-primary-300), transparent)' }} />
          {OPTIONS.map(opt => (
            <button
              key={opt.value}
              onClick={() => { setLanguage(opt.value); setOpen(false) }}
              className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-sm text-left transition-colors duration-100"
              style={{
                color: opt.value === language ? 'var(--color-primary-300)' : 'var(--color-txt-2)',
                background: opt.value === language ? 'rgba(94,231,255,0.06)' : 'transparent',
              }}
            >
              <span className="font-mono text-xs font-bold w-6 shrink-0">{opt.short}</span>
              <span>{opt.label}</span>
              {opt.value === language && (
                <svg className="ml-auto" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polyline points="20 6 9 17 4 12" /></svg>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
