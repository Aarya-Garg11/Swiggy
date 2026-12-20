// ─────────────────────────────────────────────────────────────
// Deterministic price, coupon and points math.
// Everything money-related in the app goes through these functions —
// nothing is ever estimated by free text or an AI model.
// ─────────────────────────────────────────────────────────────
import { COUPONS, itemById, sourceById, DEFAULT_REWARDS_CONFIG } from '../data/mock.js'

/** Unit price a shopper pays before coupons (student price if verified). */
export function unitPrice(item, isStudent) {
  const src = sourceById(item.r)
  const pct = isStudent ? src?.studentDiscount || 0 : 0
  return Math.round((item.price * (100 - pct)) / 100)
}

/** Check one coupon against a cart. Returns the discount on items and whether delivery is waived. */
export function evaluateCoupon(coupon, { itemTotal, restaurantId, isStudent, deliveryFee }) {
  if (!coupon) return { eligible: false, reason: 'No coupon', discount: 0, deliveryWaived: 0 }
  if (coupon.studentOnly && !isStudent) return { eligible: false, reason: 'Verify your college email to unlock', discount: 0, deliveryWaived: 0 }
  if (coupon.restaurantId && coupon.restaurantId !== restaurantId) return { eligible: false, reason: `Only at ${sourceById(coupon.restaurantId)?.name}`, discount: 0, deliveryWaived: 0 }
  if (itemTotal < coupon.minOrder) return { eligible: false, reason: `Add ₹${coupon.minOrder - itemTotal} more to unlock`, discount: 0, deliveryWaived: 0 }
  if (coupon.type === 'percent') {
    const d = Math.min(Math.floor((itemTotal * coupon.value) / 100), coupon.maxDiscount ?? Infinity)
    return { eligible: true, reason: '', discount: d, deliveryWaived: 0 }
  }
  if (coupon.type === 'flat') return { eligible: true, reason: '', discount: Math.min(coupon.value, itemTotal), deliveryWaived: 0 }
  if (coupon.type === 'freeDelivery') return { eligible: true, reason: '', discount: 0, deliveryWaived: deliveryFee }
  return { eligible: false, reason: 'Unknown coupon', discount: 0, deliveryWaived: 0 }
}

/** Pick the coupon that saves the most (items + delivery). Ties → first in list. */
export function bestCoupon(ctx) {
  let best = null
  let bestSave = 0
  for (const c of COUPONS) {
    const ev = evaluateCoupon(c, ctx)
    const save = ev.discount + ev.deliveryWaived
    if (ev.eligible && save > bestSave) { best = c; bestSave = save }
  }
  return best
}

/**
 * Full bill for a cart.
 * @param lines        [{ id, qty }]
 * @param restaurantId source id
 * @param isStudent    verified student → student prices + student coupons
 * @param couponCode   'auto' | code | null
 * @param splitWays    people sharing the delivery fee (Order Together)
 * @param usePoints    redeem points (only if unlocked)
 * @param pointsBalance available points
 * @param pointsUnlocked whether redemption is unlocked
 */
export function computeBill({ lines, restaurantId, isStudent, couponCode = 'auto', splitWays = 1, usePoints = false, pointsBalance = 0, pointsUnlocked = false, config = DEFAULT_REWARDS_CONFIG }) {
  const src = sourceById(restaurantId)
  const rows = lines.map((l) => {
    const item = itemById(l.id)
    const unit = unitPrice(item, isStudent)
    return { item, qty: l.qty, unit, line: unit * l.qty, original: item.price * l.qty }
  })
  const originalTotal = rows.reduce((s, r) => s + r.original, 0)
  const itemTotal = rows.reduce((s, r) => s + r.line, 0)
  const studentSavings = originalTotal - itemTotal
  const deliveryFee = src ? src.deliveryFee : 0
  const ctx = { itemTotal, restaurantId, isStudent, deliveryFee }

  const coupon = couponCode === 'auto' ? bestCoupon(ctx) : COUPONS.find((c) => c.code === couponCode) || null
  const ev = evaluateCoupon(coupon, ctx)
  const applied = ev.eligible ? coupon : null
  const couponDiscount = ev.eligible ? ev.discount : 0
  const feeAfterCoupon = ev.eligible ? deliveryFee - ev.deliveryWaived : deliveryFee
  const deliveryPaid = splitFee(feeAfterCoupon, splitWays)

  const beforePoints = itemTotal - couponDiscount + deliveryPaid
  const pts = pointsRedemption({ usePoints: usePoints && pointsUnlocked, balance: pointsBalance, payable: beforePoints, config })
  const total = beforePoints - pts.discount
  return {
    rows, originalTotal, itemTotal, studentSavings, deliveryFee, coupon: applied,
    couponTried: coupon, couponReason: ev.reason, couponDiscount,
    deliveryWaived: ev.eligible ? ev.deliveryWaived : 0, deliveryPaid, splitWays,
    beforePoints, pointsUsed: pts.points, pointsDiscount: pts.discount, total,
    totalSavings: originalTotal + deliveryFee - total,
    pointsEarned: pointsForOrder(total, config),
  }
}

/** Equal split of a delivery fee, to the nearest rupee (₹40 → ₹20 → ₹13). */
export function splitFee(fee, ways) {
  return Math.round(fee / Math.max(1, ways))
}

/** Earning: points = order value / 10, rounded down. ₹200 → 20 points. */
export function pointsForOrder(orderValue, config = DEFAULT_REWARDS_CONFIG) {
  return Math.floor(Math.max(0, orderValue) / config.rupeesPerPoint)
}

/** Value: rupees = points / 10. 20 points → ₹2. */
export function pointsToRupees(points, config = DEFAULT_REWARDS_CONFIG) {
  return points / config.pointsPerRupee
}

/** Redemption uses points in whole-rupee blocks (10 points = ₹1), never more than the bill. */
export function pointsRedemption({ usePoints, balance, payable, config = DEFAULT_REWARDS_CONFIG }) {
  if (!usePoints || balance <= 0 || payable <= 0) return { points: 0, discount: 0 }
  const rupees = Math.min(Math.floor(balance / config.pointsPerRupee), Math.floor(payable))
  return { points: rupees * config.pointsPerRupee, discount: rupees }
}

export const fmt = (n) => {
  const v = Math.round(n * 100) / 100
  return '₹' + (Number.isInteger(v) ? v.toLocaleString('en-IN') : v.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }))
}

/** Cancelled-but-ready food: fixed % off the menu price, rounded to the nearest rupee. */
export function rescuePrice(dish, deal) {
  return Math.round((dish.price * (100 - deal.off)) / 100)
}
