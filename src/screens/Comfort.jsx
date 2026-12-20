import React, { useState } from 'react'
import { Flower2, Package, Bell, Lock, Heart, CalendarHeart, Sparkles, Info, Trash2 , Gift } from 'lucide-react'
import { useStore, useDerived, go } from '../store.jsx'
import { Btn, Badge, Toggle, Stepper, VegDot, cx, useAddToCart, SampleTag , Photo, dishEmoji , ToggleRow } from '../components/ui.jsx'
import { dishPhoto } from '../data/photos.js'
import { AddressPicker, addressComplete } from '../components/AddressPicker.jsx'
import { DISHES, CARE_ITEMS, sourceById } from '../data/mock.js'
import { checkItem, visible } from '../lib/safety.js'
import { fmt, unitPrice } from '../lib/pricing.js'
import { cycleStatus, fmtDay, todayYmd } from '../lib/cycle.js'

// Honest, non-medical reasons a food is in the pantry.
const WHY = {
  d208: 'Spinach + moong dal: a source of iron. Warm and soft',
  d206: 'Warm, soft and easy on the stomach',
  d605: 'Warm and light',
  d402: 'Gentle on the stomach, cooling',
  d806: 'Has some iron & magnesium · contains a little caffeine',
  d707: 'Jaggery + peanuts: some iron, quick energy',
  d708: 'Til (sesame) + jaggery: a source of iron',
  d710: 'Dates: a source of iron, naturally sweet',
  d604: 'Hydrating · vitamin C helps your body absorb iron',
  d805: 'Warm and cosy · contains a little caffeine',
  d608: 'Warm and caffeine-free',
  d711: 'Warm, caffeine-free · many people find ginger soothing',
  d709: 'Warm milk with haldi',
  d607: 'Banana: a source of potassium & magnesium',
}
const FEELINGS = [
  { id: 'cramps', label: 'Crampy', emoji: '🫶', ids: ['d711', 'd608', 'd605', 'd206', 'd208'], tip: 'Warm food and drinks + a heat pack on your tummy or lower back are what many people reach for.', product: 'c4' },
  { id: 'tired', label: 'Low energy', emoji: '😴', ids: ['d208', 'd710', 'd708', 'd604', 'd607'], tip: 'Iron-rich foods (spinach, dates, til, jaggery) with some vitamin C are a good everyday habit.' },
  { id: 'sweet', label: 'Craving sweets', emoji: '🍫', ids: ['d806', 'd710', 'd708', 'd707', 'd805'], tip: 'Dark chocolate, dates and jaggery sweets hit the spot. Enjoy!' },
  { id: 'bloated', label: 'Bloated', emoji: '🎈', ids: ['d608', 'd711', 'd402', 'd604', 'd206'], tip: 'Light, warm, less salty and less fried food may feel easier. Sip water through the day.' },
  { id: 'comfort', label: 'Need a hug', emoji: '🧸', ids: ['d206', 'd805', 'd605', 'd806', 'd709'], tip: 'Something warm, something sweet, and a slow evening. You deserve it.' },
]
const CATS = [
  { id: 'all', label: 'All' }, { id: 'pads', label: 'Pads & liners' }, { id: 'tampons', label: 'Tampons' },
  { id: 'cups', label: 'Cups' }, { id: 'underwear', label: 'Period underwear' }, { id: 'warmth', label: 'Heat & warmth' }, { id: 'hygiene', label: 'Hygiene' },
]

const pinkCard = 'rounded-3xl bg-white/90 ring-1 ring-pink-100 shadow-[0_2px_12px_rgba(236,72,153,0.08)]'

function PinkTitle({ children, right, sub }) {
  return (
    <div className="mb-3 mt-7">
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-lg font-extrabold text-rose-900"><Flower2 size={18} className="text-pink-500" />{children}</h2>
        {right}
      </div>
      {sub && <p className="mt-1 text-sm text-rose-900/70">{sub}</p>}
    </div>
  )
}

/** Shown in place of the pantry until the student opts in. */
export function PantryIntro() {
  const { dispatch } = useStore()
  return (
    <div className="mx-auto max-w-2xl">
      <div className="overflow-hidden rounded-[2rem] bg-gradient-to-br from-pink-100 via-rose-50 to-violet-100 p-6 text-center ring-1 ring-pink-200 md:p-10">
        <div className="text-5xl" aria-hidden>🌸</div>
        <h1 className="mt-3 text-3xl font-extrabold text-rose-900">Period Pantry</h1>
        <p className="mx-auto mt-2 max-w-md text-rose-900/80">Pads, cups, heat packs and warm comfort food, delivered discreetly to your hostel. Plus a private cycle buddy that reminds you to restock.</p>
        <ul className="mx-auto mt-5 grid max-w-md gap-2 text-left text-sm text-rose-900">
          {['💗 Opt-in: only you see it, never on shared screens', '📦 Plain packaging · no product names on notifications or receipts', '🗓️ Cycle buddy stays on your device only', '🧸 Care bundles from ₹149'].map((t) => <li key={t} className="rounded-2xl bg-white/70 px-4 py-2.5">{t}</li>)}
        </ul>
        <button onClick={() => { dispatch({ type: 'profile', patch: { comfortCare: true } }); dispatch({ type: 'toast', toast: { text: '🌸 Period Pantry is on. Only you can see it' } }) }}
          className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-full bg-gradient-to-r from-pink-500 to-rose-500 px-7 font-bold text-white shadow-lg shadow-pink-200 hover:from-pink-600 hover:to-rose-600">
          <Heart size={18} className="fill-white" /> Turn on Period Pantry
        </button>
        <div className="mt-3">
          <button onClick={() => { dispatch({ type: 'profile', patch: { comfortCare: true } }); dispatch({ type: 'cart/patch', patch: { gift: {} } }) }}
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-6 font-bold text-rose-700 ring-2 ring-pink-300 hover:bg-pink-50">
            💝 Send care to someone else
          </button>
          <p className="mt-1 text-xs text-rose-900/70">Partner, sister or friend: send pads, a heat pack or a comfort bundle to her hostel.</p>
        </div>
        <p className="mt-3 text-xs text-rose-900/60">You can switch it off any time in Profile & settings.</p>
      </div>
    </div>
  )
}

function CycleBuddy() {
  const { state, dispatch } = useStore()
  const c = state.profile.cycle || { lastStart: '', cycleLen: 28, periodLen: 5 }
  const set = (patch) => dispatch({ type: 'profile', patch: { cycle: { ...c, ...patch } } })
  const st = cycleStatus(c)
  return (
    <div className={cx(pinkCard, 'p-5')}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-extrabold text-rose-900"><CalendarHeart size={20} className="text-pink-500" /> Cycle buddy</div>
        <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2.5 py-1 text-[11px] font-semibold text-violet-700"><Lock size={11} /> Saved only on this device</span>
      </div>
      {st && !st.invalid ? (
        <div className="mt-4 grid grid-cols-1 gap-3 @xl:grid-cols-[auto_1fr] @xl:items-center">
          <div className="mx-auto grid h-28 w-28 place-items-center rounded-full bg-gradient-to-br from-pink-200 via-rose-100 to-violet-200 text-center ring-4 ring-white">
            <div><div className="text-[11px] font-semibold uppercase tracking-wide text-rose-800">{st.onPeriod ? 'Period' : 'Cycle'}</div><div className="text-3xl font-extrabold text-rose-900">Day {st.onPeriod ? st.periodDay : st.day}</div><div className="text-[11px] text-rose-800">{st.onPeriod ? `of ~${st.periodLen}` : `of ~${st.len}`}</div></div>
          </div>
          <div className="space-y-2 text-sm text-rose-950">
            <p>{st.onPeriod ? 'Be gentle with yourself today 💗' : <>Next period expected around <b>{fmtDay(st.next)}</b> (likely between {fmtDay(st.windowFrom)} and {fmtDay(st.windowTo)}) · <b>{st.daysToNext} day{st.daysToNext === 1 ? '' : 's'}</b> to go.</>}</p>
            {(st.restockSoon || st.onPeriod) && <p className="rounded-2xl bg-pink-50 px-3 py-2 font-semibold text-pink-800">🛍️ {st.onPeriod ? 'Running low? Restock without leaving your room.' : 'Coming up soon. A good time to restock.'}</p>}
            {st.stale && <p className="text-xs text-amber-800">Your last logged start was a while ago. Update it below for a better estimate.</p>}
          </div>
        </div>
      ) : (
        <p className="mt-3 text-sm text-rose-900/80">Add the first day of your last period to get a gentle restock reminder. Totally optional.</p>
      )}
      {st?.invalid && <p className="mt-2 text-sm text-red-700">That date is in the future. Please pick the day your last period started.</p>}
      <div className="mt-4 grid grid-cols-1 gap-3 @lg:grid-cols-3">
        <label className="text-xs font-semibold text-rose-900">Last period started
          <input type="date" max={todayYmd()} value={c.lastStart} onChange={(e) => set({ lastStart: e.target.value })} className="mt-1 h-11 w-full rounded-2xl border border-pink-200 bg-white px-3 text-sm text-gray-900 outline-none focus:border-pink-400" />
        </label>
        <label className="text-xs font-semibold text-rose-900">Cycle length (days)
          <input type="number" min={21} max={45} value={c.cycleLen} onChange={(e) => set({ cycleLen: Number(e.target.value) || 28 })} className="mt-1 h-11 w-full rounded-2xl border border-pink-200 bg-white px-3 text-sm text-gray-900 outline-none focus:border-pink-400" />
        </label>
        <label className="text-xs font-semibold text-rose-900">Period length (days)
          <input type="number" min={2} max={10} value={c.periodLen} onChange={(e) => set({ periodLen: Number(e.target.value) || 5 })} className="mt-1 h-11 w-full rounded-2xl border border-pink-200 bg-white px-3 text-sm text-gray-900 outline-none focus:border-pink-400" />
        </label>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-rose-900/60">
        <span>A simple calendar estimate, as cycles naturally vary. Not a medical, fertility or contraceptive tool.</span>
        {c.lastStart && <button onClick={() => dispatch({ type: 'profile', patch: { cycle: null } })} className="inline-flex items-center gap-1 font-semibold text-rose-700 hover:underline"><Trash2 size={12} /> Clear my data</button>}
      </div>
    </div>
  )
}

function FoodCard({ dish, onAdd }) {
  const { state, dispatch } = useStore()
  const d = useDerived()
  const { safe, reasons } = checkItem(dish, state.profile, d.isFasting)
  const line = state.cart.restaurantId === dish.r && state.cart.lines.find((l) => l.id === dish.id)
  return (
    <div className={cx(pinkCard, 'flex items-center gap-3 p-3', !safe && 'ring-red-200')}>
      <Photo src={dishPhoto(dish.id)} emoji={dishEmoji(dish)} alt={dish.name} className="h-20 w-20 self-start rounded-2xl" emojiClass="text-3xl" hue="from-pink-100 to-rose-100" />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2"><VegDot diet={dish.diet} /><span className="font-bold text-gray-900">{dish.name}</span></div>
        <div className="mt-0.5 text-xs text-gray-600">{sourceById(dish.r).name} · <b className="text-gray-900">{fmt(unitPrice(dish, d.isStudent))}</b></div>
        {WHY[dish.id] && <div className="mt-1.5 rounded-xl bg-pink-50 px-2.5 py-1 text-xs text-rose-900">💗 {WHY[dish.id]}</div>}
        <div className="mt-1.5 flex flex-wrap gap-1">
          {dish.tags.includes('ironRich') && <Badge tone="red" className="!bg-rose-50 !text-rose-800 !ring-rose-200">Iron source</Badge>}
          {dish.tags.includes('caffeineFree') && <Badge tone="purple">Caffeine-free</Badge>}
          {dish.tags.includes('warm') && <Badge tone="orange">Warm</Badge>}
          {dish.jain && <Badge tone="green">Jain-friendly</Badge>}
          {dish.allergens.map((a) => <Badge key={a} tone="yellow">Contains {a}</Badge>)}
          {!safe && reasons.map((r) => <Badge key={r} tone="red">⚠ {r}</Badge>)}
        </div>
      </div>
      {line ? <Stepper qty={line.qty} onDec={() => dispatch({ type: 'cart/qty', id: dish.id, delta: -1 })} onInc={() => dispatch({ type: 'cart/qty', id: dish.id, delta: 1 })} />
        : <button onClick={() => onAdd(dish)} className="min-h-10 shrink-0 rounded-full border-2 border-pink-300 bg-white px-4 text-sm font-bold text-pink-700 hover:bg-pink-50">ADD</button>}
    </div>
  )
}

function ProductCard({ item, onAdd }) {
  const { state, dispatch } = useStore()
  const line = state.cart.restaurantId === 'care' && state.cart.lines.find((l) => l.id === item.id)
  const icon = { pads: '🌸', tampons: '🌷', cups: '🌺', underwear: '🩷', warmth: '♨️', hygiene: '🫧' }[item.cat]
  return (
    <div className={cx(pinkCard, 'flex items-center gap-3 p-3')}>
      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-pink-100 to-violet-100 text-2xl" aria-hidden>{icon}</span>
      <div className="min-w-0 flex-1"><div className="font-bold text-gray-900">{item.name}</div><div className="text-xs text-gray-600">{item.desc}</div><div className="mt-0.5 font-extrabold text-rose-900">{fmt(item.price)}</div></div>
      {line ? <Stepper qty={line.qty} onDec={() => dispatch({ type: 'cart/qty', id: item.id, delta: -1 })} onInc={() => dispatch({ type: 'cart/qty', id: item.id, delta: 1 })} />
        : <button onClick={() => onAdd(item)} className="min-h-10 shrink-0 rounded-full border-2 border-pink-300 bg-white px-4 text-sm font-bold text-pink-700 hover:bg-pink-50">ADD</button>}
    </div>
  )
}

export const giftReady = (g) => !!(g && g.name?.trim() && addressComplete(g.address))

/** Sending Period Pantry items to someone else (a girlfriend, sister, friend…). */
export function GiftForm() {
  const { state, dispatch } = useStore()
  const mine = state.profile.address || {}
  const g = state.cart.gift || {}
  const set = (patch) => dispatch({ type: 'cart/patch', patch: { gift: { ...g, ...patch } } })
  return (
    <div className={cx(pinkCard, 'p-4 md:p-5')}>
      <div className="flex items-center gap-2 text-lg font-extrabold text-rose-900"><Gift size={20} className="text-pink-500" /> Who is it for?</div>
      <p className="mt-0.5 text-sm text-rose-900/70">Send pads, a heat pack or a comfort bundle to someone you care about.</p>
      <div className="mt-4 grid grid-cols-1 gap-4 @2xl:grid-cols-2">
        <label className="block text-sm font-semibold text-rose-950">Her first name <span className="font-normal text-rose-900/60">(for the rider)</span>
          <input value={g.name || ''} maxLength={30} onChange={(e) => set({ name: e.target.value })} placeholder="e.g. Priya" className="mt-1 h-11 w-full rounded-xl border border-pink-200 bg-white px-3 font-normal outline-none focus:border-pink-500" />
        </label>
        <label className="block text-sm font-semibold text-rose-950">Note on the card <span className="font-normal text-rose-900/60">(optional)</span>
          <input value={g.note || ''} maxLength={120} onChange={(e) => set({ note: e.target.value })} placeholder="Feel better soon 💗" className="mt-1 h-11 w-full rounded-xl border border-pink-200 bg-white px-3 font-normal outline-none focus:border-pink-500" />
        </label>
      </div>
      <div className="mt-4 text-sm font-semibold text-rose-950">Her hostel</div>
      <div className="mt-2 rounded-2xl bg-white p-3 ring-1 ring-pink-100">
        <AddressPicker value={g.address || {}} onChange={(address) => set({ address })} />
      </div>
      <div className="mt-3 divide-y divide-pink-100 rounded-2xl bg-white px-4 ring-1 ring-pink-100">
        <ToggleRow title="Say who it's from" desc={g.showFrom ? `Card says "From ${state.profile.name || 'you'}"` : 'Card says "From someone who cares 💗"'} checked={!!g.showFrom} onChange={(showFrom) => set({ showFrom })} />
      </div>
      <ul className="mt-3 space-y-1 text-xs text-rose-900/80">
        <li>📦 Plain packaging, no prices inside, no product names on the outside.</li>
        <li>📞 We don't ask for her number. The rider calls <b>you</b> on arrival at the gate, and you let her know.</li>
        <li>🌸 Only send this to someone who'd be happy to get it.</li>
      </ul>
      {mine.college && (!g.address || !g.address.college) && <button onClick={() => set({ address: { state: mine.state, city: mine.city, college: mine.college, hostel: '' } })} className="mt-3 text-sm font-semibold text-pink-700 underline">Same college as me ({mine.college})</button>}
    </div>
  )
}

export default function Comfort() {
  const { state, dispatch } = useStore()
  const d = useDerived()
  const p = state.profile
  const { add, modal } = useAddToCart()
  const [feel, setFeel] = useState('cramps')
  const [cat, setCat] = useState('all')
  const f = FEELINGS.find((x) => x.id === feel)
  const foods = f.ids.map((id) => DISHES.find((x) => x.id === id)).filter((x) => x && visible(x, p, d.isFasting, p.showAll))
  const bundles = CARE_ITEMS.filter((x) => x.kind === 'bundle')
  const products = CARE_ITEMS.filter((x) => x.kind === 'care' && (cat === 'all' || x.cat === cat))
  const discreet = state.cart.discreet
  const gift = state.cart.gift
  const setGiftMode = (on) => dispatch({ type: 'cart/patch', patch: { gift: on ? (gift || {}) : null } })

  const orderBundle = (b) => {
    if (state.cart.lines.length && state.cart.restaurantId !== 'care') { add(b); return }
    dispatch({ type: 'cart/set', cart: { restaurantId: 'care', lines: [{ id: b.id, qty: 1 }], discreet } })
    go('cart')
  }

  return (
    <div className="-mx-4 -mt-4 bg-gradient-to-b from-pink-50 via-rose-50/60 to-transparent px-4 pb-6 pt-4 md:-mx-8 md:-mt-6 md:px-8 md:pt-6 lg:-mx-6 lg:px-6 xl:-mx-8 xl:px-8">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-pink-400 via-rose-400 to-violet-400 p-6 text-white shadow-lg shadow-pink-200/60 md:p-8">
        <div className="pointer-events-none absolute -right-6 -top-6 select-none text-8xl opacity-25" aria-hidden>🌸</div>
        <div className="pointer-events-none absolute bottom-2 right-24 select-none text-5xl opacity-20" aria-hidden>🌷</div>
        <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-white/90"><Sparkles size={15} /> Only visible to you <SampleTag className="!bg-white/25 !text-white" /></div>
        <h1 className="mt-1 text-3xl font-extrabold md:text-4xl">{gift ? 'Send some care 💝' : 'Your Period Pantry 🌸'}</h1>
        <p className="mt-1 max-w-lg text-white/95">{gift ? `Pads, heat packs and comfort bundles, delivered discreetly to ${gift.name?.trim() || 'her'}${gift.address?.hostel ? ` at ${gift.address.hostel}` : ''}.` : `Pads, cups and cosy comfort food, delivered discreetly to ${p.block}. Take it easy, we've got you.`}</p>
        <div className="mt-4 inline-flex rounded-full bg-white/25 p-1 ring-1 ring-white/30" role="tablist" aria-label="Who is this order for">
          <button role="tab" aria-selected={!gift} onClick={() => setGiftMode(false)} className={cx('min-h-10 rounded-full px-4 text-sm font-bold', !gift ? 'bg-white text-rose-700 shadow' : 'text-white')}>For me</button>
          <button role="tab" aria-selected={!!gift} onClick={() => setGiftMode(true)} className={cx('min-h-10 rounded-full px-4 text-sm font-bold', gift ? 'bg-white text-rose-700 shadow' : 'text-white')}>💝 Send to someone</button>
        </div>
        <br />
        <div className="mt-4 inline-flex flex-wrap items-center gap-3 rounded-2xl bg-white/20 px-4 py-2.5 ring-1 ring-white/30 backdrop-blur">
          <Package size={18} />
          <span className="text-sm font-semibold">Discreet delivery</span>
          <Toggle checked={discreet} onChange={(v) => dispatch({ type: 'cart/patch', patch: { discreet: v } })} label="Discreet delivery" />
        </div>
      </div>

      {discreet && (
        <div className="mt-3 grid grid-cols-1 gap-3 @xl:grid-cols-2">
          <div className="rounded-2xl bg-gray-900 p-3 text-white"><div className="flex items-center gap-1 text-xs opacity-70"><Bell size={12} /> campus · now</div><div className="text-sm font-semibold">Your Campus order is on the way</div><div className="text-xs opacity-70">What others see on your lock screen</div></div>
          <div className="flex items-center gap-3 rounded-2xl border border-dashed border-pink-300 bg-white/80 p-3 text-sm text-rose-900"><Package size={18} className="shrink-0 text-pink-500" /><span>Plain brown packaging. Receipt shows only <b>“Items (3) · ₹199”</b>, no product names.</span></div>
        </div>
      )}

      {gift ? <div className="mt-5"><GiftForm /></div> : <div className="mt-5"><CycleBuddy /></div>}

      {!gift && <>
      <PinkTitle sub="Pick one and we'll suggest what might feel nice right now.">How are you feeling?</PinkTitle>
      <div className="flex flex-wrap gap-2">
        {FEELINGS.map((x) => (
          <button key={x.id} onClick={() => setFeel(x.id)} aria-pressed={feel === x.id}
            className={cx('min-h-11 rounded-full px-4 text-sm font-semibold transition', feel === x.id ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white shadow-md shadow-pink-200' : 'bg-white text-rose-900 ring-1 ring-pink-200 hover:bg-pink-50')}>
            <span aria-hidden>{x.emoji}</span> {x.label}
          </button>
        ))}
      </div>
      <p className="mt-3 rounded-2xl bg-white/80 px-4 py-3 text-sm text-rose-950 ring-1 ring-pink-100">💡 {f.tip}{f.product && <> <button className="font-bold text-pink-700 underline" onClick={() => add(CARE_ITEMS.find((x) => x.id === f.product))}>Add a heat pack ({fmt(CARE_ITEMS.find((x) => x.id === f.product).price)})</button></>}</p>
      <div className="mt-3 grid grid-cols-1 gap-3 @3xl:grid-cols-2">
        {foods.map((x) => <FoodCard key={x.id} dish={x} onAdd={add} />)}
        {!foods.length && <p className="text-sm text-rose-900/70">Nothing here matches your Safe Mode right now. Try another feeling.</p>}
      </div>
      </>}

      <PinkTitle sub="Bundled at a partner price. Save more than buying separately.">Care bundles</PinkTitle>
      <div className="grid grid-cols-1 gap-3 @xl:grid-cols-2 @4xl:grid-cols-3">
        {bundles.map((b) => {
          const s = checkItem(b, p, false)
          return (
            <div key={b.id} className={cx(pinkCard, 'flex flex-col overflow-hidden')}>
              <div className="flex items-center justify-between gap-2 bg-gradient-to-r from-pink-100 via-rose-50 to-violet-100 px-4 py-3">
                <span className="flex items-center gap-2 font-extrabold text-rose-900"><span className="text-2xl" aria-hidden>{b.emoji}</span>{b.name}</span>
                <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-pink-700">Save {fmt(b.worth - b.price)}</span>
              </div>
              <div className="flex flex-1 flex-col p-4">
                <div><span className="text-2xl font-extrabold text-rose-900">{fmt(b.price)}</span> <span className="text-sm text-gray-500 line-through">{fmt(b.worth)}</span></div>
                <p className="text-sm text-gray-600">{b.desc}</p>
                <ul className="mt-2 flex-1 space-y-1 text-sm text-gray-800">{b.contents.map((c) => <li key={c} className="flex gap-2"><span className="text-pink-400">✿</span><span>{c}</span></li>)}</ul>
                <div className="mt-2 flex flex-wrap gap-1">{b.jain && <Badge tone="green">Jain-friendly food</Badge>}{b.allergens.map((a) => <Badge key={a} tone="yellow">Contains {a}</Badge>)}{!s.safe && <Badge tone="red">⚠ {s.reasons.join(', ')}</Badge>}</div>
                <button onClick={() => orderBundle(b)} className="mt-3 min-h-11 w-full rounded-full bg-gradient-to-r from-pink-500 to-rose-500 font-bold text-white shadow-md shadow-pink-200 hover:from-pink-600 hover:to-rose-600">Order bundle · {fmt(b.price)}</button>
              </div>
            </div>
          )
        })}
      </div>

      <PinkTitle sub="From partner stores · sizes and flow levels listed on each item.">Care essentials</PinkTitle>
      <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {CATS.map((x) => (
          <button key={x.id} onClick={() => setCat(x.id)} aria-pressed={cat === x.id}
            className={cx('min-h-10 shrink-0 rounded-full px-4 text-sm font-semibold', cat === x.id ? 'bg-rose-900 text-white' : 'bg-white text-rose-900 ring-1 ring-pink-200 hover:bg-pink-50')}>{x.label}</button>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-1 gap-3 @3xl:grid-cols-2">{products.map((x) => <ProductCard key={x.id} item={x} onAdd={add} />)}</div>

      <div className="mt-6 flex gap-2 rounded-2xl bg-white/80 p-4 text-xs leading-relaxed text-rose-950/80 ring-1 ring-pink-100">
        <Info size={14} className="mt-0.5 shrink-0 text-pink-500" />
        <span>These foods are suggested because many people find them comforting or because they're everyday sources of iron. They are <b>not a treatment</b> and don't cure cramps or other symptoms. If pain is severe, your periods are very heavy, or something feels unusual, please talk to a doctor or your campus health centre. Food info is restaurant-declared; product info comes from partner stores.</span>
      </div>
      <p className="mt-3 flex items-center gap-1 text-xs text-rose-900/60"><Flower2 size={12} /> Switch Period Pantry off any time in <button className="font-semibold underline" onClick={() => go('profile')}>Profile & settings</button>.</p>
      {modal}
    </div>
  )
}
