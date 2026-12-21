import React from 'react'
import { ChevronRight } from 'lucide-react'
import { useStore, go } from '../store.jsx'
import { navItems } from '../components/Layout.jsx'
import { PageHeader, LogoutButton } from '../components/ui.jsx'
import { BudgetMini, PointsMini } from '../components/RightPanel.jsx'

// The things people open most, as big tiles. Everything else is a simple list below.
const TILES = ['orders', 'mess', 'nutrition', 'rewards', 'comfort', 'favourites']

export default function More() {
  const { state } = useStore()
  const items = navItems(state).filter((i) => !['home', 'ai', 'food', 'together'].includes(i.key))
  const tiles = TILES.map((key) => items.find((i) => i.key === key)).filter(Boolean)
  const rest = items.filter((i) => !TILES.includes(i.key))
  const count = state.cart.lines.reduce((s, l) => s + l.qty, 0)
  return (
    <div>
      <PageHeader title="More" />
      <div className="grid grid-cols-3 gap-2.5">
        {tiles.map(({ key, label, icon: Icon, pink }) => (
          <button key={key} onClick={() => go(key)} className="flex min-h-24 flex-col items-center justify-center gap-2 rounded-2xl bg-white px-1 py-3 text-center text-sm font-semibold leading-tight text-gray-900 ring-1 ring-black/5 hover:bg-gray-50">
            <Icon size={24} className={pink ? 'text-pink-500' : 'text-brand'} />{label}
          </button>
        ))}
      </div>
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2"><BudgetMini /><PointsMini /></div>
      <div className="mt-4 divide-y divide-gray-100 overflow-hidden rounded-2xl bg-white ring-1 ring-black/5">
        {rest.map(({ key, label, icon: Icon }) => (
          <button key={key} onClick={() => go(key)} className="flex min-h-14 w-full items-center gap-3 px-4 text-left hover:bg-gray-50">
            <Icon size={20} className="text-brand" />
            <span className="flex-1 font-semibold text-gray-900">{label}</span>
            {key === 'cart' && count > 0 && <span className="rounded-full bg-brand px-2 text-xs font-bold leading-5 text-white">{count}</span>}
            <ChevronRight size={18} className="text-gray-400" />
          </button>
        ))}
      </div>
      <LogoutButton full size="lg" className="mt-4 bg-white ring-1 ring-black/5" />
    </div>
  )
}
