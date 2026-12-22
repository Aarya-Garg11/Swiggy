import React, { useState } from 'react'
import { BadgeCheck, Flower2, RotateCcw } from 'lucide-react'
import { useStore, go, isNormalUser } from '../store.jsx'
import { Card, Btn, Badge, PageHeader, SectionTitle, ToggleRow, Chip, Disclaimer, StudentBadge, Modal, cx, SampleTag, LogoutButton } from '../components/ui.jsx'
import { DietPicker, MultiChips, BudgetPicker } from './Onboarding.jsx'
import { ALLERGENS, FASTS } from '../data/mock.js'
import { AddressButton } from '../components/AddressPicker.jsx'
import OWN from '../data/dish-photos.json'

function PhotoCredits({ onClose }) {
  const [list, setList] = useState(null)
  React.useEffect(() => {
    const base = import.meta.env.BASE_URL
    Promise.all([
      fetch(`${base}food/credits.json`).then((r) => r.json()).then((c) => Object.entries(c)),
      fetch(`${base}food/dish/credits.json`).then((r) => r.json()).then((c) => Object.entries(c).filter(([k]) => OWN.includes(k)).map(([k, v]) => ['dish/' + k, v])).catch(() => []),
      fetch(`${base}food/mind/credits.json`).then((r) => r.json()).then((c) => Object.entries(c).map(([k, v]) => ['mind/' + k, v])).catch(() => []),
    ]).then(([a, b, m]) => setList([...m, ...a, ...b])).catch(() => setList([]))
  }, [])
  return (
    <Modal title="Photo credits" onClose={onClose} wide>
      <p className="text-sm text-gray-600">Food photos are for illustration and may not match the exact dish. They come from Wikipedia / Wikimedia Commons under the licences below, resized for this app.</p>
      {!list ? <p className="mt-3 text-sm">Loading…</p> : (
        <ul className="mt-3 divide-y divide-gray-100 text-sm">
          {list.map(([key, c]) => (
            <li key={key} className="flex items-center gap-3 py-2">
              <img src={`${import.meta.env.BASE_URL}food/${key}.jpg`} alt="" className="h-10 w-10 shrink-0 rounded-lg object-cover" loading="lazy" />
              <span className="min-w-0"><a href={c.source} target="_blank" rel="noreferrer" className="block truncate font-semibold text-gray-900 underline">{c.file}</a><span className="block truncate text-xs text-gray-600">{c.author} · {c.license}</span></span>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  )
}

export default function Profile({ highlight }) {
  const { state, dispatch } = useStore()
  const p = state.profile
  const set = (patch) => dispatch({ type: 'profile', patch })
  const [reset, setReset] = useState(false)
  const normal = isNormalUser(p)
  const [credits, setCredits] = useState(false)

  return (
    <div>
      <PageHeader title={normal ? 'Account' : 'Profile & settings'} subtitle={normal ? 'Your details and delivery address.' : 'Set once. Safe Mode, prices and budgets update everywhere.'} right={<LogoutButton variant="outline" size="sm" />} />
      {highlight === 'comfort' && <p className="mb-4 rounded-xl bg-pink-50 p-3 text-sm text-pink-900 ring-1 ring-pink-200">Period Pantry is off. Switch it on below to see it.</p>}

      {normal ? (
        <Card className="p-5">
          <h2 className="font-bold text-gray-900">Your details</h2>
          <label className="mt-3 block text-sm font-semibold text-gray-800">Name
            <input value={p.name || ''} maxLength={40} onChange={(e) => set({ name: e.target.value })} className="mt-1 h-11 w-full rounded-xl border border-gray-300 px-3 font-normal outline-none focus:border-brand" />
          </label>
          <div className="mt-3 text-sm font-semibold text-gray-800">Mobile number</div>
          <div className="mt-1 text-gray-900">+91 {p.phone}</div>
          <label className="mt-3 block text-sm font-semibold text-gray-800">Email <span className="font-normal text-gray-500">(optional)</span>
            <input type="email" value={p.email || ''} maxLength={80} onChange={(e) => set({ email: e.target.value })} className="mt-1 h-11 w-full rounded-xl border border-gray-300 px-3 font-normal outline-none focus:border-brand" />
          </label>
          <div className="mt-4 text-sm font-semibold text-gray-800">Delivery address</div>
          <div className="mt-1 rounded-xl bg-gray-50 p-3"><AddressButton /></div>
          <p className="mt-1 text-xs text-gray-600">Tap to change it.</p>
          <div className="mt-4 flex flex-wrap gap-2"><Btn variant="outline" size="sm" onClick={() => go('orders')}>My orders</Btn><Btn variant="outline" size="sm" onClick={() => go('help')}>Help & support</Btn></div>
        </Card>
      ) : <>
      <div className="grid grid-cols-1 gap-4 @3xl:grid-cols-2">
        <Card className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0"><div className="text-sm text-gray-600">College email</div><div className="break-all font-semibold text-gray-900">{p.email || 'Not added'}</div></div>
            {p.verified ? <StudentBadge /> : <Badge tone="yellow">Not verified</Badge>}
          </div>
          {!p.verified && <Btn size="sm" variant="outline" className="mt-3" onClick={() => { set({ verified: true, email: p.email || 'student@college.ac.in' }); dispatch({ type: 'toast', toast: { text: 'Verified (simulated) · student prices on' } }) }}><BadgeCheck size={16} /> Verify college email</Btn>}
          {p.verified && <p className="mt-2 text-sm text-gray-700">Student prices and the CAMPUS20 coupon are active.</p>}
          <label className="mt-4 block text-sm font-semibold text-gray-800">Display name <span className="font-normal text-gray-500">(private)</span>
            <input value={p.name} onChange={(e) => set({ name: e.target.value })} placeholder="First name" className="mt-1 h-11 w-full rounded-xl border border-gray-300 px-3 font-normal outline-none focus:border-brand" />
          </label>
          <div className="mt-4 text-sm font-semibold text-gray-800">Delivery address</div>
          <div className="mt-1 rounded-xl bg-gray-50 p-3"><AddressButton /></div>
          <p className="mt-1 text-xs text-gray-600">Tap to change state, city, college or hostel.</p>
        </Card>

        <Card className="p-5">
          <div className="text-sm font-semibold text-gray-800">Weekly food budget</div>
          <div className="mt-2"><BudgetPicker value={p.weeklyBudget} onChange={(weeklyBudget) => set({ weeklyBudget })} /></div>
        </Card>
      </div>

      <SectionTitle>Dietary Safe Mode</SectionTitle>
      <Card className="space-y-5 p-5">
        <div><div className="mb-2 text-sm font-semibold text-gray-800">Diet</div><DietPicker value={p.diet} onChange={(diet) => set({ diet })} /></div>
        <div><div className="mb-2 text-sm font-semibold text-gray-800">Allergies</div><MultiChips options={ALLERGENS.map((a) => ({ id: a, label: a[0].toUpperCase() + a.slice(1) }))} value={p.allergies} onChange={(allergies) => set({ allergies })} /></div>
        <div><div className="mb-2 text-sm font-semibold text-gray-800">Fasting days</div><MultiChips options={FASTS} value={p.fasting} onChange={(fasting) => set({ fasting })} /></div>
        <div className="border-t border-gray-100"><ToggleRow title="Show all dishes anyway" desc="Unsuitable dishes appear with a red warning instead of being hidden." checked={p.showAll} onChange={(showAll) => set({ showAll })} /></div>
        <Disclaimer />
      </Card>

      <SectionTitle>Features</SectionTitle>
      <Card className="divide-y divide-gray-100 px-5">
        <ToggleRow title="Exam-Week Mode" desc="Light, quick meals, late-night options and a study snacks shelf." checked={p.examMode} onChange={(examMode) => set({ examMode })} />
        <div id="comfort" className={cx(highlight === 'comfort' && '-mx-5 bg-pink-50/60 px-5')}>
          <ToggleRow label="Period Pantry" title={<span className="inline-flex items-center gap-2"><Flower2 size={16} className="text-pink-600" /> Period Pantry</span>} desc="Optional. Comforting meals, period-care essentials and care bundles with discreet delivery. Off by default, and only visible to you." checked={p.comfortCare} onChange={(comfortCare) => { set({ comfortCare }); if (comfortCare) dispatch({ type: 'toast', toast: { text: '🌸 Period Pantry is on. Only you can see it' } }) }} />
          {p.comfortCare && <Btn size="sm" variant="outline" className="mb-3" onClick={() => go('comfort')}>Open Period Pantry 🌸</Btn>}
        </div>
      </Card>

      </>}

      <SectionTitle>Demo</SectionTitle>
      <Card className="flex flex-wrap items-center justify-between gap-3 p-5">
        <button onClick={() => setCredits(true)} className="w-full text-left text-sm font-semibold text-brand-ink underline">Photo credits</button>
        {credits && <PhotoCredits onClose={() => setCredits(false)} />}
        <p className="text-sm text-gray-700">All data lives in this browser only (localStorage). <b>Log out</b> keeps your data; <b>Reset demo</b> erases it and restarts from sign-up. <SampleTag /></p>
        <div className="flex flex-wrap gap-2"><LogoutButton /><Btn variant="soft" onClick={() => setReset(true)}><RotateCcw size={16} /> Reset demo</Btn></div>
      </Card>
      {reset && (
        <Modal title="Reset the demo?" onClose={() => setReset(false)}>
          <p className="text-sm text-gray-700">This clears your profile, cart, orders, points and mess plan, and returns to sign-up.</p>
          <div className="mt-4 flex justify-end gap-2"><Btn variant="soft" onClick={() => setReset(false)}>Cancel</Btn><Btn variant="dark" onClick={() => { dispatch({ type: 'reset' }); go('home') }}>Reset</Btn></div>
        </Modal>
      )}
    </div>
  )
}
