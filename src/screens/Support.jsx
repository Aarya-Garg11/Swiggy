// Customer support: help with a specific order, or general topics. Prototype only:
// replies come from a scripted assistant, refunds and calls are simulated.
import React, { useEffect, useRef, useState } from 'react'
import { Headphones, MessageCircle, Phone, ChevronRight, ChevronDown, Send, PackageX, Clock, AlertTriangle, CreditCard, XCircle, Bike, HelpCircle, Check } from 'lucide-react'
import { useStore, useNow, go } from '../store.jsx'
import { Card, Btn, Modal, PageHeader, SampleTag, RestaurantThumb, cx } from '../components/ui.jsx'
import { sourceById, itemById } from '../data/mock.js'
import { fmt } from '../lib/pricing.js'
import { trackOrder, fmtTime } from '../lib/tracking.js'
import { sampleHistory } from '../lib/history.js'

const ISSUES = [
  { id: 'where', icon: Clock, label: 'Where is my order?', live: true },
  { id: 'cancel', icon: XCircle, label: 'Cancel my order', live: true },
  { id: 'missing', icon: PackageX, label: 'Item missing or wrong', done: true },
  { id: 'quality', icon: AlertTriangle, label: 'Food spilled or quality issue', done: true },
  { id: 'payment', icon: CreditCard, label: 'Payment or refund issue' },
  { id: 'rider', icon: Bike, label: 'Problem with the delivery partner' },
  { id: 'other', icon: HelpCircle, label: 'Something else' },
]
const FAQ = [
  ['How long do refunds take?', 'UPI refunds usually reach your account in 3–5 working days. Cash-on-delivery refunds go to your Campus wallet instantly. (Prototype: refunds are simulated.)'],
  ['Can I change my address after ordering?', 'Not once the restaurant starts preparing. Cancel before pickup and place a new order, or chat with us.'],
  ['Why was a coupon not applied?', "Each coupon has a minimum order value and some are restaurant- or student-only. Checkout picks the best one you're eligible for."],
  ['How do I report a food safety or allergy problem?', 'Choose the order, then "Food spilled or quality issue" and describe it. If anyone feels unwell, please contact a doctor first.'],
  ['Is my phone number shared with the rider?', 'No. Calls go through a masked number, so neither of you sees the other\'s real number.'],
]

const needs = (issue, t) => (issue.live ? !t.delivered : issue.done ? t.delivered && !t.cancelled : true)

function Chat({ order, issue, onClose }) {
  const { state, dispatch } = useStore()
  const now = useNow(1000)
  const t = order ? trackOrder(order, now) : null
  const r = order && sourceById(order.restaurantId)
  const items = order ? order.items.map((l) => ({ ...l, item: itemById(l.id) })).filter((l) => l.item) : []
  const [msgs, setMsgs] = useState([])
  const [picked, setPicked] = useState([])
  const [stage, setStage] = useState('start')
  const [text, setText] = useState('')
  const end = useRef(null)
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }) }, [msgs.length, stage])
  const bot = (m) => setMsgs((x) => [...x, { from: 'bot', text: m }])
  const me = (m) => setMsgs((x) => [...x, { from: 'me', text: m }])
  const log = (resolution, refund = 0) => order && dispatch({ type: 'order/support', id: order.id, entry: { issue: issue.id, resolution, refund } })

  useEffect(() => {
    const first = {
      where: () => t && (t.delivered ? `This order was ${t.cancelled ? 'cancelled' : 'delivered'}.` : `Your order is "${t.stageLabel}". It should arrive in about ${t.minsLeft} min (by ${fmtTime(t.arrivesAt)}). You can follow the rider live on the order page.`),
      cancel: () => t && (t.stage >= 2 ? 'Sorry, the rider has already picked up this order, so it can\'t be cancelled now. If something is wrong when it arrives, we\'ll help you here.' : `You can still cancel. You'll get a full refund of ${fmt(order.total)}${order.paidVia === 'cod' ? ' (nothing to pay)' : ' to your original payment method'}. Cancel this order?`),
      missing: () => 'Sorry about that! Which items were missing or wrong?',
      quality: () => 'Sorry about that! Which items had a problem?',
      payment: () => order ? `This order was ${order.paidVia === 'cod' ? 'pay on delivery' : `paid by UPI${order.payRef ? ` (ref ${order.payRef})` : ''}`}. If money was deducted twice or the order failed, it's refunded automatically within 3–5 working days. Want an agent to check it?` : 'If money was deducted but no order was placed, it\'s refunded automatically within 3–5 working days. Want an agent to check?',
      rider: () => "We're sorry. Tell us what happened and we'll look into it. Your feedback is shared with the delivery team, not with the rider directly.",
      other: () => 'Tell us what you need help with and an agent will reply here.',
    }[issue.id]
    bot(`Hi${state.profile.name ? ' ' + state.profile.name.split(' ')[0] : ''}! I'm the Campus support assistant.${order ? ` About your ${order.discreet ? 'discreet order' : `order from ${r.name}`}:` : ''}`)
    setTimeout(() => bot(first()), 350)
    setStage(issue.id === 'cancel' && t && t.stage < 2 && !t.delivered ? 'confirmCancel' : issue.id === 'missing' || issue.id === 'quality' ? 'pick' : issue.id === 'payment' ? 'agent' : issue.id === 'where' ? 'done' : 'free')
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const refundFor = (ids, share) => items.filter((l) => ids.includes(l.id)).reduce((s, l) => s + Math.round((order.itemTotal / Math.max(1, order.items.reduce((a, x) => a + x.qty * (itemById(x.id)?.price || 0), 0))) * l.item.price * l.qty * share), 0)
  const submitItems = () => {
    if (!picked.length) return
    me(items.filter((l) => picked.includes(l.id)).map((l) => l.item.name).join(', '))
    const share = issue.id === 'missing' ? 1 : 0.5
    const amt = Math.min(order.total - (order.refunded || 0), refundFor(picked, share))
    log(issue.id === 'missing' ? 'Refunded missing/wrong items' : 'Partial refund for quality issue', amt)
    setTimeout(() => bot(amt > 0
      ? `Done. ${fmt(amt)} ${issue.id === 'quality' ? '(50% of those items) ' : ''}is being refunded to your ${order.paidVia === 'cod' ? 'Campus wallet' : 'original payment method'}. We've also told the restaurant. (Simulated refund)`
      : 'This order has already been fully refunded.'), 300)
    setStage('done')
  }
  const cancel = () => {
    me('Yes, cancel it')
    dispatch({ type: 'order/cancel', id: order.id, reason: 'Customer cancelled via support' })
    dispatch({ type: 'order/support', id: order.id, entry: { issue: 'cancel', resolution: 'Order cancelled, full refund' } })
    setTimeout(() => bot(`Your order is cancelled and ${fmt(order.total)} will be refunded${order.paidVia === 'cod' ? '' : ' in 3–5 working days'}. (Simulated)`), 300)
    setStage('done')
  }
  const sendText = (e) => {
    e.preventDefault()
    const m = text.trim().slice(0, 300)
    if (!m) return
    me(m); setText('')
    log('Message sent to support')
    setTimeout(() => bot('Thanks, we\'ve got it. A support agent will reply here within a few minutes. (Demo: no real agent is connected.)'), 400)
    setStage('done')
  }

  return (
    <Modal title={`Support · ${issue.label}`} onClose={onClose} wide>
      <div className="max-h-[55vh] space-y-2 overflow-y-auto rounded-2xl bg-gray-50 p-3" aria-live="polite">
        {msgs.map((m, i) => (
          <div key={i} className={cx('flex', m.from === 'me' && 'justify-end')}>
            <div className={cx('max-w-[85%] rounded-2xl px-3 py-2 text-sm', m.from === 'me' ? 'bg-brand text-white' : 'bg-white text-gray-900 ring-1 ring-black/5')}>{m.from === 'bot' && <Headphones size={13} className="mb-0.5 mr-1 inline text-brand" />}{m.text}</div>
          </div>
        ))}
        {stage === 'pick' && msgs.length > 1 && (
          <div className="rounded-2xl bg-white p-3 ring-1 ring-black/5">
            {items.map((l) => (
              <label key={l.id} className="flex min-h-10 items-center gap-2 text-sm">
                <input type="checkbox" className="h-4 w-4 accent-[#FC8019]" checked={picked.includes(l.id)} onChange={() => setPicked((x) => (x.includes(l.id) ? x.filter((y) => y !== l.id) : [...x, l.id]))} />
                {l.qty} × {l.item.name}
              </label>
            ))}
            <Btn size="sm" className="mt-2" disabled={!picked.length} onClick={submitItems}>Submit</Btn>
          </div>
        )}
        {stage === 'confirmCancel' && msgs.length > 1 && (
          <div className="flex flex-wrap gap-2"><Btn size="sm" variant="dark" onClick={cancel}>Yes, cancel order</Btn><Btn size="sm" variant="soft" onClick={() => { me('No, keep it'); bot('Okay, your order continues. Anything else?'); setStage('free') }}>No, keep it</Btn></div>
        )}
        {stage === 'agent' && msgs.length > 1 && (
          <div className="flex flex-wrap gap-2"><Btn size="sm" onClick={() => { me('Yes, please check'); log('Payment check requested'); bot('An agent will check your payment and reply here within 24 hours. (Demo)'); setStage('done') }}>Yes, check my payment</Btn><Btn size="sm" variant="soft" onClick={() => { me('No, thanks'); bot('Okay! Anything else?'); setStage('free') }}>No, thanks</Btn></div>
        )}
        <div ref={end} />
      </div>
      <form onSubmit={sendText} className="mt-3 flex gap-2">
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={300} placeholder="Type a message…" aria-label="Message to support" className="h-11 min-w-0 flex-1 rounded-xl border border-gray-300 px-3 text-sm outline-none focus:border-brand" />
        <Btn type="submit" aria-label="Send"><Send size={16} /></Btn>
      </form>
      <p className="mt-2 text-xs text-gray-500">Prototype: replies are automated and refunds are simulated. No real agent or money is involved.</p>
    </Modal>
  )
}

function OrderPick({ o, now, onPick }) {
  const t = trackOrder(o, now)
  const r = sourceById(o.restaurantId)
  return (
    <button onClick={onPick} className="flex w-full items-center gap-3 p-3 text-left hover:bg-gray-50">
      <RestaurantThumb r={r} className="h-11 w-11 text-xl" />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-bold text-gray-900">{o.gift ? `🎁 Gift for ${o.gift.name}` : o.discreet ? 'Discreet order' : r.name}</span>
        <span className="block truncate text-xs text-gray-600">{new Date(o.placedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} · {fmt(o.total)} · <span className={t.cancelled ? 'text-red-700' : t.delivered ? 'text-green-700' : 'font-semibold text-brand-ink'}>{t.stageLabel}</span></span>
      </span>
      <ChevronRight size={18} className="shrink-0 text-gray-400" />
    </button>
  )
}

export default function Support({ orderId }) {
  const { state, dispatch } = useStore()
  const now = useNow(5000)
  const [orderSel, setOrderSel] = useState(orderId || null)
  const [chat, setChat] = useState(null)
  const [faq, setFaq] = useState(null)
  const [calling, setCalling] = useState(false)
  // Sample history orders aren't stored, so look them up too (support still works for them).
  const order = state.orders.find((o) => o.id === orderSel) || (orderSel ? sampleHistory(state.profile).find((o) => o.id === orderSel) : null)
  const recent = [...state.orders].sort((a, b) => !trackOrder(a, now).delivered - !trackOrder(b, now).delivered || b.placedAt - a.placedAt).slice(0, 6)
  const t = order && trackOrder(order, now)

  return (
    <div>
      <PageHeader title="Help & support" subtitle="We're here 24×7. Pick an order or a topic." right={<SampleTag />} />

      {order ? (
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between gap-2 border-b border-gray-100 p-4">
            <div className="min-w-0"><div className="text-xs font-semibold uppercase text-gray-500">Help with this order</div><div className="truncate font-extrabold text-gray-900">{order.discreet ? 'Discreet order' : sourceById(order.restaurantId).name} · {fmt(order.total)}</div><div className="text-xs text-gray-600">{t.stageLabel}{order.refunded ? ` · ${fmt(order.refunded)} refunded` : ''}</div></div>
            {!orderId && <button onClick={() => setOrderSel(null)} className="shrink-0 text-sm font-semibold text-brand-ink underline">Change</button>}
          </div>
          <div className="divide-y divide-gray-100">
            {ISSUES.filter((i) => needs(i, t)).map((i) => (
              <button key={i.id} onClick={() => setChat({ issue: i, order })} className="flex min-h-13 w-full items-center gap-3 px-4 py-3 text-left hover:bg-gray-50">
                <i.icon size={19} className="shrink-0 text-brand" /><span className="flex-1 font-semibold text-gray-900">{i.label}</span><ChevronRight size={18} className="text-gray-400" />
              </button>
            ))}
          </div>
          {order.support?.length > 0 && (
            <div className="border-t border-gray-100 bg-gray-50 p-4 text-sm">
              <div className="font-semibold text-gray-900">Your requests</div>
              <ul className="mt-1 space-y-1">{order.support.map((s, i) => <li key={i} className="flex items-start gap-2 text-gray-700"><Check size={14} className="mt-0.5 shrink-0 text-green-700" />{s.resolution}{s.refund ? ` · ${fmt(s.refund)}` : ''} <span className="text-xs text-gray-500">· {fmtTime(s.at)}</span></li>)}</ul>
            </div>
          )}
        </Card>
      ) : (
        <>
          <h2 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-gray-500">Help with an order</h2>
          {recent.length ? (
            <Card className="divide-y divide-gray-100 overflow-hidden">{recent.map((o) => <OrderPick key={o.id} o={o} now={now} onPick={() => setOrderSel(o.id)} />)}</Card>
          ) : <Card className="p-4 text-sm text-gray-600">No orders yet.</Card>}
          <button onClick={() => go('orders')} className="mt-2 text-sm font-semibold text-brand-ink underline">See all orders</button>

          <h2 className="mb-2 mt-6 text-xs font-extrabold uppercase tracking-wider text-gray-500">Other help</h2>
          <Card className="divide-y divide-gray-100 overflow-hidden">
            {[['payment', 'Payments & refunds'], ['other', 'Account, login & address'], ['other', 'Coupons & offers'], ['other', 'Report a safety concern']].map(([id, label]) => (
              <button key={label} onClick={() => setChat({ issue: { ...ISSUES.find((i) => i.id === id), label }, order: null })} className="flex min-h-13 w-full items-center gap-3 px-4 py-3 text-left hover:bg-gray-50">
                <HelpCircle size={19} className="shrink-0 text-brand" /><span className="flex-1 font-semibold text-gray-900">{label}</span><ChevronRight size={18} className="text-gray-400" />
              </button>
            ))}
          </Card>
        </>
      )}

      <h2 className="mb-2 mt-6 text-xs font-extrabold uppercase tracking-wider text-gray-500">FAQs</h2>
      <Card className="divide-y divide-gray-100 overflow-hidden">
        {FAQ.map(([q, a], i) => (
          <div key={q}>
            <button onClick={() => setFaq(faq === i ? null : i)} aria-expanded={faq === i} className="flex min-h-12 w-full items-center gap-3 px-4 py-3 text-left hover:bg-gray-50">
              <span className="flex-1 text-sm font-semibold text-gray-900">{q}</span><ChevronDown size={18} className={cx('shrink-0 text-gray-400 transition', faq === i && 'rotate-180')} />
            </button>
            {faq === i && <p className="px-4 pb-3 text-sm text-gray-700">{a}</p>}
          </div>
        ))}
      </Card>

      <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <button onClick={() => setChat({ issue: ISSUES.find((i) => i.id === 'other'), order: order || null })} className="flex items-center gap-3 rounded-2xl bg-white p-4 text-left ring-1 ring-black/5 hover:ring-brand">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-soft text-brand"><MessageCircle size={20} /></span>
          <span><span className="block font-bold text-gray-900">Chat with us</span><span className="block text-xs text-gray-600">Usually replies in 2 min</span></span>
        </button>
        <button onClick={() => setCalling(true)} className="flex items-center gap-3 rounded-2xl bg-white p-4 text-left ring-1 ring-black/5 hover:ring-brand">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-green-50 text-green-700"><Phone size={20} /></span>
          <span><span className="block font-bold text-gray-900">Call support</span><span className="block text-xs text-gray-600">24×7 helpline</span></span>
        </button>
      </div>

      {chat && <Chat key={chat.issue.label + (chat.order?.id || '')} order={chat.order} issue={chat.issue} onClose={() => setChat(null)} />}
      {calling && (
        <Modal title="Call support" onClose={() => setCalling(false)}>
          <div className="flex flex-col items-center gap-2 py-4 text-center">
            <span className="grid h-16 w-16 animate-pulse place-items-center rounded-full bg-green-100 text-green-700"><Phone size={28} /></span>
            <div className="font-bold text-gray-900">Connecting you to Campus support…</div>
            <p className="text-sm text-gray-600">Prototype: no real call is made. In the real app this would call the 24×7 helpline.</p>
          </div>
          <Btn variant="dark" className="w-full" onClick={() => { setCalling(false); dispatch({ type: 'toast', toast: { text: 'Call ended (demo)' } }) }}>End call</Btn>
        </Modal>
      )}
    </div>
  )
}
