import React from 'react'
import { go, useStore, isNormalUser } from '../store.jsx'
import { Wordmark } from './ui.jsx'

export default function Footer() {
  const { state } = useStore()
  const normal = isNormalUser(state.profile)
  const cols = [
    { title: 'Order', links: [['Restaurants', 'food'], ['Offers', 'offers'], ['Favourites', 'favourites'], ['My orders', 'orders']] },
    ...(normal ? [] : [{ title: 'For students', links: [['AI Picks', 'ai'], ['Order Together', 'together'], ['Campus Mess', 'mess'], ['Nutrition', 'nutrition'], ['Rewards', 'rewards']] }]),
    { title: 'Help', links: [['Help & support', 'help'], ['Account', 'profile'], ['About this project', 'about']] },
  ]
  return (
    <footer className="mt-8 border-t md:mt-14 border-gray-200 bg-[#f0f0f5] text-gray-700">
      <div className="mx-auto hidden max-w-[1200px] gap-8 px-4 py-10 md:grid md:grid-cols-4 md:px-8">
        <div className="col-span-1">
          <Wordmark />
          <p className="mt-3 max-w-xs text-sm leading-relaxed">Food delivery designed around student life: budgets, diets, hostels and exams.</p>
        </div>
        {cols.map((c) => (
          <div key={c.title}>
            <h3 className="font-bold text-gray-900">{c.title}</h3>
            <ul className="mt-2">{c.links.map(([label, to]) => <li key={to}><button onClick={() => go(to)} className="min-h-9 text-left text-sm hover:text-brand">{label}</button></li>)}</ul>
          </div>
        ))}
      </div>
      {/* Phones already have tabs for most of this, so only the leftovers are listed. */}
      <div className="flex flex-wrap justify-center gap-x-6 px-4 pt-3 md:hidden">
        {[['Offers', 'offers'], ['Favourites', 'favourites'], ['About', 'about']].map(([label, to]) => <button key={to} onClick={() => go(to)} className="min-h-11 px-1 text-sm font-semibold">{label}</button>)}
      </div>
      <div className="border-gray-300/70 md:border-t">
        <p className="mx-auto max-w-[1200px] px-4 pb-5 pt-2 text-xs md:pt-5 leading-relaxed text-gray-600 md:px-8">Campus is a student concept project, not a real delivery service, and isn't affiliated with Swiggy. Restaurants, prices and ratings are sample data, and payments are simulated.</p>
      </div>
    </footer>
  )
}
