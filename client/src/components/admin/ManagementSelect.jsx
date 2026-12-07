import { useEffect, useRef, useState } from 'react'

function ManagementSelect({ disabled = false, onChange, options, value }) {
  const [open, setOpen] = useState(false)
  const [highlighted, setHighlighted] = useState(0)
  const root = useRef(null)
  const selected = options.find((option) => option.value === value)

  function onKeyDown(event) {
    if (!['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) return
    event.preventDefault()
    if (!open) {
      setHighlighted(Math.max(0, options.findIndex((option) => option.value === value)))
      setOpen(true)
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      setHighlighted((current) => (current + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length)
    } else {
      onChange(options[highlighted].value)
      setOpen(false)
    }
  }

  useEffect(() => {
    if (!open) return undefined
    function close(event) {
      if (event.type === 'keydown' && event.key === 'Escape') setOpen(false)
      if (event.type === 'pointerdown' && !root.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('pointerdown', close)
      document.removeEventListener('keydown', close)
    }
  }, [open])

  return (
    <div className="management-select relative mt-2" ref={root}>
      <button aria-expanded={open} className="management-select-trigger flex w-full items-center justify-between rounded-xl border px-3.5 py-3 text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-[#ffd447]/50 disabled:opacity-50" disabled={disabled} onClick={() => { setHighlighted(Math.max(0, options.findIndex((option) => option.value === value))); setOpen(!open) }} onKeyDown={onKeyDown} type="button">
        <span className="truncate">{selected?.label || options[0]?.label}</span>
        <span aria-hidden="true" className="ml-3 text-xs">⌄</span>
      </button>
      {open && <div className="management-select-menu absolute left-0 right-0 top-full z-20 mt-1 max-h-56 overflow-auto rounded-xl border p-1 shadow-xl" role="listbox">
        {options.map((option, index) => <button aria-selected={option.value === value} className={`management-select-option block w-full rounded-lg px-3 py-2 text-left text-sm ${highlighted === index ? 'is-highlighted' : ''}`} key={option.value} onClick={() => { onChange(option.value); setOpen(false) }} role="option" type="button">{option.label}</button>)}
      </div>}
    </div>
  )
}

export default ManagementSelect
