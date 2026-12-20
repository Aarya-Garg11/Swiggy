// Sample order history for the last ~4 months, so "My orders" looks like it does
// after a semester of use. Generated deterministically (same every time), priced
// with the real pricing code, and only from dishes that suit the student's diet.
// It's display-only: it doesn't change budgets, points or the rewards unlock.
import { DISHES, RESTAURANTS } from '../data/mock.js'
import { computeBill } from './pricing.js'
import { checkItem } from './safety.js'

const DAY = 86400000
const rand = (seed) => { let x = seed; return () => (x = (x * 1103515245 + 12345) % 2147483648) / 2147483648 }

export function sampleHistory(profile, now = Date.now()) {
  const r = rand(42)
  const profileNoFast = { ...profile }
  const safe = DISHES.filter((d) => checkItem(d, profileNoFast, false).safe)
  const out = []
  let t = now - 9 * DAY
  for (let i = 0; i < 38 && t > now - 130 * DAY; i++) {
    const rest = RESTAURANTS[Math.floor(r() * RESTAURANTS.length)]
    const pool = safe.filter((d) => d.r === rest.id)
    if (!pool.length) { t -= DAY; continue }
    const main = pool.filter((d) => d.course === 'main')
    const first = (main.length ? main : pool)[Math.floor(r() * (main.length || pool.length))]
    const extra = r() < 0.45 ? pool.filter((d) => d.id !== first.id && d.course !== 'main')[0] : null
    const lines = [{ id: first.id, qty: r() < 0.12 ? 2 : 1 }, ...(extra ? [{ id: extra.id, qty: 1 }] : [])]
    const bill = computeBill({ lines, restaurantId: rest.id, isStudent: true })
    const d = new Date(t)
    const slot = r()
    d.setHours(slot < 0.15 ? 9 : slot < 0.55 ? 13 : slot < 0.85 ? 20 : 23, Math.floor(r() * 4) * 15, 0, 0)
    out.push({
      id: 'h' + i, history: true, restaurantId: rest.id, items: lines,
      originalTotal: bill.originalTotal, itemTotal: bill.itemTotal, couponCode: bill.coupon?.code || null, couponDiscount: bill.couponDiscount,
      deliveryFee: bill.deliveryFee - bill.deliveryWaived, deliveryPaid: bill.deliveryPaid, total: bill.total, pointsEarned: bill.pointsEarned,
      placedAt: d.getTime(), paidVia: r() < 0.8 ? 'upi' : 'cod', rating: r() < 0.5 ? { food: 4 + Math.round(r()) } : undefined,
    })
    t -= (1.5 + r() * 4) * DAY
  }
  return out
}

export const monthKey = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` }
export const monthLabel = (key) => { const [y, m] = key.split('-'); return new Date(+y, +m - 1, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }) }
