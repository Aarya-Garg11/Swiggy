import React, { useState } from 'react'
import { ShoppingBag, Lock, Users, PartyPopper, Bell, Receipt, Package } from 'lucide-react'
import { AddressButton } from '../components/AddressPicker.jsx'
import PaymentSheet from '../components/Payment.jsx'
import { TrackingCard } from '../components/Tracking.jsx'
import { GiftForm, giftReady } from './Comfort.jsx'
import { isNormalUser, useStore, useDerived, go, useNow } from '../store.jsx'
import { Card, Btn, Badge, PageHeader, Progress, Toggle, ToggleRow, Stepper, VegDot, Countdown, cx, Disclaimer, SectionTitle, RestaurantThumb } from '../components/ui.jsx'
import { COUPONS, itemById, sourceById } from '../data/mock.js'
import { computeBill, evaluateCoupon, fmt, pointsToRupees, splitFee } from '../lib/pricing.js'
import { checkItem } from '../lib/safety.js'

export function PointsUnlock({ compact }) {
  const d = useDerived()
  return (
    <div>
      <div className="flex items-center justify-between text-sm"><span className="font-semibold text-gray-900">{d.completed} of {d.unlockAt} orders to unlock</span>{!compact && <span className="text-gray-600">{Math.max(0, d.unlockAt - d.completed)} to go</span>}</div>
      <Progress className="mt-1.5" value={d.completed} max={d.unlockAt} />
    </div>
  )
}

export default function Cart() {
  const { state, dispatch } = useStore()
  const d = useDerived()
  const now = useNow(1000)
  const c = state.cart
  const cfg = state.rewardsConfig
  const normal = isNormalUser(state.profile)
  const [paying, setPaying] = useState(false)
  const [allCoupons, setAllCoupons] = useState(false)
  if (!c.lines.length) return (
    <div>
      <PageHeader title="Cart" />
      <div className="flex flex-col items-center px-4 py-10 text-center md:py-16">
        <div className="relative grid h-44 w-44 place-items-center rounded-full bg-brand-soft md:h-56 md:w-56">
          <ShoppingBag size={84} strokeWidth={1.4} className="text-brand" />
          <span className="absolute right-6 top-8 grid h-10 w-10 place-items-center rounded-full bg-white text-xl shadow-md" aria-hidden>🍛</span>
          <span className="absolute bottom-8 left-5 grid h-9 w-9 place-items-center rounded-full bg-white text-lg shadow-md" aria-hidden>🥟</span>
        </div>
        <p className="mt-6 text-xl font-extrabold text-gray-800">Your cart is empty</p>
        <p className="mt-1 max-w-sm text-sm text-gray-600">{normal ? 'You can go to the home page to view more restaurants.' : 'Browse restaurants near you, or tell AI Picks your budget and it will build a meal with the best coupon applied.'}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Btn size="lg" className="rounded-lg uppercase tracking-wide" onClick={() => go('food')}>See restaurants near you</Btn>
          {!normal && <Btn size="lg" variant="outline" className="rounded-lg uppercase tracking-wide" onClick={() => go('ai')}>Open AI Picks</Btn>}
        </div>
      </div>
    </div>
  )

  const r = sourceById(c.restaurantId)
  const isCare = c.restaurantId === 'care'
  const gift = isCare ? c.gift : null
  const giftBlocked = !!gift && !giftReady(gift)
  const joinTarget = c.joinGroupId && state.nearby.find((g) => g.id === c.joinGroupId)
  const group = joinTarget && joinTarget.expiresAt > now ? joinTarget : null
  const ways = group ? group.participants.length + 1 : 1
  const bill = computeBill({ lines: c.lines, restaurantId: c.restaurantId, isStudent: d.isStudent, couponCode: c.couponCode, splitWays: ways, usePoints: c.usePoints, pointsBalance: state.points.balance, pointsUnlocked: d.unlocked, config: cfg })
  const ctx = { itemTotal: bill.itemTotal, restaurantId: c.restaurantId, isStudent: d.isStudent, deliveryFee: bill.deliveryFee }
  const overBudget = bill.total > d.left
  const unsafe = c.lines.map((l) => itemById(l.id)).filter((it) => !checkItem(it, state.profile, d.isFasting).safe)

  const place = (pay = {}) => {
    const id = 'o' + Math.random().toString(36).slice(2, 8)
    dispatch({ type: 'order/place', bill, id, paidVia: pay.method || (bill.total === 0 ? 'points' : 'upi'), payRef: pay.ref || null })
    go('order/' + id)
  }
  const checkout = () => (bill.total === 0 ? place() : setPaying(true))
  // Usable coupons first, so the short list is the useful one.
  const coupons = COUPONS.map((cp) => ({ cp, ev: evaluateCoupon(cp, ctx) })).sort((a, b) => (b.cp.code === bill.coupon?.code) - (a.cp.code === bill.coupon?.code) || b.ev.eligible - a.ev.eligible)

  return (
    <div>
      <PageHeader title="Checkout" subtitle={isCare ? (gift ? `🎁 Gift${gift.name ? ` for ${gift.name}` : ''} · ${r.name}` : `${r.name} · partner store`) : `${r.name} · ${r.eta} min to ${state.profile.block}`} />
      <div className="grid grid-cols-1 gap-4 @3xl:grid-cols-[1fr_22rem]">
        <div className="space-y-4">
          {joinTarget && !group && (
            <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">The shared order from {joinTarget.hostLabel} has closed, so this will be a normal order with the full delivery fee.</p>
          )}
          {group && (
            <Card className="bg-sky-50 p-4 ring-sky-200">
              <div className="flex items-center gap-2 font-bold text-sky-900"><Users size={18} /> Shared delivery with {group.hostLabel}</div>
              <p className="mt-1 text-sm text-sky-900">You pay only for your items. Delivery fee {fmt(group.baseFee)} is split {ways} ways: <b>{fmt(splitFee(group.baseFee, ways))} each</b>. <Countdown until={group.expiresAt} /> left to join.</p>
            </Card>
          )}
          {!gift && (
            <Card className="p-4">
              <div className="mb-2 flex items-baseline justify-between gap-2"><h2 className="font-bold text-gray-900">Delivery address</h2><span className="text-sm font-semibold text-gray-600">{r.eta}-{r.eta + 5} mins</span></div>
              <AddressButton />
            </Card>
          )}
          <Card className="divide-y divide-gray-100">
            <div className="flex items-center gap-3 p-4">
              <RestaurantThumb r={r} className="h-13 w-13 text-2xl" />
              <div className="min-w-0 flex-1"><div className="truncate font-extrabold text-gray-900">{r.name}</div><div className="truncate text-sm text-gray-600">{r.tagline}</div></div>
              {!isCare && <button onClick={() => go('restaurant/' + r.id)} className="shrink-0 text-sm font-bold text-brand-ink hover:underline">+ Add items</button>}
            </div>
            {bill.rows.map(({ item, qty, unit }) => (
              <div key={item.id} className="flex items-center gap-3 p-3">
                {item.diet && <VegDot diet={item.diet} />}
                <div className="min-w-0 flex-1"><div className="font-semibold text-gray-900">{item.name}</div><div className="text-sm text-gray-600">{fmt(unit)}{unit !== item.price && <span className="ml-1 text-gray-400 line-through">{fmt(item.price)}</span>}</div></div>
                <Stepper qty={qty} onDec={() => dispatch({ type: 'cart/qty', id: item.id, delta: -1 })} onInc={() => dispatch({ type: 'cart/qty', id: item.id, delta: 1 })} />
              </div>
            ))}
            {!isCare && (
              <div className="p-4">
                <input value={c.note || ''} maxLength={120} onChange={(e) => dispatch({ type: 'cart/patch', patch: { note: e.target.value } })} placeholder="Add a note for the restaurant" aria-label="Note for the restaurant" className="h-11 w-full rounded-xl bg-gray-100 px-4 text-sm outline-none focus:ring-2 focus:ring-brand" />
              </div>
            )}
          </Card>
          {unsafe.length > 0 && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-800 ring-1 ring-red-200">⚠ {unsafe.map((x) => x.name).join(', ')} {unsafe.length > 1 ? "don't" : "doesn't"} match your Safe Mode ({checkItem(unsafe[0], state.profile, d.isFasting).reasons.join(', ')}).</p>}

          <Card className="p-4">
            <h2 className="font-bold text-gray-900">Coupons</h2>
            <p className="text-sm text-gray-600">Best one is picked automatically. Tap to change.</p>
            <div className="mt-3 grid grid-cols-1 gap-2 @xl:grid-cols-2">
              {(allCoupons ? coupons : coupons.slice(0, 2)).map(({ cp, ev }) => {
                const selected = bill.coupon?.code === cp.code
                return (
                  <button key={cp.code} disabled={!ev.eligible} onClick={() => dispatch({ type: 'cart/patch', patch: { couponCode: selected ? null : cp.code } })}
                    className={cx('rounded-xl border p-3 text-left', selected ? 'border-green-600 bg-green-50' : ev.eligible ? 'border-gray-200 hover:border-gray-300' : 'border-gray-100 bg-gray-50')}>
                    <div className="flex items-center justify-between gap-2"><span className={cx('font-mono text-sm font-bold', ev.eligible ? 'text-gray-900' : 'text-gray-500')}>{cp.code}</span>{selected ? <Badge tone="green">Applied</Badge> : cp.studentOnly && <Badge tone="blue">Student</Badge>}</div>
                    <div className={cx('text-sm', ev.eligible ? 'text-gray-800' : 'text-gray-500')}>{cp.title}</div>
                    <div className="text-xs text-gray-600">{ev.eligible ? (ev.discount ? `Saves ${fmt(ev.discount)}` : `Saves ${fmt(ev.deliveryWaived)} delivery`) : ev.reason}</div>
                  </button>
                )
              })}
            </div>
            {coupons.length > 2 && <button className="mt-1 min-h-11 w-full text-sm font-semibold text-brand-ink hover:underline" aria-expanded={allCoupons} onClick={() => setAllCoupons(!allCoupons)}>{allCoupons ? 'Show fewer coupons' : `See all ${coupons.length} coupons`}</button>}
            {c.couponCode !== 'auto' && <button className="mt-2 text-sm font-semibold text-brand-ink hover:underline" onClick={() => dispatch({ type: 'cart/patch', patch: { couponCode: 'auto' } })}>Use best coupon automatically</button>}
          </Card>

          {!normal && (
          <Card className="p-4">
            <h2 className="font-bold text-gray-900">Campus points</h2>
            <p className="text-sm text-gray-600">Balance {state.points.balance} pts = {fmt(pointsToRupees(state.points.balance, cfg))}</p>
            {d.unlocked ? (
              <ToggleRow title="Use points on this order" desc={c.usePoints ? `Using ${bill.pointsUsed} points = ${fmt(bill.pointsDiscount)} off` : 'Points are used in blocks of 10 (= ₹1).'} checked={c.usePoints} onChange={(v) => dispatch({ type: 'cart/patch', patch: { usePoints: v } })} />
            ) : (
              <div className="mt-2 space-y-3">
                <div className="flex items-center justify-between gap-3 opacity-60">
                  <div className="flex items-center gap-2 font-semibold text-gray-900"><Lock size={16} /> Use points on this order</div>
                  <Toggle checked={false} onChange={() => {}} disabled label="Use points on this order (locked)" />
                </div>
                <p className="text-sm text-gray-700">Points unlock after {d.unlockAt} completed orders, to keep rewards fair for regular students.</p>
                <PointsUnlock />
              </div>
            )}
          </Card>
          )}

          {isCare && (
            <Card className="p-4">
              <ToggleRow title="🎁 Send as a gift" desc={gift ? (giftReady(gift) ? `To ${gift.name} · ${gift.address.hostel}, ${gift.address.college}` : 'Add her name and hostel below') : 'Deliver to someone else, like your girlfriend or a friend'} checked={!!gift} onChange={(v) => dispatch({ type: 'cart/patch', patch: { gift: v ? (c.gift || {}) : null } })} />
              {gift && <div className="mt-2"><GiftForm /></div>}
            </Card>
          )}
          {isCare && (
            <Card className="p-4">
              <ToggleRow title="Discreet delivery" desc="Plain packaging. No product names on notifications or the receipt." checked={c.discreet} onChange={(v) => dispatch({ type: 'cart/patch', patch: { discreet: v } })} />
            </Card>
          )}
        </div>

        <div className="space-y-3 @3xl:sticky @3xl:top-36 @3xl:self-start">
          <Card className="p-4">
            <h2 className="font-bold text-gray-900">Bill details</h2>
            <dl className="mt-2 space-y-1.5 text-sm">
              <div className="flex justify-between"><dt className="text-gray-600">Item total (menu)</dt><dd>{fmt(bill.originalTotal)}</dd></div>
              {bill.studentSavings > 0 && <div className="flex justify-between text-sky-800"><dt>🎓 Student price</dt><dd>−{fmt(bill.studentSavings)}</dd></div>}
              {bill.coupon && bill.couponDiscount > 0 && <div className="flex justify-between text-green-800"><dt>Coupon {bill.coupon.code}</dt><dd>−{fmt(bill.couponDiscount)}</dd></div>}
              <div className="flex justify-between"><dt className="text-gray-600">Delivery fee{ways > 1 && ` (÷${ways})`}</dt><dd>{bill.deliveryWaived ? <><span className="text-gray-400 line-through">{fmt(bill.deliveryFee)}</span> <span className="text-green-800">FREE</span></> : ways > 1 ? <><span className="text-gray-400 line-through">{fmt(bill.deliveryFee)}</span> {fmt(bill.deliveryPaid)}</> : fmt(bill.deliveryPaid)}</dd></div>
              {bill.pointsDiscount > 0 && <div className="flex justify-between text-violet-800"><dt>Points ({bill.pointsUsed})</dt><dd>−{fmt(bill.pointsDiscount)}</dd></div>}
              <div className="flex justify-between border-t border-gray-100 pt-2 text-base font-extrabold text-gray-900"><dt>To pay</dt><dd>{fmt(bill.total)}</dd></div>
            </dl>
            <div className="mt-2 rounded-lg bg-green-50 px-3 py-2 text-sm font-semibold text-green-800">You save {fmt(bill.totalSavings)} on this order</div>
            {!normal && <div className="mt-2 text-sm text-gray-700">You'll earn <b>{bill.pointsEarned} points</b> ({fmt(bill.total)} ÷ 10, rounded down)</div>}
            {normal ? null : overBudget ? (
              <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">This is {fmt(bill.total - d.left)} over what's left of your weekly budget ({fmt(d.left)}).</p>
            ) : (
              <p className="mt-2 text-sm text-gray-600">Leaves {fmt(d.left - bill.total)} of your weekly budget.</p>
            )}
            {giftBlocked && <p className="mt-2 rounded-lg bg-pink-50 px-3 py-2 text-sm text-rose-900">Add her name and hostel to send this gift.</p>}
            <Btn size="lg" className="mt-3 w-full max-md:hidden" disabled={giftBlocked} onClick={checkout}>{bill.total === 0 ? 'Place order (paid with points)' : `Pay ${fmt(bill.total)}`}</Btn>
            {paying && <PaymentSheet amount={bill.total} payee={isCare && c.discreet ? 'Campus' : r.name} onClose={() => setPaying(false)} onPaid={(pay) => { setPaying(false); place(pay) }} />}
            <p className="mt-2 text-center text-xs text-gray-500">Payment is simulated in this prototype.</p>
          </Card>
          {!isCare && <Disclaimer />}
        </div>
      </div>
      {/* Phones: total and Pay stay in reach without scrolling. */}
      <div className="fixed inset-x-0 bottom-(--tabs) z-20 flex items-center gap-4 border-t border-gray-200 bg-white px-4 py-3 md:hidden">
        <div className="shrink-0"><div className="text-xs text-gray-600">To pay</div><div className="text-xl font-extrabold leading-tight text-gray-900">{fmt(bill.total)}</div></div>
        <Btn size="lg" className="flex-1" disabled={giftBlocked} onClick={checkout}>{giftBlocked ? 'Add gift details' : bill.total === 0 ? 'Place order' : 'Pay now'}</Btn>
      </div>
    </div>
  )
}

export function OrderPlaced({ id }) {
  const { state, dispatch } = useStore()
  const d = useDerived()
  const now = useNow(1000)
  const o = state.orders.find((x) => x.id === id)
  if (!o) return <Card className="p-6">Order not found. <Btn variant="ghost" onClick={() => go('home')}>Go home</Btn></Card>
  const r = sourceById(o.restaurantId)
  const group = state.groups.find((g) => g.orderId === o.id)
  const open = group && !group.closed && group.expiresAt > now
  const normal = isNormalUser(state.profile)
  const canShare = !normal && !o.kindCare && !o.joinedGroupId && !o.rescue
  const discreet = o.discreet

  return (
    <div className="space-y-4">
      {now - o.placedAt < 120000 && (
        <div className="animate-fadeup flex items-center gap-3 rounded-2xl bg-green-700 p-4 text-white" role="status">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white text-xl text-green-700" aria-hidden>✓</span>
          <div><div className="text-lg font-extrabold">Order placed!</div><div className="text-sm text-green-50">{o.gift ? `🎁 On its way to ${o.gift.name} · ` : ''}{discreet ? 'Discreet packaging · ' : ''}{r.name && !discreet ? r.name + ' · ' : ''}track it live below</div></div>
        </div>
      )}
      <TrackingCard order={o} />
      <Card className="overflow-hidden">
        <div className="grid grid-cols-1 gap-4 p-5 @xl:grid-cols-3">
          <div><div className="text-xs text-gray-600">{o.paidVia === 'cod' ? 'To pay on delivery' : 'Paid'}</div><div className="text-xl font-extrabold text-gray-900">{fmt(o.total)}</div><div className="text-xs text-gray-600">{o.paidVia === 'cod' ? 'Cash or UPI to the rider' : o.paidVia === 'points' ? 'Paid with points' : o.payRef ? `UPI · Ref ${o.payRef}` : 'UPI'}</div>{o.couponCode && <div className="text-xs text-green-800">{o.couponCode} applied</div>}</div>
          {!normal && <><div><div className="text-xs text-gray-600">Points earned</div><div className="animate-pop text-xl font-extrabold text-violet-800">+{o.pointsEarned} pts</div><div className="text-xs text-gray-600">= {fmt(pointsToRupees(o.pointsEarned, state.rewardsConfig))} · balance {state.points.balance}</div></div>
          <div>{d.unlocked ? <><div className="text-xs text-gray-600">Redemption</div><div className="font-bold text-green-800">✓ Unlocked</div><div className="text-xs text-gray-600">Use points at checkout</div></> : <PointsUnlock />}</div></>}
        </div>
      </Card>

      {canShare && (
        <Card className="p-5">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2 font-bold text-gray-900"><Users size={18} className="text-sky-700" /> Open for nearby orders</div>
              <p className="mt-1 text-sm text-gray-700">For 10 minutes, students within 500 m can add their own items to this delivery. Everyone pays separately and the {fmt(r.deliveryFee)} delivery fee is split equally. You get <b>+{state.rewardsConfig.orderTogetherHostBonus} pts</b> per student who joins.</p>
              <p className="mt-1 text-xs text-gray-600">Others only see "A student from {state.profile.block}". Never your name, number or room.</p>
            </div>
            <Toggle checked={!!open} disabled={group && !open} onChange={(v) => v ? dispatch({ type: 'group/open', orderId: o.id }) : dispatch({ type: 'group/close', id: group.id })} label="Open for nearby orders" />
          </div>
          {open && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-sky-50 p-3">
              <div className="text-sm text-sky-900"><b>Open · <Countdown until={group.expiresAt} /></b> · {group.participants.length} student{group.participants.length > 1 ? 's' : ''} · fee {fmt(splitFee(group.baseFee, group.participants.length))} each</div>
              <Btn size="sm" onClick={() => go('together')}>Watch who joins →</Btn>
            </div>
          )}
          {group && !open && <p className="mt-3 text-sm text-gray-600">Sharing window closed with {group.participants.length} student{group.participants.length > 1 ? 's' : ''}.</p>}
        </Card>
      )}
      {o.rescue && <Card className="flex items-center gap-3 bg-green-50 p-4 text-sm text-green-900 ring-green-200"><span className="text-2xl">🌱</span><span>You rescued a meal that was already cooked and would have been thrown away, and saved <b>{fmt(o.originalTotal - o.itemTotal)}</b>. It's ready, so it should reach you quickly.</span></Card>}
      {o.kindCare && <p className="text-sm text-gray-600">Order Together isn't available for Period Pantry orders, to keep them private.</p>}

      {discreet && (
        <div className="grid grid-cols-1 gap-4 @2xl:grid-cols-2">
          <Card className="p-4">
            <div className="flex items-center gap-2 text-sm font-bold text-gray-900"><Bell size={16} /> Notification preview</div>
            <div className="mt-2 rounded-xl bg-gray-900 p-3 text-white"><div className="text-xs opacity-70">campus · now</div><div className="text-sm font-semibold">Your Campus order is on the way</div><div className="text-xs opacity-80">Arriving in ~{r.eta} min</div></div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center gap-2 text-sm font-bold text-gray-900"><Receipt size={16} /> Receipt preview</div>
            <div className="mt-2 rounded-xl border border-dashed border-gray-300 p-3 font-mono text-sm text-gray-800">
              <div>Campus order #{o.id.slice(1).toUpperCase()}</div>
              <div className="flex justify-between"><span>Items ({o.items.reduce((s, l) => s + l.qty, 0)})</span><span>{fmt(o.itemTotal - o.couponDiscount)}</span></div>
              <div className="flex justify-between"><span>Delivery</span><span>{fmt(o.deliveryPaid)}</span></div>
              <div className="flex justify-between font-bold"><span>Total</span><span>{fmt(o.total)}</span></div>
            </div>
            <p className="mt-2 flex items-center gap-1 text-xs text-gray-600"><Package size={12} /> Plain packaging · no product names</p>
          </Card>
        </div>
      )}

      {!discreet && (
        <Card className="p-4">
          <SectionTitle className="!mt-0">Items</SectionTitle>
          <ul className="space-y-1 text-sm">{o.items.map((l) => <li key={l.id}>{l.qty} × {itemById(l.id).name}</li>)}</ul>
          {o.note && <p className="mt-3 rounded-xl bg-gray-50 p-3 text-sm text-gray-700"><b>Your note:</b> {o.note}</p>}
        </Card>
      )}
      <div className="flex flex-wrap gap-2"><Btn variant="outline" onClick={() => go('home')}>Back to Home</Btn><Btn variant="soft" onClick={() => go('rewards')}>See my points</Btn><Btn variant="soft" onClick={() => go('nutrition')}>Nutrition score</Btn></div>
    </div>
  )
}
