// Live order tracking UI: status steps, a simulated map, the delivery partner,
// and a "track your order" bar shown across the app while an order is on its way.
import React, { useEffect, useRef, useState } from 'react'
import { Phone, MessageCircle, Star, Check, Bike, ShieldCheck, Send, FastForward, ChevronRight } from 'lucide-react'
import { useStore, useNow, go } from '../store.jsx'
import { Card, Btn, Modal, cx } from './ui.jsx'
import { sourceById } from '../data/mock.js'
import { fmt } from '../lib/pricing.js'
import { trackOrder, riderFor, STAGES, fmtTime, isLive } from '../lib/tracking.js'

// Route on the sample map (viewBox 320 × 180): restaurant → hostel.
const ROUTE = [[44, 142], [44, 96], [164, 96], [164, 50], [276, 50]]
const SEG = ROUTE.slice(1).map((p, i) => Math.hypot(p[0] - ROUTE[i][0], p[1] - ROUTE[i][1]))
const TOTAL = SEG.reduce((a, b) => a + b, 0)
function pointAt(t) {
  let d = Math.max(0, Math.min(1, t)) * TOTAL
  for (let i = 0; i < SEG.length; i++) {
    if (d <= SEG[i]) { const [a, b] = [ROUTE[i], ROUTE[i + 1]]; const k = d / SEG[i]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k] }
    d -= SEG[i]
  }
  return ROUTE.at(-1)
}

export function LiveMap({ order, track, block }) {
  const r = sourceById(order.restaurantId)
  const showRider = track.riderAssigned
  const [x, y] = pointAt(track.progress)
  const path = 'M' + ROUTE.map((p) => p.join(' ')).join(' L')
  return (
    <div className="relative overflow-hidden rounded-2xl bg-[#EEF2F0] ring-1 ring-black/5">
      <svg viewBox="0 0 320 180" className="block h-auto w-full" role="img" aria-label={`Map: rider ${track.delivered ? 'has delivered' : showRider ? `is ${Math.round(track.progress * 100)}% of the way` : 'is being assigned'} from ${order.discreet ? 'the store' : r.name} to ${block}`}>
        {/* city blocks */}
        {[[8, 8, 70, 70], [92, 8, 60, 70], [182, 70, 60, 60], [252, 70, 60, 100], [70, 112, 80, 60], [182, 140, 60, 36], [190, 8, 70, 30]].map(([a, b, w, h], i) => <rect key={i} x={a} y={b} width={w} height={h} rx="6" fill="#DDE5E0" />)}
        <rect x="262" y="8" width="50" height="30" rx="6" fill="#CFE8D5" />
        {/* roads */}
        {['M0 96 H320', 'M0 50 H320', 'M44 0 V180', 'M164 0 V180', 'M0 142 H160', 'M276 0 V96'].map((d) => <path key={d} d={d} stroke="#fff" strokeWidth="9" fill="none" />)}
        {/* route: grey ahead, orange done */}
        <path d={path} stroke="#9CA3AF" strokeWidth="3" strokeDasharray="5 5" fill="none" strokeLinecap="round" />
        <path d={path} pathLength="1" stroke="#FC8019" strokeWidth="4" fill="none" strokeLinecap="round" strokeDasharray={`${track.progress} 1`} style={{ transition: 'stroke-dasharray 1s linear' }} />
        {/* restaurant + hostel pins */}
        <g transform="translate(44 142)"><circle r="13" fill="#fff" stroke="#111827" strokeWidth="1.5" /><text textAnchor="middle" dy="5" fontSize="14">{order.discreet ? '🛍️' : r.emoji}</text></g>
        <g transform="translate(276 50)"><circle r="13" fill="#111827" /><text textAnchor="middle" dy="5" fontSize="14">🏠</text></g>
        {showRider && (
          <g style={{ transform: `translate(${x}px, ${y}px)`, transition: 'transform 1s linear' }}>
            <circle r="15" fill="#FC8019" opacity="0.25"><animate attributeName="r" values="12;18;12" dur="2s" repeatCount="indefinite" /></circle>
            <circle r="11" fill="#FC8019" stroke="#fff" strokeWidth="2" /><text textAnchor="middle" dy="4.5" fontSize="12">🛵</text>
          </g>
        )}
      </svg>
      <div className="pointer-events-none absolute left-2 top-2 rounded-lg bg-white/90 px-2 py-1 text-[11px] font-semibold text-gray-700 shadow-sm">{order.discreet ? 'Store' : r.name} → {block}</div>
      <div className="pointer-events-none absolute bottom-2 right-2 rounded-lg bg-white/90 px-2 py-1 text-[11px] text-gray-600 shadow-sm">Sample map · {r.distanceKm} km</div>
    </div>
  )
}

function CallModal({ rider, onClose }) {
  const [phase, setPhase] = useState('ringing')
  useEffect(() => { const t = setTimeout(() => setPhase('connected'), 2200); return () => clearTimeout(t) }, [])
  return (
    <Modal title={`Call ${rider.name}`} onClose={onClose}>
      <div className="py-2 text-center">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-brand-soft text-2xl">🛵</div>
        <div className="mt-2 font-bold text-gray-900">{rider.name}</div>
        <div className="text-sm text-gray-600">via masked number {rider.masked}</div>
        <div className={cx('mt-3 inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-semibold', phase === 'ringing' ? 'bg-amber-50 text-amber-800' : 'bg-green-50 text-green-800')}>
          {phase === 'ringing' ? <><span className="h-2 w-2 animate-ping rounded-full bg-amber-500" /> Ringing…</> : <><Check size={14} /> Connected (demo)</>}
        </div>
        <p className="mt-3 text-xs text-gray-500">Calls go through a masked number, so neither of you sees the other's real number. This is a prototype: no real call is made.</p>
        <Btn className="mt-4 w-full bg-red-600 hover:bg-red-700" onClick={onClose}>End call</Btn>
      </div>
    </Modal>
  )
}

const QUICK = ['Please leave it at the hostel gate', 'Call me when you reach', "I'm coming down", 'Please hand it to the security desk']
const REPLIES = ['Okay, noted 👍', 'Sure, will do.', "Okay, I'll be there in a few minutes.", 'Theek hai 👍']

function ChatModal({ rider, onClose }) {
  const [msgs, setMsgs] = useState([{ from: 'rider', text: `Hi, I'm ${rider.name.split(' ')[0]}, your delivery partner. I'll be there soon.` }])
  const [text, setText] = useState('')
  const end = useRef(null)
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }) }, [msgs.length])
  const send = (t) => {
    const v = (t ?? text).trim()
    if (!v) return
    setMsgs((m) => [...m, { from: 'me', text: v }])
    setText('')
    setTimeout(() => setMsgs((m) => [...m, { from: 'rider', text: REPLIES[m.length % REPLIES.length] }]), 1200)
  }
  return (
    <Modal title={`Chat with ${rider.name}`} onClose={onClose}>
      <div className="max-h-64 space-y-2 overflow-y-auto rounded-xl bg-gray-50 p-3" aria-live="polite">
        {msgs.map((m, i) => (
          <div key={i} className={cx('flex', m.from === 'me' ? 'justify-end' : 'justify-start')}>
            <div className={cx('max-w-[80%] rounded-2xl px-3 py-2 text-sm', m.from === 'me' ? 'rounded-br-md bg-brand text-white' : 'rounded-bl-md bg-white text-gray-900 ring-1 ring-gray-200')}>{m.text}</div>
          </div>
        ))}
        <div ref={end} />
      </div>
      <div className="no-scrollbar mt-2 flex gap-2 overflow-x-auto">{QUICK.map((q) => <button key={q} onClick={() => send(q)} className="min-h-9 shrink-0 rounded-full bg-brand-soft px-3 text-xs font-medium text-brand-ink">{q}</button>)}</div>
      <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); send() }}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Type a message" aria-label="Message to delivery partner" className="h-11 min-w-0 flex-1 rounded-xl border border-gray-300 px-3 outline-none focus:border-brand" />
        <Btn type="submit" aria-label="Send message"><Send size={16} /></Btn>
      </form>
      <p className="mt-2 text-xs text-gray-500">Prototype chat with sample replies. Please don't share your room number or phone number in chat.</p>
    </Modal>
  )
}

function Stars({ value, onChange, label }) {
  return (
    <div className="flex items-center gap-1" role="radiogroup" aria-label={label}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} role="radio" aria-checked={value === n} aria-label={`${n} star${n > 1 ? 's' : ''}`} onClick={() => onChange(n)} className="grid h-9 w-9 place-items-center rounded-full hover:bg-amber-50">
          <Star size={22} className={n <= (value || 0) ? 'fill-amber-400 text-amber-400' : 'text-gray-300'} />
        </button>
      ))}
    </div>
  )
}

const RATE_TAGS = { good: ['Tasty', 'Hot & fresh', 'Good portion', 'Well packed'], bad: ['Cold', 'Late', 'Spilled', 'Less quantity', 'Wrong item'] }

/** Stars for food + delivery, optional comment, then an explicit Submit. */
function RatingForm({ order, riderName }) {
  const { dispatch } = useStore()
  const saved = order.rating?.submittedAt ? order.rating : null
  const [editing, setEditing] = useState(!saved)
  const [food, setFood] = useState(saved?.food || 0)
  const [riderStars, setRiderStars] = useState(saved?.rider || 0)
  const [tags, setTags] = useState(saved?.tags || [])
  const [comment, setComment] = useState(saved?.comment || '')
  const low = (food && food <= 3) || (riderStars && riderStars <= 3)
  const submit = () => {
    dispatch({ type: 'order/rate', id: order.id, rating: { food: food || undefined, rider: riderStars || undefined, tags, comment: comment.trim().slice(0, 200), submittedAt: Date.now() } })
    dispatch({ type: 'toast', toast: { text: 'Thanks! Your rating was submitted.' } })
    setEditing(false)
  }
  if (!editing && saved) return (
    <div className="rounded-2xl bg-green-50 p-3 ring-1 ring-green-200">
      <div className="flex items-center justify-between gap-2"><span className="text-sm font-bold text-green-900">✓ Rating submitted</span><button onClick={() => setEditing(true)} className="text-xs font-semibold text-green-800 underline">Edit</button></div>
      <div className="mt-1 flex flex-wrap gap-x-3 text-sm text-green-900">
        {saved.food && <span>Food <b>{saved.food}★</b></span>}{saved.rider && <span>Delivery <b>{saved.rider}★</b></span>}
      </div>
      {saved.tags?.length > 0 && <div className="mt-1 text-xs text-green-800">{saved.tags.join(' · ')}</div>}
      {saved.comment && <div className="mt-1 text-xs italic text-green-900">"{saved.comment}"</div>}
    </div>
  )
  return (
    <div className="rounded-2xl bg-white p-3 ring-1 ring-black/5">
      <div className="text-sm font-semibold text-gray-900">How was it?</div>
      <div className="mt-1 text-xs text-gray-600">Food</div>
      <Stars label="Rate the food" value={food} onChange={setFood} />
      <div className="mt-1 text-xs text-gray-600">Delivery by {riderName}</div>
      <Stars label="Rate the delivery" value={riderStars} onChange={setRiderStars} />
      {(food > 0 || riderStars > 0) && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {(low ? RATE_TAGS.bad : RATE_TAGS.good).map((q) => (
            <button key={q} aria-pressed={tags.includes(q)} onClick={() => setTags((x) => (x.includes(q) ? x.filter((y) => y !== q) : [...x, q]))}
              className={cx('min-h-8 rounded-full px-2.5 text-xs font-semibold ring-1', tags.includes(q) ? 'bg-brand text-white ring-brand' : 'bg-white text-gray-700 ring-gray-200 hover:bg-gray-50')}>{q}</button>
          ))}
        </div>
      )}
      <textarea value={comment} onChange={(e) => setComment(e.target.value)} maxLength={200} rows={2} placeholder="Anything else? (optional)" aria-label="Comment (optional)" className="mt-2 w-full resize-none rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-brand" />
      <button onClick={submit} disabled={!food && !riderStars} className="mt-2 min-h-11 w-full rounded-xl bg-brand font-bold text-white hover:bg-brand-dark disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-500">
        {food || riderStars ? 'Submit rating' : 'Tap the stars to rate'}
      </button>
    </div>
  )
}

/** Full tracking card for one order. */
export function TrackingCard({ order }) {
  const { state, dispatch } = useStore()
  const now = useNow(1000)
  const [modal, setModal] = useState(null)
  const t = trackOrder(order, now)
  const rider = riderFor(order)
  const r = sourceById(order.restaurantId)
  const block = order.gift ? `${order.gift.name} (${order.gift.address.hostel})` : state.profile.block
  const place = order.discreet ? 'store' : 'restaurant'
  const riderLine = t.stage <= 1 ? (!t.riderAssigned ? 'Assigning a delivery partner nearby…' : t.atRestaurant ? `${rider.name} is waiting at the ${place}` : `${rider.name} is heading to the ${place}`)
    : t.cancelled ? 'This order was cancelled' : t.delivered ? `Delivered by ${rider.name}` : `${rider.name} is on the way to ${block}`

  return (
    <Card className="overflow-hidden">
      <div className={cx('p-5 text-white', t.cancelled ? 'bg-gradient-to-r from-gray-600 to-gray-700' : t.delivered ? 'bg-gradient-to-r from-green-600 to-emerald-600' : 'bg-gradient-to-r from-brand to-orange-500')}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-sm font-semibold opacity-90">{order.discreet ? 'Discreet order' : r.name}</div>
            <div className="text-2xl font-extrabold">{t.cancelled ? 'Order cancelled' : t.delivered ? `Delivered at ${fmtTime(t.arrivesAt)}` : t.stageLabel}</div>
            {t.cancelled && <div className="text-sm opacity-95">{fmt(order.refunded || order.total)} refunded{order.paidVia === 'cod' ? '' : ' to your original payment method'} (simulated)</div>}
            {!t.delivered && <div className="text-sm opacity-95">Arriving in <b>{t.minsLeft} min</b> · by {fmtTime(t.arrivesAt)} · to {block}</div>}
          </div>
          {!t.delivered && <div className="shrink-0 rounded-2xl bg-white/20 px-3 py-2 text-center"><div className="text-2xl font-extrabold leading-none">{t.minsLeft}</div><div className="text-[11px]">min</div></div>}
        </div>
        {/* steps */}
        <ol className="mt-4 grid grid-cols-5 gap-1" aria-label="Order progress">
          {STAGES.map((s, i) => (
            <li key={s.key} className="min-w-0">
              <div className={cx('h-1.5 rounded-full', i <= t.stage ? 'bg-white' : 'bg-white/30')} />
              <div className={cx('mt-1 truncate text-[11px] font-semibold', i <= t.stage ? 'opacity-100' : 'opacity-70')} aria-current={i === t.stage ? 'step' : undefined}>{s.label}</div>
            </li>
          ))}
        </ol>
      </div>

      <div className="grid grid-cols-1 gap-4 p-4 @2xl:grid-cols-[1.4fr_1fr]">
        <LiveMap order={order} track={t} block={block} />
        <div className="space-y-3">
          {order.gift && (
            <div className="rounded-2xl bg-pink-50 p-3 text-sm text-rose-900 ring-1 ring-pink-200">
              <div className="font-bold">🎁 Gift for {order.gift.name}</div>
              <div className="text-xs">{order.gift.address.hostel}, {order.gift.address.college}</div>
              {order.gift.note && <div className="mt-1 text-xs italic">"{order.gift.note}" · {order.gift.showFrom ? `From ${state.profile.name || 'you'}` : 'From someone who cares'}</div>}
              <div className="mt-1 text-xs">The rider will call <b>you</b> at the gate. Let her know it's coming.</div>
            </div>
          )}
          <div className="rounded-2xl bg-gray-50 p-3">
            <div className="text-xs font-semibold uppercase tracking-wide text-gray-500">Delivery partner</div>
            {t.riderAssigned ? (
              <>
                <div className="mt-1 flex items-center gap-3">
                  <div className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-brand-soft text-xl">🛵</div>
                  <div className="min-w-0">
                    <div className="font-bold text-gray-900">{rider.name}</div>
                    <div className="flex flex-wrap items-center gap-x-2 text-xs text-gray-600"><span className="inline-flex items-center gap-0.5"><Star size={12} className="fill-amber-400 text-amber-400" />{rider.rating}</span><span>{rider.trips.toLocaleString('en-IN')} deliveries</span></div>
                    <div className="text-xs text-gray-600"><Bike size={12} className="mr-1 inline" />{rider.vehicle}{rider.plate !== '—' ? ` · ${rider.plate}` : ''} · speaks {rider.langs}</div>
                  </div>
                </div>
                <div className="mt-2 text-sm text-gray-700">{riderLine}</div>
                {!t.delivered && (
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <Btn variant="outline" onClick={() => setModal('call')}><Phone size={16} /> Call</Btn>
                    <Btn variant="outline" onClick={() => setModal('chat')}><MessageCircle size={16} /> Chat</Btn>
                  </div>
                )}
                <p className="mt-2 flex items-start gap-1 text-[11px] text-gray-500"><ShieldCheck size={12} className="mt-px shrink-0 text-green-700" /> Contact via masked number {rider.masked}. Your real number stays private.</p>
              </>
            ) : <div className="mt-1 flex items-center gap-2 text-sm text-gray-700"><span className="h-2 w-2 animate-ping rounded-full bg-brand" /> {riderLine}</div>}
          </div>

          {t.delivered ? (
            <div className="space-y-2">
              {!t.cancelled && <RatingForm order={order} riderName={rider.name} />}
              <button onClick={() => go('help/' + order.id)} className="inline-flex min-h-9 items-center rounded-full bg-gray-100 px-3 text-xs font-semibold text-gray-700 hover:bg-gray-200">🎧 Get help with this order</button>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              <button onClick={() => dispatch({ type: 'order/advance', id: order.id, mins: 5 })} className="inline-flex min-h-9 items-center gap-1 rounded-full bg-gray-100 px-3 text-xs font-semibold text-gray-700 hover:bg-gray-200"><FastForward size={14} /> Demo: skip 5 min</button>
              <button onClick={() => go('help/' + order.id)} className="min-h-9 rounded-full bg-gray-100 px-3 text-xs font-semibold text-gray-700 hover:bg-gray-200">🎧 Help with this order</button>
            </div>
          )}
        </div>
      </div>
      {modal === 'call' && <CallModal rider={rider} onClose={() => setModal(null)} />}
      {modal === 'chat' && <ChatModal rider={rider} onClose={() => setModal(null)} />}
    </Card>
  )
}

/** Compact "your order is on the way" bar shown at the top of other screens. */
export function ActiveOrderBar({ route }) {
  const { state } = useStore()
  const now = useNow(5000)
  const live = state.orders.filter((o) => isLive(o, now))
  if (!live.length || route.name === 'order' || route.name === 'orders') return null
  const o = live[0]
  const t = trackOrder(o, now)
  const r = sourceById(o.restaurantId)
  return (
    <button onClick={() => go('order/' + o.id)} className="mb-4 flex w-full items-center gap-3 rounded-2xl bg-gray-900 px-4 py-3 text-left text-white shadow-sm hover:bg-gray-800" aria-label={`Track your order: ${t.stageLabel}, ${t.minsLeft} minutes`}>
      <span className="text-xl">🛵</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-bold">{t.stageLabel} · {t.minsLeft} min</span>
        <span className="block truncate text-xs text-white/80">{o.discreet ? 'Discreet order' : r.name}{live.length > 1 ? ` · +${live.length - 1} more on the way` : ''}</span>
      </span>
      <span className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-orange-300">Track <ChevronRight size={16} /></span>
    </button>
  )
}

