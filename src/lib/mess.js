import { MESS_MENU, MESS_TIERS, MESS_SLOTS, MESS_RATES, MESS_MEALS, MESS_EXTRAS } from '../data/mock.js'

const DAY = 86400000
export const ymd = (d) => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}` }
export const parseYmd = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d) }
const EPOCH_MONDAY = new Date(2024, 0, 1).getTime() // a Monday

/** Menu for a given date and plan level: Basic = base meal, Standard adds sides, Premium adds protein + sweet. */
export function menuFor(diet, date, tier = 'basic') {
  const base = baseMenu(diet, date)
  if (tier === 'basic' || !MESS_EXTRAS[tier]) return base
  const d = new Date(date); d.setHours(12, 0, 0, 0)
  const n = Math.round((d.getTime() - EPOCH_MONDAY) / DAY)
  const pick = (arr, k = 0) => arr[(((n + k) % arr.length) + arr.length) % arr.length]
  if (tier === 'standard') {
    const x = MESS_EXTRAS.standard
    return { breakfast: `${base.breakfast} + ${pick(x.breakfast)}`, lunch: `${base.lunch} + ${pick(x.lunch)}`, dinner: `${base.dinner} + ${pick(x.dinner)}` }
  }
  const x = MESS_EXTRAS.premium
  const protein = x.protein[diet] || x.protein.veg
  return {
    breakfast: `${base.breakfast} + ${pick(x.breakfast)}`,
    lunch: `${base.lunch} + ${pick(protein)}, salad, curd`,
    dinner: `${base.dinner} + ${pick(protein, 3)}, ${pick(x.sweet)}`,
  }
}

/** Base menu for a given date. 11-item pools rotate so no meal repeats within a week. */
function baseMenu(diet, date) {
  const d = new Date(date); d.setHours(12, 0, 0, 0)
  const days = Math.round((d.getTime() - EPOCH_MONDAY) / DAY)
  const pool = MESS_MENU[diet] || MESS_MENU.veg
  return {
    breakfast: pool.breakfast[(((days + 3) % 11) + 11) % 11],
    lunch: pool.lunch[((days % 11) + 11) % 11],
    dinner: pool.dinner[(((days + 5) % 11) + 11) % 11],
  }
}

export function weekDates(offsetWeeks = 0, now = new Date()) {
  const d = new Date(now); d.setHours(0, 0, 0, 0)
  const monday = d.getTime() - ((d.getDay() + 6) % 7) * DAY + offsetWeeks * 7 * DAY
  return Array.from({ length: 7 }, (_, i) => new Date(monday + i * DAY))
}

export const tierById = (id) => MESS_TIERS.find((t) => t.id === id)

/** Meals in a plan, in breakfast → lunch → dinner order. Older plans had lunch + dinner. */
export const planMeals = (plan) => MESS_MEALS.map((m) => m.id).filter((m) => (plan.meals || ['lunch', 'dinner']).includes(m))
export const mealRate = (tier, diet, meal) => MESS_RATES[tier]?.[diet]?.[meal] ?? 0
/** ₹ per day for the chosen level, diet and meals. */
export const messPerDay = (plan) => planMeals(plan).reduce((s, m) => s + mealRate(plan.tier, plan.diet, m), 0)

export function planDates(mess) {
  const start = parseYmd(mess.startDate)
  return Array.from({ length: mess.days }, (_, i) => ymd(start.getTime() + i * DAY + 3600000))
}

export function messBill(mess) {
  const perDay = messPerDay(mess)
  const dates = planDates(mess)
  const skipped = mess.skips.filter((s) => dates.includes(s)).length
  const full = perDay * mess.days
  return { perDay, full, skipped, credit: skipped * perDay, payable: full - skipped * perDay }
}

/** Mock live status for today's meal, driven by the clock and the chosen slots. */
export function todaysMeal(mess, now = new Date()) {
  const today = ymd(now)
  const dates = planDates(mess)
  if (!dates.includes(today)) return { state: 'none' }
  if (mess.skips.includes(today)) return { state: 'skipped', date: today }
  const menu = menuFor(mess.diet, now, mess.tier)
  const mins = now.getHours() * 60 + now.getMinutes()
  const slotStart = (s) => { const [t, ap] = [s.split(' ')[0], s.split(' ').pop()]; const [h, m] = t.split(':').map(Number); return ((h % 12) + (ap === 'PM' ? 12 : 0)) * 60 + m }
  const steps = ['Scheduled', 'Being prepared', 'Out for delivery', 'Delivered']
  const stepFor = (start) => (mins < start - 90 ? 0 : mins < start - 20 ? 1 : mins < start + 30 ? 2 : 3)
  const meals = planMeals(mess).map((m) => {
    const slot = MESS_SLOTS[m][mess[m + 'Slot'] ?? 1]
    return { id: m, label: m[0].toUpperCase() + m.slice(1), slot, start: slotStart(slot) }
  })
  const next = meals.find((m) => mins < m.start + 60) || meals[meals.length - 1]
  const tomorrow = menuFor(mess.diet, new Date(now.getTime() + DAY), mess.tier)[meals[0].id]
  return { state: 'ok', meal: next.label, dish: menu[next.id], slot: next.slot, step: stepFor(next.start), steps, ...(mins >= next.start + 60 ? { step: 3, tomorrow } : {}) }
}
