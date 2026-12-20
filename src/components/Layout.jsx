import React, { useState } from 'react'
import { Home, Sparkles, UtensilsCrossed, CalendarDays, Users, HeartPulse, Gift, Flower2, ShoppingBag, User, Menu, X, MoreHorizontal, MapPin, Receipt, ArrowLeft, Headphones } from 'lucide-react'
import { ActiveOrderBar } from './Tracking.jsx'
import { AddressButton } from './AddressPicker.jsx'
import { useStore, useDerived, go, goBack } from '../store.jsx'

const PARENT = { restaurant: 'food', order: 'orders', pantry: 'home', help: 'orders' }
import { Wordmark, StudentBadge, cx, SampleTag, LogoutButton } from './ui.jsx'
import RightPanel from './RightPanel.jsx'
import { computeBill, fmt } from '../lib/pricing.js'
import { isScheduledFastToday } from '../lib/safety.js'

export function navItems(state) {
  if (state.profile.accountType === 'normal') return [
    { key: 'home', label: 'Home', icon: Home },
    { key: 'food', label: 'Search', icon: UtensilsCrossed },
    { key: 'orders', label: 'My orders', icon: Receipt },
    { key: 'cart', label: 'Cart', icon: ShoppingBag },
    { key: 'help', label: 'Help & support', icon: Headphones },
    { key: 'profile', label: 'Account', icon: User },
  ]
  return [
    { key: 'home', label: 'Home', icon: Home },
    { key: 'food', label: 'Order food', icon: UtensilsCrossed },
    { key: 'ai', label: 'AI Picks', icon: Sparkles },
    { key: 'together', label: 'Order Together', icon: Users },
    { key: 'mess', label: 'Mess', icon: CalendarDays },
    { key: 'nutrition', label: 'Nutrition', icon: HeartPulse },
    { key: 'rewards', label: 'Rewards', icon: Gift },
    { key: 'comfort', label: 'Period Pantry', icon: Flower2, pink: true },
    { key: 'orders', label: 'My orders', icon: Receipt },
    { key: 'cart', label: 'Cart', icon: ShoppingBag },
    { key: 'help', label: 'Help & support', icon: Headphones },
    { key: 'profile', label: 'Profile & settings', icon: User },
  ]
}

const routeGroup = (name) => (name === 'restaurant' ? 'food' : name === 'order' ? 'cart' : name === 'pantry' ? 'comfort' : name)

function NavList({ route, onPick }) {
  const { state } = useStore()
  const count = state.cart.lines.reduce((s, l) => s + l.qty, 0)
  return (
    <nav className="flex flex-col gap-1" aria-label="Main">
      {navItems(state).map(({ key, label, icon: Icon, pink }) => {
        const active = routeGroup(route.name) === key
        return (
          <button key={key} onClick={() => { go(key); onPick?.() }}
            className={cx('flex min-h-11 items-center gap-3 rounded-xl px-3 text-left text-[15px] font-semibold transition-colors', active ? 'bg-brand-soft text-brand-ink' : 'text-gray-700 hover:bg-gray-100')}>
            <Icon size={19} className={pink ? 'text-pink-500' : active ? 'text-brand' : 'text-gray-500'} />
            <span className="flex-1 truncate">{label}</span>
            {pink && !state.profile.comfortCare && <span className="rounded-full bg-pink-100 px-2 text-[10px] font-bold leading-5 text-pink-700">opt-in</span>}
            {key === 'cart' && count > 0 && <span className="rounded-full bg-brand px-2 text-xs font-bold leading-5 text-white">{count}</span>}
          </button>
        )
      })}
    </nav>
  )
}

function Sidebar({ route }) {
  const { state } = useStore()
  return (
    <aside className="sticky top-0 hidden h-screen w-56 shrink-0 flex-col border-r border-gray-200 bg-white p-4 lg:flex xl:w-60">
      <div className="mb-4 px-1"><Wordmark /></div>
      <div className="mb-4 min-w-0 overflow-hidden rounded-xl bg-gray-50 px-3 py-2"><AddressButton /></div>
      <NavList route={route} />
      <div className="mt-auto space-y-2 px-1 pt-4 text-xs text-gray-600">
        <LogoutButton size="sm" variant="ghost" className="-ml-3" />
        <div>Prototype · <SampleTag /></div>
      </div>
    </aside>
  )
}

function TopBar({ onMenu }) {
  const { state } = useStore()
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-gray-200 bg-white/95 px-4 backdrop-blur lg:hidden">
      <button onClick={onMenu} className="hidden h-11 w-11 place-items-center rounded-xl hover:bg-gray-100 md:grid" aria-label="Open menu"><Menu /></button>
      <button onClick={() => go('home')} aria-label="Home"><Wordmark small /></button>
      <div className="ml-auto flex min-w-0 items-center gap-2">
        <AddressButton />
        {state.profile.verified && <span className="hidden sm:inline"><StudentBadge /></span>}
      </div>
    </header>
  )
}

function Drawer({ route, onClose }) {
  return (
    <div className="fixed inset-0 z-50 hidden md:block lg:hidden" onClick={onClose}>
      <div className="absolute inset-0 bg-black/30" />
      <div className="animate-slidein absolute inset-y-0 left-0 w-72 overflow-y-auto bg-white p-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-6 flex items-center justify-between"><Wordmark /><button onClick={onClose} className="grid h-11 w-11 place-items-center rounded-xl hover:bg-gray-100" aria-label="Close menu"><X /></button></div>
        <NavList route={route} onPick={onClose} />
        <div className="mt-6 border-t border-gray-100 pt-4"><LogoutButton full /></div>
        <div className="mt-4 px-1 text-xs text-gray-600">Prototype · <SampleTag /></div>
      </div>
    </div>
  )
}

function BottomTabs({ route }) {
  const { state } = useStore()
  const count = state.cart.lines.reduce((s, l) => s + l.qty, 0)
  const normal = state.profile.accountType === 'normal'
  const tabs = normal ? [
    { key: 'home', label: 'Home', icon: Home },
    { key: 'food', label: 'Search', icon: UtensilsCrossed },
    { key: 'orders', label: 'Orders', icon: Receipt },
    { key: 'help', label: 'Help', icon: Headphones },
    { key: 'profile', label: 'Account', icon: User },
  ] : [
    { key: 'home', label: 'Home', icon: Home },
    { key: 'food', label: 'Food', icon: UtensilsCrossed },
    { key: 'ai', label: 'AI Picks', icon: Sparkles },
    { key: 'together', label: 'Together', icon: Users },
    { key: 'more', label: 'More', icon: MoreHorizontal },
  ]
  const g = routeGroup(route.name)
  const main = normal ? ['home', 'food', 'orders', 'help', 'profile'] : ['home', 'ai', 'food', 'together']
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-gray-200 bg-white pb-[env(safe-area-inset-bottom)] md:hidden" aria-label="Tabs">
      <div className="grid grid-cols-5">
        {tabs.map(({ key, label, icon: Icon }) => {
          const active = key === 'more' ? !main.includes(g) : g === key
          return (
            <button key={key} onClick={() => go(key)} className={cx('relative flex h-16 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold', active ? 'text-brand-ink' : 'text-gray-600')}>
              <Icon size={22} className={active ? 'text-brand' : ''} />
              {label}
              {key === 'more' && count > 0 && <span className="absolute right-[22%] top-2 rounded-full bg-brand px-1.5 text-[10px] leading-4 text-white">{count}</span>}
            </button>
          )
        })}
      </div>
    </nav>
  )
}

/** Floating "View cart" bar on phones and tablets. */
function CartBar({ route }) {
  const { state } = useStore()
  const { isStudent } = useDerived()
  const c = state.cart
  if (!c.lines.length || ['cart', 'order'].includes(route.name)) return null
  const bill = computeBill({ lines: c.lines, restaurantId: c.restaurantId, isStudent })
  const n = c.lines.reduce((s, l) => s + l.qty, 0)
  return (
    <div className="fixed inset-x-0 bottom-16 z-20 px-3 pb-2 md:bottom-0 md:pb-4 lg:hidden">
      <button onClick={() => go('cart')} className="mx-auto flex min-h-13 w-full max-w-3xl items-center justify-between gap-3 rounded-2xl bg-green-700 px-4 py-3 text-left text-white shadow-lg">
        <span className="min-w-0 truncate text-sm font-semibold">{n} item{n > 1 ? 's' : ''} · {fmt(bill.total)}{bill.coupon ? ` · ${bill.coupon.code} applied` : ''}</span>
        <span className="shrink-0 font-bold">View cart →</span>
      </button>
    </div>
  )
}

function FastingStrip() {
  const { state, dispatch } = useStore()
  const scheduled = isScheduledFastToday(state.profile)
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-400 px-4 py-2.5 text-sm text-amber-950">
      <span><b>🙏 Fasting today</b> · only fasting-friendly (vrat) dishes are shown</span>
      <button onClick={() => dispatch({ type: 'fastingOverride', value: scheduled ? false : null })} className="min-h-8 rounded-full bg-white/50 px-3 text-xs font-semibold hover:bg-white/70">Not fasting</button>
    </div>
  )
}

function ExamStrip() {
  const { dispatch } = useStore()
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-2.5 text-sm text-white">
      <span><b>📚 Exam-Week Mode</b> · quick, light meals and late-night food shown first</span>
      <button onClick={() => dispatch({ type: 'profile', patch: { examMode: false } })} className="min-h-8 rounded-full bg-white/20 px-3 text-xs font-semibold hover:bg-white/30">Turn off</button>
    </div>
  )
}

export default function Layout({ route, children }) {
  const [drawer, setDrawer] = useState(false)
  const { state } = useStore()
  const { isFasting } = useDerived()
  const hasCart = state.cart.lines.length > 0
  return (
    <div className="mx-auto flex min-h-screen max-w-[1680px]">
      <Sidebar route={route} />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar onMenu={() => setDrawer(true)} />
        <main className={cx('@container min-w-0 flex-1 px-4 pt-4 md:px-8 md:pt-6 lg:px-6 xl:px-8', hasCart ? 'pb-40 md:pb-28 lg:pb-10' : 'pb-24 md:pb-10')}>
          <div className="mx-auto w-full max-w-3xl lg:max-w-none">
            {route.name !== 'home' && (
              <button onClick={() => (route.name === 'order' ? go('orders') : goBack(PARENT[route.name] || 'home'))} className="-ml-2 mb-2 inline-flex min-h-10 items-center gap-1 rounded-full px-2 text-sm font-bold text-gray-800 hover:bg-gray-100" aria-label="Go back">
                <ArrowLeft size={18} /> Back
              </button>
            )}
            <ActiveOrderBar route={route} />
            {isFasting && route.name !== 'home' && <FastingStrip />}
            {state.profile.examMode && route.name !== 'home' && <ExamStrip />}
            {children}
          </div>
        </main>
      </div>
      <RightPanel />
      {drawer && <Drawer route={route} onClose={() => setDrawer(false)} />}
      <CartBar route={route} />
      <BottomTabs route={route} />
    </div>
  )
}
