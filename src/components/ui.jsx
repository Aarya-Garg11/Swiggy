import React from 'react'
import { createPortal } from 'react-dom'
import { Info, Minus, Plus, ShieldCheck, ShieldAlert, X, LogOut, Star } from 'lucide-react'
import { useStore, useDerived, useNow, go } from '../store.jsx'
import { checkItem, safeModeSummary } from '../lib/safety.js'
import { unitPrice, fmt } from '../lib/pricing.js'
import { sourceById, COUPONS, RESTAURANTS } from '../data/mock.js'
import { dishPhoto, restaurantPhoto } from '../data/photos.js'

export const cx = (...a) => a.filter(Boolean).join(' ')

export function Wordmark({ small }) {
  return (
    <div className="flex items-center gap-2 select-none">
      <span className={cx('grid place-items-center rounded-xl bg-brand text-white font-black', small ? 'h-8 w-8 text-base' : 'h-9 w-9 text-lg')}>c</span>
      <span className={cx('font-extrabold tracking-tight text-gray-900', small ? 'text-lg' : 'text-xl')}>campus</span>
    </div>
  )
}

export function Card({ className, children, ...p }) {
  return <div className={cx('rounded-2xl bg-white shadow-sm ring-1 ring-black/5', className)} {...p}>{children}</div>
}

export function Btn({ variant = 'primary', size = 'md', className, children, ...p }) {
  const v = {
    primary: 'bg-brand text-white hover:bg-brand-dark disabled:bg-gray-300 disabled:text-gray-600',
    outline: 'border border-brand text-brand-ink bg-white hover:bg-brand-soft disabled:border-gray-300 disabled:text-gray-500',
    ghost: 'text-brand-ink hover:bg-brand-soft disabled:text-gray-400',
    dark: 'bg-gray-900 text-white hover:bg-gray-800 disabled:bg-gray-300',
    soft: 'bg-gray-100 text-gray-800 hover:bg-gray-200 disabled:text-gray-400',
  }[variant]
  const s = { sm: 'min-h-9 px-3 text-sm', md: 'min-h-11 px-4 text-sm', lg: 'min-h-12 px-5 text-base' }[size]
  return <button className={cx('inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/60', v, s, className)} {...p}>{children}</button>
}

export function Badge({ tone = 'gray', className, children }) {
  const t = {
    gray: 'bg-gray-100 text-gray-700',
    green: 'bg-green-50 text-green-800 ring-1 ring-green-200',
    orange: 'bg-brand-soft text-brand-ink ring-1 ring-orange-200',
    red: 'bg-red-50 text-red-700 ring-1 ring-red-200',
    blue: 'bg-sky-50 text-sky-800 ring-1 ring-sky-200',
    purple: 'bg-violet-50 text-violet-800 ring-1 ring-violet-200',
    yellow: 'bg-amber-50 text-amber-800 ring-1 ring-amber-200',
  }[tone]
  return <span className={cx('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold leading-5 whitespace-nowrap', t, className)}>{children}</span>
}

export function StudentBadge() {
  return <Badge tone="blue">🎓 Student</Badge>
}

export function SampleTag({ className }) {
  return <span className={cx('inline-flex items-center rounded-md bg-gray-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-gray-600', className)}>Sample data</span>
}

export function Toggle({ checked, onChange, disabled, label, id }) {
  return (
    <button
      type="button" role="switch" aria-checked={!!checked} aria-label={label} id={id} disabled={disabled}
      onClick={() => !disabled && onChange(!checked)}
      className={cx('relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors', checked ? 'bg-brand' : 'bg-gray-300', disabled && 'opacity-50')}
    >
      <span className={cx('inline-block h-5 w-5 rounded-full bg-white shadow transition-transform', checked ? 'translate-x-6' : 'translate-x-1')} />
    </button>
  )
}

export function ToggleRow({ title, desc, checked, onChange, disabled, children, label }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <div className="min-w-0">
        <div className="font-semibold text-gray-900">{title}</div>
        {desc && <div className="mt-0.5 text-sm text-gray-600">{desc}</div>}
        {children}
      </div>
      <Toggle checked={checked} onChange={onChange} disabled={disabled} label={label || (typeof title === 'string' ? title : undefined)} />
    </div>
  )
}

export function Progress({ value, max = 100, tone = 'brand', className }) {
  const pct = Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100))
  const c = { brand: 'bg-brand', green: 'bg-green-500', red: 'bg-red-500', amber: 'bg-amber-500', blue: 'bg-sky-500' }[tone]
  return (
    <div className={cx('h-2.5 w-full overflow-hidden rounded-full bg-gray-100', className)} role="progressbar" aria-valuenow={value} aria-valuemax={max}>
      <div className={cx('h-full rounded-full transition-all duration-500', c)} style={{ width: pct + '%' }} />
    </div>
  )
}

export function Chip({ active, onClick, children, className }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={!!active}
      className={cx('min-h-9 rounded-full border px-3 text-sm font-medium transition-colors whitespace-nowrap', active ? 'border-brand bg-brand-soft text-brand-ink' : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300', className)}>
      {children}
    </button>
  )
}

export function PageHeader({ title, subtitle, right, back }) {
  return (
    <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        {back && <button onClick={() => history.back()} className="mb-1 text-sm font-semibold text-brand-ink hover:underline">← Back</button>}
        <h1 className="text-2xl font-extrabold tracking-tight text-gray-900 md:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-gray-600 md:text-base">{subtitle}</p>}
      </div>
      {right}
    </div>
  )
}

export function SectionTitle({ children, right, className }) {
  return (
    <div className={cx('mb-3 mt-6 flex items-center justify-between gap-3', className)}>
      <h2 className="text-lg font-bold text-gray-900">{children}</h2>
      {right}
    </div>
  )
}

export function VegDot({ diet }) {
  const c = diet === 'veg' ? 'border-green-700' : diet === 'egg' ? 'border-amber-600' : 'border-red-700'
  const d = diet === 'veg' ? 'bg-green-700' : diet === 'egg' ? 'bg-amber-600' : 'bg-red-700'
  return <span title={diet} className={cx('inline-grid h-4 w-4 shrink-0 place-items-center rounded-sm border-2', c)}><span className={cx('h-1.5 w-1.5 rounded-full', d)} /></span>
}

export function Disclaimer({ className, children }) {
  return (
    <p className={cx('flex gap-2 rounded-xl bg-gray-50 p-3 text-xs leading-relaxed text-gray-600', className)}>
      <Info size={14} className="mt-0.5 shrink-0" />
      <span>{children || <><b>Restaurant-declared.</b> Diet and allergen info comes from restaurants and may be incomplete. Campus can't guarantee a dish is free of any ingredient or cross-contact. If you have a severe allergy, check with the restaurant before eating.</>}</span>
    </p>
  )
}

/** Banner that explains Safe Mode and offers the "Show all dishes anyway" toggle. */
export function SafeModeBar({ hiddenCount }) {
  const { state, dispatch } = useStore()
  const { isFasting } = useDerived()
  const p = state.profile
  return (
    <div className={cx('flex flex-wrap items-center justify-between gap-3 rounded-2xl p-3 ring-1', p.showAll ? 'bg-amber-50 ring-amber-200' : 'bg-green-50 ring-green-200')}>
      <div className="flex min-w-0 items-start gap-2">
        {p.showAll ? <ShieldAlert className="mt-0.5 shrink-0 text-amber-700" size={18} /> : <ShieldCheck className="mt-0.5 shrink-0 text-green-700" size={18} />}
        <div className="min-w-0 text-sm">
          <div className="font-semibold text-gray-900">Safe Mode {p.showAll ? 'paused: showing all dishes' : 'on'}</div>
          <div className="text-gray-700">{safeModeSummary(p, isFasting)}{!p.showAll && hiddenCount > 0 && ` · ${hiddenCount} dish${hiddenCount > 1 ? 'es' : ''} hidden`}{p.showAll && ' · unsuitable dishes are flagged in red'}</div>
        </div>
      </div>
      <label className="flex items-center gap-2 text-sm font-medium text-gray-800">
        Show all dishes anyway
        <Toggle checked={p.showAll} onChange={(v) => dispatch({ type: 'profile', patch: { showAll: v } })} label="Show all dishes anyway" />
      </label>
    </div>
  )
}

export function Stepper({ qty, onDec, onInc }) {
  return (
    <div className="inline-flex h-10 items-center rounded-xl border border-brand bg-white text-brand-ink">
      <button onClick={onDec} className="grid h-10 w-10 place-items-center" aria-label="Remove one"><Minus size={16} /></button>
      <span className="w-6 text-center font-bold">{qty}</span>
      <button onClick={onInc} className="grid h-10 w-10 place-items-center" aria-label="Add one"><Plus size={16} /></button>
    </div>
  )
}

/** Dish badges: veg dot, Jain-friendly, fasting, allergens, protein — and Safe Mode warnings. */
export function DishBadges({ dish, reasons }) {
  return (
    <div className="mt-1.5 flex flex-wrap gap-1">
      {dish.jain && <Badge tone="green">Jain-friendly</Badge>}
      {dish.vegan && <Badge tone="green">Vegan</Badge>}
      {dish.fasting && <Badge tone="purple">Fasting-friendly</Badge>}
      {dish.allergens?.map((a) => <Badge key={a} tone="yellow">Contains {a}</Badge>)}
      {dish.protein >= 18 && <Badge tone="blue">High protein</Badge>}
      {dish.tags?.includes('healthy') && <Badge tone="green">Healthy pick</Badge>}
      {reasons?.map((r) => <Badge key={r} tone="red">⚠ {r}</Badge>)}
    </div>
  )
}

/** Add-to-cart control for a dish, with replace-cart confirmation handled by caller. */
export function useAddToCart() {
  const { state, dispatch } = useStore()
  const [pending, setPending] = React.useState(null)
  const add = (dish) => {
    const c = state.cart
    if (c.lines.length && c.restaurantId !== dish.r) { setPending(dish); return }
    dispatch({ type: 'cart/add', id: dish.id, restaurantId: dish.r })
  }
  const modal = pending && (
    <Modal onClose={() => setPending(null)} title="Start a new cart?">
      <p className="text-sm text-gray-700">Your cart has items from <b>{sourceById(state.cart.restaurantId)?.name}</b>. Adding <b>{pending.name}</b> will clear it{state.cart.joinGroupId ? ' and leave the shared order you were joining' : ''}.</p>
      <div className="mt-5 flex justify-end gap-2">
        <Btn variant="soft" onClick={() => setPending(null)}>Keep current cart</Btn>
        <Btn onClick={() => { dispatch({ type: 'cart/set', cart: { restaurantId: pending.r, lines: [{ id: pending.id, qty: 1 }] } }); setPending(null) }}>Start new cart</Btn>
      </div>
    </Modal>
  )
  return { add, modal }
}

const EMOJI_RULES = [[/dosa|uttapam|idli|vada/i, '🥞'], [/thali/i, '🍛'], [/biryani|pulao|rice|khichdi/i, '🍚'], [/wrap|roll|frankie/i, '🌯'], [/burger/i, '🍔'],
  [/sandwich|toast/i, '🥪'], [/salad|bowl|sprouts/i, '🥗'], [/chai|tea|coffee/i, '☕'], [/shake|smoothie|lassi|juice|chaas/i, '🥤'], [/egg|omelette|bhurji/i, '🍳'],
  [/chicken|tikka|kebab/i, '🍗'], [/kheer|halwa|ladoo|gulab|sweet|brownie|cake|jalebi/i, '🍮'], [/paratha|roti|phulka|naan|bhature|puri/i, '🫓'], [/noodle|maggi|chowmein|pasta/i, '🍜'],
  [/poha|upma|sabudana/i, '🍲'], [/fruit|banana|apple/i, '🍎'], [/samosa|pakora|fries|chips|makhana/i, '🥟'], [/pad|tampon|cup|liner|bottle|patch/i, '🌸']]
export const dishEmoji = (dish) => EMOJI_RULES.find(([re]) => re.test(dish.name))?.[1] || '🍽️'

export function DishRow({ dish, onAdd, compact }) {
  const { state, dispatch } = useStore()
  const { isStudent, isFasting } = useDerived()
  const { safe, reasons } = checkItem(dish, state.profile, isFasting)
  const line = state.cart.lines.find((l) => l.id === dish.id && state.cart.restaurantId === dish.r)
  const price = unitPrice(dish, isStudent)
  return (
    <div className={cx('flex gap-3 rounded-2xl bg-white p-4 ring-1', safe ? 'ring-black/5' : 'ring-red-200 bg-red-50/40')}>
      <div className="min-w-0 flex-1">
        <div className="flex items-start gap-2">
          {dish.diet && <span className="mt-1"><VegDot diet={dish.diet} /></span>}
          <div className="min-w-0">
            <div className="text-[17px] font-bold leading-snug text-gray-900">{dish.name}</div>
            {!compact && dish.desc && <div className="text-sm text-gray-600">{dish.desc}</div>}
          </div>
        </div>
        <div className="mt-1 flex flex-wrap items-baseline gap-x-2 text-sm">
          <span className="font-bold text-gray-900">{fmt(price)}</span>
          {price !== dish.price && <span className="text-gray-500 line-through">{fmt(dish.price)}</span>}
          {price !== dish.price && <span className="text-xs font-semibold text-sky-700">student price</span>}
          {dish.protein !== undefined && <span className="text-xs text-gray-600">· ~{dish.protein} g protein (est.)</span>}
        </div>
        <DishBadges dish={dish} reasons={safe ? null : reasons} />
      </div>
      <div className="relative shrink-0 self-start pb-4">
        <Photo src={dishPhoto(dish.id)} emoji={dishEmoji(dish)} hue={RESTAURANTS.find((x) => x.id === dish.r)?.hue} className="h-24 w-28 rounded-2xl sm:h-28 sm:w-32" emojiClass="text-4xl" />
        <div className="absolute inset-x-0 bottom-0 flex justify-center">
          {line ? (
            <div className="rounded-xl bg-white shadow-md"><Stepper qty={line.qty} onDec={() => dispatch({ type: 'cart/qty', id: dish.id, delta: -1 })} onInc={() => dispatch({ type: 'cart/qty', id: dish.id, delta: 1 })} /></div>
          ) : (
            <button onClick={() => onAdd(dish)} aria-label={`Add ${dish.name}`} className="h-10 w-24 rounded-xl border border-gray-200 bg-white text-base font-extrabold text-green-700 shadow-md hover:bg-gray-50">ADD</button>
          )}
        </div>
      </div>
    </div>
  )
}

export function Modal({ title, onClose, children, wide }) {
  React.useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])
  // Rendered into <body> so a parent with blur/transform (e.g. the sticky header) can't trap it.
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()} className={cx('animate-fadeup max-h-[90vh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 shadow-xl sm:rounded-3xl', wide ? 'sm:max-w-2xl' : 'sm:max-w-md')}>
        <div className="mb-3 flex items-start justify-between gap-3">
          <h3 className="text-lg font-bold text-gray-900">{title}</h3>
          <button onClick={onClose} className="grid h-9 w-9 place-items-center rounded-full hover:bg-gray-100" aria-label="Close"><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  , document.body)
}

/** Log out with a confirmation. Keeps data; returns to the sign-in screen. */
export function LogoutButton({ className, variant = 'soft', size = 'md', full }) {
  const { state, dispatch } = useStore()
  const [open, setOpen] = React.useState(false)
  return (
    <>
      <Btn variant={variant} size={size} className={cx(full && 'w-full', className)} onClick={() => setOpen(true)}><LogOut size={16} /> Log out</Btn>
      {open && (
        <Modal title="Log out of Campus?" onClose={() => setOpen(false)}>
          <p className="text-sm text-gray-700">You'll go back to the sign-in screen{state.profile.email ? <> for <b className="break-all">{state.profile.email}</b></> : ''}. Your orders, points and preferences stay saved on this device.</p>
          <div className="mt-4 flex justify-end gap-2"><Btn variant="soft" onClick={() => setOpen(false)}>Cancel</Btn><Btn variant="dark" onClick={() => { go('home'); dispatch({ type: 'logout' }) }}>Log out</Btn></div>
        </Modal>
      )}
    </>
  )
}

export function Countdown({ until, className }) {
  const now = useNow(1000)
  const ms = Math.max(0, until - now)
  const m = Math.floor(ms / 60000)
  const s = Math.floor((ms % 60000) / 1000)
  return <span className={cx('tabular-nums', className)}>{ms === 0 ? 'Closed' : `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`}</span>
}

export function Stat({ label, value, sub, className }) {
  return (
    <div className={cx('min-w-0', className)}>
      <div className="text-xs font-medium text-gray-600">{label}</div>
      <div className="truncate text-xl font-extrabold text-gray-900">{value}</div>
      {sub && <div className="text-xs text-gray-600">{sub}</div>}
    </div>
  )
}

/** A food photo that falls back to the emoji tile if there's no photo or it fails to load. */
export function Photo({ src, emoji, hue = 'from-orange-100 to-amber-100', alt = '', className, emojiClass = 'text-3xl' }) {
  const [failed, setFailed] = React.useState(false)
  if (src && !failed) return <img src={src} alt={alt} loading="lazy" decoding="async" onError={() => setFailed(true)} className={cx('shrink-0 bg-gray-100 object-cover', className)} />
  return <div className={cx('grid shrink-0 place-items-center bg-gradient-to-br', hue, emojiClass, className)} aria-hidden>{emoji}</div>
}

/** Best offer to show on a restaurant card (like the "₹X OFF" strip on delivery apps). */
export function offerFor(r, isStudent) {
  const own = COUPONS.find((c) => c.restaurantId === r.id)
  if (own) return `${own.value}% OFF UPTO ₹${own.maxDiscount}`
  if (isStudent) return 'STUDENT PRICE · 20% OFF'
  return 'FLAT ₹30 OFF ABOVE ₹149'
}

/** Big, image-first restaurant card. */
export function RestaurantCard({ r, from, matchLabel, matchTone = 'green', badges, onClick }) {
  const { isStudent } = useDerived()
  return (
    <button onClick={onClick || (() => go('restaurant/' + r.id))} className="group block w-full min-w-0 text-left">
      <div className="relative aspect-[16/10] overflow-hidden rounded-2xl shadow-sm transition group-hover:scale-[0.98]">
        <Photo src={restaurantPhoto(r.id)} emoji={r.emoji} hue={r.hue} className="h-full w-full" emojiClass="text-6xl" />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent px-3 pb-2 pt-8">
          <div className="text-base font-black uppercase leading-tight tracking-tight text-white">{offerFor(r, isStudent)}</div>
        </div>
        {r.lateNight && <span className="absolute left-2 top-2 rounded-md bg-gray-900/80 px-1.5 py-0.5 text-[10px] font-bold text-white">OPEN TILL 3 AM</span>}
      </div>
      <div className="mt-2 px-1">
        <div className="truncate text-[17px] font-extrabold text-gray-900">{r.name}</div>
        <div className="flex items-center gap-1.5 text-sm font-semibold text-gray-800">
          <span className="grid h-5 w-5 place-items-center rounded-full bg-green-700"><Star size={11} className="fill-white text-white" /></span>
          {r.rating} <span className="text-gray-400">•</span> {r.eta}-{r.eta + 5} mins
        </div>
        <div className="truncate text-sm text-gray-600">{r.tagline}</div>
        <div className="truncate text-sm text-gray-600">{r.distanceKm} km{from != null ? ` · from ₹${from}` : ''}</div>
        {(matchLabel || badges) && <div className="mt-1 flex flex-wrap gap-1">{matchLabel && <Badge tone={matchTone}>{matchLabel}</Badge>}{badges}</div>}
      </div>
    </button>
  )
}

export function RestaurantThumb({ r, className }) {
  return <Photo src={restaurantPhoto(r.id)} emoji={r.emoji} hue={r.hue} className={cx('rounded-xl', className || 'h-14 w-14 text-2xl')} emojiClass="" />
}
