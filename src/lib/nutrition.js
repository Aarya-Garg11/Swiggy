// Student Nutrition Assistant — all values are rough estimates from
// restaurant-declared menu data. Not medical advice.
import { SAMPLE_MEALS, itemById, DISHES } from '../data/mock.js'
import { checkItem } from './safety.js'
import { unitPrice } from './pricing.js'

const DAY = 86400000
const startOfDay = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime() }

/** Combine sample history with real orders placed in the prototype. */
export function mealLog(orders, now = Date.now()) {
  const today = startOfDay(now)
  const log = SAMPLE_MEALS.map((m) => ({ ...m, sample: true }))
  for (const o of orders) {
    if (o.sample || o.kindCare) continue
    const dayAgo = Math.round((today - startOfDay(o.placedAt)) / DAY)
    if (dayAgo > 6) continue
    const items = o.items.map((l) => itemById(l.id)).filter((d) => d && !d.kind)
    if (!items.length) continue
    log.push({
      dayAgo,
      name: items.map((d) => d.name).join(' + '),
      source: 'Order',
      protein: items.reduce((s, d) => s + d.protein, 0),
      veg: items.some((d) => d.tags.includes('vegetables')),
      junk: items.some((d) => d.tags.includes('junk')),
      balanced: items.some((d) => d.tags.includes('balanced')),
    })
  }
  return log
}

export function weeklyScore(log, messActiveDays = 0) {
  const days = [0, 1, 2, 3, 4, 5, 6]
  const perDayProtein = days.map((d) => log.filter((m) => m.dayAgo === d).reduce((s, m) => s + m.protein, 0))
  const avgProtein = Math.round(perDayProtein.reduce((a, b) => a + b, 0) / 7)
  const vegDays = days.filter((d) => log.some((m) => m.dayAgo === d && m.veg)).length
  const balancedMeals = log.filter((m) => m.balanced).length
  const junkMeals = log.filter((m) => m.junk).length
  const total = Math.max(1, log.length)

  const protein = Math.min(100, Math.round((avgProtein / 50) * 100))
  const vegetables = Math.round((vegDays / 7) * 100)
  const balance = Math.round((balancedMeals / total) * 100)
  const junkRatio = Math.round((junkMeals / total) * 100)
  const junkScore = 100 - junkRatio
  const overall = Math.round(protein * 0.3 + vegetables * 0.3 + balance * 0.2 + junkScore * 0.2)

  let daysSinceVeg = 7
  for (const d of days) if (log.some((m) => m.dayAgo === d && m.veg)) { daysSinceVeg = d; break }

  // healthy day = has vegetables and no junk; streak counts back from today/yesterday
  const healthyDay = (d) => log.some((m) => m.dayAgo === d && m.veg) && !log.some((m) => m.dayAgo === d && m.junk)
  let streak = 0
  for (let d = healthyDay(0) ? 0 : 1; d < 7 && healthyDay(d); d++) streak++

  return { overall, protein, vegetables, balance, junkRatio, junkScore, avgProtein, vegDays, junkMeals, total, daysSinceVeg, streak, messActiveDays }
}

export function grade(score) {
  if (score >= 80) return { label: 'Great week', color: 'text-green-700' }
  if (score >= 60) return { label: 'Doing okay', color: 'text-amber-700' }
  return { label: 'Room to improve', color: 'text-orange-700' }
}

/** Cheapest dish matching a predicate that passes Safe Mode. */
function cheapest(pred, profile, isFasting, isStudent) {
  return DISHES.filter((d) => pred(d) && checkItem(d, profile, isFasting).safe)
    .sort((a, b) => unitPrice(a, isStudent) - unitPrice(b, isStudent))[0]
}

/** Gentle, non-medical nudges. Each may carry a dish suggestion. */
export function nudges(score, profile, isFasting, isStudent) {
  const out = []
  if (score.daysSinceVeg >= 3) {
    const pick = DISHES.find((d) => d.id === 'd101' && checkItem(d, profile, isFasting).safe) || cheapest((d) => d.tags.includes('vegetables') && d.course === 'main', profile, isFasting, isStudent)
    out.push({ id: 'veg', icon: '🥦', text: `No vegetables in ${score.daysSinceVeg} days.`, dish: pick })
  }
  if (score.avgProtein < 40) {
    const pick = cheapest((d) => d.protein >= 14 && d.course === 'main', profile, isFasting, isStudent)
    out.push({ id: 'protein', icon: '💪', text: `About ${score.avgProtein} g protein a day (estimated). A dal or paneer meal can help.`, dish: pick })
  }
  if (score.junkRatio >= 20) {
    const pick = cheapest((d) => d.tags.includes('healthy') && d.course !== 'drink', profile, isFasting, isStudent)
    out.push({ id: 'junk', icon: '🍎', text: `${score.junkMeals} of ${score.total} meals were junk food. Swap one late-night snack?`, dish: pick })
  }
  if (!out.length) out.push({ id: 'ok', icon: '🌟', text: 'Nicely balanced week. Keep it up!' })
  return out
}
