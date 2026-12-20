import React, { useState } from 'react'
import { Users, Clock, ShieldCheck, Eye, UserPlus, RefreshCw, MapPin, Search, X } from 'lucide-react'
import { useStore, useDerived, go, useNow } from '../store.jsx'
import { Card, Btn, Badge, Chip, PageHeader, Countdown, Modal, RestaurantThumb, cx, SampleTag, VegDot } from '../components/ui.jsx'
import { sourceById, DISHES, BLOCKS } from '../data/mock.js'
import { fmt, splitFee, unitPrice } from '../lib/pricing.js'
import { canOrderFrom } from '../lib/safety.js'

function FeeLadder({ baseFee, n }) {
  const steps = [1, 2, 3, 4]
  return (
    <div className="flex flex-wrap items-center gap-1.5" aria-label="Delivery fee per person">
      {steps.map((k, i) => (
        <React.Fragment key={k}>
          <span className={cx('rounded-lg px-2 py-1 text-sm font-bold tabular-nums transition-all', k === n ? 'animate-pop bg-green-600 text-white' : k < n ? 'bg-gray-100 text-gray-400 line-through' : 'bg-gray-50 text-gray-500')}>{fmt(splitFee(baseFee, k))}</span>
          {i < steps.length - 1 && <span className="text-gray-300">→</span>}
        </React.Fragment>
      ))}
    </div>
  )
}

/** Demo: act as a different student joining the order you host. */
function JoinAsOtherStudent({ group, onClose }) {
  const { state, dispatch } = useStore()
  const r = sourceById(group.restaurantId)
  const blocks = BLOCKS.filter((b) => b !== state.profile.block)
  const [block, setBlock] = useState(blocks[0])
  const [lines, setLines] = useState({})
  const dishes = DISHES.filter((x) => x.r === r.id)
  const n = group.participants.length + 1
  const items = Object.entries(lines).filter(([, q]) => q > 0)
  const itemTotal = items.reduce((s, [id, q]) => s + unitPrice(dishes.find((x) => x.id === id), true) * q, 0)
  const share = splitFee(group.baseFee, n)
  const set = (id, delta) => setLines((l) => ({ ...l, [id]: Math.max(0, (l[id] || 0) + delta) }))
  return (
    <Modal title="Viewing as another student (demo)" onClose={onClose} wide>
      <p className="text-sm text-gray-600">This is what a nearby student sees. They never see your name, number or room.</p>
      <div className="mt-3 rounded-2xl border border-sky-200 bg-sky-50 p-4">
        <div className="flex items-center justify-between gap-2 text-sm text-sky-900"><span className="font-semibold">{group.hostLabel} · 260 m away</span><span className="font-bold"><Countdown until={group.expiresAt} /> left</span></div>
        <div className="mt-1 text-lg font-bold text-gray-900">Join {r.name} order</div>
        <div className="mt-1 text-sm text-gray-700">Delivery fee per person: <span className="text-gray-400 line-through">{fmt(splitFee(group.baseFee, n - 1))}</span> <b className="text-green-800">{fmt(share)}</b> if you join</div>
      </div>
      <div className="mt-4">
        <div className="mb-1.5 text-sm font-semibold text-gray-800">Pretend you live in</div>
        <div className="flex flex-wrap gap-2">{blocks.slice(0, 4).map((b) => <Chip key={b} active={block === b} onClick={() => setBlock(b)}>{b}</Chip>)}</div>
      </div>
      <div className="mt-4 text-sm font-semibold text-gray-800">Add your own items</div>
      <div className="mt-2 max-h-64 divide-y divide-gray-100 overflow-y-auto rounded-xl ring-1 ring-gray-200">
        {dishes.map((x) => (
          <div key={x.id} className="flex items-center gap-3 p-2.5">
            <VegDot diet={x.diet} />
            <div className="min-w-0 flex-1"><div className="truncate text-sm font-semibold text-gray-900">{x.name}</div><div className="text-xs text-gray-600">{fmt(unitPrice(x, true))}</div></div>
            <div className="flex items-center gap-1">
              <button onClick={() => set(x.id, -1)} className="h-9 w-9 rounded-lg bg-gray-100 font-bold" aria-label={`Remove ${x.name}`}>−</button>
              <span className="w-6 text-center text-sm font-bold">{lines[x.id] || 0}</span>
              <button onClick={() => set(x.id, 1)} className="h-9 w-9 rounded-lg bg-brand-soft font-bold text-brand-ink" aria-label={`Add ${x.name}`}>+</button>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-gray-50 p-3 text-sm">
        <span>Items {fmt(itemTotal)} + delivery share {fmt(share)}</span>
        <b className="text-base">Pays separately: {fmt(itemTotal + share)}</b>
      </div>
      <div className="mt-4 flex justify-end gap-2">
        <Btn variant="soft" onClick={onClose}>Cancel</Btn>
        <Btn disabled={!items.length} onClick={() => { dispatch({ type: 'group/joinSim', id: group.id, block, amount: itemTotal + share, items: items.length }); onClose() }}>Join & pay {fmt(itemTotal + share)}</Btn>
      </div>
    </Modal>
  )
}

function HostedGroup({ g }) {
  const { state, dispatch } = useStore()
  const now = useNow(1000)
  const [preview, setPreview] = useState(false)
  const r = sourceById(g.restaurantId)
  const n = g.participants.length
  const open = !g.closed && g.expiresAt > now
  const share = splitFee(g.baseFee, n)
  const refund = Math.max(0, g.hostPaid - share)
  const pct = Math.max(0, Math.min(100, ((g.expiresAt - now) / (10 * 60000)) * 100))
  const quickJoin = () => {
    const others = BLOCKS.filter((b) => b !== state.profile.block && !g.participants.some((p) => p.label.endsWith(b)))
    dispatch({ type: 'group/joinSim', id: g.id, block: others[0] || 'Hostel C', amount: 120, items: 1 })
  }
  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-start gap-3">
        <RestaurantThumb r={r} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2"><h2 className="text-lg font-bold text-gray-900">{r.name}</h2>{open ? <Badge tone="green">Open</Badge> : <Badge>Closed</Badge>}</div>
          <div className="text-sm text-gray-600">Shown to students within 500 m as "{g.hostLabel}"</div>
        </div>
        <div className="text-right"><div className="text-xs text-gray-600">Window</div><div className="text-2xl font-extrabold text-gray-900"><Countdown until={open ? g.expiresAt : 0} /></div></div>
      </div>
      {open && <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-gray-100"><div className="h-full bg-sky-500 transition-all duration-1000" style={{ width: pct + '%' }} /></div>}

      <div className="mt-4 grid grid-cols-1 gap-4 @2xl:grid-cols-2">
        <div className="rounded-2xl bg-green-50 p-4 ring-1 ring-green-200">
          <div className="text-sm font-semibold text-green-900">Delivery fee per person</div>
          <div key={n} className="animate-pop text-4xl font-extrabold text-green-800">{fmt(share)}</div>
          <div className="mt-2"><FeeLadder baseFee={g.baseFee} n={n} /></div>
          <div className="mt-2 text-sm text-green-900">{n === 1 ? 'Waiting for students to join…'
            : g.hostPaid === 0 ? <>Your delivery was already free with a coupon. Students who join pay {fmt(share)} instead of {fmt(g.baseFee)}.</>
            : refund > 0 ? <>You paid {fmt(g.hostPaid)} · <b>{fmt(refund)} back</b> to your wallet (simulated)</>
            : <>You paid {fmt(g.hostPaid)}, already less than the shared fee.</>}</div>
        </div>
        <div>
          <div className="text-sm font-semibold text-gray-900">{n} student{n > 1 ? 's' : ''} in this delivery</div>
          <ul className="mt-2 space-y-1.5">
            {g.participants.map((p, i) => (
              <li key={i} className="animate-fadeup flex items-center justify-between gap-2 rounded-xl bg-gray-50 px-3 py-2 text-sm">
                <span className="flex min-w-0 items-center gap-2"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white text-xs ring-1 ring-gray-200">{p.host ? '★' : i}</span><span className="truncate">{p.label}</span></span>
                <span className="shrink-0 text-xs text-gray-600">{p.host ? 'host' : `pays own ${fmt(p.amount)}`}</span>
              </li>
            ))}
          </ul>
          {n > 1 && <p className="mt-2 text-xs text-violet-800">+{state.rewardsConfig.orderTogetherHostBonus * (n - 1)} host bonus points earned</p>}
        </div>
      </div>

      {open && (
        <div className="mt-4 flex flex-wrap gap-2 border-t border-gray-100 pt-4">
          <Btn onClick={() => setPreview(true)}><Eye size={16} /> Join as a second student (demo)</Btn>
          <Btn variant="outline" onClick={quickJoin}><UserPlus size={16} /> Simulate another join</Btn>
          <Btn variant="soft" onClick={() => dispatch({ type: 'group/close', id: g.id })}>Close sharing</Btn>
        </div>
      )}
      {preview && <JoinAsOtherStudent group={g} onClose={() => setPreview(false)} />}
    </Card>
  )
}

export default function Together() {
  const { state, dispatch } = useStore()
  const d = useDerived()
  const now = useNow(1000)
  const [tab, setTab] = useState(state.groups.some((g) => !g.closed && g.expiresAt > now) ? 'host' : 'join')
  const [confirm, setConfirm] = useState(null)
  const [q, setQ] = useState('')
  const TOP = 5
  // Within 500 m, still open (or already joined by me), closest first.
  const within = state.nearby
    .filter((g) => g.distanceM <= 500 && (g.expiresAt > now || g.participants.some((p) => p.me)))
    .sort((a, b) => a.distanceM - b.distanceM)
  // Only suggest orders from places with at least one dish that suits this student's Safe Mode.
  const near = within.filter((g) => canOrderFrom(g.restaurantId, state.profile, d.isFasting, state.profile.showAll))
  const noMatch = within.length - near.length
  const term = q.trim().toLowerCase()
  const matches = term ? near.filter((g) => { const r = sourceById(g.restaurantId); return r.name.toLowerCase().includes(term) || r.cuisine.toLowerCase().includes(term) }) : near
  const shown = matches.slice(0, TOP)
  const far = state.nearby.filter((g) => g.distanceM > 500 && g.expiresAt > now).length
  const anyActive = near.some((g) => g.expiresAt > now)

  const join = (g) => {
    if (state.cart.lines.length && !(state.cart.restaurantId === g.restaurantId)) { setConfirm(g); return }
    doJoin(g)
  }
  const doJoin = (g) => {
    const keep = state.cart.restaurantId === g.restaurantId ? state.cart.lines : []
    dispatch({ type: 'cart/set', cart: { restaurantId: g.restaurantId, lines: keep, joinGroupId: g.id } })
    go('restaurant/' + g.restaurantId)
  }

  return (
    <div>
      <PageHeader title="Order Together" subtitle="Share one delivery with students nearby. Everyone pays for their own food; the fee is split equally." right={<SampleTag />} />
      <div className="mb-4 flex items-start gap-2 rounded-2xl bg-white p-3 text-sm text-gray-700 ring-1 ring-black/5"><ShieldCheck size={18} className="mt-0.5 shrink-0 text-green-700" /> Privacy first: students only ever see "A student from {state.profile.block}". No names, phone numbers or room details are shared.</div>
      <div className="mb-4 flex gap-2">
        <Chip active={tab === 'host'} onClick={() => setTab('host')}>Hosting ({state.groups.filter((g) => !g.closed && g.expiresAt > now).length})</Chip>
        <Chip active={tab === 'join'} onClick={() => setTab('join')}>Join nearby ({Math.min(TOP, near.filter((g) => g.expiresAt > now).length)})</Chip>
      </div>

      {tab === 'host' && (
        <div className="space-y-4">
          {state.groups.length === 0 && (
            <Card className="p-6 text-center">
              <Users size={32} className="mx-auto text-sky-600" />
              <p className="mt-2 font-semibold text-gray-900">You're not hosting a shared order</p>
              <p className="mt-1 text-sm text-gray-600">Place any food order, then switch on <b>Open for nearby orders</b> on the confirmation screen. You earn +{state.rewardsConfig.orderTogetherHostBonus} pts per student who joins.</p>
              <div className="mt-4 flex flex-wrap justify-center gap-2"><Btn onClick={() => go('ai')}>Find a meal</Btn><Btn variant="outline" onClick={() => go('food')}>Browse restaurants</Btn></div>
            </Card>
          )}
          {state.groups.map((g) => <HostedGroup key={g.id} g={g} />)}
        </div>
      )}

      {tab === 'join' && (
        <div>
          <div className="mb-3 flex h-11 items-center gap-2 rounded-xl bg-white px-3 ring-1 ring-gray-300 focus-within:ring-2 focus-within:ring-brand">
            <Search size={18} className="shrink-0 text-gray-500" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by café or restaurant name" aria-label="Search shared orders by café name" className="h-full min-w-0 flex-1 bg-transparent outline-none" />
            {q && <button onClick={() => setQ('')} aria-label="Clear search" className="grid h-8 w-8 place-items-center rounded-full text-gray-500 hover:bg-gray-100"><X size={16} /></button>}
          </div>
          <p className="mb-3 text-sm text-gray-600">{term ? `${matches.length} match${matches.length === 1 ? '' : 'es'} within 500 m` : `Closest ${Math.min(TOP, near.length)} of ${near.length} open orders within 500 m`}{matches.length > TOP ? ` · showing the nearest ${TOP}` : ''}{noMatch > 0 ? ` · ${noMatch} hidden (nothing there suits your diet)` : ''}</p>
          {term && !matches.length && <Card className="p-5 text-center text-sm text-gray-600">No shared orders from "{q}" nearby right now. You can order from there and open it for others to join.</Card>}
          <div className="grid grid-cols-1 gap-3 @2xl:grid-cols-2">
            {shown.map((g) => {
              const r = sourceById(g.restaurantId)
              const n = g.participants.length
              const expired = g.expiresAt <= now
              const joined = g.participants.some((p) => p.me)
              const joining = state.cart.joinGroupId === g.id
              return (
                <Card key={g.id} className={cx('p-4', expired && 'opacity-60')}>
                  <div className="flex items-start gap-3">
                    <RestaurantThumb r={r} />
                    <div className="min-w-0 flex-1">
                      <div className="font-bold text-gray-900">Join {r.name} order</div>
                      <div className="text-sm text-gray-600">{g.hostLabel}</div>
                      <div className="mt-1 flex flex-wrap gap-x-3 text-xs text-gray-700"><span className="inline-flex items-center gap-1"><MapPin size={12} />{g.distanceM} m</span><span className="inline-flex items-center gap-1"><Users size={12} />{n} in</span><span className="inline-flex items-center gap-1 font-semibold text-brand-ink"><Clock size={12} /><Countdown until={g.expiresAt} /></span></div>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-green-50 p-2.5 text-sm">
                    <span className="text-green-900">Fee per person</span>
                    <span><span className="text-gray-400 line-through">{fmt(splitFee(g.baseFee, joined ? n - 1 : n))}</span> <b className="text-green-800">{fmt(splitFee(g.baseFee, joined ? n : n + 1))}</b>{!joined && ' if you join'}</span>
                  </div>
                  <Btn className="mt-3 w-full" variant={joined ? 'soft' : 'primary'} disabled={expired || joined} onClick={() => join(g)}>
                    {joined ? '✓ You joined · paid separately' : expired ? 'Window closed' : joining ? 'Continue adding items' : 'Join & add my items'}
                  </Btn>
                </Card>
              )
            })}
          </div>
          {far > 0 && <p className="mt-3 text-sm text-gray-600">{far} more open order{far > 1 ? 's are' : ' is'} more than 500 m away and not shown.</p>}
          {!anyActive && <div className="mt-4"><Btn variant="outline" onClick={() => dispatch({ type: 'nearby/refresh' })}><RefreshCw size={16} /> Refresh nearby orders</Btn></div>}
          {d.isFasting && <p className="mt-3 text-sm text-gray-600">Safe Mode still applies to items you add.</p>}
        </div>
      )}

      {confirm && (
        <Modal title="Switch cart to join?" onClose={() => setConfirm(null)}>
          <p className="text-sm text-gray-700">Joining {sourceById(confirm.restaurantId).name} will clear your current cart from {sourceById(state.cart.restaurantId).name}.</p>
          <div className="mt-4 flex justify-end gap-2"><Btn variant="soft" onClick={() => setConfirm(null)}>Cancel</Btn><Btn onClick={() => { doJoin(confirm); setConfirm(null) }}>Clear & join</Btn></div>
        </Modal>
      )}
    </div>
  )
}
