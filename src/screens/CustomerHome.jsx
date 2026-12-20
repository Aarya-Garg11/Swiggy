// Home for regular customers (phone login): a plain food-delivery home page.
import React, { useState } from 'react'
import { Search } from 'lucide-react'
import { useStore, useDerived, go } from '../store.jsx'
import { RestaurantCard, Chip, cx } from '../components/ui.jsx'
import { RESTAURANTS, DISHES, COUPONS } from '../data/mock.js'
import { unitPrice } from '../lib/pricing.js'
import { CUISINE_TILES } from './Home.jsx'

const SORTS = [
  { id: 'rel', label: 'Relevance' },
  { id: 'fast', label: 'Fast delivery' },
  { id: 'rating', label: 'Rating 4.3+' },
  { id: 'veg', label: 'Pure veg' },
  { id: 'cheap', label: 'Less than ₹150' },
]

export default function CustomerHome() {
  const { state } = useStore()
  const d = useDerived()
  const [q, setQ] = useState('')
  const [sort, setSort] = useState('rel')
  const offers = COUPONS.filter((c) => !c.studentOnly)
  const hour = new Date().getHours()
  const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
  let list = RESTAURANTS.map((r) => {
    const dishes = DISHES.filter((x) => x.r === r.id)
    return { r, from: Math.min(...dishes.map((x) => unitPrice(x, d.isStudent))), veg: dishes.every((x) => x.diet === 'veg') }
  })
  if (sort === 'fast') list = [...list].sort((a, b) => a.r.eta - b.r.eta)
  if (sort === 'rating') list = list.filter((x) => x.r.rating >= 4.3).sort((a, b) => b.r.rating - a.r.rating)
  if (sort === 'veg') list = list.filter((x) => x.veg)
  if (sort === 'cheap') list = list.filter((x) => x.from < 150)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-gray-900 md:text-3xl">{greet}{state.profile.name ? `, ${state.profile.name.split(' ')[0]}` : ''} 👋</h1>
        <p className="text-sm text-gray-600">What would you like to eat today?</p>
      </div>
      <form onSubmit={(e) => { e.preventDefault(); go('food/' + encodeURIComponent(q.trim())) }} className="flex items-center rounded-2xl border border-gray-300 bg-white shadow-sm focus-within:border-brand">
        <Search size={20} className="ml-4 shrink-0 text-gray-500" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder='Search for "biryani", "pizza", "dosa"…' aria-label="Search restaurants and dishes" className="h-13 min-h-12 w-full rounded-2xl px-3 outline-none" />
      </form>

      <section>
        <h2 className="text-lg font-extrabold text-gray-900">Offers for you</h2>
        <div className="no-scrollbar -mx-1 mt-2 flex gap-3 overflow-x-auto px-1 pb-1">
          {offers.map((c, i) => (
            <div key={c.code} className={cx('w-64 shrink-0 rounded-2xl p-4 text-white shadow-sm', ['bg-gradient-to-br from-brand to-orange-600', 'bg-gradient-to-br from-violet-600 to-indigo-600', 'bg-gradient-to-br from-emerald-600 to-teal-600', 'bg-gradient-to-br from-rose-500 to-pink-600'][i % 4])}>
              <div className="text-lg font-black uppercase leading-tight">{c.title}</div>
              <div className="mt-1 text-xs text-white/90">{c.note}</div>
              <div className="mt-3 inline-block rounded-md border border-dashed border-white/70 px-2 py-0.5 text-xs font-bold tracking-wider">{c.code}</div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-lg font-extrabold text-gray-900">What's on your mind?</h2>
        <div className="no-scrollbar -mx-1 mt-2 flex gap-3 overflow-x-auto px-1 pb-1">
          {CUISINE_TILES.filter((c) => c.q !== 'late').map((c) => (
            <button key={c.label} onClick={() => go('food/' + c.q)} className="flex w-20 shrink-0 flex-col items-center gap-1.5">
              <span className="grid h-16 w-16 place-items-center rounded-full bg-gradient-to-br from-orange-50 to-amber-100 text-3xl ring-1 ring-orange-100 transition hover:scale-105" aria-hidden>{c.emoji}</span>
              <span className="text-xs font-semibold leading-tight text-gray-700">{c.label}</span>
            </button>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-lg font-extrabold text-gray-900">Restaurants to explore</h2>
        <div className="no-scrollbar -mx-1 mt-2 flex gap-2 overflow-x-auto px-1">{SORTS.map((x) => <Chip key={x.id} active={sort === x.id} onClick={() => setSort(sort === x.id ? 'rel' : x.id)}>{x.label}</Chip>)}</div>
        <div className="mt-4 grid grid-cols-1 gap-x-4 gap-y-6 @lg:grid-cols-2 @4xl:grid-cols-3">
          {list.map(({ r, from }) => <RestaurantCard key={r.id} r={r} from={from} />)}
        </div>
        {!list.length && <p className="mt-4 text-sm text-gray-600">No restaurants match this filter.</p>}
      </section>
    </div>
  )
}
