import React, { createContext, useContext, useEffect, useMemo, useReducer, useState } from 'react'
import { DEFAULT_REWARDS_CONFIG, sampleNearbyGroups, sampleRescueDeals, sourceById, itemById, RESCUE_DELIVERY } from './data/mock.js'
import { fastingToday } from './lib/safety.js'
import { DEFAULT_ADDRESS } from './data/places.js'
import { splitFee, pointsForOrder, rescuePrice } from './lib/pricing.js'

const KEY = 'campus-prototype-v1'
const DAY = 86400000

export function weekStart(now = Date.now()) {
  const d = new Date(now)
  d.setHours(0, 0, 0, 0)
  const offset = (d.getDay() + 6) % 7 // Monday = 0
  return d.getTime() - offset * DAY
}

/** A brand-new account: nothing ordered, nothing spent, no points. */
function freshState() {
  const now = Date.now()
  return {
    profile: {
      onboarded: false, email: '', verified: false, name: '',
      diet: 'veg', allergies: [], fasting: [], block: 'Hostel B', weeklyBudget: 1200, address: { ...DEFAULT_ADDRESS },
      showAll: false, comfortCare: false, examMode: false,
    },
    fastingOverride: null,
    cart: { restaurantId: null, lines: [], couponCode: 'auto', usePoints: false, discreet: true, joinGroupId: null, gift: null },
    orders: [],
    points: { balance: 0, history: [] },
    mess: null,
    groups: [],               // groups you host
    nearby: sampleNearbyGroups(now),
    rescue: sampleRescueDeals(now), // cancelled-but-ready food
    rewardsConfig: DEFAULT_REWARDS_CONFIG,
    streakClaimedWeek: null,
    lastOrderId: null,
    favs: [],                 // saved restaurant ids
    accounts: {},             // other people who signed in on this device, by accountKey
    toast: null,
  }
}

/** Who a profile belongs to, so people sharing a device don't see each other's orders. */
export const accountKey = (p) => (p?.accountType === 'normal' ? 'phone:' + p.phone : p?.accountType === 'student' || p?.email ? 'student:' + (p.email || 'guest').trim().toLowerCase() : null)

/** Saved profile for an account on this device, or null if it's new here. */
export const savedProfile = (state, key) => (accountKey(state.profile) === key ? state.profile : state.accounts?.[key]?.profile || null)

const PERSONAL = ['profile', 'fastingOverride', 'cart', 'orders', 'points', 'mess', 'groups', 'streakClaimedWeek', 'lastOrderId', 'favs']
const personal = (state) => Object.fromEntries(PERSONAL.map((k) => [k, state[k]]))

/** Earlier versions started everyone with two sample orders. Remove those and their points. */
function withoutSamples(s) {
  if (!s.orders?.some((o) => o.sample) && !s.points?.history?.some((h) => h.sample)) return s
  const given = s.points.history.filter((h) => h.sample).reduce((sum, h) => sum + h.delta, 0)
  return {
    ...s,
    orders: s.orders.filter((o) => !o.sample),
    points: { balance: Math.max(0, s.points.balance - given), history: s.points.history.filter((h) => !h.sample) },
  }
}

function load() {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const s = withoutSamples(JSON.parse(raw))
      const now = Date.now()
      // Sample nearby orders are time-boxed; bring fresh ones back if they've all expired.
      const nearby = s.nearby?.some((g) => g.expiresAt > now) ? s.nearby : sampleNearbyGroups(now)
      const rescue = s.rescue?.some((x) => x.expiresAt > now && !x.claimed) ? s.rescue : sampleRescueDeals(now)
      // Older saved data has only a hostel name: give it a full address.
      const profile = s.profile && !s.profile.address ? { ...s.profile, address: { ...DEFAULT_ADDRESS, hostel: s.profile.block || DEFAULT_ADDRESS.hostel } } : s.profile
      return { ...freshState(), ...s, profile, nearby, rescue, toast: null }
    }
  } catch { /* ignore */ }
  return freshState()
}

const uid = () => Math.random().toString(36).slice(2, 8)

function addPoints(state, delta, label) {
  return {
    ...state.points,
    balance: Math.max(0, state.points.balance + delta),
    history: [{ id: uid(), label, delta, at: Date.now() }, ...state.points.history],
  }
}

function reducer(state, a) {
  switch (a.type) {
    case 'profile':
      return { ...state, profile: { ...state.profile, ...a.patch } }
    case 'fastingOverride':
      return { ...state, fastingOverride: a.value === null ? null : { date: new Date().toDateString(), value: a.value } }
    case 'toast':
      return { ...state, toast: a.toast ? { id: uid(), ...a.toast } : null }

    case 'fav/toggle': {
      const favs = state.favs || []
      const on = favs.includes(a.id)
      return { ...state, favs: on ? favs.filter((x) => x !== a.id) : [...favs, a.id], toast: { id: uid(), text: on ? 'Removed from favourites' : 'Added to favourites' } }
    }

    case 'cart/add': {
      const c = state.cart
      const same = c.restaurantId === a.restaurantId
      const lines = same ? [...c.lines] : []
      const i = lines.findIndex((l) => l.id === a.id)
      if (i >= 0) lines[i] = { ...lines[i], qty: lines[i].qty + 1 }
      else lines.push({ id: a.id, qty: 1 })
      return { ...state, cart: { ...c, restaurantId: a.restaurantId, lines, joinGroupId: same ? c.joinGroupId : null, couponCode: same ? c.couponCode : 'auto', note: same ? c.note : '' } }
    }
    case 'cart/qty': {
      const lines = state.cart.lines.map((l) => (l.id === a.id ? { ...l, qty: l.qty + a.delta } : l)).filter((l) => l.qty > 0)
      return { ...state, cart: lines.length ? { ...state.cart, lines } : { ...state.cart, lines, restaurantId: null, joinGroupId: null } }
    }
    case 'cart/set':
      return { ...state, cart: { ...state.cart, joinGroupId: null, couponCode: 'auto', note: '', ...a.cart } }
    case 'cart/patch':
      return { ...state, cart: { ...state.cart, ...a.patch } }
    case 'cart/clear':
      return { ...state, cart: { ...state.cart, restaurantId: null, lines: [], couponCode: 'auto', usePoints: false, joinGroupId: null } }

    case 'order/place': {
      const { bill } = a
      const id = a.id || 'o' + uid()
      const isCare = state.cart.restaurantId === 'care'
      const liveGroup = state.cart.joinGroupId && state.nearby.find((g) => g.id === state.cart.joinGroupId && g.expiresAt > Date.now())
      const order = {
        id, restaurantId: state.cart.restaurantId, items: state.cart.lines,
        originalTotal: bill.originalTotal, itemTotal: bill.itemTotal, couponCode: bill.coupon?.code || null,
        couponDiscount: bill.couponDiscount, deliveryFee: bill.deliveryFee - bill.deliveryWaived, deliveryPaid: bill.deliveryPaid,
        pointsUsed: bill.pointsUsed, pointsDiscount: bill.pointsDiscount, total: bill.total, pointsEarned: bill.pointsEarned,
        placedAt: Date.now(), kindCare: isCare, discreet: isCare && state.cart.discreet, joinedGroupId: liveGroup ? liveGroup.id : null,
        paidVia: a.paidVia || 'upi', payRef: a.payRef || null,
        note: state.cart.note?.trim() || null,
        // Period Pantry gift: delivered to someone else's hostel. Her phone number is never collected;
        // the rider calls the sender, who lets her know.
        gift: isCare && state.cart.gift ? { ...state.cart.gift } : null,
      }
      let points = state.points
      if (bill.pointsUsed) points = addPoints({ ...state, points }, -bill.pointsUsed, `Redeemed on order (${'₹' + bill.pointsDiscount} off)`)
      points = addPoints({ ...state, points }, bill.pointsEarned, isCare && order.discreet ? 'Order (discreet)' : `Order at ${sourceById(order.restaurantId).name}`)
      let nearby = state.nearby
      if (liveGroup) {
        nearby = nearby.map((g) => (g.id === liveGroup.id ? { ...g, participants: [...g.participants, { label: 'You', me: true }] } : g))
      }
      return {
        ...state, orders: [order, ...state.orders], points, nearby, lastOrderId: id,
        cart: { restaurantId: null, lines: [], couponCode: 'auto', usePoints: false, discreet: state.cart.discreet, joinGroupId: null, gift: null },
      }
    }

    case 'rescue/claim': {
      // Buy a cancelled-but-ready dish. Fixed deal price + flat delivery; no coupons or points redemption.
      const deal = state.rescue.find((x) => x.id === a.dealId)
      if (!deal || deal.claimed || deal.expiresAt <= Date.now()) return { ...state, toast: { id: uid(), text: 'Sorry, that one just went. Try another deal.' } }
      const dish = itemById(deal.dishId)
      const price = rescuePrice(dish, deal)
      const total = price + RESCUE_DELIVERY
      const earned = pointsForOrder(total, state.rewardsConfig)
      const order = {
        id: a.id, restaurantId: dish.r, items: [{ id: dish.id, qty: 1 }], originalTotal: dish.price, itemTotal: price,
        couponCode: null, couponDiscount: 0, deliveryFee: RESCUE_DELIVERY, deliveryPaid: RESCUE_DELIVERY, pointsUsed: 0, pointsDiscount: 0,
        total, pointsEarned: earned, placedAt: Date.now(), kindCare: false, discreet: false, joinedGroupId: null, rescue: true,
        paidVia: a.paidVia || 'upi', payRef: a.payRef || null,
      }
      const points = addPoints(state, earned, `Rescued meal from ${sourceById(dish.r).name}`)
      return { ...state, orders: [order, ...state.orders], points, lastOrderId: order.id, rescue: state.rescue.map((x) => (x.id === deal.id ? { ...x, claimed: true } : x)) }
    }
    case 'order/advance': // demo: move an order forward in time
      return { ...state, orders: state.orders.map((o) => (o.id === a.id ? { ...o, placedAt: o.placedAt - a.mins * 60000 } : o)) }
    case 'order/rate':
      return { ...state, orders: state.orders.map((o) => (o.id === a.id ? { ...o, rating: { ...o.rating, ...a.rating } } : o)) }

    case 'rescue/refresh':
      return { ...state, rescue: sampleRescueDeals(Date.now()) }

    case 'group/open': {
      const o = state.orders.find((x) => x.id === a.orderId)
      const r = sourceById(o.restaurantId)
      const g = {
        id: 'g' + uid(), orderId: o.id, restaurantId: o.restaurantId, hostLabel: `A student from ${state.profile.block}`,
        openedAt: Date.now(), expiresAt: Date.now() + 10 * 60000, baseFee: r.deliveryFee, hostPaid: o.deliveryPaid,
        participants: [{ label: 'You (host)', host: true, me: true }], closed: false,
      }
      return { ...state, groups: [g, ...state.groups.filter((x) => x.orderId !== o.id)] }
    }
    case 'group/close':
      return { ...state, groups: state.groups.map((g) => (g.id === a.id ? { ...g, closed: true } : g)) }
    case 'group/joinSim': {
      // A different (simulated) student joins the group you host.
      const g = state.groups.find((x) => x.id === a.id)
      if (!g) return state
      const groups = state.groups.map((x) => (x.id === a.id ? { ...x, participants: [...x.participants, { label: `A student from ${a.block}`, amount: a.amount, items: a.items }] } : x))
      const bonus = state.rewardsConfig.orderTogetherHostBonus
      const newShare = splitFee(g.baseFee, g.participants.length + 1)
      return {
        ...state, groups,
        points: addPoints(state, bonus, `Host bonus · a student joined your ${sourceById(g.restaurantId).name} order`),
        toast: { id: uid(), text: `A student from ${a.block} joined · your delivery share is now ₹${newShare} · +${bonus} pts` },
      }
    }
    case 'nearby/refresh':
      return { ...state, nearby: sampleNearbyGroups(Date.now()) }

    case 'mess/subscribe':
      return { ...state, mess: a.mess }
    case 'mess/patch':
      return { ...state, mess: { ...state.mess, ...a.patch } }
    case 'mess/toggleSkip': {
      const skips = state.mess.skips.includes(a.date) ? state.mess.skips.filter((d) => d !== a.date) : [...state.mess.skips, a.date]
      return { ...state, mess: { ...state.mess, skips } }
    }
    case 'mess/renew': {
      const bonus = state.rewardsConfig.messRenewalBonus
      return { ...state, mess: { ...state.mess, renewed: (state.mess.renewed || 0) + 1 }, points: addPoints(state, bonus, 'Mess renewal bonus'), toast: { id: uid(), text: `Mess renewed for next month · +${bonus} bonus points` } }
    }
    case 'mess/cancel':
      return { ...state, mess: null }

    case 'rewards/claimStreak': {
      const bonus = state.rewardsConfig.healthyStreakBonus
      return { ...state, streakClaimedWeek: weekStart(), points: addPoints(state, bonus, 'Healthy-meal streak bonus') }
    }
    case 'rewards/config':
      return { ...state, rewardsConfig: { ...state.rewardsConfig, ...a.patch } }

    case 'signin': {
      // New people start from zero; returning people get their own orders, points and address back.
      const key = accountKey(a.profile)
      const current = accountKey(state.profile)
      if (key === current && !a.fresh) return { ...state, profile: { ...state.profile, ...a.profile } }
      const accounts = { ...state.accounts }
      if (current && current !== key) accounts[current] = personal(state)
      const saved = a.fresh ? null : accounts[key]
      delete accounts[key]
      const blank = freshState()
      return { ...blank, ...saved, accounts, rewardsConfig: state.rewardsConfig, profile: { ...blank.profile, ...saved?.profile, ...a.profile } }
    }
    case 'logout':
      // Back to sign-in. Orders, points, mess plan and preferences are kept for next sign-in.
      return { ...state, profile: { ...state.profile, onboarded: false, verified: false }, toast: null }
    case 'order/support': {
      // Log a support request on the order; a refund (simulated) comes back as a credit on the order.
      const orders = state.orders.map((o) => (o.id === a.id ? { ...o, support: [...(o.support || []), { ...a.entry, at: Date.now() }], refunded: (o.refunded || 0) + (a.entry.refund || 0) } : o))
      return { ...state, orders }
    }
    case 'order/cancel': {
      const o = state.orders.find((x) => x.id === a.id)
      if (!o || o.cancelled) return state
      // Full refund (simulated); points earned on it are taken back and points spent are returned.
      let points = addPoints(state, -(o.pointsEarned || 0), 'Order cancelled')
      if (o.pointsUsed) points = addPoints({ ...state, points }, o.pointsUsed, 'Points returned (cancelled order)')
      return { ...state, points, orders: state.orders.map((x) => (x.id === a.id ? { ...x, cancelled: { at: Date.now(), reason: a.reason }, refunded: x.total } : x)) }
    }
    case 'reset':
      return freshState()
    default:
      return state
  }
}

const Ctx = createContext(null)

export function StoreProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, load)
  useEffect(() => {
    const { toast, ...rest } = state
    try { localStorage.setItem(KEY, JSON.stringify(rest)) } catch { /* ignore */ }
  }, [state])
  return <Ctx.Provider value={{ state, dispatch }}>{children}</Ctx.Provider>
}

export function useStore() {
  return useContext(Ctx)
}

/** Derived values used across many screens. */
export function useDerived() {
  const { state } = useStore()
  return useMemo(() => {
    const ws = weekStart()
    const real = state.orders
    const spent = real.filter((o) => o.placedAt >= ws).reduce((s, o) => s + o.total - (o.refunded || 0), 0)
    const budget = state.profile.weeklyBudget || 0
    const left = Math.max(0, budget - spent)
    const today = new Date()
    const daysLeft = 7 - ((today.getDay() + 6) % 7) // incl. today
    const completed = state.orders.filter((o) => !o.cancelled).length
    const unlockAt = state.rewardsConfig.unlockAfterOrders
    return {
      spent, budget, left, daysLeft, perDay: daysLeft ? Math.floor(left / daysLeft) : left,
      completed, unlockAt, unlocked: completed >= unlockAt,
      isStudent: state.profile.verified,
      isFasting: state.profile.accountType === 'normal' ? false : fastingToday(state),
    }
  }, [state.orders, state.profile, state.rewardsConfig, state.fastingOverride])
}

/** Re-render every `ms` (for countdowns). */
export function useNow(ms = 1000) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms)
    return () => clearInterval(t)
  }, [ms])
  return now
}

// ── Tiny hash router ───────────────────────────────────────
export function useRoute() {
  const parse = () => {
    const h = window.location.hash.replace(/^#\/?/, '')
    const [name, ...rest] = h.split('/')
    return { name: name || 'home', param: rest.join('/') || null }
  }
  const [route, setRoute] = useState(parse)
  useEffect(() => {
    const on = () => { setRoute(parse()); window.scrollTo({ top: 0 }) }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return route
}
// In-app navigation depth, so Back never leaves the app (e.g. after opening a link directly).
let depth = 0
/** Signed in with a phone number as a regular customer (no student features). */
export const isNormalUser = (profile) => profile?.accountType === 'normal'

export const go = (path) => { if (window.location.hash !== '#/' + path) depth++; window.location.hash = '/' + path }
/** Back: to the previous screen in the app, or a sensible parent screen. */
export const goBack = (fallback = 'home') => {
  if (depth > 0) { depth--; window.history.back() } else window.location.hash = '/' + fallback
}
