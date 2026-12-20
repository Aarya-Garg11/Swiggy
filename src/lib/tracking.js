// Live order tracking (simulated). Status, ETA and the rider's position on the
// map are worked out from the time the order was placed. Riders are sample
// people; calls go through a masked number, so no real number is ever shown.
import { sourceById } from '../data/mock.js'

const MIN = 60000

export const RIDERS = [
  { name: 'Ravi K.', rating: 4.8, trips: 1240, vehicle: 'Bike', plate: 'DL 3S •• 4821', langs: 'Hindi, English' },
  { name: 'Imran S.', rating: 4.9, trips: 2015, vehicle: 'Scooter', plate: 'DL 8C •• 1907', langs: 'Hindi, Urdu, English' },
  { name: 'Sunil P.', rating: 4.7, trips: 860, vehicle: 'Bike', plate: 'DL 5S •• 3302', langs: 'Hindi' },
  { name: 'Anjali R.', rating: 4.9, trips: 1530, vehicle: 'E-scooter', plate: 'DL 1E •• 7710', langs: 'Hindi, English' },
  { name: 'Deepak M.', rating: 4.6, trips: 640, vehicle: 'Bicycle', plate: '—', langs: 'Hindi, Punjabi' },
]

const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7)

/** The same order always gets the same rider. */
export function riderFor(order) {
  const r = RIDERS[hash(order.id) % RIDERS.length]
  // Masked relay number (sample): calls connect through Campus, never the rider's own number.
  return { ...r, masked: `+91 80${String(4000 + (hash(order.id + 'm') % 5000)).padStart(4, '0')} ••• ${String(100 + (hash(order.id) % 900))}` }
}

export const STAGES = [
  { key: 'confirmed', label: 'Order confirmed' },
  { key: 'preparing', label: 'Being prepared' },
  { key: 'picked', label: 'Picked up' },
  { key: 'onway', label: 'On the way' },
  { key: 'delivered', label: 'Delivered' },
]

/**
 * Where is this order now?
 * Returns { stage (0–4), stageLabel, eta, minsLeft, arrivesAt, delivered, progress (rider 0→1 along the route), riderAssigned, atRestaurant }
 */
export function trackOrder(order, now = Date.now()) {
  if (order.cancelled) return { stage: 4, stageLabel: 'Cancelled', eta: 0, minsLeft: 0, arrivesAt: order.cancelled.at, delivered: true, cancelled: true, progress: 0, riderAssigned: false, atRestaurant: false }
  const r = sourceById(order.restaurantId)
  const eta = order.rescue ? 12 : r.eta // rescued food is already cooked: no prep time
  const prepEnd = order.rescue ? 2 : Math.max(4, Math.round(eta * 0.5))
  const mins = (now - order.placedAt) / MIN
  const stage = mins >= eta ? 4 : mins >= prepEnd + 1 ? 3 : mins >= prepEnd ? 2 : mins >= 1 ? 1 : 0
  const progress = stage >= 4 ? 1 : stage >= 2 ? Math.min(1, (mins - prepEnd) / (eta - prepEnd)) : 0
  return {
    stage, stageLabel: STAGES[stage].label, eta,
    minsLeft: Math.max(0, Math.ceil(eta - mins)),
    arrivesAt: order.placedAt + eta * MIN,
    delivered: stage === 4,
    progress,
    riderAssigned: mins >= 2 || stage >= 2, // a partner is assigned soon after the order is confirmed
    atRestaurant: stage === 1 && mins >= prepEnd - 1,
  }
}

export const isLive = (order, now = Date.now()) => !trackOrder(order, now).delivered

export const fmtTime = (ms) => new Date(ms).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })
