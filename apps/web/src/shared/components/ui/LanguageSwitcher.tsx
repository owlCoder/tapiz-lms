import { useNamespace } from '../../../i18n/useNamespace'
import { useState, useRef, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { useLanguage, type Language } from '../../hooks/useLanguage'
import { Globe } from '@tapizlabs/ui'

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
  background: 'color-mix(in srgb, var(--color-ink-200) 92%, transparent)',
  border: '1px solid var(--color-border-hi)',
  borderRadius: '10px',
  padding: '4px',
  boxShadow: '0 16px 48px -8px rgba(0,0,0,0.45)',
  backdropFilter: 'blur(18px) saturate(145%)',
  WebkitBackdropFilter: 'blur(18px) saturate(145%)',
}

function OptionRow({ opt, language, onSelect }: { opt: Option; language: Language; onSelect: () => void }) {
  const active = opt.value === language
  return (
    <button
      onClick={onSelect}
      className="w-full flex items-center gap-2.5 rounded-md px-3 py-2.5 text-sm text-left transition-colors duration-100 hover:bg-ink-300"
      style={{
        color: active ? 'var(--color-primary-300)' : 'var(--color-txt-2)',
        background: active ? 'color-mix(in srgb, var(--color-primary-300) 8%, transparent)' : undefined,
      }}
    >
      <span className="flex h-5 w-7 shrink-0 items-center justify-center rounded-xs border border-border bg-ink-300 text-3xs font-semibold">{opt.short}</span>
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
  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const [menuStyle, setMenuStyle] = useState<React.CSSProperties | null>(null)

  const OPTIONS: Option[] = [
    { value: 'sr',      label: t('language.sr'),       short: t('language.srShort') },
    { value: 'sr-Cyrl', label: t('language.srCyrl'),   short: t('language.srCyrlShort') },
    { value: 'en',      label: t('language.en'),       short: t('language.enShort') },
    { value: 'hu',      label: t('language.hu'),       short: t('language.huShort') },
    { value: 'fr',      label: t('language.fr'),       short: t('language.frShort') },
  ]

  const current = OPTIONS.find(o => o.value === language) ?? OPTIONS[0]

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      const target = e.target as Node
      if (ref.current?.contains(target) || menuRef.current?.contains(target)) return
      setOpen(false)
    }
    document.addEventListener('mousedown', onClickOutside)
    return () => document.removeEventListener('mousedown', onClickOutside)
  }, [])

  useEffect(() => {
    if (!open) return

    const updatePosition = () => {
      const trigger = buttonRef.current
      const menu = menuRef.current
      if (!trigger || !menu) return

      const rect = trigger.getBoundingClientRect()
      const menuWidth = Math.max(menu.offsetWidth, variant === 'full' ? 160 : 176)
      const menuHeight = menu.offsetHeight
      const spaceBelow = window.innerHeight - rect.bottom - 8
      const spaceAbove = rect.top - 8
      const openUp = spaceBelow < menuHeight && spaceAbove > spaceBelow
      const top = openUp ? Math.max(8, rect.top - menuHeight - 8) : Math.min(window.innerHeight - menuHeight - 8, rect.bottom + 8)
      const leftBase = variant === 'full' ? rect.right - menuWidth : rect.left
      const left = Math.min(window.innerWidth - menuWidth - 8, Math.max(8, leftBase))

      setMenuStyle({
        ...dropdownStyle,
        position: 'fixed',
        top,
        left,
        minWidth: menuWidth,
        zIndex: 400,
      })
    }

    const rafId = window.requestAnimationFrame(updatePosition)
    window.addEventListener('resize', updatePosition)
    window.addEventListener('scroll', updatePosition, true)

    return () => {
      window.cancelAnimationFrame(rafId)
      window.removeEventListener('resize', updatePosition)
      window.removeEventListener('scroll', updatePosition, true)
    }
  }, [open, variant])

  const dropdown = open ? createPortal(
    <div ref={menuRef} style={menuStyle ?? { ...dropdownStyle, position: 'fixed', visibility: 'hidden', zIndex: 400 }}>
      {OPTIONS.map(opt => (
        <OptionRow key={opt.value} opt={opt} language={language} onSelect={() => { setLanguage(opt.value); setOpen(false) }} />
      ))}
    </div>,
    document.body,
  ) : null

  // Compact sidebar-collapsed variant: globe badge only, dropdown opens upward
  if (collapsed) {
    return (
      <div ref={ref} className="relative flex justify-center">
        <button
          ref={buttonRef}
          onClick={() => setOpen(o => !o)}
          title={t('language.label')}
          className="flex items-center justify-center w-8 h-8 rounded-md transition-colors duration-150"
          style={{ color: 'var(--color-txt-2)', background: open ? 'var(--color-ink-300)' : 'transparent' }}
        >
          <Globe size={15} />
        </button>
        {dropdown}
      </div>
    )
  }

  // Compact variant: used in sidebar bottom bar and mobile drawer account section
  if (variant === 'compact') {
    return (
      <div ref={ref} className="relative">
        <button
          ref={buttonRef}
          onClick={() => setOpen(o => !o)}
          title={t('language.label')}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors duration-150"
          style={{ color: 'var(--color-txt-2)', background: open ? 'var(--color-ink-300)' : 'transparent' }}
        >
          <Globe size={14} />
          <span className="text-xs font-bold">{current.short}</span>
          <ChevronIcon open={open} />
        </button>
        {dropdown}
      </div>
    )
  }

  // Full variant: sign-in pages and the public navbar
  return (
    <div ref={ref} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
        aria-label={`${t('language.label')}: ${current.label}`}
        className={`flex min-h-10 cursor-pointer items-center gap-2 rounded-(--tapiz-radius-control) border border-(--tapiz-control-border) bg-ink-200 px-3 text-sm font-semibold text-txt-1 hover:border-txt-1 ${open ? "border-txt-1" : ""}`}
      >
        <Globe size={15} />
        <span className="hidden sm:inline">{current.label}</span>
        <span className="sm:hidden">{current.short}</span>
        <ChevronIcon open={open} />
      </button>
      {dropdown}
    </div>
  )
}
