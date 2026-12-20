import React from 'react'
import { useStore, useDerived, go } from '../store.jsx'
import { canOrderFrom } from '../lib/safety.js'
import { Card, Progress, Btn, Countdown, cx } from './ui.jsx'
import { computeBill, fmt, pointsToRupees, splitFee } from '../lib/pricing.js'
import { sourceById, itemById } from '../data/mock.js'
import { useNow } from '../store.jsx'

export function BudgetMini() {
  const d = useDerived()
  const pct = d.budget ? (d.spent / d.budget) * 100 : 0
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between gap-2"><div className="text-sm font-bold text-gray-900">Weekly budget</div><button onClick={() => go('profile')} className="text-xs font-semibold text-brand-ink hover:underline">Edit</button></div>
      <div className="mt-2 flex items-baseline justify-between gap-2">
        <span className="text-2xl font-extrabold text-gray-900">{fmt(d.left)}</span>
        <span className="text-xs text-gray-600">left of {fmt(d.budget)}</span>
      </div>
      <Progress className="mt-2" value={d.spent} max={d.budget} tone={pct > 90 ? 'red' : pct > 70 ? 'amber' : 'green'} />
      <div className="mt-2 flex justify-between text-xs text-gray-600"><span>Spent {fmt(d.spent)}</span><span>{d.daysLeft} day{d.daysLeft > 1 ? 's' : ''} left · ~{fmt(d.perDay)}/day</span></div>
    </Card>
  )
}

export function PointsMini() {
  const { state } = useStore()
  const d = useDerived()
  const bal = state.points.balance
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between"><div className="text-sm font-bold text-gray-900">Campus points</div><button onClick={() => go('rewards')} className="text-xs font-semibold text-brand-ink hover:underline">Details</button></div>
      <div className="mt-1 flex items-baseline gap-2"><span key={bal} className="animate-pop text-2xl font-extrabold text-gray-900">{bal}</span><span className="text-sm text-gray-600">pts = {fmt(pointsToRupees(bal, state.rewardsConfig))}</span></div>
      {d.unlocked ? (
        <div className="mt-2 rounded-lg bg-green-50 px-2 py-1.5 text-xs font-semibold text-green-800">✓ Redemption unlocked</div>
      ) : (
        <>
          <Progress className="mt-2" value={d.completed} max={d.unlockAt} />
          <div className="mt-1.5 text-xs text-gray-600">{d.completed} of {d.unlockAt} orders to unlock redemption</div>
        </>
      )}
    </Card>
  )
}

function CartMini() {
  const { state } = useStore()
  const { isStudent } = useDerived()
  const c = state.cart
  if (!c.lines.length) return (
    <Card className="p-4">
      <div className="text-sm font-bold text-gray-900">Your cart</div>
      {state.profile.accountType === 'normal'
        ? <p className="mt-1 text-sm text-gray-600">Empty. <button className="font-semibold text-brand-ink hover:underline" onClick={() => go('food')}>Browse restaurants</button> to add something.</p>
        : <p className="mt-1 text-sm text-gray-600">Empty. Ask <button className="font-semibold text-brand-ink hover:underline" onClick={() => go('ai')}>AI Picks</button> for a meal under your budget.</p>}
    </Card>
  )
  const r = sourceById(c.restaurantId)
  const group = c.joinGroupId && state.nearby.find((g) => g.id === c.joinGroupId && g.expiresAt > Date.now())
  const bill = computeBill({ lines: c.lines, restaurantId: c.restaurantId, isStudent, couponCode: c.couponCode, splitWays: group ? group.participants.length + 1 : 1 })
  const discreet = c.restaurantId === 'care' && c.discreet
  return (
    <Card className="p-4">
      <div className="text-sm font-bold text-gray-900">Your cart</div>
      <div className="text-xs text-gray-600">{discreet ? 'Discreet order' : r.name}{group ? ' · shared delivery' : ''}</div>
      <ul className="mt-2 space-y-1 text-sm">
        {c.lines.map((l) => { const it = itemById(l.id); return <li key={l.id} className="flex justify-between gap-2"><span className="truncate text-gray-800">{l.qty} × {it.name}</span></li> })}
      </ul>
      <div className="mt-2 flex items-center justify-between border-t border-gray-100 pt-2 text-sm">
        <span className="text-gray-600">{bill.coupon ? `${bill.coupon.code} applied` : 'Total'}</span>
        <span className="font-extrabold text-gray-900">{fmt(bill.total)}</span>
      </div>
      <Btn className="mt-3 w-full" onClick={() => go('cart')}>Checkout</Btn>
    </Card>
  )
}

export function TogetherAlerts({ limit = 2 }) {
  const { state } = useStore()
  const now = useNow(1000)
  const hosting = state.groups.filter((g) => !g.closed && g.expiresAt > now)
  const { isFasting } = useDerived()
  const nearby = state.nearby.filter((g) => g.distanceM <= 500 && g.expiresAt > now && !g.participants.some((p) => p.me) && canOrderFrom(g.restaurantId, state.profile, isFasting, state.profile.showAll)).sort((x, y) => x.distanceM - y.distanceM)
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between"><div className="text-sm font-bold text-gray-900">Order Together</div><button onClick={() => go('together')} className="text-xs font-semibold text-brand-ink hover:underline">Open</button></div>
      {hosting.map((g) => {
        const n = g.participants.length
        return (
          <button key={g.id} onClick={() => go('together')} className="mt-2 block w-full rounded-xl bg-brand-soft p-3 text-left">
            <div className="text-xs font-semibold text-brand-ink">You're hosting · <Countdown until={g.expiresAt} /></div>
            <div className="text-sm font-semibold text-gray-900">{sourceById(g.restaurantId).name}</div>
            <div className="text-xs text-gray-700">{n} student{n > 1 ? 's' : ''} · fee {fmt(splitFee(g.baseFee, n))} each</div>
          </button>
        )
      })}
      {nearby.slice(0, limit).map((g) => {
        const n = g.participants.length
        return (
          <button key={g.id} onClick={() => go('together')} className="mt-2 block w-full rounded-xl border border-gray-200 p-3 text-left hover:border-brand">
            <div className="flex items-center justify-between gap-2 text-xs text-gray-600"><span className="truncate">{g.hostLabel}</span><Countdown className="font-semibold text-brand-ink" until={g.expiresAt} /></div>
            <div className="text-sm font-semibold text-gray-900">Join {sourceById(g.restaurantId).name}</div>
            <div className="text-xs text-gray-700">{g.distanceM} m away · fee {fmt(splitFee(g.baseFee, n))} → {fmt(splitFee(g.baseFee, n + 1))}</div>
          </button>
        )
      })}
      {!hosting.length && !nearby.length && <p className="mt-1 text-sm text-gray-600">No open orders within 500 m right now.</p>}
    </Card>
  )
}

export default function RightPanel() {
  const { state } = useStore()
  if (state.profile.accountType === 'normal') return (
    <aside className="sticky top-0 hidden h-screen w-72 shrink-0 space-y-3 overflow-y-auto border-l border-gray-200 bg-gray-50 p-4 lg:block xl:w-80" aria-label="Summary">
      <CartMini />
    </aside>
  )
  return (
    <aside className="sticky top-0 hidden h-screen w-72 shrink-0 space-y-3 overflow-y-auto border-l border-gray-200 bg-gray-50 p-4 lg:block xl:w-80" aria-label="Summary">
      <CartMini />
      <BudgetMini />
      <PointsMini />
      <TogetherAlerts />
    </aside>
  )
}
