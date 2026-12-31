import { useEffect, useId, useRef, useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'

/** Dropdown in the site's own style. options: [[value, label], …]. Arrow keys, Home, End, typing, Enter and Esc all work. */
export default function Select({ label, icon: Icon, value, options, onChange, className = '' }) {
  const [open, setOpen] = useState(false), [at, setAt] = useState(0)
  const id = useId(), box = useRef(null), list = useRef(null), typed = useRef({ text: '', time: 0 })
  const chosen = Math.max(0, options.findIndex(([v]) => v === value))
  const show = () => { setAt(chosen); setOpen(true) }
  const pick = (i) => { setOpen(false); if (options[i][0] !== value) onChange(options[i][0]) }

  useEffect(() => {
    if (!open) return
    const away = (e) => !box.current?.contains(e.target) && setOpen(false)
    addEventListener('pointerdown', away); return () => removeEventListener('pointerdown', away)
  }, [open])
  useEffect(() => { if (open) list.current?.children[at]?.scrollIntoView({ block: 'nearest' }) }, [open, at])

  function onKeyDown(e) {
    const last = options.length - 1
    if (e.ctrlKey || e.metaKey || (e.altKey && !e.key.startsWith('Arrow'))) return
    if (e.key === 'Tab') return setOpen(false)
    if (e.key === 'Escape') { if (open) { e.stopPropagation(); setOpen(false) } return }
    const typing = e.key.length === 1 && (e.key !== ' ' || (typed.current.text && Date.now() - typed.current.time < 700))
    if (typing) {
      const t = typed.current, now = Date.now()
      t.text = (now - t.time < 700 ? t.text : '') + e.key.toLowerCase(); t.time = now
      const i = options.findIndex(([, l]) => l.toLowerCase().startsWith(t.text))
      e.preventDefault(); if (!open) show(); if (i >= 0) setAt(i)
      return
    }
    const move = { ArrowDown: Math.min(last, at + 1), ArrowUp: Math.max(0, at - 1), Home: 0, End: last }[e.key]
    if (move !== undefined) { e.preventDefault(); open ? setAt(move) : show() }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open ? pick(at) : show() }
  }

  return (
    <div className={`pick ${className}`} ref={box}>
      <button type="button" role="combobox" aria-label={label} aria-haspopup="listbox" aria-expanded={open} aria-controls={`${id}l`} aria-activedescendant={open ? `${id}${at}` : undefined}
        onClick={() => (open ? setOpen(false) : show())} onKeyDown={onKeyDown} onBlur={() => setOpen(false)}>
        <Icon size={18} aria-hidden="true" /><span>{options[chosen][1]}</span><ChevronDown className="chev" size={18} aria-hidden="true" />
      </button>
      {open && (
        <ul role="listbox" id={`${id}l`} aria-label={label} ref={list} onPointerDown={(e) => e.preventDefault()} onMouseDown={(e) => e.preventDefault()}>
          {options.map(([v, l], i) => (
            <li key={v} id={`${id}${i}`} role="option" aria-selected={i === chosen} className={i === at ? 'at' : ''} onPointerMove={() => i !== at && setAt(i)} onClick={() => pick(i)}>{l}{i === chosen && <Check size={17} aria-hidden="true" />}</li>
          ))}
        </ul>
      )}
    </div>
  )
}
