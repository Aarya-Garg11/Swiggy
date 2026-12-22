import React, { useState } from 'react'
import { Home, Sparkles, UtensilsCrossed, CalendarDays, Users, HeartPulse, Gift, Flower2, ShoppingBag, User, Menu, X, MoreHorizontal, Receipt, ArrowLeft, Headphones, Search, Percent, Heart, Info } from 'lucide-react'
import { ActiveOrderBar } from './Tracking.jsx'
import { AddressButton, AddressPrompt } from './AddressPicker.jsx'
import { useStore, useDerived, go, goBack } from '../store.jsx'

import { Wordmark, StudentBadge, cx, SampleTag, LogoutButton } from './ui.jsx'
import { CartMini } from './RightPanel.jsx'
import Footer from './Footer.jsx'
import { computeBill, fmt } from '../lib/pricing.js'
import { isScheduledFastToday } from '../lib/safety.js'

const PARENT = { restaurant: 'food', order: 'orders', pantry: 'home', help: 'orders' }
// Browsing pages sit on white; account and checkout pages use cards on grey.
const WHITE = ['home', 'food', 'restaurant', 'offers', 'favourites', 'about']

const EXTRA = [{ key: 'offers', label: 'Offers', icon: Percent }, { key: 'favourites', label: 'Favourites', icon: Heart }]
const ABOUT = { key: 'about', label: 'About this project', icon: Info }

export function navItems(state) {
  if (state.profile.accountType === 'normal') return [
    { key: 'home', label: 'Home', icon: Home },
    { key: 'food', label: 'Search', icon: Search },
    ...EXTRA,
    { key: 'orders', label: 'My orders', icon: Receipt },
    { key: 'cart', label: 'Cart', icon: ShoppingBag },
    { key: 'help', label: 'Help & support', icon: Headphones },
    { key: 'profile', label: 'Account', icon: User },
    ABOUT,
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
    ...EXTRA,
    { key: 'orders', label: 'My orders', icon: Receipt },
    { key: 'cart', label: 'Cart', icon: ShoppingBag },
    { key: 'help', label: 'Help & support', icon: Headphones },
    { key: 'profile', label: 'Profile & settings', icon: User },
    ABOUT,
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

const STUDENT_NAV = ['ai', 'together', 'mess', 'nutrition', 'rewards', 'comfort']

/** Desktop header: logo, address, main links and cart, with the student tools in a second row. */
function Header({ route }) {
  const { state } = useStore()
  const p = state.profile
  const normal = p.accountType === 'normal'
  const count = state.cart.lines.reduce((s, l) => s + l.qty, 0)
  const g = routeGroup(route.name)
  const links = [
    { key: 'food', label: 'Search', icon: Search },
    { key: 'offers', label: 'Offers', icon: Percent },
    { key: 'orders', label: 'Orders', icon: Receipt },
    { key: 'help', label: 'Help', icon: Headphones },
    { key: 'profile', label: p.name ? p.name.split(' ')[0] : 'Account', icon: User },
  ]
  const tools = navItems(state).filter((i) => STUDENT_NAV.includes(i.key))
  return (
    <header className="sticky top-0 z-30 hidden bg-white shadow-[0_8px_28px_-18px_rgba(40,44,63,.45)] lg:block">
      <div className="mx-auto flex h-20 max-w-[1200px] items-center gap-8 px-8">
        <button onClick={() => go('home')} aria-label="Home" className="shrink-0 transition hover:scale-105"><Wordmark /></button>
        <div className="w-56"><AddressButton /></div>
        <nav className="ml-auto flex items-center gap-6 xl:gap-9" aria-label="Main">
          {links.map(({ key, label, icon: Icon }) => (
            <button key={key} onClick={() => go(key)} aria-current={g === key ? 'page' : undefined} className={cx('flex min-h-11 items-center gap-2 text-base font-semibold transition hover:text-brand', g === key ? 'text-brand' : 'text-gray-800')}><Icon size={19} /><span className="max-w-24 truncate">{label}</span>{key === 'offers' && <sup className="-ml-1 text-[10px] font-extrabold tracking-wide text-brand">NEW</sup>}</button>
          ))}
          <div className="group relative">
            <button onClick={() => go('cart')} aria-label={`Cart, ${count} item${count === 1 ? '' : 's'}`} className={cx('flex min-h-11 items-center gap-2 text-base font-semibold hover:text-brand', g === 'cart' ? 'text-brand' : 'text-gray-800')}>
              <span className={cx('grid h-6 place-items-center rounded px-2 text-sm font-bold', count ? 'bg-[#118a5c] text-white' : 'ring-2 ring-inset ring-current')}>{count}</span> Cart
            </button>
            {g !== 'cart' && <div className="invisible absolute right-0 top-full w-80 pt-3 opacity-0 transition group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100"><div className="rounded-2xl border-t-4 border-brand bg-white shadow-2xl"><CartMini /></div></div>}
          </div>
        </nav>
      </div>
      {!normal && (
        <div className="border-t border-gray-100">
          <nav className="mx-auto flex h-12 max-w-[1200px] items-center gap-7 px-8" aria-label="Student tools">
            {tools.map(({ key, label, icon: Icon, pink }) => (
              <button key={key} onClick={() => go(key)} aria-current={g === key ? 'page' : undefined} className={cx('flex h-full items-center gap-1.5 border-b-2 text-sm font-semibold transition hover:text-brand', g === key ? 'border-brand text-brand' : 'border-transparent text-gray-600')}><Icon size={16} className={pink ? 'text-pink-500' : ''} /> {label}</button>
            ))}
            {p.verified && <span className="ml-auto"><StudentBadge /></span>}
          </nav>
        </div>
      )}
    </header>
  )
}

/** Screens opened from a tab show the logo on phones; deeper screens show a back arrow instead. */
const TAB_SCREENS = { student: ['home', 'food', 'ai', 'together', 'more'], normal: ['home', 'food', 'orders', 'help', 'profile'] }
const isTabScreen = (route, normal) => TAB_SCREENS[normal ? 'normal' : 'student'].includes(route.name) && !route.param
const leave = (route) => (route.name === 'order' ? go('orders') : goBack(PARENT[route.name] || 'home'))

function TopBar({ route, onMenu }) {
  const { state } = useStore()
  const p = state.profile
  const tab = isTabScreen(route, p.accountType === 'normal')
  const initial = (p.name || '').trim().charAt(0).toUpperCase()
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-2 bg-white/95 px-4 shadow-[0_1px_0_rgba(2,6,12,.06)] backdrop-blur lg:hidden">
      <button onClick={onMenu} className="hidden h-11 w-11 place-items-center rounded-xl hover:bg-gray-100 md:grid" aria-label="Open menu"><Menu /></button>
      {!tab && <button onClick={() => leave(route)} className="-ml-2 grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-gray-100 md:hidden" aria-label="Go back"><ArrowLeft size={22} /></button>}
      <button onClick={() => go('home')} aria-label="Home" className="hidden shrink-0 md:block"><Wordmark small /></button>
      <div className="flex min-w-0 flex-1 items-center gap-2 md:ml-auto md:flex-none">
        <AddressButton />
        {p.verified && <span className="hidden sm:inline"><StudentBadge /></span>}
      </div>
      <button onClick={() => go('profile')} aria-label="Profile" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand to-[#ff8a3d] text-base font-extrabold text-white shadow-sm md:hidden">{initial || <User size={20} />}</button>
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
  const normal = state.profile.accountType === 'normal'
  const tabs = normal ? [
    { key: 'home', label: 'Home', icon: Home },
    { key: 'food', label: 'Search', icon: Search },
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
    <nav className="fixed inset-x-0 bottom-0 z-30 bg-white shadow-[0_-4px_16px_rgba(40,44,63,.10)] pb-[env(safe-area-inset-bottom)] md:hidden" aria-label="Tabs">
      <div className="grid grid-cols-5">
        {tabs.map(({ key, label, icon: Icon }) => {
          const active = key === 'more' ? !main.includes(g) : g === key
          return (
            <button key={key} onClick={() => go(key)} aria-current={active ? 'page' : undefined} className={cx('relative flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-bold tracking-wide', active ? 'text-brand' : 'text-gray-600')}>
              {active && <span className="absolute inset-x-5 top-0 h-[3px] rounded-b-full bg-brand" aria-hidden />}
              <Icon size={23} strokeWidth={active ? 2.4 : 1.9} />
              {label}
            </button>
          )
        })}
      </div>
    </nav>
  )
}

/** Floating "View cart" bar. On desktop it only shows while browsing food. */
function CartBar({ route }) {
  const { state } = useStore()
  const { isStudent } = useDerived()
  const c = state.cart
  if (!c.lines.length || ['cart', 'order'].includes(route.name)) return null
  const bill = computeBill({ lines: c.lines, restaurantId: c.restaurantId, isStudent })
  const n = c.lines.reduce((s, l) => s + l.qty, 0)
  return (
    <div className={cx('fixed inset-x-0 bottom-(--tabs) z-20 px-3 pb-2 md:bottom-0 md:pb-4', !['restaurant', 'food'].includes(route.name) && 'lg:hidden')}>
      <button onClick={() => go('cart')} className="mx-auto flex min-h-13 w-full max-w-3xl items-center justify-between gap-3 rounded-xl bg-[#0f7a51] px-5 py-3.5 text-left text-white shadow-xl">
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
    <div className={cx('flex min-h-screen flex-col', hasCart ? 'pb-[calc(var(--tabs)+5rem)] md:pb-20' : 'pb-(--tabs) md:pb-0', WHITE.includes(route.name) ? 'bg-white' : 'bg-[#f2f2f6]')}>
      <Header route={route} />
      <TopBar route={route} onMenu={() => setDrawer(true)} />
      <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 pt-4 md:px-8 md:pt-6">
        <div className="@container">
          {route.name !== 'home' && (
            <button onClick={() => leave(route)} className="-ml-2 mb-2 hidden md:inline-flex min-h-10 items-center gap-1 rounded-full px-2 text-sm font-bold text-gray-800 hover:bg-gray-100" aria-label="Go back">
              <ArrowLeft size={18} /> Back
            </button>
          )}
          <ActiveOrderBar route={route} />
          {isFasting && route.name !== 'home' && <FastingStrip />}
          {state.profile.examMode && route.name !== 'home' && <ExamStrip />}
          {children}
        </div>
      </main>
      <Footer />
      <AddressPrompt />
      {drawer && <Drawer route={route} onClose={() => setDrawer(false)} />}
      <CartBar route={route} />
      <BottomTabs route={route} />
    </div>
  )
}
