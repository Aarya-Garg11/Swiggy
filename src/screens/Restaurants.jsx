import React, { useMemo, useState } from 'react'
import { Search, Star, Users, X, ChevronDown, UtensilsCrossed, Percent, Bike } from 'lucide-react'
import { useStore, useDerived, go, useNow, isNormalUser } from '../store.jsx'
import { Card, SafeModeBar, Disclaimer, DishRow, DishTile, HeartButton, useAddToCart, Btn, Countdown, cx } from '../components/ui.jsx'
import Carousel from '../components/Carousel.jsx'
import { MindRow, RestaurantExplorer, useRestaurantRows } from '../components/Discover.jsx'
import { COUPONS, sourceById, itemById } from '../data/mock.js'
import { checkItem, visible } from '../lib/safety.js'
import { fmt, splitFee, rescuePrice } from '../lib/pricing.js'
import { COURSES, costForTwo, dishesOf, isBestseller, isPureVeg, ratingCount } from '../lib/meta.js'

function SearchBox({ value, onChange, placeholder, label, autoFocus }) {
  return (
    <div className="flex h-13 items-center rounded-xl border border-gray-300 bg-white transition focus-within:border-gray-600 focus-within:shadow-md">
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={label} autoFocus={autoFocus} className="h-full w-full rounded-xl px-5 outline-none" />
      {value
        ? <button onClick={() => onChange('')} aria-label="Clear search" className="mr-1 grid h-11 w-11 shrink-0 place-items-center text-gray-600 hover:text-gray-900"><X size={20} /></button>
        : <Search size={20} className="mr-5 shrink-0 text-gray-500" aria-hidden />}
    </div>
  )
}

/** Search across restaurants and individual dishes. */
export default function Restaurants({ initialQuery = '' }) {
  const { state } = useStore()
  const p = state.profile
  const normal = isNormalUser(p)
  const [q, setQ] = useState(initialQuery)
  const [tab, setTab] = useState('restaurants')
  const { add, modal } = useAddToCart()
  const rows = useRestaurantRows()
  const text = q.trim().toLowerCase()
  const hidden = p.showAll ? 0 : rows.reduce((s, x) => s + x.dishes.length - x.safe.length, 0)
  const dishes = text ? rows.flatMap((x) => x.shown.map((dish) => ({ dish, r: x.r }))).filter(({ dish, r }) => [dish.name, r.name, r.tagline, r.cuisine].some((s) => s.toLowerCase().includes(text)))
    .sort((a, b) => b.dish.name.toLowerCase().includes(text) - a.dish.name.toLowerCase().includes(text)) : []

  return (
    <div className="space-y-8">
      <div>
        <h1 className="sr-only">Search restaurants and dishes</h1>
        <SearchBox value={q} onChange={setQ} placeholder="Search for restaurants and food" label="Search" />
        {!normal && <div className="mt-4"><SafeModeBar hiddenCount={hidden} /></div>}
      </div>
      {!text && <MindRow title="Popular cuisines" />}
      {text && (
        <div className="flex gap-2" role="tablist" aria-label="Search results">
          {[['restaurants', 'Restaurants'], ['dishes', `Dishes (${dishes.length})`]].map(([id, label]) => (
            <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={cx('min-h-10 rounded-full px-5 text-sm font-bold ring-1 transition', tab === id ? 'bg-gray-900 text-white ring-gray-900' : 'bg-white text-gray-700 ring-gray-300 hover:ring-gray-500')}>{label}</button>
          ))}
        </div>
      )}
      {text && tab === 'dishes' ? (
        dishes.length ? (
          <div className="grid grid-cols-1 gap-5 @3xl:grid-cols-2">
            {dishes.map(({ dish, r }) => (
              <div key={dish.id} className="rounded-3xl bg-[#f0f0f5] p-3">
                <button onClick={() => go('restaurant/' + r.id)} className="mb-2 flex w-full items-center justify-between gap-2 px-2 py-1 text-left">
                  <span className="min-w-0"><span className="block truncate font-bold text-gray-800">{r.name}</span><span className="flex items-center gap-1 text-[13px] text-gray-600"><Star size={12} className="fill-current" aria-hidden /> {r.rating} • {r.eta}-{r.eta + 5} mins</span></span>
                  <span className="shrink-0 text-sm font-bold text-brand-ink">View menu</span>
                </button>
                <DishRow dish={dish} onAdd={add} />
              </div>
            ))}
          </div>
        ) : <p className="rounded-3xl bg-gray-50 px-6 py-12 text-center text-gray-700">No dishes match "{q.trim()}".</p>
      ) : (
        <RestaurantExplorer query={q} title={(n) => (text ? `${n} restaurant${n === 1 ? '' : 's'} for "${q.trim()}"` : `${n} restaurant${n === 1 ? '' : 's'} near ${p.block}`)} />
      )}
      <Disclaimer />
      {modal}
    </div>
  )
}

/** One collapsible menu category, e.g. "Main course (8)". */
function MenuSection({ id, label, dishes, onAdd }) {
  const [open, setOpen] = useState(true)
  return (
    <section id={'menu-' + id} className="scroll-mt-36 border-t-[14px] border-[#f2f2f6]">
      <h2>
        <button onClick={() => setOpen(!open)} aria-expanded={open} className="flex min-h-16 w-full items-center justify-between text-left text-lg font-extrabold text-gray-900">
          {label} ({dishes.length})<ChevronDown size={22} className={cx('transition', open && 'rotate-180')} />
        </button>
      </h2>
      {open && <div className="divide-y divide-gray-200">{dishes.map((x) => <DishRow key={x.id} dish={x} onAdd={onAdd} flat />)}</div>}
    </section>
  )
}

const MENU_FILTERS = [
  { id: 'veg', label: 'Veg', dot: 'bg-green-700', test: (x) => x.diet === 'veg' },
  { id: 'nonveg', label: 'Egg & non-veg', dot: 'bg-red-700', test: (x) => x.diet !== 'veg' },
  { id: 'best', label: 'Bestseller', test: (x) => isBestseller(x.id) },
  { id: 'under100', label: 'Under ₹100', test: (x) => x.price < 100 },
]

export function RestaurantMenu({ id }) {
  const { state, dispatch } = useStore()
  const d = useDerived()
  const now = useNow(1000)
  const p = state.profile
  const normal = isNormalUser(p)
  const r = sourceById(id)
  const { add, modal } = useAddToCart()
  const [q, setQ] = useState('')
  const [on, setOn] = useState([])
  const [jump, setJump] = useState(false)
  const dishes = useMemo(() => dishesOf(id), [id])
  if (!r || r.isStore) return <Card className="p-6">Restaurant not found. <Btn variant="ghost" onClick={() => go('food')}>Back to list</Btn></Card>
  const safe = dishes.filter((x) => checkItem(x, p, d.isFasting).safe)
  const shown = p.showAll ? dishes : safe
  const text = q.trim().toLowerCase()
  const list = shown.filter((x) => (!text || x.name.toLowerCase().includes(text) || x.desc.toLowerCase().includes(text)) && on.every((f) => MENU_FILTERS.find((m) => m.id === f).test(x)))
  const sections = COURSES.map((c) => ({ ...c, dishes: list.filter((x) => x.course === c.id) })).filter((c) => c.dishes.length)
  const picks = shown.filter((x) => isBestseller(x.id))
  const joinGroup = state.cart.joinGroupId && state.nearby.find((g) => g.id === state.cart.joinGroupId && g.restaurantId === r.id && g.expiresAt > now)
  const openNearby = state.nearby.filter((g) => g.restaurantId === r.id && g.distanceM <= 500 && g.expiresAt > now && !g.participants.some((x) => x.me))
  const offers = COUPONS.filter((c) => (!c.restaurantId || c.restaurantId === r.id) && (!c.studentOnly || d.isStudent))
  const rescueHere = (state.rescue || []).filter((x) => !x.claimed && x.expiresAt > now && itemById(x.dishId)?.r === r.id && visible(itemById(x.dishId), p, d.isFasting, p.showAll))
  const cartHere = state.cart.lines.length > 0

  const addHere = (dish) => {
    if (joinGroup) { dispatch({ type: 'cart/add', id: dish.id, restaurantId: dish.r }); return }
    add(dish)
  }
  // Veg and non-veg are opposites, so choosing one clears the other.
  const toggle = (f) => setOn((x) => (x.includes(f) ? x.filter((y) => y !== f) : [...x.filter((y) => !(f === 'veg' && y === 'nonveg') && !(f === 'nonveg' && y === 'veg')), f]))

  return (
    <div className="mx-auto max-w-[800px]">
      <nav aria-label="Breadcrumb" className="mb-5 hidden text-xs text-gray-600 md:block">
        <button onClick={() => go('home')} className="hover:text-gray-900">Home</button> / <button onClick={() => go('food')} className="hover:text-gray-900">Restaurants</button> / <span className="font-semibold text-gray-900">{r.name}</span>
      </nav>
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight text-gray-900 md:text-3xl">{r.name}</h1>
        <HeartButton id={r.id} name={r.name} className="text-gray-700 ring-1 ring-gray-200 hover:bg-gray-50" />
      </div>
      <div className="mt-4 rounded-b-[2rem] rounded-t-2xl bg-gradient-to-b from-white to-[#dfdfe7] p-0 pb-4 md:px-4">
        <div className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-gray-300/80 md:p-5">
          <div className="flex flex-wrap items-center gap-x-2 font-bold text-gray-900">
            <span className="grid h-5 w-5 place-items-center rounded-full bg-[#116649]"><Star size={11} className="fill-white text-white" aria-hidden /></span>
            <span>{r.rating} ({ratingCount(r.id)} ratings)</span><span className="text-gray-400" aria-hidden>•</span><span>₹{costForTwo(r.id)} for two</span>
          </div>
          <div className="mt-1 text-sm font-bold text-brand-ink">{r.tagline.split(' · ').join(', ')}</div>
          <div className="mt-3 flex gap-3 text-sm">
            <span className="flex flex-col items-center py-1.5" aria-hidden><span className="h-2 w-2 rounded-full bg-gray-300" /><span className="w-px flex-1 bg-gray-300" /><span className="h-2 w-2 rounded-full bg-gray-300" /></span>
            <span className="space-y-2"><span className="block"><b>Outlet</b> <span className="ml-2 text-gray-600">{r.distanceKm} km away</span></span><span className="block"><b>{r.eta}-{r.eta + 5} mins</b> <span className="ml-2 text-gray-600">to {p.block}</span></span></span>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-gray-200 pt-3 text-sm text-gray-700">
            <span className="inline-flex items-center gap-1.5"><Bike size={17} /> Delivery fee {fmt(r.deliveryFee)}</span>
            {d.isStudent && r.studentDiscount > 0 && <span className="font-semibold text-sky-700">🎓 {r.studentDiscount}% student price</span>}
            {isPureVeg(r.id) && <span className="font-semibold text-green-800">🌿 Pure veg</span>}
            {r.lateNight && <span className="font-semibold text-indigo-700">🌙 Open till 3 AM</span>}
          </div>
        </div>
      </div>

      {!normal && rescueHere.length > 0 && (
        <button onClick={() => { go('home'); setTimeout(() => document.getElementById('rescue')?.scrollIntoView({ behavior: 'smooth' }), 150) }} className="mt-4 flex w-full flex-wrap items-center justify-between gap-2 rounded-2xl bg-red-50 p-3 text-left text-sm text-red-900 ring-1 ring-red-200 hover:bg-red-100">
          <span>🔥 A cancelled <b>{itemById(rescueHere[0].dishId).name}</b> is ready here: <b>{fmt(rescuePrice(itemById(rescueHere[0].dishId), rescueHere[0]))}</b> instead of {fmt(itemById(rescueHere[0].dishId).price)}{rescueHere.length > 1 ? ` (+${rescueHere.length - 1} more)` : ''}</span>
          <span className="font-bold text-red-700">Grab it →</span>
        </button>
      )}
      {joinGroup && (
        <div className="mt-4 rounded-2xl bg-sky-50 p-3 text-sm text-sky-900 ring-1 ring-sky-200">
          <b>Joining a shared order</b> from {joinGroup.hostLabel} · <Countdown until={joinGroup.expiresAt} /> left. Add your own items; you'll pay separately and the delivery fee is split {joinGroup.participants.length + 1} ways ({fmt(splitFee(joinGroup.baseFee, joinGroup.participants.length + 1))} each).
        </div>
      )}
      {!normal && !joinGroup && openNearby.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-sky-50 p-3 text-sm text-sky-900 ring-1 ring-sky-200">
          <span className="inline-flex items-center gap-2"><Users size={16} /> {openNearby[0].hostLabel} has an open order here. Join to split delivery.</span>
          <Btn size="sm" variant="outline" onClick={() => go('together')}>View</Btn>
        </div>
      )}

      <Carousel title="Deals for you" className="mt-8">
        {offers.map((c) => (
          <button key={c.code} onClick={() => go('offers')} className="flex w-72 shrink-0 items-center gap-3 rounded-3xl p-3.5 text-left ring-1 ring-gray-300 hover:bg-gray-50">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-brand text-white"><Percent size={22} strokeWidth={3} /></span>
            <span className="min-w-0"><span className="block truncate text-lg font-extrabold text-gray-900">{c.title}</span><span className="block truncate text-sm font-semibold text-gray-600">USE {c.code}</span></span>
          </button>
        ))}
      </Carousel>

      <div className="my-6 flex items-center justify-center gap-3 text-sm font-semibold tracking-[0.35em] text-gray-600"><UtensilsCrossed size={14} aria-hidden /> MENU <UtensilsCrossed size={14} aria-hidden /></div>
      <SearchBox value={q} onChange={setQ} placeholder={`Search in ${r.name}`} label="Search this menu" />
      <div className="no-scrollbar -mx-4 mt-4 flex gap-2.5 overflow-x-auto px-4 py-1 md:mx-0 md:px-0.5">
        {MENU_FILTERS.map((f) => {
          const active = on.includes(f.id)
          return <button key={f.id} aria-pressed={active} onClick={() => toggle(f.id)} className={cx('inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-semibold ring-1 transition', active ? 'bg-gray-100 ring-gray-700' : 'ring-gray-300 hover:ring-gray-500')}>{f.dot && <span className={cx('h-2.5 w-2.5 rounded-full', f.dot)} />}{f.label}{active && <X size={14} />}</button>
        })}
      </div>
      {!normal && <div className="mt-4"><SafeModeBar hiddenCount={dishes.length - safe.length} /></div>}

      {picks.length > 0 && !text && !on.length && (
        <Carousel title="Top picks" className="mb-8 mt-8">{picks.map((x) => <DishTile key={x.id} dish={x} onAdd={addHere} />)}</Carousel>
      )}
      <div className="mt-6">{sections.map((s) => <MenuSection key={s.id} {...s} onAdd={addHere} />)}</div>
      {!shown.length && <Card className="p-5 text-sm text-gray-700">No dishes here match your Safe Mode. Turn on "Show all dishes anyway" to browse, or try <button className="font-semibold text-brand-ink underline" onClick={() => go('ai')}>AI Picks</button>.</Card>}
      {shown.length > 0 && !list.length && <div className="rounded-3xl bg-gray-50 px-6 py-10 text-center text-gray-700">Nothing on this menu matches. <button className="font-bold text-brand-ink underline" onClick={() => { setQ(''); setOn([]) }}>Clear search and filters</button></div>}
      <Disclaimer className="mt-6" />

      {sections.length > 1 && (
        <div className={cx('pointer-events-none fixed inset-x-0 z-20 mx-auto flex max-w-[800px] flex-col items-center gap-2 px-4', cartHere ? 'bottom-[calc(var(--tabs)+5rem)] md:bottom-24' : 'bottom-[calc(var(--tabs)+1rem)] md:bottom-6')}>
          {jump && (
            <div className="animate-fadeup pointer-events-auto w-60 rounded-2xl bg-gray-900 p-2 text-white shadow-2xl">
              {sections.map((s) => <button key={s.id} onClick={() => { setJump(false); document.getElementById('menu-' + s.id)?.scrollIntoView({ behavior: 'smooth' }) }} className="flex min-h-11 w-full items-center justify-between rounded-xl px-3 text-left text-sm font-semibold hover:bg-white/10">{s.label}<span>{s.dishes.length}</span></button>)}
            </div>
          )}
          <button onClick={() => setJump(!jump)} aria-expanded={jump} className="pointer-events-auto flex h-11 items-center gap-2 rounded-full bg-gray-900 px-5 text-sm font-bold text-white shadow-xl">{jump ? <X size={16} /> : <UtensilsCrossed size={16} />} MENU</button>
        </div>
      )}
      {modal}
    </div>
  )
}
