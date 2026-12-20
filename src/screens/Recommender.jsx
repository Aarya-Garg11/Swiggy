import React, { useMemo, useRef, useState, useEffect } from 'react'
import { Send, Sparkles, Clock, Star } from 'lucide-react'
import { useStore, useDerived, go } from '../store.jsx'
import { Photo, dishEmoji } from '../components/ui.jsx'
import { dishPhoto } from '../data/photos.js'
import { Card, Btn, Badge, Chip, PageHeader, SafeModeBar, Disclaimer, VegDot, cx, useAddToCart, SampleTag } from '../components/ui.jsx'
import { parseQuery, recommend, describe, followUp, smallTalk, PICK_META, CUISINES } from '../lib/recommender.js'
import { fmt } from '../lib/pricing.js'
import { DIETS } from '../data/mock.js'

const SUGGESTIONS = ['Aloo paratha', 'Less than 20 g fat dinner', '₹150 lunch, high protein', 'Masala dosa under ₹120', '30 g protein, under 500 calories', 'Kuch meetha', 'How much protein in paneer wrap?']
const FOLLOW_UPS = ['Cheaper', 'More protein', 'Less oily', 'Something else', 'Lighter']
const EXAM_SUGGESTIONS = ['₹100 quick study lunch', '₹80 late-night snack', 'Light dinner, not fried', '₹150 high protein, quick']

function PriceLines({ bill }) {
  return (
    <dl className="space-y-1 text-sm">
      <div className="flex justify-between gap-2"><dt className="text-gray-600">Menu price</dt><dd className="text-gray-500 line-through">{fmt(bill.originalTotal)}</dd></div>
      {bill.studentSavings > 0 && <div className="flex justify-between gap-2"><dt className="text-sky-800">Student price</dt><dd className="text-sky-800">−{fmt(bill.studentSavings)}</dd></div>}
      <div className="flex justify-between gap-2"><dt className="text-gray-600">Coupon {bill.coupon && <b className="text-green-800">{bill.coupon.code}</b>}</dt><dd className="text-green-800">{bill.coupon ? (bill.couponDiscount ? `−${fmt(bill.couponDiscount)}` : 'Free delivery') : '—'}</dd></div>
      <div className="flex justify-between gap-2"><dt className="text-gray-600">Delivery</dt><dd className="text-gray-800">{bill.deliveryWaived ? <><span className="line-through text-gray-400">{fmt(bill.deliveryFee)}</span> FREE</> : fmt(bill.deliveryPaid)}</dd></div>
      <div className="flex justify-between gap-2 border-t border-gray-100 pt-1.5"><dt className="font-bold text-gray-900">You pay</dt><dd className="text-lg font-extrabold text-gray-900">{fmt(bill.total)}</dd></div>
    </dl>
  )
}

function OptionCard({ pick, onOrder }) {
  const meta = pick.meta || PICK_META[pick.kind]
  const c = pick.combo
  return (
    <Card className={cx('flex flex-col overflow-hidden p-4', c.unsafe && 'ring-red-300')}>
      <div className="-mx-4 -mt-4 mb-3 flex h-28 gap-0.5">
        {c.items.slice(0, 2).map((d) => <Photo key={d.id} src={dishPhoto(d.id)} emoji={dishEmoji(d)} hue={c.restaurant.hue} alt={d.name} className="h-full min-w-0 flex-1" emojiClass="text-4xl" />)}
      </div>
      <div className="flex items-center justify-between gap-2">
        <Badge tone={pick.kind === 'closest' ? 'gray' : pick.kind === 'value' ? 'orange' : pick.kind === 'healthy' ? 'green' : 'blue'}>{meta.emoji} {meta.title}</Badge>
        <span className="text-xs font-semibold text-green-800">Save {fmt(c.bill.totalSavings)}</span>
      </div>
      <div className="mt-3 font-bold leading-snug text-gray-900">{c.restaurant.name}</div>
      <div className="flex flex-wrap items-center gap-x-3 text-xs text-gray-600"><span className="inline-flex items-center gap-1"><Star size={12} className="fill-green-700 text-green-700" />{c.restaurant.rating}</span><span className="inline-flex items-center gap-1"><Clock size={12} />{c.restaurant.eta} min</span></div>
      <ul className="mt-2 space-y-1">
        {c.items.map((d) => <li key={d.id} className="flex items-start gap-2 text-sm text-gray-800"><span className="mt-0.5"><VegDot diet={d.diet} /></span><span className="min-w-0">{d.name}{d.jain && <span className="text-green-800"> · Jain</span>}</span></li>)}
      </ul>
      <div className="mt-2 flex flex-wrap items-center gap-1"><Badge tone="blue">~{c.protein} g protein</Badge><Badge>~{c.kcal} kcal</Badge><Badge>~{c.fat} g fat</Badge><Badge>~{c.carbs} g carbs</Badge><span className="text-[11px] text-gray-500">estimated</span></div>
      {pick.misses?.length > 0 && <p className="mt-2 rounded-lg bg-amber-50 px-2 py-1.5 text-xs text-amber-900 ring-1 ring-amber-200">Doesn't meet: {pick.misses.join(', ')}</p>}
      {c.unsafe && <div className="mt-2"><Badge tone="red">⚠ Outside your Safe Mode</Badge></div>}
      <div className="mt-3 flex-1 rounded-xl bg-gray-50 p-3"><PriceLines bill={c.bill} /></div>
      <Btn className="mt-3 w-full" onClick={() => onOrder(c)}>Order this · {fmt(c.bill.total)}</Btn>
    </Card>
  )
}

export default function Recommender({ initialQuery }) {
  const { state, dispatch } = useStore()
  const d = useDerived()
  const p = state.profile
  const { add, modal } = useAddToCart()
  const [input, setInput] = useState('')
  const [chat, setChat] = useState([{ role: 'ai', text: `Ask for anything in your own words, in any spelling (aloo, alu, aalo all work): a dish or ingredient ("gobi", "paneer wrap"), a budget ("under 120"), or nutrition ("20 g fat" = about 20 g, "less than 20 g fat" = at most 20 g). I only show food that matches everything you ask${p.showAll ? '' : ` and your Safe Mode (${DIETS.find((x) => x.id === p.diet)?.label})`}. Prices and coupons are calculated exactly, never guessed.` }])
  // Every new question starts from these, so an old budget or filter never sneaks into a new answer.
  // Nothing is added that wasn't asked for: no budget unless one is given.
  const DEFAULTS = { budget: null, diet: null, cuisine: 'Any' }
  const [filters, setFilters] = useState(DEFAULTS)
  const [asked, setAsked] = useState(false)
  const endRef = useRef(null)

  const ctx = { profile: p, isFasting: d.isFasting, showAll: p.showAll, isStudent: d.isStudent, weeklyLeft: d.budget ? d.left : undefined }
  const result = useMemo(() => asked ? recommend({ filters, ...ctx }) : null,
    [asked, filters, p, d.isFasting, d.isStudent, d.left, d.budget]) // eslint-disable-line react-hooks/exhaustive-deps

  const send = (text) => {
    const t = (text ?? input).trim()
    if (!t) return
    const chat0 = smallTalk(t)
    if (chat0) { setChat((c) => [...c, { role: 'user', text: t }, { role: 'ai', text: chat0 }]); setInput(''); return }
    // "cheaper", "more protein", "something else"… refine the last answer instead of starting over.
    const fu = asked ? followUp(t, filters, result) : null
    const parsed = fu ? fu.filters : parseQuery(t) // ← rule-based today; an LLM would plug in inside parseQuery()
    const next = fu ? fu.filters : { ...DEFAULTS, ...parsed }
    const r = recommend({ filters: next, ...ctx })
    const heard = fu ? ['refining: ' + fu.label] : describe(parsed)
    const dish = parsed.dishes?.length && r.matched.length
    const key = r.notes.find((n) => /is hidden by your Safe Mode|couldn't find|isn't on any menu|No option near you|No single|Nothing/.test(n))
    const unknown = !fu && parsed.unknown?.length ? `I don't know "${parsed.unknown.join('", "')}" yet, so I left ${parsed.unknown.length > 1 ? 'those words' : 'that word'} out. ` : ''
    const count = (n) => (n === 1 ? 'is 1 option' : `are ${n} options`)
    const price = r.budgetGiven ? ` under ${fmt(r.cap)}` : ''
    let reply
    if (fu && key && !chat.some((m) => m.role === 'ai' && m.text === key)) reply = key
    else if (fu) reply = r.picks.length ? `Updated (${fu.label}). Here ${count(r.picks.length)}.${r.notes.some((n) => /everything that matches/.test(n)) ? " That's everything that matches." : ''}` : (key || r.notes.at(-1) || 'Nothing matches that.')
    else if (r.info) reply = `Estimated nutrition: ${r.info.join(' · ')}.${r.picks.length ? ' Here are ways to order it.' : ''}`
    else if (key) reply = unknown + key
    else if (!heard.length) reply = unknown + `I couldn't spot a dish, ingredient, budget or nutrition goal in that, so here are popular picks. Try "aloo paratha", "paneer under ₹150" or "less than 20 g fat".`
    else if (r.picks.length) reply = `${unknown}${dish ? `Found ${r.found} ${r.found === 1 ? 'dish' : 'dishes'} for "${parsed.dishes.join(' ')}"${r.found < r.matched.length ? (r.found === 1 ? ' that suits you' : ' that suit you') : ''}. ` : ''}Here ${count(r.picks.length)}${price} that match${r.picks.length === 1 ? 'es' : ''} everything you asked, after coupons and delivery.`
    else reply = unknown + (r.notes.at(-1) || 'Nothing matches that yet.')
    setFilters(next)
    setAsked(true)
    setChat((c) => [...c, { role: 'user', text: t }, { role: 'ai', text: reply, heard }])
    setInput('')
  }
  // Arriving from Home with a question (#/ai/<text>) → answer it right away.
  const autoAsked = useRef(false)
  useEffect(() => { if (initialQuery && !autoAsked.current) { autoAsked.current = true; send(initialQuery) } }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (asked) endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }) }, [chat.length, asked])

  const setF = (patch) => { setFilters((f) => ({ ...f, ...patch })); setAsked(true) }
  const order = (c) => {
    dispatch({ type: 'cart/set', cart: { restaurantId: c.restaurant.id, lines: c.items.map((x) => ({ id: x.id, qty: 1 })), couponCode: c.bill.coupon?.code || 'auto' } })
    go('cart')
  }

  return (
    <div>
      <PageHeader title="AI Picks" subtitle="Your budget, your diet, best coupon auto-applied." right={<SampleTag />} />

      <Card className="p-4">
        <div className="max-h-72 space-y-3 overflow-y-auto pr-1" aria-live="polite">
          {chat.map((m, i) => (
            <div key={i} className={cx('flex', m.role === 'user' ? 'justify-end' : 'justify-start')}>
              <div className={cx('max-w-[85%] rounded-2xl px-4 py-2.5 text-sm', m.role === 'user' ? 'rounded-br-md bg-brand text-white' : 'rounded-bl-md bg-gray-100 text-gray-900')}>
                {m.heard?.length > 0 && <div className="mb-1.5 flex flex-wrap items-center gap-1 text-xs"><span className="font-semibold text-gray-600">I understood:</span>{m.heard.map((h) => <span key={h} className="rounded-full bg-white px-2 py-0.5 font-medium text-gray-800 ring-1 ring-gray-200">{h}</span>)}</div>}
                {m.role === 'ai' && <Sparkles size={14} className="mb-0.5 mr-1 inline text-brand-ink" />}{m.text}
              </div>
            </div>
          ))}
          <div ref={endRef} />
        </div>
        <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
          {(asked && result?.picks.length ? FOLLOW_UPS : d.isFasting ? ['₹120 vrat lunch', '₹60 fasting snack', '₹150 filling vrat meal'] : p.examMode ? EXAM_SUGGESTIONS : SUGGESTIONS).map((s) => <button key={s} onClick={() => send(s)} className="min-h-9 shrink-0 rounded-full bg-brand-soft px-3 text-sm font-medium text-brand-ink hover:bg-orange-100">{s}</button>)}
        </div>
        <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); send() }}>
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder={asked ? 'Ask again, or say "cheaper", "more protein"…' : 'Try "dosa under 100 rupees" or "kam tel wala dinner"'} aria-label="Ask for a meal" className="h-12 min-w-0 flex-1 rounded-xl border border-gray-300 px-4 outline-none focus:border-brand" />
          <Btn type="submit" size="lg" aria-label="Send"><Send size={18} /><span className="hidden sm:inline">Ask</span></Btn>
        </form>

        <div className="mt-4 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="w-16 shrink-0 text-xs font-semibold uppercase text-gray-500">Budget</span>
            <Chip active={!filters.budget} onClick={() => setF({ budget: null, budgetMin: null })}>Any</Chip>
            {[100, 150, 200, 250].map((b) => <Chip key={b} active={filters.budget === b} onClick={() => setF({ budget: b, budgetMin: null })}>₹{b}</Chip>)}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="w-16 shrink-0 text-xs font-semibold uppercase text-gray-500">Mood</span>
            <Chip active={filters.highProtein} onClick={() => setF({ highProtein: !filters.highProtein })}>💪 High protein</Chip>
            <Chip active={filters.healthy} onClick={() => setF({ healthy: !filters.healthy })}>🥗 Healthy</Chip>
            <Chip active={filters.spicy} onClick={() => setF({ spicy: !filters.spicy })}>🌶️ Spicy</Chip>
            <Chip active={filters.quick} onClick={() => setF({ quick: !filters.quick })}>⚡ Quick</Chip>
            <Chip active={filters.lowFat} onClick={() => setF({ lowFat: !filters.lowFat })}>💧 Low fat</Chip>
            <Chip active={filters.lowCal} onClick={() => setF({ lowCal: !filters.lowCal })}>🪶 Light</Chip>
          </div>
          <details className="group pt-1">
            <summary className="inline-flex min-h-9 cursor-pointer list-none items-center gap-1 rounded-full px-1 text-sm font-semibold text-brand-ink hover:underline">More filters (diet, cuisine) <span className="transition group-open:rotate-180">▾</span></summary>
            <div className="mt-2 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="w-16 shrink-0 text-xs font-semibold uppercase text-gray-500">Diet</span>
                <Chip active={!filters.diet} onClick={() => setF({ diet: null })}>My profile</Chip>
                {DIETS.map((x) => <Chip key={x.id} active={filters.diet === x.id} onClick={() => setF({ diet: x.id })}>{x.short}</Chip>)}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="w-16 shrink-0 text-xs font-semibold uppercase text-gray-500">Cuisine</span>
                {CUISINES.map((c) => <Chip key={c} active={filters.cuisine === c} onClick={() => setF({ cuisine: c })}>{c}</Chip>)}
              </div>
            </div>
          </details>
        </div>
      </Card>

      <div className="mt-4"><SafeModeBar /></div>

      {result && (
        <>
          {result.notes.map((n) => <p key={n} className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">{n}</p>)}
          {result.picks.length > 0 && (
            <>
              <h2 className="mb-3 mt-6 text-lg font-bold text-gray-900">{result.picks.length} pick{result.picks.length > 1 ? 's' : ''}{result.budgetGiven ? ` under ${fmt(result.cap)}` : ''}, coupons applied</h2>
              <div className="grid grid-cols-1 gap-4 @xl:grid-cols-3">
                {result.picks.map((pk) => <OptionCard key={pk.kind} pick={pk} onOrder={order} />)}
              </div>
            </>
          )}
          {result.closest.length > 0 && (
            <>
              <h2 className="mb-1 mt-6 text-lg font-bold text-gray-900">Closest options</h2>
              <p className="mb-3 text-sm text-gray-600">Nothing matches everything you asked. These come nearest; each says what it misses.</p>
              <div className="grid grid-cols-1 gap-4 @xl:grid-cols-3">
                {result.closest.map((pk) => <OptionCard key={pk.combo.key} pick={pk} onOrder={order} />)}
              </div>
            </>
          )}
          {result.under.length > 0 && <>
          <h2 className="mb-1 mt-6 text-lg font-bold text-gray-900">{filters.dishes?.length ? `Every ${describe({ dishes: filters.dishes })[0]} option that matches` : 'Everything that matches'}{result.budgetGiven ? ` under ${fmt(result.cap)}` : ''}</h2>
          <p className="mb-3 text-sm text-gray-600">{result.under.length} single dish{result.under.length === 1 ? '' : 'es'}, including delivery, {Object.values(filters.nut || {}).some((x) => x.about != null) ? 'closest to your numbers first' : 'cheapest first'}.</p>
          <Card className="max-h-[26rem] divide-y divide-gray-100 overflow-y-auto">
            {result.under.map((c) => {
              const dish = c.items[0]
              return (
                <div key={c.key} className="flex items-center gap-3 p-3">
                  <VegDot diet={dish.diet} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold text-gray-900">{dish.name}</div>
                    <div className="truncate text-xs text-gray-600">{c.restaurant.name} · ~{dish.protein} g protein · ~{dish.kcal} kcal · ~{dish.fat} g fat{c.bill.coupon && <> · <b className="text-green-800">{c.bill.coupon.code}</b></>}</div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="font-extrabold text-gray-900">{fmt(c.bill.total)}</div>
                    <div className="text-xs text-gray-500 line-through">{fmt(c.bill.originalTotal + c.bill.deliveryFee)}</div>
                  </div>
                  <Btn size="sm" variant="outline" className="min-h-10 shrink-0" onClick={() => add(dish)}>Add</Btn>
                </div>
              )
            })}
          </Card>
          </>}
          <Disclaimer className="mt-4">Prices, coupons and savings are calculated by fixed rules from the menu and coupon data (no AI estimates). Nutrition values are estimated. Dietary info is restaurant-declared.</Disclaimer>
        </>
      )}
      {modal}
    </div>
  )
}
