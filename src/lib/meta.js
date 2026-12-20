// Sample display details (rating counts, dish ratings, cost for two), derived from ids so they
// stay the same on every visit. Like the rest of the data, these are made up for the prototype.
import { DISHES } from '../data/mock.js'
import { unitPrice } from './pricing.js'

const hash = (s) => {
  let h = [...s].reduce((x, c) => Math.imul(x ^ c.charCodeAt(0), 16777619), 2166136261)
  h = Math.imul(h ^ (h >>> 15), 2246822507) // mix, so neighbouring ids don't get neighbouring numbers
  return (h ^ (h >>> 13)) >>> 0
}

export const dishesOf = (restaurantId) => DISHES.filter((d) => d.r === restaurantId)

export const ratingCount = (id) => {
  const n = 200 + (hash('r' + id) % 9300)
  return n >= 1000 ? `${(n / 1000).toFixed(1)}K+` : `${Math.floor(n / 100) * 100}+`
}

export const costForTwo = (id) => {
  const prices = dishesOf(id).map((d) => d.price).sort((a, b) => a - b)
  const mid = prices[Math.floor(prices.length / 2)] || 100
  return Math.max(100, Math.round((mid * 2) / 50) * 50)
}

export const dishRating = (id) => ({ stars: (3.8 + (hash(id) % 11) / 10).toFixed(1), count: 12 + (hash('n' + id) % 480) })

const isMain = (d) => (d.course === 'main' ? 1 : 0)
/** The two best-rated dishes of each restaurant (main dishes first) carry the "Bestseller" tag. */
const BEST = new Set(
  [...new Set(DISHES.map((d) => d.r))].flatMap((r) => dishesOf(r).sort((a, b) => isMain(b) - isMain(a) || dishRating(b.id).stars - dishRating(a.id).stars || hash(a.id) - hash(b.id)).slice(0, 2).map((d) => d.id)),
)
export const isBestseller = (id) => BEST.has(id)

export const isPureVeg = (restaurantId) => dishesOf(restaurantId).every((d) => d.diet === 'veg')

export const COURSES = [
  { id: 'main', label: 'Main course' },
  { id: 'snack', label: 'Snacks' },
  { id: 'side', label: 'Sides' },
  { id: 'drink', label: 'Beverages' },
]

export const lowestPrice = (dishes, isStudent) => (dishes.length ? Math.min(...dishes.map((d) => unitPrice(d, isStudent))) : null)
