import React from 'react'
import { createPortal } from 'react-dom'
import { Info, Minus, Plus, ShieldCheck, ShieldAlert, X, LogOut, Star, Heart } from 'lucide-react'
import { ratingCount, costForTwo, dishRating, isBestseller } from '../lib/meta.js'
import { useStore, useDerived, useNow, go } from '../store.jsx'
import { checkItem, safeModeSummary } from '../lib/safety.js'
import { unitPrice, fmt } from '../lib/pricing.js'
import { sourceById, COUPONS, RESTAURANTS } from '../data/mock.js'
import { dishPhoto, restaurantPhoto } from '../data/photos.js'

export const cx = (...a) => a.filter(Boolean).join(' ')

export function Wordmark({ small, light }) {
  return (
    <div className="flex select-none items-center gap-2">
      <span className={cx('grid place-items-center rounded-2xl rounded-bl-md font-black', light ? 'bg-white text-brand' : 'bg-brand text-white', small ? 'h-9 w-9 text-lg' : 'h-11 w-11 text-2xl')}>c</span>
      <span className={cx('font-black tracking-tight', light ? 'text-white' : 'text-gray-900', small ? 'text-lg' : 'text-2xl')}>campus</span>
    </div>
  )
}

export function Card({ className, children, ...p }) {
  return <div className={cx('rounded-2xl bg-white ring-1 ring-gray-200/80', className)} {...p}>{children}</div>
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
  return <span className={cx('inline-flex shrink-0 items-center whitespace-nowrap rounded-md bg-gray-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-gray-600', className)}>Sample data</span>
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

export function StarRating({ value, className }) {
  return <span className={cx('inline-flex items-center gap-1 font-bold text-[#116649]', className)}><Star size={13} className="fill-current" aria-hidden />{value}</span>
}

function AddControl({ dish, onAdd }) {
  const { state, dispatch } = useStore()
  const line = state.cart.lines.find((l) => l.id === dish.id && state.cart.restaurantId === dish.r)
  if (!line) return <button onClick={() => onAdd(dish)} aria-label={`Add ${dish.name}`} className="h-10 w-[7.25rem] shrink-0 rounded-lg bg-white text-lg font-extrabold text-[#118a5c] shadow-md ring-1 ring-gray-200 transition hover:bg-gray-100">ADD</button>
  const b = 'grid h-10 flex-1 place-items-center rounded-lg hover:bg-gray-100'
  return (
    <div className="flex h-10 w-[7.25rem] shrink-0 items-center rounded-lg bg-white font-extrabold text-[#118a5c] shadow-md ring-1 ring-gray-200">
      <button className={b} onClick={() => dispatch({ type: 'cart/qty', id: dish.id, delta: -1 })} aria-label="Remove one"><Minus size={16} /></button>
      <span className="w-6 text-center">{line.qty}</span>
      <button className={b} onClick={() => dispatch({ type: 'cart/qty', id: dish.id, delta: 1 })} aria-label="Add one"><Plus size={16} /></button>
    </div>
  )
}

function DishPrice({ dish, light, className }) {
  const { isStudent } = useDerived()
  const price = unitPrice(dish, isStudent)
  return (
    <div className={cx('flex flex-wrap items-baseline gap-x-1.5 text-base', className)}>
      {price !== dish.price && <span className={cx('line-through', light ? 'text-white/70' : 'text-gray-500')}>{fmt(dish.price)}</span>}
      <span className={cx('font-bold', light ? 'text-white' : 'text-gray-900')}>{fmt(price)}</span>
      {price !== dish.price && !light && <span className="text-xs font-semibold text-sky-700">student price</span>}
    </div>
  )
}

const dishHue = (dish) => RESTAURANTS.find((x) => x.id === dish.r)?.hue

/** Large photo, full description, nutrition and allergens for one dish. */
function DishSheet({ dish, reasons, onAdd, onClose }) {
  const facts = [['Calories', dish.kcal, 'kcal'], ['Protein', dish.protein, 'g'], ['Carbs', dish.carbs, 'g'], ['Fat', dish.fat, 'g']].filter(([, v]) => v !== undefined)
  const rate = dishRating(dish.id)
  return (
    <Modal title={dish.name} onClose={onClose}>
      <Photo src={dishPhoto(dish.id)} emoji={dishEmoji(dish)} alt={dish.name} hue={dishHue(dish)} className="h-60 w-full rounded-2xl" emojiClass="text-7xl" />
      <div className="mt-4 flex items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-x-2">{dish.diet && <VegDot diet={dish.diet} />}{isBestseller(dish.id) && <span className="text-sm font-bold text-brand-ink">Bestseller</span>}<StarRating value={rate.stars} className="text-sm" /><span className="text-sm text-gray-600">({rate.count})</span></div>
          <DishPrice dish={dish} className="mt-1 text-lg" />
        </div>
        <AddControl dish={dish} onAdd={(x) => { onClose(); onAdd(x) }} />
      </div>
      {dish.desc && <p className="mt-3 text-sm leading-relaxed text-gray-700">{dish.desc}</p>}
      {facts.length > 0 && <div className="mt-4 flex justify-around gap-2 rounded-2xl bg-gray-50 p-3 text-center">{facts.map(([l, v, u]) => <div key={l}><div className="font-extrabold text-gray-900">{v}<span className="text-xs font-semibold text-gray-600"> {u}</span></div><div className="text-xs text-gray-600">{l}</div></div>)}</div>}
      <div className="mt-3"><DishBadges dish={dish} reasons={reasons} /></div>
      <p className="mt-3 text-xs text-gray-600">Nutrition is estimated and allergens are declared by the restaurant. If you have a severe allergy, check with them first.</p>
    </Modal>
  )
}

export function DishRow({ dish, onAdd, compact, flat }) {
  const { state } = useStore()
  const { isFasting } = useDerived()
  const [open, setOpen] = React.useState(false)
  const { safe, reasons } = checkItem(dish, state.profile, isFasting)
  const rate = dishRating(dish.id)
  const box = flat
    ? cx('py-6', !safe && '-mx-3 rounded-2xl bg-red-50/60 px-3')
    : cx('rounded-2xl p-4 ring-1', safe ? 'bg-white ring-gray-200' : 'bg-red-50/40 ring-red-200')
  return (
    <div className={cx('flex justify-between gap-4', box)}>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">{dish.diet && <VegDot diet={dish.diet} />}{isBestseller(dish.id) && <span className="text-[13px] font-bold text-brand-ink">Bestseller</span>}</div>
        <button onClick={() => setOpen(true)} className="mt-1 block text-left text-[17px] font-bold leading-snug text-gray-800 hover:text-black md:text-lg">{dish.name}</button>
        <DishPrice dish={dish} />
        <div className="mt-1.5 flex flex-wrap items-center gap-x-1.5 text-[13px] text-gray-600"><StarRating value={rate.stars} /><span>({rate.count})</span>{dish.protein !== undefined && <span>· ~{dish.protein} g protein (est.)</span>}</div>
        {!compact && dish.desc && <p className="mt-2 line-clamp-2 text-[15px] leading-snug text-gray-600">{dish.desc}</p>}
        <DishBadges dish={dish} reasons={safe ? null : reasons} />
      </div>
      <div className="relative shrink-0 self-start pb-5">
        <button onClick={() => setOpen(true)} aria-label={`Details of ${dish.name}`} className="block overflow-hidden rounded-2xl">
          <Photo src={dishPhoto(dish.id)} emoji={dishEmoji(dish)} hue={dishHue(dish)} className={cx('transition duration-300 hover:scale-105', compact ? 'h-28 w-32' : 'h-32 w-32 md:h-36 md:w-40')} emojiClass="text-5xl" />
        </button>
        <div className="absolute inset-x-0 bottom-0 flex justify-center"><AddControl dish={dish} onAdd={onAdd} /></div>
      </div>
      {open && <DishSheet dish={dish} reasons={safe ? null : reasons} onAdd={onAdd} onClose={() => setOpen(false)} />}
    </div>
  )
}

/** Photo tile used in "Top picks" on a restaurant menu. */
export function DishTile({ dish, onAdd }) {
  return (
    <div className="relative h-72 w-64 shrink-0 overflow-hidden rounded-3xl bg-gray-900 text-white">
      <Photo src={dishPhoto(dish.id)} emoji={dishEmoji(dish)} hue={dishHue(dish)} className="absolute inset-0 h-full w-full" emojiClass="text-8xl" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/5 to-black/75" />
      <div className="absolute inset-x-0 top-0 p-4">
        <div className="flex items-center gap-2"><span className="grid rounded-sm bg-white"><VegDot diet={dish.diet} /></span><span className="text-xs font-bold">Bestseller</span></div>
        <div className="mt-1.5 line-clamp-2 text-lg font-extrabold leading-tight">{dish.name}</div>
      </div>
      <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 p-4"><DishPrice dish={dish} light /><AddControl dish={dish} onAdd={onAdd} /></div>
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
      <div role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()} className={cx('animate-fadeup max-h-[90vh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-xl sm:rounded-3xl sm:pb-5', wide ? 'sm:max-w-2xl' : 'sm:max-w-md')}>
        <div className="mb-3 flex items-start justify-between gap-3">
          <h3 className="text-lg font-bold text-gray-900">{title}</h3>
          <button onClick={onClose} className="-mr-1 -mt-1 grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-gray-100" aria-label="Close"><X size={18} /></button>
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
  if (own) return { big: `${own.value}% OFF`, small: `UPTO ₹${own.maxDiscount}` }
  if (isStudent) return { big: '20% OFF', small: 'UPTO ₹40' }
  return { big: '₹30 OFF', small: 'ABOVE ₹149' }
}

export function HeartButton({ id, name, className }) {
  const { state, dispatch } = useStore()
  const on = (state.favs || []).includes(id)
  return (
    <button onClick={() => dispatch({ type: 'fav/toggle', id })} aria-pressed={on} aria-label={on ? `Remove ${name} from favourites` : `Save ${name} to favourites`} className={cx('grid h-10 w-10 place-items-center rounded-full', className)}>
      <Heart size={22} className={cx('drop-shadow transition active:scale-125', on && 'fill-brand text-brand')} />
    </button>
  )
}

/** Big, image-first restaurant card. `list` makes it a short row with a small photo on phones. */
export function RestaurantCard({ r, from, matchLabel, matchTone = 'green', badges, onClick, list }) {
  const { isStudent } = useDerived()
  const offer = offerFor(r, isStudent)
  return (
    <div className="relative transition duration-200 hover:scale-[0.97]">
      <button onClick={onClick || (() => go('restaurant/' + r.id))} className={cx('w-full min-w-0 text-left', list ? 'flex items-center gap-3 sm:block' : 'block')}>
        <div className={cx('relative overflow-hidden rounded-2xl shadow-md', list ? 'h-28 w-28 shrink-0 sm:aspect-[3/2] sm:h-auto sm:w-full' : 'aspect-[3/2]')}>
          <Photo src={restaurantPhoto(r.id)} emoji={r.emoji} hue={r.hue} className="h-full w-full" emojiClass="text-6xl" />
          <div className={cx('absolute inset-x-0 bottom-0 flex items-baseline gap-1.5 bg-gradient-to-t from-black/85 via-black/45 to-transparent pb-2 pt-12 text-white', list ? 'px-2 sm:px-3' : 'px-3')}>
            <span className={cx('font-black tracking-tight', list ? 'text-base sm:text-xl' : 'text-xl')}>{offer.big}</span><span className={cx('text-sm font-extrabold', list && 'hidden sm:inline')}>{offer.small}</span>
          </div>
          <div className="absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/45 to-transparent" />
          {r.lateNight && <span className="absolute left-2 top-2 rounded-md bg-black/75 px-2 py-1 text-[10px] font-bold text-white">OPEN TILL 3 AM</span>}
        </div>
        <div className={list ? 'flex-1 sm:mt-3 sm:px-1' : 'mt-3 px-1'}>
          <div className={cx('truncate text-lg font-bold leading-tight text-gray-900', list && 'pr-9 sm:pr-0')}>{r.name}</div>
          <div className="mt-0.5 flex items-center gap-1.5 whitespace-nowrap text-[15px] font-semibold text-gray-900">
            <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#116649]"><Star size={11} className="fill-white text-white" aria-hidden /></span>
            {r.rating} <span className={cx('text-gray-600', list && 'max-[359px]:hidden')}>({ratingCount(r.id)})</span> <span aria-hidden>•</span> {r.eta}-{r.eta + 5} mins
          </div>
          <div className="mt-0.5 truncate text-[15px] text-gray-600">{r.tagline.split(' · ').join(', ')}</div>
          <div className="truncate text-[15px] text-gray-600">{r.distanceKm} km • ₹{costForTwo(r.id)} for two{from != null ? ` • from ₹${from}` : ''}</div>
          {(matchLabel || badges) && <div className="mt-1.5 flex flex-wrap gap-1">{matchLabel && <Badge tone={matchTone}>{matchLabel}</Badge>}{badges}</div>}
        </div>
      </button>
      <HeartButton id={r.id} name={r.name} className={cx('absolute', list ? '-right-2 -top-1 text-gray-400 sm:right-1 sm:top-1 sm:text-white' : 'right-1 top-1 text-white')} />
    </div>
  )
}

export function RestaurantThumb({ r, className }) {
  return <Photo src={restaurantPhoto(r.id)} emoji={r.emoji} hue={r.hue} className={cx('rounded-xl', className || 'h-14 w-14 text-2xl')} emojiClass="" />
}
