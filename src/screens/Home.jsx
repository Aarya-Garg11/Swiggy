import React, { useState } from 'react'
import { Sparkles, UtensilsCrossed, CalendarDays, Users, HeartPulse, Gift, Flower2, BookOpen, ChevronRight, Moon, Search, ShieldCheck, Star, Clock, Send, Zap, Coffee, X } from 'lucide-react'
import { useStore, useDerived, go, useNow } from '../store.jsx'
import PaymentSheet from '../components/Payment.jsx'
import { Card, Btn, Badge, StudentBadge, Progress, Toggle, SectionTitle, SampleTag, cx, DishRow, useAddToCart, Modal, VegDot } from '../components/ui.jsx'
import { PointsMini, TogetherAlerts } from '../components/RightPanel.jsx'
import { fmt, unitPrice, rescuePrice } from '../lib/pricing.js'
import { safeModeSummary, isScheduledFastToday, visible, canOrderFrom } from '../lib/safety.js'
import { todaysMeal } from '../lib/mess.js'
import { mealLog, weeklyScore, nudges } from '../lib/nutrition.js'
import { sourceById, DISHES, RESTAURANTS, itemById, RESCUE_DELIVERY } from '../data/mock.js'
import { checkItem } from '../lib/safety.js'
import { cycleStatus, fmtDay } from '../lib/cycle.js'
import { splitFee } from '../lib/pricing.js'
import { Countdown, RestaurantThumb, RestaurantCard, Photo, dishEmoji } from '../components/ui.jsx'
import { dishPhoto } from '../data/photos.js'

export function BudgetTracker() {
  const d = useDerived()
  const pct = d.budget ? Math.round((d.spent / d.budget) * 100) : 0
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-bold text-gray-900">Weekly pocket money</h2>
        <button onClick={() => go('profile')} className="text-sm font-semibold text-brand-ink hover:underline">Edit</button>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-3">
        <div className="min-w-0"><div className="text-xs text-gray-600">Spent</div><div className="truncate text-xl font-extrabold text-gray-900">{fmt(d.spent)}</div></div>
        <div className="min-w-0"><div className="text-xs text-gray-600">Left</div><div className={cx('truncate text-xl font-extrabold', d.left < d.budget * 0.15 ? 'text-red-700' : 'text-green-700')}>{fmt(d.left)}</div></div>
        <div className="min-w-0"><div className="text-xs text-gray-600">Days left</div><div className="truncate text-xl font-extrabold text-gray-900">{d.daysLeft}</div></div>
      </div>
      <Progress className="mt-3" value={d.spent} max={d.budget} tone={pct > 90 ? 'red' : pct > 70 ? 'amber' : 'green'} />
      <p className="mt-2 text-sm text-gray-700">{pct}% of {fmt(d.budget)} used · about <b>{fmt(d.perDay)}/day</b> to stay on track.</p>
    </Card>
  )
}

export function TodaysMealCard() {
  const { state } = useStore()
  const { isFasting } = useDerived()
  useNow(30000)
  const m = state.mess
  if (!m) return (
    <Card className="flex flex-col justify-between gap-3 p-5">
      <div>
        <div className="flex items-center gap-2"><CalendarDays size={18} className="text-brand" /><h2 className="font-bold text-gray-900">Today's meal</h2></div>
        <p className="mt-2 text-sm text-gray-700">No mess plan yet. Home-style meals from <b>₹25 a meal</b>: pick breakfast, lunch, dinner or all three, batched to {state.profile.block}.</p>
      </div>
      <Btn variant="outline" onClick={() => go('mess')}>Explore Campus Mess</Btn>
    </Card>
  )
  const t = todaysMeal(m)
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2"><CalendarDays size={18} className="text-brand" /><h2 className="font-bold text-gray-900">Today's meal</h2></div>
        <button onClick={() => go('mess')} className="text-sm font-semibold text-brand-ink hover:underline">Calendar</button>
      </div>
      {t.state === 'skipped' && <p className="mt-3 text-sm text-gray-700">You skipped today. It has been credited back to your bill.</p>}
      {t.state === 'none' && <p className="mt-3 text-sm text-gray-700">Your plan isn't active today.</p>}
      {t.state === 'ok' && (
        <>
          <div className="mt-2 text-xs font-semibold uppercase tracking-wide text-gray-500">{t.meal} · {t.slot}</div>
          <div className="text-lg font-bold text-gray-900">{isFasting ? 'Vrat meal: samak rice khichdi, fruit, curd' : t.dish}</div>
          {isFasting && <div className="text-sm text-amber-800">🙏 Swapped in for your fast (usual: {t.dish})</div>}
          <ol className="mt-3 grid grid-cols-4 gap-1">
            {t.steps.map((s, i) => (
              <li key={s} className="min-w-0">
                <div className={cx('h-1.5 rounded-full', i <= t.step ? 'bg-green-600' : 'bg-gray-200')} />
                <div className={cx('mt-1 text-[11px] leading-tight', i === t.step ? 'font-bold text-green-800' : 'text-gray-500')}>{s}</div>
              </li>
            ))}
          </ol>
          {t.tomorrow && <p className="mt-2 text-sm text-gray-600">Tomorrow's first meal: {t.tomorrow}</p>}
          <p className="mt-2 text-xs text-gray-500">Batched delivery to {state.profile.block} · status simulated from the clock</p>
        </>
      )}
    </Card>
  )
}

function FastingToggle() {
  const { state, dispatch } = useStore()
  const { isFasting } = useDerived()
  const scheduled = isScheduledFastToday(state.profile)
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl bg-white p-4 ring-1 ring-black/5">
      <div className="min-w-0">
        <div className="font-semibold text-gray-900">Fasting today?</div>
        <div className="text-sm text-gray-600">{scheduled ? 'Today is one of your fasting days.' : 'For Ekadashi, Navratri or any one-off fast.'} We'll show fasting-friendly dishes.</div>
      </div>
      <Toggle checked={isFasting} onChange={(v) => dispatch({ type: 'fastingOverride', value: v === scheduled ? null : v })} label="Fasting today" />
    </div>
  )
}

export function StudySnacks() {
  const { state } = useStore()
  const { isFasting } = useDerived()
  const { add, modal } = useAddToCart()
  const snacks = DISHES.filter((d) => d.tags.includes('studySnack') && visible(d, state.profile, isFasting, state.profile.showAll)).slice(0, 6)
  const late = DISHES.filter((d) => d.tags.includes('lateNight') && d.course === 'main' && visible(d, state.profile, isFasting, state.profile.showAll))
  return (
    <section>
      <SectionTitle right={<Badge tone="purple">Exam-Week Mode</Badge>}>📚 Study snacks shelf</SectionTitle>
      {snacks.length ? (
        <div className="grid grid-cols-1 gap-3 @xl:grid-cols-2 @4xl:grid-cols-3">
          {snacks.map((d) => <DishRow key={d.id} dish={d} onAdd={add} compact />)}
        </div>
      ) : <p className="text-sm text-gray-600">No study snacks match your Safe Mode right now.</p>}
      <div className="mt-3 flex items-center gap-2 rounded-xl bg-violet-50 p-3 text-sm text-violet-900"><Moon size={16} className="shrink-0" />
        <span>Late-night kitchens open till 3 AM: {late.length ? late.map((d) => d.name).join(', ') : 'Midnight Maggi Hub'} · <button className="font-semibold underline" onClick={() => go('restaurant/r8')}>Open</button></span>
      </div>
      {modal}
    </section>
  )
}

export const CUISINE_TILES = [
  { label: 'Thalis', emoji: '🍛', q: 'thali' },
  { label: 'South Indian', emoji: '🥞', q: 'south' },
  { label: 'Wraps', emoji: '🌯', q: 'wrap' },
  { label: 'Healthy', emoji: '🥗', q: 'bowl' },
  { label: 'Biryani', emoji: '🍗', q: 'biryani' },
  { label: 'Chai & poha', emoji: '☕', q: 'poha' },
  { label: 'Late night', emoji: '🍜', q: 'late' },
  { label: 'Jain', emoji: '🥘', q: 'jain' },
  { label: 'Pizza', emoji: '🍕', q: 'pizza' },
  { label: 'Momos', emoji: '🥟', q: 'momo' },
  { label: 'Punjabi', emoji: '🫓', q: 'punjabi' },
  { label: 'Desserts', emoji: '🍨', q: 'sweet' },
]

/** Small on/off pill used in the greeting row. */
function PillToggle({ icon, label, checked, onChange, tone }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)}
      className={cx('inline-flex min-h-10 items-center gap-2 rounded-full px-3.5 text-sm font-semibold ring-1 transition',
        checked ? tone : 'bg-white text-gray-700 ring-gray-200 hover:ring-gray-300')}>
      <span aria-hidden>{icon}</span>{label}<span className={cx('rounded-full px-1.5 text-[10px] font-bold leading-4', checked ? 'bg-white/25' : 'bg-gray-100 text-gray-500')}>{checked ? 'ON' : 'OFF'}</span>
    </button>
  )
}

/** Exam-Week Mode: a clearly different Home with quick actions, late-night food and study snacks. */
function ExamKit() {
  const { state, dispatch } = useStore()
  const d = useDerived()
  const p = state.profile
  const { add, modal } = useAddToCart()
  const hour = new Date().getHours()
  const lateNow = hour >= 21 || hour < 4
  const snacks = DISHES.filter((x) => x.tags.includes('studySnack') && visible(x, p, d.isFasting, p.showAll))
    .sort((a, b) => b.tags.includes('healthy') - a.tags.includes('healthy')).slice(0, 4)
  const actions = [
    { icon: <Zap size={20} />, title: 'Quick meal', sub: 'Light, under 25 min', go: 'ai/' + encodeURIComponent('₹120 quick light meal') },
    { icon: <Moon size={20} />, title: 'Late-night food', sub: lateNow ? 'Open now till 3 AM' : 'Kitchens open till 3 AM', go: 'food/late' },
    { icon: <Coffee size={20} />, title: 'Chai & snacks', sub: 'Delivered in ~15 min', go: 'restaurant/r7' },
  ]
  return (
    <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-violet-600 to-indigo-600 p-5 text-white shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-sm font-semibold text-white/85">📚 Exam-Week Mode is on</div>
          <h2 className="text-2xl font-extrabold">You study. We'll handle food.</h2>
          <p className="mt-1 text-sm text-white/90">Quick, light meals come first everywhere in the app.</p>
        </div>
        <button onClick={() => dispatch({ type: 'profile', patch: { examMode: false } })} className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/15 hover:bg-white/25" aria-label="Turn off Exam-Week Mode"><X size={18} /></button>
      </div>
      <div className="mt-4 grid grid-cols-1 gap-2 @lg:grid-cols-3">
        {actions.map((a) => (
          <button key={a.title} onClick={() => go(a.go)} className="flex items-center gap-3 rounded-2xl bg-white p-3 text-left text-gray-900 hover:bg-violet-50">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-violet-100 text-violet-700">{a.icon}</span>
            <span className="min-w-0"><span className="block font-bold">{a.title}</span><span className="block text-xs text-gray-600">{a.sub}</span></span>
            <ChevronRight size={18} className="ml-auto text-gray-400" />
          </button>
        ))}
      </div>
      <div className="mt-4 rounded-2xl bg-white/10 p-3 ring-1 ring-white/20">
        <div className="mb-2 text-sm font-bold">🍎 Study snacks</div>
        <div className="grid grid-cols-1 gap-2 @xl:grid-cols-2">
          {snacks.map((x) => (
            <div key={x.id} className="flex items-center gap-3 rounded-xl bg-white px-3 py-2 text-gray-900">
              <div className="min-w-0 flex-1"><div className="truncate text-sm font-semibold">{x.name}</div><div className="text-xs text-gray-600">{fmt(unitPrice(x, d.isStudent))} · {sourceById(x.r).name}</div></div>
              <button onClick={() => add(x)} className="min-h-9 shrink-0 rounded-lg border border-violet-300 px-3 text-sm font-bold text-violet-700 hover:bg-violet-50">Add</button>
            </div>
          ))}
        </div>
      </div>
      <p className="mt-3 text-xs text-white/80">Tip: regular meals and enough water usually help focus more than skipping meals. General wellness info, not medical advice.</p>
      {modal}
    </section>
  )
}

/** Fasting today: a clearly different Home with vrat-friendly food. */
/** Exam week AND fasting: one combined kit with vrat food that's quick or good for studying. */
function ExamFastKit() {
  const { state, dispatch } = useStore()
  const d = useDerived()
  const p = state.profile
  const { add, modal } = useAddToCart()
  const scheduled = isScheduledFastToday(p)
  const hour = new Date().getHours()
  const lateNow = hour >= 21 || hour < 4
  const vrat = DISHES.filter((x) => x.fasting && checkItem(x, p, true).safe)
  const score = (x) => (x.tags.includes('studySnack') ? 3 : 0) + (x.tags.includes('quick') ? 2 : 0) + (lateNow && x.tags.includes('lateNight') ? 2 : 0) + (x.tags.includes('fried') ? -2 : 0)
  const items = [...vrat].sort((a, b) => score(b) - score(a) || unitPrice(a, d.isStudent) - unitPrice(b, d.isStudent)).slice(0, 6)
  const actions = [
    { icon: <Zap size={20} />, title: 'Light vrat meal', sub: 'Light and vrat-friendly', go: 'ai/' + encodeURIComponent('₹120 light vrat meal') },
    { icon: <Moon size={20} />, title: 'Late-night vrat snack', sub: lateNow ? 'Kitchens open now' : 'For study nights', go: 'ai/' + encodeURIComponent('₹80 late night fasting snack') },
    { icon: <Coffee size={20} />, title: 'Chai & vrat snacks', sub: 'Delivered in ~15 min', go: 'restaurant/r7' },
  ]
  return (
    <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-violet-600 via-fuchsia-600 to-amber-500 p-5 text-white shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-sm font-semibold text-white/90">📚 Exam week + 🙏 Fasting today</div>
          <h2 className="text-2xl font-extrabold">Vrat food that keeps you studying</h2>
          <p className="mt-1 text-sm text-white/90">Only fasting-friendly dishes, with quick, light and late-night options first. Regular dishes are hidden.</p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button onClick={() => dispatch({ type: 'profile', patch: { examMode: false } })} className="inline-flex min-h-9 items-center gap-1 rounded-full bg-white/20 px-3 text-xs font-semibold ring-1 ring-white/30 hover:bg-white/30"><X size={14} /> Exam week off</button>
        <button onClick={() => dispatch({ type: 'fastingOverride', value: scheduled ? false : null })} className="inline-flex min-h-9 items-center gap-1 rounded-full bg-white/20 px-3 text-xs font-semibold ring-1 ring-white/30 hover:bg-white/30"><X size={14} /> Not fasting today</button>
      </div>
      <div className="mt-4 grid grid-cols-1 gap-2 @lg:grid-cols-3">
        {actions.map((a) => (
          <button key={a.title} onClick={() => go(a.go)} className="flex items-center gap-3 rounded-2xl bg-white p-3 text-left text-gray-900 hover:bg-violet-50">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-violet-100 to-amber-100 text-violet-700">{a.icon}</span>
            <span className="min-w-0"><span className="block font-bold">{a.title}</span><span className="block text-xs text-gray-600">{a.sub}</span></span>
            <ChevronRight size={18} className="ml-auto text-gray-400" />
          </button>
        ))}
      </div>
      <div className="mt-4 rounded-2xl bg-white/10 p-3 ring-1 ring-white/20">
        <div className="mb-2 text-sm font-bold">🍎 Vrat study snacks & quick meals</div>
        <div className="grid grid-cols-1 gap-2 @xl:grid-cols-2">
          {items.map((x) => (
            <div key={x.id} className="flex items-center gap-3 rounded-xl bg-white px-3 py-2 text-gray-900">
              <Photo src={dishPhoto(x.id)} emoji={dishEmoji(x)} className="h-10 w-10 rounded-lg" emojiClass="text-xl" />
              <div className="min-w-0 flex-1"><div className="truncate text-sm font-semibold">{x.name}</div><div className="truncate text-xs text-gray-600">{fmt(unitPrice(x, d.isStudent))} · {sourceById(x.r).name}</div></div>
              <button onClick={() => add(x)} className="min-h-9 shrink-0 rounded-lg border border-violet-300 px-3 text-sm font-bold text-violet-700 hover:bg-violet-50">Add</button>
            </div>
          ))}
        </div>
      </div>
      <p className="mt-3 text-xs text-white/85">Fasting-friendly = restaurant-declared. Fasting while studying hard? Keep sipping water, chaas or nimbu pani. General wellness info, not medical advice.</p>
      {modal}
    </section>
  )
}

function FastingKit() {
  const { state, dispatch } = useStore()
  const d = useDerived()
  const p = state.profile
  const { add, modal } = useAddToCart()
  const scheduled = isScheduledFastToday(p)
  const items = DISHES.filter((x) => x.fasting && checkItem(x, p, true).safe)
    .sort((a, b) => (b.course === 'main') - (a.course === 'main') || unitPrice(a, d.isStudent) - unitPrice(b, d.isStudent)).slice(0, 6)
  const hidden = DISHES.filter((x) => !x.fasting).length
  return (
    <section className="rounded-3xl bg-gradient-to-br from-amber-400 to-orange-400 p-5 text-amber-950 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-sm font-semibold">🙏 Fasting today{scheduled ? ' · from your profile' : ''}</div>
          <h2 className="text-2xl font-extrabold">Vrat-friendly food only</h2>
          <p className="mt-1 text-sm">We've hidden {hidden} regular dishes across the app. Only dishes restaurants mark as fasting-friendly are shown.</p>
        </div>
        <button onClick={() => dispatch({ type: 'fastingOverride', value: scheduled ? false : null })} className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/40 hover:bg-white/60" aria-label="I'm not fasting today"><X size={18} /></button>
      </div>
      <div className="mt-4 grid grid-cols-1 gap-2 @xl:grid-cols-2">
        {items.map((x) => (
          <div key={x.id} className="flex items-center gap-3 rounded-xl bg-white px-3 py-2.5 text-gray-900">
            <div className="min-w-0 flex-1"><div className="truncate text-sm font-semibold">{x.name}</div><div className="truncate text-xs text-gray-600">{fmt(unitPrice(x, d.isStudent))} · {sourceById(x.r).name}</div></div>
            <button onClick={() => add(x)} className="min-h-9 shrink-0 rounded-lg border border-amber-400 px-3 text-sm font-bold text-amber-800 hover:bg-amber-50">Add</button>
          </div>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button onClick={() => go('ai/' + encodeURIComponent('₹120 vrat lunch'))} className="min-h-10 rounded-full bg-amber-950 px-4 text-sm font-semibold text-white hover:bg-black">✨ Plan a vrat meal under ₹120</button>
        <button onClick={() => go('food')} className="min-h-10 rounded-full bg-white/60 px-4 text-sm font-semibold hover:bg-white">See all vrat food</button>
      </div>
      <p className="mt-3 text-xs">Fasting-friendly = restaurant-declared (usually no grains, onion or garlic; sendha namak). Traditions differ, so please check what you follow.</p>
      {modal}
    </section>
  )
}

/** Small ask box + one-line pocket-money status. */
function AskHero() {
  const { state } = useStore()
  const d = useDerived()
  const exam = state.profile.examMode
  const [q, setQ] = useState('')
  const ask = (text) => go('ai/' + encodeURIComponent(text))
  const prompts = d.isFasting && exam ? ['₹130 vrat meal', '₹80 late-night vrat snack'] : d.isFasting ? ['₹120 vrat lunch', '₹60 fasting snack'] : exam ? ['₹100 quick study lunch', '₹80 late-night snack'] : ['₹150 lunch, high protein', '30 g protein dinner']
  const pct = d.budget ? Math.min(100, (d.spent / d.budget) * 100) : 0
  return (
    <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-brand to-orange-600 p-3 text-white shadow-md shadow-orange-200 sm:p-4">
      <span aria-hidden className="pointer-events-none absolute -right-6 -top-8 h-28 w-28 rounded-full bg-white/10" />
      <div className="relative mb-2 flex items-center gap-1.5 text-sm font-extrabold"><Sparkles size={16} aria-hidden /> AI Picks · ask in English or Hinglish</div>
      <form className="relative flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); ask(q.trim() || prompts[0]) }}>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="What do you want to eat?" aria-label="What do you want to eat? Ask AI Picks" className="h-11 min-w-0 flex-1 rounded-xl bg-white px-3 text-sm text-gray-900 shadow-sm outline-none placeholder:text-gray-500 focus:ring-2 focus:ring-orange-200" />
        <button type="submit" className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl bg-gray-900 px-3 text-sm font-bold text-white hover:bg-black" aria-label="Ask"><Send size={15} /><span className="hidden sm:inline">Ask</span></button>
      </form>
      <div className="relative mt-2 flex flex-wrap items-center gap-1.5">
        {prompts.map((s) => <button key={s} onClick={() => ask(s)} className="min-h-8 rounded-full bg-white/20 px-2.5 text-xs font-semibold text-white ring-1 ring-white/30 hover:bg-white/30">{s}</button>)}
        <button onClick={() => go('profile')} className="ml-auto flex min-h-8 items-center gap-2 text-xs text-white/90 hover:text-white" aria-label="Weekly pocket money">
          <span className="h-1.5 w-16 overflow-hidden rounded-full bg-white/30"><span className="block h-full rounded-full bg-white" style={{ width: pct + '%' }} /></span>
          <span><b className="text-white">{fmt(d.left)}</b> left this week</span>
        </button>
      </div>
    </section>
  )
}

/** Ready now: food someone cancelled after it was cooked, at a big discount. */
/** What the same dish costs if you order it fresh (your normal price + the restaurant's delivery fee). */
export const freshCost = (dish, isStudent) => unitPrice(dish, isStudent) + (sourceById(dish.r).deliveryFee || 0)

function RescueDeals() {
  const { state, dispatch } = useStore()
  const d = useDerived()
  const now = useNow(1000)
  const [pick, setPick] = useState(null)
  const p = state.profile
  const live = (state.rescue || []).filter((x) => !x.claimed && x.expiresAt > now)
  const deals = live.filter((x) => visible(itemById(x.dishId), p, d.isFasting, p.showAll)).sort((a, b) => a.expiresAt - b.expiresAt)
  const hidden = live.length - deals.length
  const [paying, setPaying] = useState(null)
  const claim = (deal, pay) => {
    const id = 'o' + Math.random().toString(36).slice(2, 8)
    dispatch({ type: 'rescue/claim', dealId: deal.id, id, paidVia: pay.method, payRef: pay.ref })
    setPaying(null)
    go('order/' + id)
  }
  const pd = pick && itemById(pick.dishId)
  const pickTotal = pd ? rescuePrice(pd, pick) + RESCUE_DELIVERY : 0
  return (
    <section id="rescue" className="scroll-mt-20">
      <div className="mb-2 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900">🔥 Ready now · cancelled orders <SampleTag /></h2>
          <p className="text-sm text-gray-600">Someone cancelled after it was cooked. You help stop it going to waste, so you pay <b className="text-gray-900">40–50% less</b> than ordering it fresh.</p>
        </div>
      </div>
      {deals.length > 0 ? (
        <div className="-mx-1 flex snap-x gap-3 overflow-x-auto px-1 pb-2">
          {deals.map((x) => {
            const dish = itemById(x.dishId)
            const r = sourceById(dish.r)
            const price = rescuePrice(dish, x)
            const save = freshCost(dish, d.isStudent) - (price + RESCUE_DELIVERY)
            return (
              <div key={x.id} className="flex w-60 shrink-0 snap-start flex-col overflow-hidden rounded-2xl bg-white p-3 ring-1 ring-black/5">
                <div className="relative -mx-3 -mt-3 mb-1 h-28">
                  <Photo src={dishPhoto(dish.id)} emoji={dishEmoji(dish)} hue={r.hue} alt={dish.name} className="h-full w-full" emojiClass="text-4xl" />
                  <span className="absolute left-2 top-2 rounded-md bg-red-600 px-1.5 py-0.5 text-xs font-bold text-white">{x.off}% OFF</span>
                  <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-md bg-white/90 px-1.5 py-0.5 text-xs font-semibold text-red-700"><Clock size={12} /><Countdown until={x.expiresAt} /></span>
                </div>
                <div className="mt-2 flex items-start gap-1.5"><span className="mt-1"><VegDot diet={dish.diet} /></span><div className="line-clamp-2 font-semibold text-gray-900">{dish.name}</div></div>
                <div className="mt-0.5 truncate text-xs text-gray-600">{r.name} · {x.distanceM} m · ready {Math.max(1, Math.round((now - x.readyAt) / 60000))} min ago</div>
                <div className="mt-auto flex items-end justify-between gap-2 pt-3">
                  <div><span className="text-lg font-extrabold text-gray-900">{fmt(price)}</span> <span className="text-xs text-gray-500 line-through">{fmt(dish.price)}</span><div className="text-[11px] text-gray-600">+ {fmt(RESCUE_DELIVERY)} delivery</div>{save > 0 && <div className="text-xs font-bold text-green-700">You save {fmt(save)} vs fresh</div>}</div>
                  <Btn size="sm" onClick={() => setPick(x)}>Grab it</Btn>
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <Card className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm text-gray-600">
          <span>No cancelled orders that suit you right now{hidden ? ` (${hidden} hidden by Safe Mode)` : ''}. They pop up often around lunch and dinner.</span>
          <Btn size="sm" variant="outline" onClick={() => dispatch({ type: 'rescue/refresh' })}>Check again</Btn>
        </Card>
      )}
      {hidden > 0 && deals.length > 0 && <p className="mt-1 text-xs text-gray-500">{hidden} more hidden by Safe Mode.</p>}
      {pick && (
        <Modal title="Grab this meal?" onClose={() => setPick(null)}>
          <p className="text-sm text-gray-700"><b>{pd.name}</b> from {sourceById(pd.r).name} is already cooked, so it can't be changed or customised.</p>
          <div className="mt-3 space-y-1 rounded-xl bg-gray-50 p-3 text-sm">
            <div className="flex justify-between text-gray-500"><span>If you ordered it fresh</span><span className="line-through">{fmt(freshCost(pd, d.isStudent))}</span></div>
            <div className="flex justify-between"><span>Rescue price ({pick.off}% off {fmt(pd.price)})</span><b>{fmt(rescuePrice(pd, pick))}</b></div>
            <div className="flex justify-between"><span>Delivery (rider nearby)</span><b>{fmt(RESCUE_DELIVERY)}</b></div>
            <div className="flex justify-between border-t border-gray-200 pt-1 font-bold"><span>You pay</span><span>{fmt(pickTotal)}</span></div>
            {freshCost(pd, d.isStudent) > pickTotal && <div className="rounded-lg bg-green-50 px-2 py-1 text-center font-bold text-green-800">You save {fmt(freshCost(pd, d.isStudent) - pickTotal)} for helping cut food waste 🌱</div>}
          </div>
          {pickTotal > d.left && <p className="mt-2 text-sm text-amber-800">This is more than the {fmt(d.left)} left in your weekly budget.</p>}
          <p className="mt-2 text-xs text-gray-600">Dietary info is as declared by the restaurant. Coupons don't apply to these deals; you still earn points.</p>
          <div className="mt-4 flex justify-end gap-2"><Btn variant="soft" onClick={() => setPick(null)}>Cancel</Btn><Btn onClick={() => { setPaying({ deal: pick, total: pickTotal, payee: sourceById(pd.r).name }); setPick(null) }}>Pay {fmt(pickTotal)}</Btn></div>
        </Modal>
      )}
      {paying && <PaymentSheet amount={paying.total} payee={paying.payee} onClose={() => setPaying(null)} onPaid={(pay) => claim(paying.deal, pay)} />}
    </section>
  )
}

/** One simple tile per feature: icon, name, one short line. */
function FeatureTiles({ score }) {
  const { state } = useStore()
  const d = useDerived()
  const now = useNow(5000)
  const p = state.profile
  const nearby = state.nearby.filter((g) => g.distanceM <= 500 && g.expiresAt > now && !g.participants.some((x) => x.me) && canOrderFrom(g.restaurantId, state.profile, d.isFasting, state.profile.showAll)).length
  const cyc = cycleStatus(p.cycle)
  const tiles = [
    { key: 'ai', label: 'AI Picks', sub: 'Meals in budget', icon: Sparkles, tone: 'bg-orange-100 text-orange-700' },
    { key: 'together', label: 'Order Together', sub: nearby ? `${Math.min(5, nearby)} open nearby` : 'Split delivery', icon: Users, tone: 'bg-sky-100 text-sky-700' },
    { key: 'mess', label: 'Mess', sub: state.mess ? 'Plan active' : 'From ₹90/day', icon: CalendarDays, tone: 'bg-lime-100 text-lime-800' },
    { key: 'nutrition', label: 'Nutrition', sub: `Score ${score.overall}/100`, icon: HeartPulse, tone: 'bg-rose-100 text-rose-700' },
    { key: 'rewards', label: 'Rewards', sub: `${state.points.balance} points`, icon: Gift, tone: 'bg-violet-100 text-violet-700' },
    ...(p.comfortCare ? [{ key: 'comfort', label: 'Period Pantry', sub: cyc && !cyc.invalid && !cyc.onPeriod ? `~${cyc.daysToNext} days to go` : 'Only you see this', icon: Flower2, tone: 'bg-pink-100 text-pink-600' }] : []),
  ]
  return (
    <section>
      <h2 className="mb-3 text-lg font-bold text-gray-900">Made for students</h2>
      <div className={cx('grid grid-cols-3 gap-2.5', tiles.length === 6 ? '@2xl:grid-cols-6' : '@2xl:grid-cols-5')}>
        {tiles.map(({ key, label, sub, icon: Icon, tone }) => (
          <button key={key} onClick={() => go(key)} className="flex flex-col items-center gap-1.5 rounded-2xl bg-white px-2 py-3 text-center ring-1 ring-black/5 transition hover:shadow-md hover:ring-brand">
            <span className={cx('grid h-12 w-12 place-items-center rounded-2xl', tone)}><Icon size={22} /></span>
            <span className="text-sm font-bold leading-tight text-gray-900">{label}</span>
            <span className="text-[11px] leading-tight text-gray-600">{sub}</span>
          </button>
        ))}
      </div>
    </section>
  )
}

/** Normal ordering: search, cuisines, a few restaurants. */
function OrderFood() {
  const { state } = useStore()
  const d = useDerived()
  const p = state.profile
  const [q, setQ] = useState('')
  const restaurants = RESTAURANTS.map((r) => {
    const dishes = DISHES.filter((x) => x.r === r.id)
    const safe = dishes.filter((x) => checkItem(x, p, d.isFasting).safe).length
    return { r, total: dishes.length, safe }
  }).filter((x) => p.showAll || x.safe > 0)
    .sort((a, b) => (p.examMode ? a.r.eta - b.r.eta : b.safe / b.total - a.safe / a.total || a.r.eta - b.r.eta))
    .slice(0, 4)
  return (
    <section>
      <h2 className="mb-3 text-xl font-extrabold text-gray-900">Order food</h2>
      <form onSubmit={(e) => { e.preventDefault(); go('food/' + encodeURIComponent(q.trim())) }} className="flex items-center rounded-xl border border-gray-300 bg-white focus-within:border-brand">
        <Search size={18} className="ml-3 shrink-0 text-gray-500" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search poha, thali, biryani…" aria-label="Search food" className="h-12 w-full rounded-xl px-3 outline-none" />
      </form>
      <h3 className="mt-5 text-lg font-extrabold text-gray-900">What's on your mind?</h3>
      <div className="no-scrollbar -mx-1 mt-2 flex flex-nowrap gap-3 overflow-x-auto px-1 pb-1">
        {CUISINE_TILES.map((c) => (
          <button key={c.label} onClick={() => go('food/' + c.q)} className="flex w-20 shrink-0 flex-col items-center gap-1.5">
            <span className="grid h-16 w-16 place-items-center rounded-full bg-gradient-to-br from-orange-50 to-amber-100 text-3xl ring-1 ring-orange-100 transition hover:scale-105" aria-hidden>{c.emoji}</span>
            <span className="text-xs font-semibold leading-tight text-gray-700">{c.label}</span>
          </button>
        ))}
      </div>
      <h3 className="mt-5 text-lg font-extrabold text-gray-900">Top picks near {p.block}</h3>
      <div className="mt-3 grid grid-cols-1 gap-x-4 gap-y-6 @lg:grid-cols-2 @4xl:grid-cols-4">
        {restaurants.map(({ r, total, safe }) => (
          <RestaurantCard key={r.id} r={r} matchLabel={safe === total ? '✓ All dishes suit you' : `${safe} dishes suit you`} />
        ))}
      </div>
      <Btn variant="outline" className="mt-4 w-full" onClick={() => go('food')}>See all restaurants</Btn>
    </section>
  )
}

export default function Home() {
  const { state, dispatch } = useStore()
  const d = useDerived()
  const p = state.profile
  const score = weeklyScore(mealLog(state.orders))
  const scheduled = isScheduledFastToday(p)
  const hour = new Date().getHours()
  const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-wrap items-center gap-2"><h1 className="text-2xl font-extrabold text-gray-900 md:text-3xl">{greet}{p.name ? `, ${p.name}` : ''} 👋</h1>{p.verified && <StudentBadge />}</div>
        <p className="mt-1 flex items-center gap-1 text-sm text-gray-600"><ShieldCheck size={14} className="shrink-0 text-green-700" /> Showing food that suits you: {safeModeSummary(p, d.isFasting)}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <PillToggle icon="📚" label="Exam week" checked={p.examMode} tone="bg-violet-600 text-white ring-violet-600" onChange={(v) => dispatch({ type: 'profile', patch: { examMode: v } })} />
          <PillToggle icon="🙏" label="Fasting today" checked={d.isFasting} tone="bg-amber-500 text-white ring-amber-500" onChange={(v) => dispatch({ type: 'fastingOverride', value: v === scheduled ? null : v })} />
        </div>
      </div>

      {d.isFasting && p.examMode ? <ExamFastKit /> : <>
        {d.isFasting && <FastingKit />}
        {p.examMode && <ExamKit />}
      </>}
      <AskHero />
      <RescueDeals />
      <FeatureTiles score={score} />
      {state.mess && <TodaysMealCard />}
      <OrderFood />
    </div>
  )
}
