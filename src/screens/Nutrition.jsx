import React from 'react'
import { BookOpen } from 'lucide-react'
import { useStore, useDerived, go } from '../store.jsx'
import { Card, Btn, Badge, PageHeader, Progress, Toggle, SectionTitle, Disclaimer, SampleTag, useAddToCart, cx } from '../components/ui.jsx'
import { mealLog, weeklyScore, nudges, grade } from '../lib/nutrition.js'
import { fmt, unitPrice } from '../lib/pricing.js'
import { StudySnacks } from './Home.jsx'

function Ring({ value }) {
  const r = 52, c = 2 * Math.PI * r
  return (
    <svg viewBox="0 0 120 120" className="h-32 w-32 shrink-0" role="img" aria-label={`Health score ${value} out of 100`}>
      <circle cx="60" cy="60" r={r} fill="none" stroke="#F1F2F4" strokeWidth="12" />
      <circle cx="60" cy="60" r={r} fill="none" stroke="#FF5200" strokeWidth="12" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - value / 100)} transform="rotate(-90 60 60)" style={{ transition: 'stroke-dashoffset .6s' }} />
      <text x="60" y="58" textAnchor="middle" className="fill-gray-900" style={{ font: '800 30px Inter, system-ui' }}>{value}</text>
      <text x="60" y="80" textAnchor="middle" className="fill-gray-500" style={{ font: '600 12px Inter, system-ui' }}>of 100</text>
    </svg>
  )
}

function Metric({ title, score, detail, tone, note }) {
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between gap-2"><div className="font-semibold text-gray-900">{title}</div><span className="text-lg font-extrabold text-gray-900">{score}</span></div>
      <Progress className="mt-2" value={score} tone={tone} />
      <div className="mt-2 text-sm text-gray-700">{detail}</div>
      <div className="mt-1 text-[11px] font-semibold uppercase tracking-wide text-gray-500">{note || 'Estimated'}</div>
    </Card>
  )
}

export default function Nutrition() {
  const { state, dispatch } = useStore()
  const d = useDerived()
  const p = state.profile
  const { add, modal } = useAddToCart()
  const log = mealLog(state.orders)
  const s = weeklyScore(log)
  const g = grade(s.overall)
  const tips = nudges(s, p, d.isFasting, d.isStudent)
  const days = [6, 5, 4, 3, 2, 1, 0]

  return (
    <div>
      <PageHeader title="Nutrition" subtitle="A gentle weekly check-in based on what you order." right={<SampleTag />} />
      <div className="grid grid-cols-1 gap-4 @3xl:grid-cols-[1.1fr_1fr]">
        <Card className="flex flex-wrap items-center gap-5 p-5">
          <Ring value={s.overall} />
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold uppercase tracking-wide text-gray-500">Weekly health score · estimated</div>
            <div className={cx('text-2xl font-extrabold', s.empty ? 'text-gray-900' : g.color)}>{s.empty ? 'Nothing to score yet' : g.label}</div>
            <p className="mt-1 text-sm text-gray-700">{s.empty ? 'Your score starts with your first order.' : `From ${s.total} meal${s.total === 1 ? '' : 's'} in the last 7 days.`} Protein, vegetables, balance and junk-food ratio, weighted 30/30/20/20.</p>
          </div>
        </Card>
        <Card className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 font-bold text-gray-900"><BookOpen size={18} className="text-violet-700" /> Exam-Week Mode</div>
              <p className="mt-1 text-sm text-gray-700">Light, quick meals first, late-night kitchens, and a study snacks shelf on Home.</p>
            </div>
            <Toggle checked={p.examMode} onChange={(v) => dispatch({ type: 'profile', patch: { examMode: v } })} label="Exam-Week Mode" />
          </div>
          {p.examMode && <Badge tone="purple" className="mt-3">On · good luck with your exams!</Badge>}
        </Card>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 @lg:grid-cols-2 @4xl:grid-cols-4">
        <Metric title="Protein" score={s.protein} tone="blue" detail={`~${s.avgProtein} g/day vs ~50 g guide`} />
        <Metric title="Vegetables" score={s.vegetables} tone="green" detail={s.empty ? 'No meals yet' : `Veggies on ${s.vegDays} of ${s.span} day${s.span === 1 ? '' : 's'}`} />
        <Metric title="Balance" score={s.balance} tone="amber" detail="Meals with dal/protein + carbs + sabzi" />
        <Metric title="Junk-food ratio" score={s.junkScore} tone={s.junkRatio > 25 ? 'red' : 'green'} detail={s.empty ? 'No meals yet' : `${s.junkMeals} of ${s.total} meals (${s.junkRatio}%). Lower is better`} />
      </div>

      <SectionTitle>Nudges for you</SectionTitle>
      <div className="grid grid-cols-1 gap-3 @2xl:grid-cols-2 @5xl:grid-cols-3">
        {s.empty && (
          <Card className="flex flex-col p-4">
            <div className="flex gap-3"><span className="text-2xl" aria-hidden>🍽️</span><p className="text-sm font-semibold text-gray-900">Order your first meal and you'll see tips here.</p></div>
            <Btn size="sm" variant="outline" className="mt-3 self-start" onClick={() => go('food')}>Browse restaurants</Btn>
          </Card>
        )}
        {tips.map((t) => (
          <Card key={t.id} className="flex flex-col p-4">
            <div className="flex gap-3"><span className="text-2xl" aria-hidden>{t.icon}</span><p className="text-sm font-semibold text-gray-900">{t.text}{t.dish && <> Try the {t.dish.name} ({fmt(unitPrice(t.dish, d.isStudent))}).</>}</p></div>
            {t.dish && <Btn size="sm" variant="outline" className="mt-3 self-start" onClick={() => add(t.dish)}>Add {t.dish.name}</Btn>}
          </Card>
        ))}
      </div>

      {p.examMode && <StudySnacks />}

      <SectionTitle>Last 7 days</SectionTitle>
      <Card className="divide-y divide-gray-100">
        {days.map((day) => {
          const meals = log.filter((m) => m.dayAgo === day)
          const date = new Date(Date.now() - day * 86400000)
          return (
            <div key={day} className="grid grid-cols-[4.5rem_1fr] gap-3 p-3">
              <div className="text-sm font-semibold text-gray-900">{day === 0 ? 'Today' : day === 1 ? 'Yesterday' : date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' })}</div>
              <div className="min-w-0 space-y-1">
                {meals.length ? meals.map((m, i) => (
                  <div key={i} className="flex flex-wrap items-center gap-1.5 text-sm text-gray-800">
                    <span className="min-w-0">{m.name}</span>
                    <span className="text-xs text-gray-500">· {m.source} · ~{m.protein} g</span>
                    {m.veg && <Badge tone="green">veg</Badge>}{m.junk && <Badge tone="red">junk</Badge>}
                  </div>
                )) : <span className="text-sm text-gray-500">No meals logged</span>}
              </div>
            </div>
          )
        })}
      </Card>
      <Disclaimer className="mt-4">All nutrition values are <b>estimated</b> from restaurant-declared menus and typical portions. This is general wellness information, not medical or dietary advice. For specific health needs, talk to a doctor or nutritionist.</Disclaimer>
      <p className="mt-3 text-sm text-gray-600">Want something healthier right now? <button className="font-semibold text-brand-ink underline" onClick={() => go('ai')}>Ask AI Picks for a healthy meal</button></p>
      {modal}
    </div>
  )
}
