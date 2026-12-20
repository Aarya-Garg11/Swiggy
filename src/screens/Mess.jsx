import React, { useState } from 'react'
import { CalendarDays, Check, Truck } from 'lucide-react'
import PaymentSheet from '../components/Payment.jsx'
import { useStore, go } from '../store.jsx'
import { Card, Btn, Badge, Chip, PageHeader, SectionTitle, SampleTag, cx, Modal } from '../components/ui.jsx'
import { DIETS, MESS_TIERS, MESS_SLOTS, MESS_MEALS } from '../data/mock.js'
import { menuFor, weekDates, ymd, parseYmd, planDates, messBill, tierById, planMeals, mealRate, messPerDay } from '../lib/mess.js'
import { fmt } from '../lib/pricing.js'
import { TodaysMealCard } from './Home.jsx'

const DIET_TABS = [{ id: 'veg', label: 'Veg' }, { id: 'nonveg', label: 'Non-veg' }, { id: 'jain', label: 'Jain' }]
const DAY = 86400000

function WeeklyMenu({ diet, meals, tier }) {
  const [week, setWeek] = useState(0)
  const days = weekDates(week)
  const today = ymd(new Date())
  return (
    <Card className="p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-bold text-gray-900">Weekly menu · {tierById(tier).label}</h2>
        <div className="flex gap-1">{['This week', 'Next week'].map((l, i) => <Chip key={l} active={week === i} onClick={() => setWeek(i)}>{l}</Chip>)}</div>
      </div>
      <p className="mt-1 text-xs text-gray-600">Rotates every week, so no meal repeats within a week. <SampleTag /></p>
      <ul className="mt-3 divide-y divide-gray-100">
        {days.map((d) => {
          const m = menuFor(diet, d, tier)
          const isToday = ymd(d) === today
          return (
            <li key={d.toISOString()} className={cx('grid grid-cols-[3.5rem_1fr] gap-3 py-2.5', isToday && '-mx-2 rounded-xl bg-brand-soft px-2')}>
              <div><div className="text-sm font-bold text-gray-900">{d.toLocaleDateString('en-IN', { weekday: 'short' })}</div><div className="text-xs text-gray-600">{d.getDate()} {d.toLocaleDateString('en-IN', { month: 'short' })}</div></div>
              <div className="min-w-0 text-sm">
                {meals.map((k) => <div key={k} className="text-gray-900"><span className="font-semibold text-gray-600">{k[0].toUpperCase()} · </span>{m[k]}</div>)}
              </div>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}

function Calendar({ plan, onToggle, onPauseRange }) {
  const dates = planDates(plan)
  const first = parseYmd(dates[0])
  const last = parseYmd(dates[dates.length - 1])
  const gridStart = first.getTime() - ((first.getDay() + 6) % 7) * DAY
  const cells = []
  for (let t = gridStart; t <= last.getTime() + ((7 - ((last.getDay() + 6) % 7) - 1) * DAY); t += DAY) cells.push(new Date(t + 3600000))
  const today = ymd(new Date())
  const bill = messBill(plan)
  return (
    <Card className="p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-bold text-gray-900"><CalendarDays size={18} className="text-brand" /> Pause or skip days</h2>
        <Btn size="sm" variant="outline" onClick={onPauseRange}>Going home? Pause next 3 days</Btn>
      </div>
      <p className="mt-1 text-sm text-gray-600">Tap a day to skip it. Skipped days come off your bill. Today is locked (kitchen cut-off).</p>
      <div className="mt-3 grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-gray-500">{['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((x, i) => <div key={i}>{x}</div>)}</div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {cells.map((c) => {
          const key = ymd(c)
          const inPlan = dates.includes(key)
          const skipped = plan.skips.includes(key)
          const locked = !inPlan || key <= today
          return (
            <button key={key} disabled={locked} onClick={() => onToggle(key)} aria-pressed={skipped}
              aria-label={`${c.toDateString()}${skipped ? ' skipped' : inPlan ? ' active' : ''}`}
              className={cx('flex aspect-square min-h-10 flex-col items-center justify-center rounded-lg text-sm font-semibold transition-colors',
                !inPlan && 'text-gray-300',
                inPlan && !skipped && 'bg-green-50 text-green-900 ring-1 ring-green-200',
                inPlan && !skipped && !locked && 'hover:bg-green-100',
                skipped && 'bg-gray-100 text-gray-400 line-through ring-1 ring-gray-200',
                key === today && 'ring-2 ring-brand',
                locked && inPlan && 'cursor-default opacity-80')}>
              {c.getDate()}
              {inPlan && <span className={cx('mt-0.5 h-1 w-1 rounded-full', skipped ? 'bg-gray-400' : 'bg-green-600')} />}
            </button>
          )
        })}
      </div>
      <div className="mt-3 flex flex-wrap gap-3 text-xs text-gray-600"><span className="inline-flex items-center gap-1"><span className="h-3 w-3 rounded bg-green-100 ring-1 ring-green-300" />Meal day</span><span className="inline-flex items-center gap-1"><span className="h-3 w-3 rounded bg-gray-100 ring-1 ring-gray-300" />Skipped</span></div>
      <div className="mt-3 rounded-xl bg-gray-50 p-3 text-sm">
        <div className="flex justify-between"><span className="text-gray-600">{plan.days} days × {fmt(bill.perDay)}</span><span>{fmt(bill.full)}</span></div>
        {bill.skipped > 0 && <div className="flex justify-between text-green-800"><span>{bill.skipped} skipped day{bill.skipped > 1 ? 's' : ''}</span><span>−{fmt(bill.credit)}</span></div>}
        <div className="mt-1 flex justify-between border-t border-gray-200 pt-1 font-bold text-gray-900"><span>Bill for this cycle</span><span>{fmt(bill.payable)}</span></div>
      </div>
    </Card>
  )
}

function RateCard({ plan }) {
  const meals = planMeals(plan)
  return (
    <Card className="mt-4 overflow-x-auto p-4">
      <h2 className="font-bold text-gray-900">Rate card · {tierById(plan.tier).label}</h2>
      <p className="text-xs text-gray-600">Per meal. Jain meals are made separately without root vegetables; non-veg includes chicken, egg or fish. <SampleTag /></p>
      <table className="mt-2 w-full min-w-[18rem] text-sm">
        <thead><tr className="text-left text-xs text-gray-500"><th className="py-1 font-semibold">Diet</th>{MESS_MEALS.map((m) => <th key={m.id} className="py-1 text-right font-semibold">{m.label}</th>)}<th className="py-1 text-right font-semibold">Your day</th></tr></thead>
        <tbody className="divide-y divide-gray-100">
          {DIET_TABS.map((d) => (
            <tr key={d.id} className={cx(plan.diet === d.id && 'bg-brand-soft font-semibold')}>
              <td className="py-1.5 pl-1">{d.label}</td>
              {MESS_MEALS.map((m) => <td key={m.id} className={cx('py-1.5 text-right', !meals.includes(m.id) && 'text-gray-400')}>{fmt(mealRate(plan.tier, d.id, m.id))}</td>)}
              <td className="py-1.5 pr-1 text-right font-bold">{fmt(messPerDay({ ...plan, diet: d.id }))}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  )
}

function Slots({ plan, onChange }) {
  return (
    <Card className="p-4">
      <h2 className="flex items-center gap-2 font-bold text-gray-900"><Truck size={18} className="text-brand" /> Delivery slots</h2>
      <p className="mt-1 text-sm text-gray-600">Meals are batched to your block, which keeps delivery free.</p>
      {planMeals(plan).map((meal) => (
        <div key={meal} className="mt-3">
          <div className="mb-1.5 text-xs font-semibold uppercase text-gray-500">{meal}</div>
          <div className="flex flex-wrap gap-2">
            {MESS_SLOTS[meal].map((s, i) => <Chip key={s} active={(plan[meal + 'Slot'] ?? 1) === i} onClick={() => onChange({ [meal + 'Slot']: i })}>{s}</Chip>)}
          </div>
        </div>
      ))}
      <p className="mt-3 text-xs text-gray-600">Sample: 18 students in {plan.block} share each delivery batch.</p>
    </Card>
  )
}

export default function Mess() {
  const { state, dispatch } = useStore()
  const p = state.profile
  const mess = state.mess
  const defaultDiet = p.diet === 'jain' ? 'jain' : p.diet === 'nonveg' ? 'nonveg' : 'veg'
  const [draft, setDraft] = useState({ diet: defaultDiet, tier: 'standard', meals: ['lunch', 'dinner'], breakfastSlot: 1, lunchSlot: 1, dinnerSlot: 1, skips: [], days: 30, startDate: ymd(new Date()), block: p.block })
  const [confirmCancel, setConfirmCancel] = useState(false)
  const [paying, setPaying] = useState(null) // 'subscribe' | 'renew'
  const plan = mess || draft
  const patch = (x) => (mess ? dispatch({ type: 'mess/patch', patch: x }) : setDraft((d) => ({ ...d, ...x })))
  const toggle = (date) => (mess ? dispatch({ type: 'mess/toggleSkip', date }) : setDraft((d) => ({ ...d, skips: d.skips.includes(date) ? d.skips.filter((x) => x !== date) : [...d.skips, date] })))
  const pause3 = () => {
    const dates = planDates(plan)
    const today = ymd(new Date())
    const next = dates.filter((x) => x > today && !plan.skips.includes(x)).slice(0, 3)
    next.forEach(toggle)
  }
  const dietMismatch = (p.diet === 'jain' && plan.diet !== 'jain') || (p.diet !== 'nonveg' && plan.diet === 'nonveg')
  const eggNote = p.diet === 'egg' && plan.diet === 'veg'
  const veganNote = p.diet === 'vegan'

  return (
    <div>
      <PageHeader title="Campus Mess" subtitle="Home-style meals, pick breakfast, lunch, dinner or all three. One monthly plan, batched to your block." right={<SampleTag />} />

      {mess && (
        <div className="mb-4 grid grid-cols-1 gap-4 @2xl:grid-cols-2">
          <TodaysMealCard />
          <Card className="p-5">
            <div className="flex items-center justify-between gap-2"><h2 className="font-bold text-gray-900">Your plan</h2><Badge tone="green"><Check size={12} /> Active</Badge></div>
            <div className="mt-2 text-lg font-bold text-gray-900">{tierById(mess.tier).label} · {DIET_TABS.find((x) => x.id === mess.diet).label} · {fmt(messPerDay(mess))}/day</div>
            <div className="text-sm text-gray-700">{planMeals(mess).map((m) => MESS_MEALS.find((x) => x.id === m).label).join(' + ')}</div>
            <div className="text-sm text-gray-600">Started {parseYmd(mess.startDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} · {mess.days} days · bill {fmt(messBill(mess).payable)}</div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Btn size="sm" onClick={() => setPaying('renew')}>Renew next month (+{state.rewardsConfig.messRenewalBonus} pts)</Btn>
              <Btn size="sm" variant="soft" onClick={() => setConfirmCancel(true)}>Cancel plan</Btn>
            </div>
            {mess.renewed > 0 && <p className="mt-2 text-xs text-green-800">Renewed {mess.renewed}× · bonus points added</p>}
          </Card>
        </div>
      )}

      {!mess && (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-gray-700">Diet</span>
            {DIET_TABS.map((t) => <Chip key={t.id} active={draft.diet === t.id} onClick={() => patch({ diet: t.id })}>{t.label}</Chip>)}
          </div>
          {veganNote && <p className="mt-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">Heads-up: mess meals include dairy (curd, ghee, paneer), so they aren't vegan. Ordering from AI Picks with Safe Mode is the safer choice for you.</p>}
          {eggNote && <p className="mt-2 rounded-xl bg-green-50 p-3 text-sm text-green-900 ring-1 ring-green-200">Eggitarian? The Veg plan suits you. Add egg dishes any day from Order food.</p>}
          {dietMismatch && <p className="mt-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">Heads-up: this plan doesn't match your Safe Mode ({DIETS.find((x) => x.id === p.diet)?.label || p.diet}).</p>}
          <h2 className="mt-5 text-sm font-semibold text-gray-700">Which meals do you want?</h2>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {MESS_MEALS.map((m) => {
              const on = planMeals(draft).includes(m.id)
              return (
                <button key={m.id} aria-pressed={on} onClick={() => { const next = on ? planMeals(draft).filter((x) => x !== m.id) : [...planMeals(draft), m.id]; if (next.length) patch({ meals: next }) }}
                  className={cx('flex flex-col items-center rounded-2xl p-3 ring-1 transition', on ? 'bg-brand-soft ring-2 ring-brand' : 'bg-white ring-black/5 hover:ring-gray-300')}>
                  <span className="text-2xl" aria-hidden>{m.emoji}</span>
                  <span className="mt-1 text-sm font-bold text-gray-900">{m.label}</span>
                  <span className="text-xs text-gray-600">{fmt(mealRate(draft.tier, draft.diet, m.id))}/meal</span>
                  <span className={cx('mt-1 grid h-5 w-5 place-items-center rounded-full text-[11px] font-bold', on ? 'bg-brand text-white' : 'bg-gray-100 text-transparent')}>✓</span>
                </button>
              )
            })}
          </div>
          <p className="mt-1 text-xs text-gray-500">Pick at least one. Only lunch, only dinner, lunch + dinner, or all three.</p>

          <h2 className="mt-5 text-sm font-semibold text-gray-700">Plan level</h2>
          <div className="mt-2 grid grid-cols-1 gap-3 @xl:grid-cols-3">
            {MESS_TIERS.map((t) => {
              const perDay = messPerDay({ ...draft, tier: t.id })
              const active = draft.tier === t.id
              return (
                <button key={t.id} onClick={() => patch({ tier: t.id })} aria-pressed={active}
                  className={cx('rounded-2xl bg-white p-4 text-left ring-1 transition', active ? 'ring-2 ring-brand' : 'ring-black/5 hover:ring-gray-300')}>
                  <div className="flex items-center justify-between gap-2"><span className="font-bold text-gray-900">{t.label}</span>{t.id === 'standard' && <Badge tone="orange">Popular</Badge>}</div>
                  <div className="mt-1"><span className="text-2xl font-extrabold text-gray-900">{fmt(perDay)}</span><span className="text-sm text-gray-600">/day</span></div>
                  <div className="text-sm text-gray-700">{t.includes}</div>
                  <div className="mt-3 rounded-xl bg-gray-50 p-2.5 text-sm">
                    <div className="flex justify-between gap-2"><span className="text-gray-600">30 days</span><b>{fmt(perDay * 30)}</b></div>
                  </div>
                </button>
              )
            })}
          </div>

          <RateCard plan={draft} />
        </>
      )}

      <div className="mt-4 grid grid-cols-1 gap-4 @3xl:grid-cols-2">
        <Calendar plan={plan} onToggle={toggle} onPauseRange={pause3} />
        <WeeklyMenu diet={plan.diet} meals={planMeals(plan)} tier={plan.tier} />
      </div>
      <div className="mt-4"><Slots plan={plan} onChange={patch} /></div>

      {!mess && (
        <Card className="sticky bottom-20 mt-4 flex flex-wrap items-center justify-between gap-3 p-4 md:bottom-4">
          <div className="min-w-0">
            <div className="text-sm text-gray-600">{tierById(draft.tier).label} · {DIET_TABS.find((x) => x.id === draft.diet).label} · {planMeals(draft).map((m) => MESS_MEALS.find((x) => x.id === m).label).join(' + ')}</div>
            <div className="text-xl font-extrabold text-gray-900">{fmt(messBill(draft).payable)} <span className="text-sm font-medium text-gray-600">for 30 days ({fmt(messPerDay(draft))}/day)</span></div>
          </div>
          <Btn size="lg" onClick={() => setPaying('subscribe')}>Pay & subscribe</Btn>
        </Card>
      )}

      {paying && (
        <PaymentSheet allowCod={false} payee="Campus Mess" amount={paying === 'renew' ? messPerDay(mess) * 30 : messBill(draft).payable}
          onClose={() => setPaying(null)}
          onPaid={() => {
            if (paying === 'renew') dispatch({ type: 'mess/renew' })
            else { dispatch({ type: 'mess/subscribe', mess: { ...draft, block: p.block } }); dispatch({ type: 'toast', toast: { text: 'Mess plan active · your first meal arrives today' } }) }
            setPaying(null)
          }} />
      )}
      {confirmCancel && (
        <Modal title="Cancel your mess plan?" onClose={() => setConfirmCancel(false)}>
          <p className="text-sm text-gray-700">Remaining days will be refunded to your wallet (simulated). You can subscribe again any time.</p>
          <div className="mt-4 flex justify-end gap-2"><Btn variant="soft" onClick={() => setConfirmCancel(false)}>Keep plan</Btn><Btn variant="dark" onClick={() => { dispatch({ type: 'mess/cancel' }); setConfirmCancel(false) }}>Cancel plan</Btn></div>
        </Modal>
      )}
      <p className="mt-4 text-xs text-gray-500">Want to eat something else today? <button className="font-semibold text-brand-ink underline" onClick={() => go('ai')}>Ask AI Picks</button></p>
    </div>
  )
}
