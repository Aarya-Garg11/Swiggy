import React, { useMemo, useState } from 'react'
import { Headphones, RotateCcw, ChevronRight, ChevronDown, Star, Search, CheckCircle2, X } from 'lucide-react'
import { useStore, useNow, go } from '../store.jsx'
import { Card, Btn, PageHeader, SampleTag, Chip, VegDot, RestaurantThumb, cx } from '../components/ui.jsx'
import { itemById, sourceById } from '../data/mock.js'
import { fmt } from '../lib/pricing.js'
import { trackOrder, fmtTime } from '../lib/tracking.js'
import { sampleHistory, monthKey, monthLabel } from '../lib/history.js'

const dateLabel = (ms) => {
  const d = new Date(ms), today = new Date()
  const diff = Math.round((new Date(today.toDateString()) - new Date(d.toDateString())) / 86400000)
  const day = diff === 0 ? 'Today' : diff === 1 ? 'Yesterday' : d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', ...(d.getFullYear() !== today.getFullYear() ? { year: 'numeric' } : {}) })
  return `${day}, ${fmtTime(ms)}`
}
const paidLabel = (o) => (o.paidVia === 'cod' ? 'Paid on delivery' : o.paidVia === 'points' ? 'Paid with points' : 'Paid by UPI')

function LiveOrder({ o, now }) {
  const t = trackOrder(o, now)
  const r = sourceById(o.restaurantId)
  return (
    <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-black/5">
    <button onClick={() => go('order/' + o.id)} className="block w-full text-left transition hover:bg-gray-50">
      <div className="flex items-center gap-3 p-4">
        <RestaurantThumb r={r} className="h-14 w-14 text-2xl" />
        <div className="min-w-0 flex-1">
          <div className="truncate text-base font-extrabold text-gray-900">{o.gift ? `🎁 Gift for ${o.gift.name}` : o.discreet ? 'Discreet order' : r.name}</div>
          <div className="flex items-center gap-1.5 text-sm font-semibold text-brand-ink"><span className="h-2 w-2 animate-ping rounded-full bg-brand" />{t.stageLabel} · {t.minsLeft} min</div>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 text-sm font-bold text-brand">TRACK <ChevronRight size={16} /></span>
      </div>
      <div className="grid grid-cols-5 gap-1 px-4 pb-4">{[0, 1, 2, 3, 4].map((i) => <div key={i} className={cx('h-1.5 rounded-full', i <= t.stage ? 'bg-brand' : 'bg-gray-200')} />)}</div>
    </button>
    <button onClick={() => go('help/' + o.id)} className="flex min-h-11 w-full items-center justify-center gap-1.5 border-t border-gray-100 text-sm font-extrabold text-gray-700 hover:bg-gray-50"><Headphones size={15} /> HELP WITH THIS ORDER</button>
    </div>
  )
}

function OrderCard({ o }) {
  const { state, dispatch } = useStore()
  const [open, setOpen] = useState(false)
  const [showItems, setShowItems] = useState(!o.discreet)
  const r = sourceById(o.restaurantId)
  const items = o.items.map((l) => ({ ...l, item: itemById(l.id) })).filter((l) => l.item)
  const saved = o.originalTotal + o.deliveryFee - o.total
  const reorder = () => {
    dispatch({ type: 'cart/set', cart: { restaurantId: o.restaurantId, lines: o.items.map((l) => ({ id: l.id, qty: l.qty })), couponCode: 'auto', joinGroupId: null } })
    go('cart')
  }
  return (
    <article className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-black/5">
      <div className="flex items-start gap-3 p-4 pb-3">
        <RestaurantThumb r={r} className="h-12 w-12 text-xl" />
        <div className="min-w-0 flex-1">
          <div className="truncate font-extrabold text-gray-900">{o.discreet ? 'Discreet order' : r.name}</div>
          <div className="truncate text-xs text-gray-500">{o.discreet ? 'Partner store' : r.tagline}</div>
        </div>
        <div className="shrink-0 text-right"><div className="font-extrabold text-gray-900">{fmt(o.total)}</div><ChevronRight size={16} className="ml-auto text-gray-400" /></div>
      </div>
      <div className="mx-4 border-t border-dashed border-gray-200" />
      <div className="px-4 py-3">
        {showItems ? (
          <ul className="space-y-1">
            {items.map((l) => <li key={l.id} className="flex items-start gap-2 text-sm text-gray-700">{l.item.diet && <span className="mt-1"><VegDot diet={l.item.diet} /></span>}<span>{l.qty} × {l.item.name}</span></li>)}
          </ul>
        ) : <button onClick={() => setShowItems(true)} className="text-sm font-semibold text-brand-ink hover:underline">Show items</button>}
        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gray-500">
          <span>{dateLabel(o.placedAt)}</span>
          {o.cancelled
            ? <span className="font-semibold text-red-700">Cancelled · {fmt(o.refunded || o.total)} refunded</span>
            : <span className="inline-flex items-center gap-1 font-semibold text-green-700"><CheckCircle2 size={13} /> Delivered</span>}
          {!o.cancelled && o.refunded > 0 && <span className="font-semibold text-sky-700">{fmt(o.refunded)} refunded</span>}
          {o.rescue && <span className="font-semibold text-green-700">🌱 Rescued meal</span>}
          {o.gift && <span className="font-semibold text-pink-700">🎁 Gift for {o.gift.name}</span>}
          {o.joinedGroupId && <span className="font-semibold text-sky-700">Shared delivery</span>}
          {(o.sample || o.history) && <span className="rounded bg-gray-100 px-1.5 py-0.5 font-semibold text-gray-600">Sample</span>}
        </div>
        {open && (
          <dl className="mt-3 space-y-1 rounded-xl bg-gray-50 p-3 text-sm">
            <div className="flex justify-between"><dt className="text-gray-600">Item total</dt><dd>{fmt(o.itemTotal)}{o.originalTotal > o.itemTotal && <span className="ml-1 text-xs text-gray-400 line-through">{fmt(o.originalTotal)}</span>}</dd></div>
            {o.couponDiscount > 0 && <div className="flex justify-between text-green-800"><dt>Coupon {o.couponCode}</dt><dd>−{fmt(o.couponDiscount)}</dd></div>}
            <div className="flex justify-between"><dt className="text-gray-600">Delivery</dt><dd>{o.deliveryPaid ? fmt(o.deliveryPaid) : 'FREE'}</dd></div>
            {o.pointsDiscount > 0 && <div className="flex justify-between text-violet-800"><dt>Points</dt><dd>−{fmt(o.pointsDiscount)}</dd></div>}
            <div className="flex justify-between border-t border-gray-200 pt-1 font-bold"><dt>{paidLabel(o)}</dt><dd>{fmt(o.total)}</dd></div>
            {saved > 0 && <div className="text-xs font-semibold text-green-800">You saved {fmt(saved)} on this order</div>}
          </dl>
        )}
      </div>
      <div className="grid grid-cols-3 border-t border-gray-100">
        {!o.rescue
          ? <button onClick={reorder} className="flex min-h-12 items-center justify-center gap-1.5 text-sm font-extrabold text-brand hover:bg-brand-soft"><RotateCcw size={15} /> REORDER</button>
          : <span className="flex min-h-12 items-center justify-center text-xs text-gray-500">One-off deal</span>}
        <button onClick={() => go('help/' + o.id)} className="flex min-h-12 items-center justify-center gap-1 border-l border-gray-100 text-sm font-extrabold text-gray-700 hover:bg-gray-50"><Headphones size={15} /> HELP</button>
        <button onClick={() => (o.history || o.sample ? setOpen((x) => !x) : go('order/' + o.id))} className="flex min-h-12 items-center justify-center gap-1 border-l border-gray-100 text-sm font-extrabold text-gray-700 hover:bg-gray-50">
          {o.rating?.food ? <><Star size={14} className="fill-amber-400 text-amber-400" /> {o.rating.food} ·</> : null} {open ? 'HIDE' : 'BILL'}
        </button>
      </div>
    </article>
  )
}

export default function Orders() {
  const { state } = useStore()
  const now = useNow(5000)
  const [tab, setTab] = useState('all')
  const [q, setQ] = useState('')
  const [openMonths, setOpenMonths] = useState({})
  const history = useMemo(() => sampleHistory(state.profile), [state.profile.diet, state.profile.allergies]) // eslint-disable-line react-hooks/exhaustive-deps

  const live = state.orders.filter((o) => !trackOrder(o, now).delivered)
  let past = [...state.orders.filter((o) => trackOrder(o, now).delivered), ...history].sort((a, b) => b.placedAt - a.placedAt)
  if (tab === 'food') past = past.filter((o) => !o.kindCare)
  if (tab === 'pantry') past = past.filter((o) => o.kindCare)
  if (tab === 'rescued') past = past.filter((o) => o.rescue)
  const term = q.trim().toLowerCase()
  if (term) past = past.filter((o) => !o.discreet && (sourceById(o.restaurantId).name.toLowerCase().includes(term) || o.items.some((l) => itemById(l.id)?.name.toLowerCase().includes(term))))

  const months = []
  for (const o of past) {
    const k = monthKey(o.placedAt)
    let m = months.find((x) => x.key === k)
    if (!m) months.push((m = { key: k, orders: [] }))
    m.orders.push(o)
  }
  const isOpen = (k, i) => openMonths[k] ?? (i < 2 || !!term)

  return (
    <div>
      <PageHeader title="My orders" subtitle="Track live orders and look back at everything you've ordered." right={<SampleTag />} />
      {live.length > 0 && (
        <section className="mb-6">
          <h2 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-gray-500">Active</h2>
          <div className="space-y-3">{live.map((o) => <LiveOrder key={o.id} o={o} now={now} />)}</div>
        </section>
      )}

      <h2 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-gray-500">Past orders</h2>
      <div className="flex items-center rounded-xl border border-gray-300 bg-white focus-within:border-brand">
        <Search size={18} className="ml-3 shrink-0 text-gray-500" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by restaurant or dish" aria-label="Search past orders" className="h-11 w-full rounded-xl px-3 outline-none" />
        {q && <button onClick={() => setQ('')} aria-label="Clear search" className="mr-1 grid h-9 w-9 place-items-center rounded-full text-gray-500 hover:bg-gray-100"><X size={16} /></button>}
      </div>
      <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
        {[['all', 'All'], ['food', 'Food'], ['rescued', 'Rescued meals'], ...(state.orders.some((o) => o.kindCare) ? [['pantry', 'Period Pantry']] : [])].map(([id, label]) => <Chip key={id} active={tab === id} onClick={() => setTab(id)}>{label}</Chip>)}
      </div>

      <div className="mt-4 space-y-5">
        {months.map((m, i) => {
          const spent = m.orders.reduce((s, o) => s + o.total, 0)
          const saved = m.orders.reduce((s, o) => s + Math.max(0, o.originalTotal + o.deliveryFee - o.total), 0)
          const open = isOpen(m.key, i)
          return (
            <section key={m.key}>
              <button onClick={() => setOpenMonths((x) => ({ ...x, [m.key]: !open }))} aria-expanded={open} className="flex w-full items-center justify-between gap-3 rounded-xl bg-white px-4 py-3 text-left ring-1 ring-black/5 hover:bg-gray-50">
                <span className="min-w-0">
                  <span className="block font-extrabold text-gray-900">{monthLabel(m.key)}</span>
                  <span className="block text-xs text-gray-600">{m.orders.length} order{m.orders.length > 1 ? 's' : ''} · {fmt(spent)} spent{saved > 0 ? ` · ${fmt(saved)} saved` : ''}</span>
                </span>
                <ChevronDown size={18} className={cx('shrink-0 text-gray-500 transition', open && 'rotate-180')} />
              </button>
              {open && <div className="mt-3 grid grid-cols-1 gap-3 @2xl:grid-cols-2">{m.orders.map((o) => <OrderCard key={o.id} o={o} />)}</div>}
            </section>
          )
        })}
        {!months.length && <Card className="p-6 text-center text-sm text-gray-600">{term ? `No orders match "${q}".` : 'No past orders yet.'}<div className="mt-3"><Btn onClick={() => go('food')}>Order food</Btn></div></Card>}
      </div>
      <p className="mt-4 text-xs text-gray-500">Orders older than this week are sample history for the demo and don't affect your budget or points.</p>
    </div>
  )
}
