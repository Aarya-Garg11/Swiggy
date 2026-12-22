// Browsing sections shared by both home pages and the search page.
import React, { useState } from 'react'
import { ChevronDown, Check, X, SlidersHorizontal, Search, Mic } from 'lucide-react'
import Carousel from './Carousel.jsx'
import { useStore, useDerived, go, isNormalUser } from '../store.jsx'
import { Badge, Btn, Modal, Photo, RestaurantCard, cx } from './ui.jsx'
import { RESTAURANTS, COUPONS, sourceById } from '../data/mock.js'
import { photoUrl, restaurantPhoto } from '../data/photos.js'
import { checkItem } from '../lib/safety.js'
import { dishesOf, isPureVeg, lowestPrice, costForTwo } from '../lib/meta.js'

// Photos for this row live in public/food/mind/ (credits in its credits.json).
const MIND = [
  { label: 'Biryani', photo: 'mind/biryani', q: 'biryani' },
  { label: 'Pizza', photo: 'mind/pizza', q: 'pizza' },
  { label: 'Thali', photo: 'mind/thali', q: 'thali' },
  { label: 'Momos', photo: 'mind/momos', q: 'momo' },
  { label: 'Dosa', photo: 'mind/dosa', q: 'dosa' },
  { label: 'Rolls & wraps', photo: 'mind/rolls', q: 'wrap' },
  { label: 'Healthy bowls', photo: 'mind/bowls', q: 'bowl' },
  { label: 'Pure Jain', photo: 'mind/jain', q: 'jain' },
  { label: 'Poha', photo: 'mind/poha', q: 'poha' },
  { label: 'Punjabi', photo: 'mind/punjabi', q: 'punjabi' },
  { label: 'Maggi', photo: 'mind/maggi', q: 'maggi' },
  { label: 'Desserts', photo: 'mind/desserts', q: 'sweet' },
  { label: 'Chai', photo: 'mind/chai', q: 'chai' },
]

const HINTS = ['biryani', 'pizza', 'momos', 'dosa', 'thali', 'chai', 'paneer', 'desserts']

/** App-style search bar with a rotating "Search for '…'" hint. Opens the search page. */
export function SearchBar({ className }) {
  const [i, setI] = useState(0)
  React.useEffect(() => {
    const t = setInterval(() => setI((x) => (x + 1) % HINTS.length), 2500)
    return () => clearInterval(t)
  }, [])
  return (
    <button onClick={() => go('food')} aria-label="Search for restaurants and food"
      className={cx('flex h-12 w-full items-center gap-3 rounded-xl bg-white px-4 text-left shadow-[0_2px_10px_rgba(40,44,63,.12)] ring-1 ring-gray-200 transition hover:ring-gray-300 md:h-13', className)}>
      <span className="min-w-0 flex-1 truncate text-[15px] text-gray-500">Search for <span key={i} className="animate-fadeup inline-block font-semibold text-gray-700">'{HINTS[i]}'</span></span>
      <Search size={20} className="shrink-0 text-gray-800" />
      <span className="h-6 w-px bg-gray-200" aria-hidden />
      <Mic size={20} className="shrink-0 text-brand" aria-hidden />
    </button>
  )
}

export function MindRow({ title = "What's on your mind?" }) {
  return (
    <Carousel title={title} gap="gap-5 md:gap-7">
      {MIND.map((m) => (
        <button key={m.label} onClick={() => go('food/' + encodeURIComponent(m.q))} className="group w-20 shrink-0 text-center md:w-32">
          <span className="block aspect-square overflow-hidden rounded-full bg-gray-100 shadow-sm ring-1 ring-black/5">
            <img src={photoUrl(m.photo)} alt="" loading="lazy" className="h-full w-full object-cover transition duration-300 group-hover:scale-110" />
          </span>
          <span className="mt-2 block text-[13px] font-semibold leading-tight text-gray-700 md:text-[15px]">{m.label}</span>
        </button>
      ))}
    </Carousel>
  )
}

const BANNERS = [
  { code: 'FLAT30', photo: 'dish/d501', tone: 'from-[#ff5200] to-[#ff8a3d]', to: 'offers' },
  { code: 'FREEDEL', photo: 'dish/d1101', tone: 'from-[#171a29] to-[#43485f]', to: 'offers' },
  { code: 'CAMPUS20', photo: 'dish/d202', tone: 'from-[#0f5132] to-[#1f9d63]', to: 'offers' },
  { code: 'GREEN25', photo: 'bowl', tone: 'from-[#3f6212] to-[#65a30d]', to: 'restaurant/r6' },
  { code: 'SAVE15', photo: 'dish/d901', tone: 'from-[#7c2d12] to-[#dc5b1f]', to: 'offers' },
]

/** Offer banners, built from the real coupon rules so what they promise always works at checkout. */
export function OfferBanners({ title = 'Best offers for you' }) {
  const { isStudent } = useDerived()
  const list = BANNERS.map((b) => ({ ...b, c: COUPONS.find((c) => c.code === b.code) })).filter((b) => b.c && (!b.c.studentOnly || isStudent))
  return (
    <Carousel title={title}>
      {list.map(({ c, photo, tone, to }) => (
        <button key={c.code} onClick={() => go(to)} className={cx('relative flex h-40 w-[19rem] shrink-0 overflow-hidden rounded-3xl bg-gradient-to-r text-left text-white md:h-48 md:w-[25rem]', tone)}>
          <span className="relative z-10 flex w-[58%] flex-col justify-between p-5">
            <span>
              <span className="block text-xl font-black leading-tight md:text-2xl">{c.title.split(' at ')[0]}</span>
              <span className="mt-1 block text-xs text-white/85 md:text-sm">{c.note}</span>
            </span>
            <span className="w-fit rounded-lg bg-white px-3 py-1.5 text-xs font-extrabold tracking-wide text-gray-900">{c.code}</span>
          </span>
          <img src={photoUrl(photo)} alt="" loading="lazy" className="absolute -right-8 top-1/2 h-44 w-44 -translate-y-1/2 rounded-full object-cover ring-8 ring-white/15 md:h-56 md:w-56" />
        </button>
      ))}
    </Carousel>
  )
}

/** Every restaurant with the numbers the cards need, worked out for this person. */
export function useRestaurantRows() {
  const { state } = useStore()
  const d = useDerived()
  const p = state.profile
  return RESTAURANTS.map((r) => {
    const dishes = dishesOf(r.id)
    const safe = dishes.filter((x) => checkItem(x, p, d.isFasting).safe)
    const shown = p.showAll ? dishes : safe
    return { r, dishes, safe, shown, from: lowestPrice(shown, d.isStudent) }
  })
}

export function RestaurantRowCard({ row, className, list }) {
  const { state } = useStore()
  const p = state.profile
  const { r, dishes, safe, from } = row
  return (
    <div className={className}>
      <RestaurantCard r={r} from={from} list={list}
        matchLabel={isNormalUser(p) ? null : safe.length === dishes.length ? 'All dishes suit you' : safe.length ? `${safe.length} of ${dishes.length} dishes suit you` : 'No dishes match Safe Mode'}
        matchTone={safe.length ? 'green' : 'red'}
        badges={p.examMode && (r.eta <= 22 || r.lateNight) ? <Badge tone="purple">📚 Exam pick</Badge> : null} />
    </div>
  )
}

export function TopRestaurants({ title }) {
  const rows = useRestaurantRows().filter((x) => x.shown.length).sort((a, b) => b.r.rating - a.r.rating).slice(0, 8)
  if (!rows.length) return null
  return (
    <Carousel title={title} gap="gap-5 md:gap-8">
      {rows.map((row) => <RestaurantRowCard key={row.r.id} row={row} className="w-60 shrink-0 md:w-[17rem]" />)}
    </Carousel>
  )
}

const SORTS = [
  { id: 'rel', label: 'Relevance (default)' },
  { id: 'fast', label: 'Delivery time', by: (a, b) => a.r.eta - b.r.eta },
  { id: 'rating', label: 'Rating', by: (a, b) => b.r.rating - a.r.rating },
  { id: 'low', label: 'Cost: low to high', by: (a, b) => costForTwo(a.r.id) - costForTwo(b.r.id) },
  { id: 'high', label: 'Cost: high to low', by: (a, b) => costForTwo(b.r.id) - costForTwo(a.r.id) },
]
const FILTERS = [
  { id: 'quick', label: 'Fast delivery', test: (x) => x.r.eta <= 25 },
  { id: 'top', label: 'Ratings 4.3+', test: (x) => x.r.rating >= 4.3 },
  { id: 'veg', label: 'Pure veg', test: (x) => isPureVeg(x.r.id) },
  { id: 'under100', label: 'Dishes under ₹100', test: (x) => x.from !== null && x.from <= 100 },
  { id: 'healthy', label: 'Healthy', test: (x) => x.shown.some((y) => y.tags.includes('healthy')) },
  { id: 'protein', label: 'High protein', test: (x) => x.shown.some((y) => y.protein >= 18) },
  { id: 'late', label: 'Open late', test: (x) => !!x.r.lateNight },
  { id: 'fav', label: 'My favourites', test: (x, favs) => favs.includes(x.r.id) },
]

const PHONE_LIMIT = 6

/** Sort + filter pills and the restaurant grid. `query` narrows it by name, cuisine or dish; `short` starts phones with a few. */
export function RestaurantExplorer({ title, query = '', short }) {
  const [all, setAll] = useState(!short)
  const { state } = useStore()
  const [sort, setSort] = useState('rel')
  const [sorting, setSorting] = useState(false)
  const [on, setOn] = useState(state.profile.examMode ? ['quick'] : [])
  const favs = state.favs || []
  const text = query.trim().toLowerCase()
  const order = SORTS.find((s) => s.id === sort)
  let rows = useRestaurantRows().filter((x) => {
    if (text && ![x.r.name, x.r.tagline, x.r.cuisine, ...x.shown.map((y) => y.name)].some((s) => s.toLowerCase().includes(text))) return false
    return on.every((id) => FILTERS.find((f) => f.id === id).test(x, favs))
  })
  if (order.by) rows = [...rows].sort(order.by)
  rows = [...rows].sort((a, b) => (b.shown.length > 0) - (a.shown.length > 0))
  const pill = 'inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-semibold shadow-sm ring-1 transition'
  return (
    <section>
      <h2 className="text-xl font-extrabold tracking-tight text-gray-900 md:text-2xl">{typeof title === 'function' ? title(rows.length) : title}</h2>
      <div className="no-scrollbar -mx-4 mt-4 flex gap-2.5 overflow-x-auto px-4 py-1 md:mx-0 md:flex-wrap md:px-0.5">
        <button onClick={() => setSorting(true)} className={cx(pill, sort === 'rel' ? 'bg-white text-gray-800 ring-gray-200 hover:ring-gray-400' : 'bg-gray-100 text-gray-900 ring-gray-700')}>
          <SlidersHorizontal size={15} /> {sort === 'rel' ? 'Sort by' : order.label} <ChevronDown size={15} />
        </button>
        {FILTERS.map((f) => {
          const active = on.includes(f.id)
          return (
            <button key={f.id} aria-pressed={active} onClick={() => setOn((x) => (active ? x.filter((y) => y !== f.id) : [...x, f.id]))}
              className={cx(pill, active ? 'bg-gray-100 text-gray-900 ring-gray-700' : 'bg-white text-gray-800 ring-gray-200 hover:ring-gray-400')}>
              {f.label}{active && <X size={14} />}
            </button>
          )
        })}
      </div>
      <div className="mt-4 grid grid-cols-1 gap-x-8 gap-y-5 sm:mt-6 sm:grid-cols-2 sm:gap-y-9 @3xl:grid-cols-3 @5xl:grid-cols-4">
        {rows.map((row, i) => <RestaurantRowCard key={row.r.id} row={row} list className={!all && i >= PHONE_LIMIT ? 'hidden sm:block' : undefined} />)}
      </div>
      {!all && rows.length > PHONE_LIMIT && <Btn variant="outline" size="lg" className="mt-5 w-full sm:hidden" onClick={() => setAll(true)}>Show all {rows.length} restaurants</Btn>}
      {!rows.length && (
        <div className="rounded-3xl bg-gray-50 px-6 py-12 text-center">
          <div className="text-lg font-extrabold text-gray-900">No restaurants match</div>
          <p className="mt-1 text-sm text-gray-600">{on.includes('fav') && !favs.length ? 'Tap the heart on a restaurant to save it here.' : 'Try removing a filter or searching for something else.'}</p>
          {on.length > 0 && <Btn variant="outline" className="mt-4" onClick={() => setOn([])}>Clear filters</Btn>}
        </div>
      )}
      {sorting && (
        <Modal title="Sort by" onClose={() => setSorting(false)}>
          <div className="divide-y divide-gray-100">
            {SORTS.map((s) => (
              <button key={s.id} onClick={() => { setSort(s.id); setSorting(false) }} aria-pressed={sort === s.id} className="flex min-h-12 w-full items-center justify-between text-left font-semibold text-gray-800 hover:text-brand">
                {s.label}{sort === s.id && <Check size={18} className="text-brand" />}
              </button>
            ))}
          </div>
        </Modal>
      )}
    </section>
  )
}

export const couponRestaurant = (c) => (c.restaurantId ? sourceById(c.restaurantId) : null)

/** Photo for a coupon: its restaurant if it has one, otherwise the banner photo. */
export function CouponThumb({ c, className }) {
  const r = couponRestaurant(c)
  const banner = BANNERS.find((b) => b.code === c.code)
  return <Photo src={r ? restaurantPhoto(r.id) : banner && photoUrl(banner.photo)} emoji="🏷️" className={className} />
}
