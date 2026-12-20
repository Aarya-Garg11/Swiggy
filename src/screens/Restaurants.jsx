import React, { useState } from 'react'
import { Search, Star, Clock, Users } from 'lucide-react'
import { useStore, useDerived, go, useNow, isNormalUser } from '../store.jsx'
import { Card, Badge, Chip, PageHeader, SafeModeBar, Disclaimer, DishRow, RestaurantThumb, RestaurantCard, useAddToCart, SampleTag, Btn, Countdown } from '../components/ui.jsx'
import { RESTAURANTS, DISHES, COUPONS, sourceById, itemById } from '../data/mock.js'
import { checkItem, visible } from '../lib/safety.js'
import { unitPrice, fmt, splitFee, rescuePrice } from '../lib/pricing.js'

const FILTERS = [
  { id: 'healthy', label: '🥗 Healthy' },
  { id: 'under100', label: 'Under ₹100' },
  { id: 'quick', label: '⚡ Under 25 min' },
  { id: 'late', label: '🌙 Open late' },
  { id: 'protein', label: '💪 High protein' },
]

export default function Restaurants({ initialQuery = '' }) {
  const { state } = useStore()
  const d = useDerived()
  const p = state.profile
  const normal = isNormalUser(p)
  const [q, setQ] = useState(initialQuery)
  const [f, setF] = useState(p.examMode ? ['quick'] : [])
  const toggle = (id) => setF((x) => (x.includes(id) ? x.filter((y) => y !== id) : [...x, id]))

  const rows = RESTAURANTS.map((r) => {
    const dishes = DISHES.filter((x) => x.r === r.id)
    const safe = dishes.filter((x) => checkItem(x, p, d.isFasting).safe)
    const shown = p.showAll ? dishes : safe
    const from = shown.length ? Math.min(...shown.map((x) => unitPrice(x, d.isStudent))) : null
    return { r, dishes, safe, shown, from }
  }).filter(({ r, shown, from }) => {
    const text = q.trim().toLowerCase()
    if (text && !(r.name.toLowerCase().includes(text) || r.tagline.toLowerCase().includes(text) || r.cuisine.toLowerCase().includes(text) || shown.some((x) => x.name.toLowerCase().includes(text)))) return false
    if (f.includes('healthy') && !shown.some((x) => x.tags.includes('healthy'))) return false
    if (f.includes('under100') && !(from !== null && from <= 100)) return false
    if (f.includes('quick') && r.eta > 25) return false
    if (f.includes('late') && !r.lateNight) return false
    if (f.includes('protein') && !shown.some((x) => x.protein >= 18)) return false
    return true
  }).sort((a, b) => (b.shown.length > 0) - (a.shown.length > 0) || (p.examMode ? a.r.eta - b.r.eta : 0))

  const hidden = p.showAll ? 0 : rows.reduce((s, x) => s + x.dishes.length - x.safe.length, 0)

  return (
    <div>
      <PageHeader title="Order food" subtitle={`Delivering to ${p.block}${d.isStudent ? ' · student prices applied' : ''}`} right={<SampleTag />} />
      <div className="flex items-center rounded-xl border border-gray-300 bg-white focus-within:border-brand">
        <Search size={18} className="ml-3 shrink-0 text-gray-500" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search poha, thali, wrap…" aria-label="Search" className="h-12 w-full rounded-xl px-3 outline-none" />
      </div>
      <div className="mt-3 flex flex-wrap gap-2">{FILTERS.map((x) => <Chip key={x.id} active={f.includes(x.id)} onClick={() => toggle(x.id)}>{x.label}</Chip>)}</div>
      {!normal && <div className="mt-3"><SafeModeBar hiddenCount={hidden} /></div>}

      <h2 className="mt-5 text-xl font-extrabold text-gray-900">{rows.length} restaurants near {p.block}</h2>
      <div className="mt-3 grid grid-cols-1 gap-x-4 gap-y-6 @lg:grid-cols-2 @4xl:grid-cols-3">
        {rows.map(({ r, safe, shown, from, dishes }) => (
          <RestaurantCard key={r.id} r={r} from={from}
            matchLabel={normal ? null : safe.length === dishes.length ? 'All dishes match you' : safe.length ? `${safe.length} of ${dishes.length} dishes match` : 'No dishes match Safe Mode'}
            matchTone={safe.length ? 'green' : 'red'}
            badges={<>{r.cuisine === 'Jain' && <Badge tone="green">Pure Jain</Badge>}{p.examMode && (r.eta <= 22 || r.lateNight) && <Badge tone="purple">📚 Exam pick</Badge>}</>} />
        ))}
        {!rows.length && <Card className="p-6 text-center text-gray-700">No restaurants match. Try clearing a filter.</Card>}
      </div>
      <Disclaimer className="mt-4" />
    </div>
  )
}

export function RestaurantMenu({ id }) {
  const { state, dispatch } = useStore()
  const d = useDerived()
  const now = useNow(1000)
  const p = state.profile
  const normal = isNormalUser(p)
  const r = sourceById(id)
  const { add, modal } = useAddToCart()
  if (!r || r.isStore) return <Card className="p-6">Restaurant not found. <Btn variant="ghost" onClick={() => go('food')}>Back to list</Btn></Card>
  const dishes = DISHES.filter((x) => x.r === r.id)
  const safe = dishes.filter((x) => checkItem(x, p, d.isFasting).safe)
  const shown = p.showAll ? dishes : safe
  const joinGroup = state.cart.joinGroupId && state.nearby.find((g) => g.id === state.cart.joinGroupId && g.restaurantId === r.id && g.expiresAt > now)
  const openNearby = state.nearby.filter((g) => g.restaurantId === r.id && g.distanceM <= 500 && g.expiresAt > now && !g.participants.some((x) => x.me))
  const offers = COUPONS.filter((c) => !c.restaurantId || c.restaurantId === r.id)

  const addHere = (dish) => {
    if (joinGroup) { dispatch({ type: 'cart/add', id: dish.id, restaurantId: dish.r }); return }
    add(dish)
  }

  const rescueHere = (state.rescue || []).filter((x) => !x.claimed && x.expiresAt > now && itemById(x.dishId)?.r === r.id && visible(itemById(x.dishId), state.profile, d.isFasting, state.profile.showAll))
  return (
    <div>
      <Card className="p-4">
        <div className="flex items-start gap-4">
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-black leading-tight text-gray-900">{r.name}</h1>
            <div className="text-sm text-gray-600">{r.tagline}</div>
          </div>
          <RestaurantThumb r={r} className="h-16 w-16 text-3xl" />
        </div>
        <div className="mt-3 rounded-xl bg-gray-50 p-3 text-sm">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-bold text-gray-900">
            <span className="inline-flex items-center gap-1"><span className="grid h-5 w-5 place-items-center rounded-full bg-green-700"><Star size={11} className="fill-white text-white" /></span>{r.rating}</span>
            <span className="text-gray-400">•</span><span>{d.isStudent && r.studentDiscount > 0 ? `🎓 ${r.studentDiscount}% student price` : 'Regular prices'}</span>
          </div>
          <div className="mt-1 text-gray-700">{r.eta}-{r.eta + 5} mins · {r.distanceKm} km · Delivery {fmt(r.deliveryFee)}</div>
        </div>
      </Card>

      {!normal && rescueHere.length > 0 && (
        <button onClick={() => { go('home'); setTimeout(() => document.getElementById('rescue')?.scrollIntoView({ behavior: 'smooth' }), 150) }} className="mt-3 flex w-full flex-wrap items-center justify-between gap-2 rounded-2xl bg-red-50 p-3 text-left text-sm text-red-900 ring-1 ring-red-200 hover:bg-red-100">
          <span>🔥 A cancelled <b>{itemById(rescueHere[0].dishId).name}</b> is ready here: <b>{fmt(rescuePrice(itemById(rescueHere[0].dishId), rescueHere[0]))}</b> instead of {fmt(itemById(rescueHere[0].dishId).price)}{rescueHere.length > 1 ? ` (+${rescueHere.length - 1} more)` : ''}</span>
          <span className="font-bold text-red-700">Grab it →</span>
        </button>
      )}
      {joinGroup && (
        <div className="mt-3 rounded-2xl bg-sky-50 p-3 text-sm text-sky-900 ring-1 ring-sky-200">
          <b>Joining a shared order</b> from {joinGroup.hostLabel} · <Countdown until={joinGroup.expiresAt} /> left. Add your own items; you'll pay separately and the delivery fee is split {joinGroup.participants.length + 1} ways ({fmt(splitFee(joinGroup.baseFee, joinGroup.participants.length + 1))} each).
        </div>
      )}
      {!normal && !joinGroup && openNearby.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-sky-50 p-3 text-sm text-sky-900 ring-1 ring-sky-200">
          <span className="inline-flex items-center gap-2"><Users size={16} /> {openNearby[0].hostLabel} has an open order here. Join to split delivery.</span>
          <Btn size="sm" variant="outline" onClick={() => go('together')}>View</Btn>
        </div>
      )}

      <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
        {offers.map((c) => (
          <div key={c.code} className="shrink-0 rounded-xl border border-dashed border-orange-300 bg-white px-3 py-2">
            <div className="text-sm font-bold text-brand-ink">{c.title}</div>
            <div className="text-xs text-gray-600">{c.code} · {c.note}</div>
          </div>
        ))}
      </div>

      {!normal && <div className="mt-3"><SafeModeBar hiddenCount={dishes.length - safe.length} /></div>}
      <h2 className="mb-3 mt-5 text-lg font-bold text-gray-900">Menu {!p.showAll && <span className="text-sm font-medium text-gray-600">· {shown.length} of {dishes.length} shown</span>}</h2>
      <div className="grid grid-cols-1 gap-3 @3xl:grid-cols-2">
        {shown.map((x) => <DishRow key={x.id} dish={x} onAdd={addHere} />)}
      </div>
      {!shown.length && <Card className="p-5 text-sm text-gray-700">No dishes here match your Safe Mode. Turn on "Show all dishes anyway" to browse, or try <button className="font-semibold text-brand-ink underline" onClick={() => go('ai')}>AI Picks</button>.</Card>}
      <Disclaimer className="mt-4" />
      {modal}
    </div>
  )
}
