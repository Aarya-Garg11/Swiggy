import React from 'react'
import { Gift, Lock, Unlock, Flame, Settings2 } from 'lucide-react'
import { useStore, useDerived, weekStart, go } from '../store.jsx'
import { Card, Btn, Badge, PageHeader, Progress, SectionTitle, SampleTag, cx } from '../components/ui.jsx'
import { fmt, pointsToRupees, pointsForOrder } from '../lib/pricing.js'
import { mealLog, weeklyScore } from '../lib/nutrition.js'

function NumField({ label, value, onChange, suffix }) {
  return (
    <label className="block text-sm text-gray-700">{label}
      <div className="mt-1 flex items-center rounded-xl border border-gray-300 bg-white focus-within:border-brand">
        <input type="number" min={0} value={value} onChange={(e) => onChange(Math.max(0, Math.floor(Number(e.target.value) || 0)))} className="h-10 w-full rounded-xl px-3 outline-none" />
        {suffix && <span className="pr-3 text-xs text-gray-500">{suffix}</span>}
      </div>
    </label>
  )
}

export default function Rewards() {
  const { state, dispatch } = useStore()
  const d = useDerived()
  const cfg = state.rewardsConfig
  const bal = state.points.balance
  const s = weeklyScore(mealLog(state.orders))
  const claimed = state.streakClaimedWeek === weekStart()
  const canClaim = s.streak >= cfg.healthyStreakDays && !claimed
  const setCfg = (patch) => dispatch({ type: 'rewards/config', patch })

  return (
    <div>
      <PageHeader title="Rewards" subtitle="Earn on every order. Redeem once you're a regular." right={<SampleTag />} />
      <div className="grid grid-cols-1 gap-4 @2xl:grid-cols-2">
        <Card className="bg-gradient-to-br from-violet-600 to-indigo-600 p-5 text-white ring-0">
          <div className="flex items-center gap-2 text-sm font-semibold opacity-90"><Gift size={18} /> Campus points</div>
          <div key={bal} className="animate-pop mt-1 text-5xl font-extrabold">{bal}</div>
          <div className="text-sm opacity-90">worth {fmt(pointsToRupees(bal, cfg))} · 1 point = ₹{(1 / cfg.pointsPerRupee).toFixed(2)}</div>
        </Card>
        <Card className="p-5">
          <div className="flex items-center gap-2 font-bold text-gray-900">{d.unlocked ? <Unlock size={18} className="text-green-700" /> : <Lock size={18} className="text-gray-600" />} Redemption {d.unlocked ? 'unlocked' : 'locked'}</div>
          <div className="mt-3 flex items-center justify-between text-sm"><span className="font-semibold text-gray-900">{Math.min(d.completed, d.unlockAt)} of {d.unlockAt} orders to unlock</span><span className="text-gray-600">{d.completed} completed</span></div>
          <Progress className="mt-1.5" value={d.completed} max={d.unlockAt} tone={d.unlocked ? 'green' : 'brand'} />
          <ol className="mt-3 grid grid-cols-5 gap-1">
            {Array.from({ length: d.unlockAt }, (_, i) => (
              <li key={i} className={cx('grid h-9 place-items-center rounded-lg text-sm font-bold', i < d.completed ? 'bg-brand text-white' : 'bg-gray-100 text-gray-500')}>{i < d.completed ? '✓' : i + 1}</li>
            )).slice(0, 10)}
          </ol>
          <p className="mt-3 text-sm text-gray-700">{d.unlocked ? 'Switch on "Use points on this order" at checkout.' : `Complete ${d.unlockAt - d.completed} more order${d.unlockAt - d.completed > 1 ? 's' : ''} to start redeeming. You keep earning meanwhile.`}</p>
        </Card>
      </div>

      <SectionTitle>How it works</SectionTitle>
      <div className="grid grid-cols-1 gap-3 @xl:grid-cols-3">
        <Card className="p-4"><div className="font-semibold text-gray-900">Earn</div><p className="mt-1 text-sm text-gray-700">Points = order value ÷ {cfg.rupeesPerPoint}, rounded down.</p><p className="mt-1 text-sm text-gray-600">e.g. a ₹200 order earns <b>{pointsForOrder(200, cfg)} points</b>; ₹129 earns {pointsForOrder(129, cfg)}.</p></Card>
        <Card className="p-4"><div className="font-semibold text-gray-900">Value</div><p className="mt-1 text-sm text-gray-700">₹ value = points ÷ {cfg.pointsPerRupee}.</p><p className="mt-1 text-sm text-gray-600">e.g. 20 points = <b>{fmt(pointsToRupees(20, cfg))}</b>; 150 points = {fmt(pointsToRupees(150, cfg))}.</p></Card>
        <Card className="p-4"><div className="font-semibold text-gray-900">Redeem</div><p className="mt-1 text-sm text-gray-700">Unlocks after {cfg.unlockAfterOrders} completed orders. Used in blocks of {cfg.pointsPerRupee} points (= ₹1).</p></Card>
      </div>

      <SectionTitle>Bonus points</SectionTitle>
      <div className="grid grid-cols-1 gap-3 @xl:grid-cols-3">
        <Card className="p-4">
          <div className="flex items-center gap-2 font-semibold text-gray-900"><Flame size={16} className="text-orange-600" /> {cfg.healthyStreakDays}-day healthy streak</div>
          <p className="mt-1 text-sm text-gray-700">+{cfg.healthyStreakBonus} pts. A healthy day has vegetables and no junk food.</p>
          <div className="mt-2 text-sm text-gray-600">Current streak: <b>{s.streak} day{s.streak === 1 ? '' : 's'}</b></div>
          <Progress className="mt-1.5" value={s.streak} max={cfg.healthyStreakDays} tone="green" />
          <Btn size="sm" className="mt-3" disabled={!canClaim} onClick={() => dispatch({ type: 'rewards/claimStreak' })}>{claimed ? 'Claimed this week' : canClaim ? `Claim +${cfg.healthyStreakBonus} pts` : 'Keep going'}</Btn>
        </Card>
        <Card className="p-4">
          <div className="font-semibold text-gray-900">🍱 Mess renewal</div>
          <p className="mt-1 text-sm text-gray-700">+{cfg.messRenewalBonus} pts each time you renew your monthly mess plan.</p>
          <Btn size="sm" variant="outline" className="mt-3" onClick={() => go('mess')}>{state.mess ? 'Renew on Mess' : 'See mess plans'}</Btn>
        </Card>
        <Card className="p-4">
          <div className="font-semibold text-gray-900">🤝 Host Order Together</div>
          <p className="mt-1 text-sm text-gray-700">+{cfg.orderTogetherHostBonus} pts for every student who joins your shared delivery.</p>
          <Btn size="sm" variant="outline" className="mt-3" onClick={() => go('together')}>Order Together</Btn>
        </Card>
      </div>

      <SectionTitle>History</SectionTitle>
      <Card className="max-h-96 divide-y divide-gray-100 overflow-y-auto">
        {!state.points.history.length && <p className="p-5 text-center text-sm text-gray-600">No points yet. You'll earn them on your first order.</p>}
        {state.points.history.map((h) => (
          <div key={h.id} className="flex items-center justify-between gap-3 p-3">
            <div className="min-w-0"><div className="truncate text-sm font-semibold text-gray-900">{h.label}</div><div className="text-xs text-gray-600">{new Date(h.at).toLocaleString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</div></div>
            <span className={cx('shrink-0 font-bold', h.delta >= 0 ? 'text-green-700' : 'text-red-700')}>{h.delta >= 0 ? '+' : ''}{h.delta}</span>
          </div>
        ))}
      </Card>

      <details className="mt-6 rounded-2xl bg-white p-4 ring-1 ring-black/5">
        <summary className="flex cursor-pointer items-center gap-2 font-semibold text-gray-900"><Settings2 size={16} /> Bonus settings (demo admin)</summary>
        <p className="mt-2 text-sm text-gray-600">Configurable values. Changes apply immediately across the app.</p>
        <div className="mt-3 grid grid-cols-1 gap-3 @lg:grid-cols-2 @3xl:grid-cols-3">
          <NumField label="Healthy streak bonus" suffix="pts" value={cfg.healthyStreakBonus} onChange={(v) => setCfg({ healthyStreakBonus: v })} />
          <NumField label="Healthy streak length" suffix="days" value={cfg.healthyStreakDays} onChange={(v) => setCfg({ healthyStreakDays: Math.max(1, v) })} />
          <NumField label="Mess renewal bonus" suffix="pts" value={cfg.messRenewalBonus} onChange={(v) => setCfg({ messRenewalBonus: v })} />
          <NumField label="Order Together host bonus" suffix="pts/join" value={cfg.orderTogetherHostBonus} onChange={(v) => setCfg({ orderTogetherHostBonus: v })} />
          <NumField label="Orders needed to unlock" suffix="orders" value={cfg.unlockAfterOrders} onChange={(v) => setCfg({ unlockAfterOrders: Math.max(1, Math.min(10, v)) })} />
        </div>
      </details>
    </div>
  )
}
