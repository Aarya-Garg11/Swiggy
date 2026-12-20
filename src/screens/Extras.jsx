// Offers, Favourites and About pages.
import React from 'react'
import { Copy, Heart, Sparkles, Users, CalendarDays, HeartPulse, Gift, ShieldCheck, Recycle, MapPin, Headphones, BookOpen, ChevronRight, Lock } from 'lucide-react'
import { useStore, useDerived, go, isNormalUser } from '../store.jsx'
import { Badge, Btn, PageHeader } from '../components/ui.jsx'
import { CouponThumb, RestaurantRowCard, couponRestaurant, useRestaurantRows } from '../components/Discover.jsx'
import { COUPONS } from '../data/mock.js'

export function Offers() {
  const { dispatch } = useStore()
  const { isStudent } = useDerived()
  const list = COUPONS.filter((c) => !c.studentOnly || isStudent)
  const copy = async (code) => {
    let ok = true
    try { await navigator.clipboard.writeText(code) } catch { ok = false }
    dispatch({ type: 'toast', toast: { text: ok ? `${code} copied` : `Your code is ${code}` } })
  }
  return (
    <div>
      <PageHeader title="Offers for you" subtitle="Your best coupon is applied automatically at checkout." />
      <div className="grid grid-cols-1 gap-5 @2xl:grid-cols-2 @5xl:grid-cols-3">
        {list.map((c) => {
          const r = couponRestaurant(c)
          return (
            <div key={c.code} className="flex flex-col overflow-hidden rounded-3xl bg-white ring-1 ring-gray-200">
              <CouponThumb c={c} className="h-36 w-full" />
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-start justify-between gap-2"><h2 className="text-lg font-extrabold leading-tight text-gray-900">{c.title}</h2>{c.studentOnly && <Badge tone="blue">Student</Badge>}</div>
                <p className="mt-1 text-sm text-gray-600">{c.note}</p>
                <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4">
                  <button onClick={() => copy(c.code)} aria-label={`Copy code ${c.code}`} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-dashed border-brand bg-brand-soft px-3 text-sm font-extrabold tracking-wide text-brand-ink">{c.code} <Copy size={14} /></button>
                  <Btn size="sm" variant="ghost" onClick={() => go(r ? 'restaurant/' + r.id : 'food')}>Order now</Btn>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function Favourites() {
  const { state } = useStore()
  const favs = state.favs || []
  const rows = useRestaurantRows().filter((x) => favs.includes(x.r.id))
  return (
    <div>
      <PageHeader title="Favourites" subtitle={rows.length ? `${rows.length} saved restaurant${rows.length > 1 ? 's' : ''}` : undefined} />
      {rows.length ? (
        <div className="grid grid-cols-1 gap-x-8 gap-y-9 @md:grid-cols-2 @3xl:grid-cols-3 @5xl:grid-cols-4">{rows.map((row) => <RestaurantRowCard key={row.r.id} row={row} />)}</div>
      ) : (
        <div className="rounded-3xl bg-gray-50 px-6 py-14 text-center">
          <Heart size={40} className="mx-auto text-brand" />
          <div className="mt-3 text-lg font-extrabold text-gray-900">No favourites yet</div>
          <p className="mt-1 text-sm text-gray-600">Tap the heart on any restaurant to save it here.</p>
          <Btn className="mt-4" onClick={() => go('food')}>Browse restaurants</Btn>
        </div>
      )}
    </div>
  )
}

const FEATURES = [
  { icon: Sparkles, title: 'AI Picks', text: 'Type “₹150 lunch, high protein” in English or Hinglish and get meals with the best coupon already applied.', to: 'ai', student: true },
  { icon: ShieldCheck, title: 'Dietary Safe Mode', text: 'Hides dishes that clash with your diet, allergies or fasting day, and explains why.', to: 'profile', student: true },
  { icon: Users, title: 'Order Together', text: 'Students within 500 m share one delivery. Everyone pays separately and the fee is split.', to: 'together', student: true },
  { icon: Recycle, title: 'Rescue deals', text: 'Cooked food from cancelled orders at 40–50% off, so it gets eaten instead of wasted.', to: 'home', student: true },
  { icon: CalendarDays, title: 'Campus Mess', text: 'Meal plans with a rotating menu, skip days and fair calendar billing.', to: 'mess', student: true },
  { icon: HeartPulse, title: 'Nutrition score', text: 'A weekly score with simple nudges, worked out from what you ordered.', to: 'nutrition', student: true },
  { icon: Gift, title: 'Rewards', text: 'Earn points on every order and redeem them once you are a regular.', to: 'rewards', student: true },
  { icon: BookOpen, title: 'Exam-Week Mode', text: 'Puts quick, light and late-night food first when you are studying.', to: 'home', student: true },
  { icon: Lock, title: 'Period Pantry', text: 'Opt-in care bundles with discreet packaging and receipts.', to: 'comfort', student: true },
  { icon: MapPin, title: 'Live order tracking', text: 'Follow each stage of the order, then rate it or order it again.', to: 'orders' },
  { icon: Headphones, title: 'Help & support', text: 'Guided help for late, missing or wrong items, with simulated refunds.', to: 'help' },
]

export function About() {
  const { state } = useStore()
  const list = FEATURES.filter((f) => !f.student || !isNormalUser(state.profile))
  return (
    <div className="space-y-10">
      <div className="rounded-3xl bg-gradient-to-br from-brand to-[#ff7a33] px-6 py-10 text-white md:px-12 md:py-14">
        <h1 className="max-w-2xl text-3xl font-black leading-tight md:text-5xl">What if food delivery understood student life?</h1>
        <p className="mt-4 max-w-2xl text-base md:text-lg">Campus is a working concept for a student layer on a food-delivery app. Ordering feels familiar, with tools for tight budgets, strict diets, hostels and exam weeks.</p>
      </div>
      <section>
        <h2 className="text-2xl font-extrabold text-gray-900">What you can try</h2>
        <div className="mt-4 grid grid-cols-1 gap-4 @2xl:grid-cols-2 @5xl:grid-cols-3">
          {list.map(({ icon: Icon, title, text, to }) => (
            <button key={title} onClick={() => go(to)} className="group flex gap-4 rounded-3xl bg-white p-5 text-left ring-1 ring-gray-200 transition hover:shadow-lg">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand-soft text-brand"><Icon size={22} /></span>
              <span><span className="flex items-center gap-1 font-extrabold text-gray-900">{title}<ChevronRight size={16} className="text-gray-400 transition group-hover:translate-x-1" /></span><span className="mt-1 block text-sm leading-relaxed text-gray-600">{text}</span></span>
            </button>
          ))}
        </div>
      </section>
      <section className="rounded-3xl bg-gray-50 p-6 md:p-8">
        <h2 className="text-xl font-extrabold text-gray-900">How it's built</h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-gray-700">The website uses React, Tailwind CSS and Vite, with its own recommendation, pricing, nutrition and safety logic. The project also includes a FastAPI and PostgreSQL backend, which this demo isn't connected to. Everything you do here stays in your browser.</p>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-gray-700">This is a student concept and isn't affiliated with Swiggy. Restaurants, prices and ratings are sample data, and payments are simulated. Photo credits are under Account.</p>
      </section>
    </div>
  )
}
