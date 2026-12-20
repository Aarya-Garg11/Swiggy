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
    <footer className="mt-14 border-t border-gray-200 bg-[#f0f0f5] text-gray-700">
      <div className="mx-auto grid max-w-[1200px] grid-cols-2 gap-8 px-4 py-10 md:grid-cols-4 md:px-8">
        <div className="col-span-2 md:col-span-1">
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
      <div className="border-t border-gray-300/70">
        <p className="mx-auto max-w-[1200px] px-4 py-5 text-xs leading-relaxed text-gray-600 md:px-8">Campus is a student concept project, not a real delivery service, and isn't affiliated with Swiggy. Restaurants, prices and ratings are sample data, and payments are simulated.</p>
      </div>
    </footer>
  )
}
