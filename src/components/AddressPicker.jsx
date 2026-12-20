// Delivery address: search for your college, or pick State → City → College → Hostel.
import React, { useMemo, useState } from 'react'
import { Search, MapPin, ChevronRight, Check, Building2, ShieldCheck } from 'lucide-react'
import { PLACES, STATES, HOSTELS, ALL_COLLEGES } from '../data/places.js'
import { Btn, Chip, Modal, cx } from './ui.jsx'
import { useStore } from '../store.jsx'

const STEPS = ['state', 'city', 'college', 'hostel']
const LABEL = { state: 'State', city: 'City', college: 'College', hostel: 'Hostel / PG' }

/** Controlled picker. value = { state, city, college, hostel }. */
export function AddressPicker({ value = {}, onChange }) {
  const [q, setQ] = useState('')
  const [custom, setCustom] = useState('')
  const a = value
  const step = !a.state ? 'state' : !a.city ? 'city' : !a.college ? 'college' : 'hostel'
  const set = (patch) => onChange({ ...a, ...patch })

  const results = useMemo(() => {
    const t = q.trim().toLowerCase()
    if (t.length < 2) return []
    return ALL_COLLEGES.filter((c) => `${c.college} ${c.city} ${c.state}`.toLowerCase().includes(t)).slice(0, 8)
  }, [q])

  const options = step === 'state' ? STATES : step === 'city' ? Object.keys(PLACES[a.state] || {}) : step === 'college' ? PLACES[a.state]?.[a.city] || [] : HOSTELS

  return (
    <div>
      {/* Quick search */}
      <div className="flex items-center rounded-xl border border-gray-300 bg-white focus-within:border-brand">
        <Search size={18} className="ml-3 shrink-0 text-gray-500" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search your college or city" aria-label="Search your college or city" className="h-12 w-full rounded-xl px-3 outline-none" />
      </div>
      {results.length > 0 && (
        <div className="mt-2 divide-y divide-gray-100 overflow-hidden rounded-xl bg-white ring-1 ring-black/10">
          {results.map((c) => (
            <button key={c.college + c.city} onClick={() => { onChange({ ...c, hostel: a.hostel && a.college === c.college ? a.hostel : '' }); setQ('') }} className="flex min-h-12 w-full items-center gap-3 px-3 py-2 text-left hover:bg-gray-50">
              <Building2 size={18} className="shrink-0 text-brand" />
              <span className="min-w-0"><span className="block truncate font-semibold text-gray-900">{c.college}</span><span className="block truncate text-xs text-gray-600">{c.city}, {c.state}</span></span>
            </button>
          ))}
        </div>
      )}
      {q.trim().length >= 2 && !results.length && <p className="mt-2 text-sm text-gray-600">No match. Choose step by step below.</p>}

      {/* Breadcrumb */}
      <div className="mt-4 flex flex-wrap items-center gap-1 text-sm">
        {STEPS.map((s, i) => {
          const done = a[s]
          const current = s === step
          return (
            <React.Fragment key={s}>
              {i > 0 && <ChevronRight size={14} className="text-gray-400" />}
              <button disabled={!done && !current}
                onClick={() => onChange(Object.fromEntries(STEPS.map((k, j) => [k, j < i ? a[k] : ''])))}
                className={cx('rounded-full px-2.5 py-1 font-semibold', current ? 'bg-brand text-white' : done ? 'bg-brand-soft text-brand-ink hover:bg-orange-100' : 'text-gray-400')}>
                {done || LABEL[s]}
              </button>
            </React.Fragment>
          )
        })}
      </div>

      {/* Current step */}
      <div className="mt-3">
        <div className="mb-2 text-sm font-semibold text-gray-800">{step === 'hostel' && a.hostel ? 'Hostel / PG' : `Select ${LABEL[step].toLowerCase()}`}</div>
        <div className={cx('grid gap-2', step === 'college' ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-2 sm:grid-cols-3')}>
          {options.map((o) => (
            <button key={o} onClick={() => set({ [step]: o, ...(step === 'state' ? { city: '', college: '', hostel: '' } : step === 'city' ? { college: '', hostel: '' } : step === 'college' ? { hostel: '' } : {}) })}
              aria-pressed={a[step] === o}
              className={cx('flex min-h-11 items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm font-medium ring-1 transition', a[step] === o ? 'bg-brand-soft text-brand-ink ring-2 ring-brand' : 'bg-white text-gray-800 ring-gray-200 hover:ring-gray-300')}>
              <span className="min-w-0">{o}</span>{a[step] === o && <Check size={16} className="shrink-0" />}
            </button>
          ))}
        </div>
        {step === 'hostel' && (
          <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (custom.trim()) { set({ hostel: custom.trim().slice(0, 40) }); setCustom('') } }}>
            <input value={custom} onChange={(e) => setCustom(e.target.value)} placeholder="Other: type hostel or PG name" aria-label="Other hostel or PG name" maxLength={40} className="h-11 min-w-0 flex-1 rounded-xl border border-gray-300 px-3 text-sm outline-none focus:border-brand" />
            <Btn type="submit" variant="outline" disabled={!custom.trim()}>Use</Btn>
          </form>
        )}
        {step === 'hostel' && <p className="mt-2 flex items-center gap-1 text-xs text-gray-600"><ShieldCheck size={13} className="shrink-0" /> Don't add your room number. Other students only ever see "A student from {a.hostel || 'your hostel'}".</p>}
      </div>
    </div>
  )
}

export const addressComplete = (a) => !!(a && a.state && a.city && a.college && a.hostel)

// ── Regular customers: a normal home/work address ──────────────────────────
export const homeAddressComplete = (a) => !!(a && a.house?.trim() && a.area?.trim() && a.city?.trim() && /^\d{6}$/.test(a.pincode || ''))
export const homeAddressLine = (a) => (a ? [a.house, a.area, a.city].filter(Boolean).join(', ') + (a.pincode ? ` ${a.pincode}` : '') : '')

/** Controlled form: { label: 'Home'|'Work'|'Other', house, area, landmark, city, pincode }. */
export function HomeAddressForm({ value = {}, onChange }) {
  const a = value
  const set = (patch) => onChange({ ...a, ...patch })
  const field = 'mt-1 h-11 w-full rounded-xl border border-gray-300 px-3 text-sm font-normal outline-none focus:border-brand'
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">{['Home', 'Work', 'Other'].map((l) => <Chip key={l} active={(a.label || 'Home') === l} onClick={() => set({ label: l })}>{l}</Chip>)}</div>
      <label className="block text-sm font-semibold text-gray-800">House / flat / floor<input value={a.house || ''} maxLength={60} onChange={(e) => set({ house: e.target.value })} placeholder="e.g. Flat 302, Tower B" className={field} /></label>
      <label className="block text-sm font-semibold text-gray-800">Area / street / locality<input value={a.area || ''} maxLength={80} onChange={(e) => set({ area: e.target.value })} placeholder="e.g. Sector 21, Dwarka" className={field} /></label>
      <label className="block text-sm font-semibold text-gray-800">Landmark <span className="font-normal text-gray-500">(optional)</span><input value={a.landmark || ''} maxLength={60} onChange={(e) => set({ landmark: e.target.value })} placeholder="e.g. Near metro station" className={field} /></label>
      <div className="grid grid-cols-2 gap-3">
        <label className="block text-sm font-semibold text-gray-800">City<input value={a.city || ''} maxLength={40} onChange={(e) => set({ city: e.target.value })} placeholder="City" className={field} /></label>
        <label className="block text-sm font-semibold text-gray-800">Pincode<input value={a.pincode || ''} inputMode="numeric" maxLength={6} onChange={(e) => set({ pincode: e.target.value.replace(/\D/g, '') })} placeholder="6 digits" className={field} /></label>
      </div>
      {a.pincode && a.pincode.length > 0 && a.pincode.length < 6 && <p className="text-xs text-red-700">Pincode should be 6 digits.</p>}
    </div>
  )
}

/** Header button + sheet to change the delivery address from anywhere. */
export function AddressButton({ compact }) {
  const { state, dispatch } = useStore()
  const p = state.profile
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState(null)
  const normal = p.accountType === 'normal'
  const a = (normal ? p.homeAddress : p.address) || {}
  const ok = normal ? homeAddressComplete(draft) : addressComplete(draft)
  const save = () => {
    if (normal) {
      dispatch({ type: 'profile', patch: { homeAddress: draft, block: draft.area } })
      dispatch({ type: 'toast', toast: { text: `Delivering to ${draft.label || 'Home'}: ${homeAddressLine(draft)}` } })
    } else {
      dispatch({ type: 'profile', patch: { address: draft, block: draft.hostel } })
      dispatch({ type: 'toast', toast: { text: `Delivering to ${draft.hostel}, ${draft.college}` } })
    }
    setOpen(false)
  }
  const title = normal ? (a.label || 'Home') : p.block
  const sub = normal ? homeAddressLine(a) : a.college && `${a.college}, ${a.city}`
  return (
    <>
      <button onClick={() => { setDraft(a); setOpen(true) }} className="flex w-full min-w-0 max-w-full items-center gap-1.5 overflow-hidden text-left" aria-label={`Delivery address: ${title}${sub ? ', ' + sub : ''}. Change`}>
        <MapPin size={18} className="shrink-0 text-brand" />
        <span className="min-w-0 flex-1">
          <span className="flex min-w-0 items-center gap-0.5 text-sm font-extrabold text-gray-900"><span className="truncate">{title}</span><ChevronRight size={14} className="shrink-0 rotate-90" /></span>
          {!compact && sub && <span className="block truncate text-xs text-gray-600">{sub}</span>}
        </span>
      </button>
      {open && (
        <Modal title="Delivery address" onClose={() => setOpen(false)}>
          {normal ? <HomeAddressForm value={draft} onChange={setDraft} /> : <AddressPicker value={draft} onChange={setDraft} />}
          <div className="mt-4 flex justify-end gap-2 border-t border-gray-100 pt-3">
            <Btn variant="soft" onClick={() => setOpen(false)}>Cancel</Btn>
            <Btn disabled={!ok} onClick={save}>Deliver here</Btn>
          </div>
        </Modal>
      )}
    </>
  )
}
