// Home for regular customers (phone login): a plain food-delivery home page.
import React from 'react'
import { useStore } from '../store.jsx'
import { MindRow, OfferBanners, RestaurantExplorer, TopRestaurants, SearchBar } from '../components/Discover.jsx'

export default function CustomerHome() {
  const { state } = useStore()
  const p = state.profile
  const area = p.homeAddress?.city || p.block
  const hour = new Date().getHours()
  const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
  return (
    <div className="space-y-7 md:space-y-10">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-gray-900 md:text-3xl">{greet}{p.name ? `, ${p.name.split(' ')[0]}` : ''}</h1>
        <SearchBar className="mt-4" />
      </div>
      <OfferBanners />
      <MindRow />
      <hr className="border-gray-200" />
      <TopRestaurants title={`Top restaurants in ${area}`} />
      <hr className="border-gray-200" />
      <RestaurantExplorer short title={`Restaurants with online food delivery in ${area}`} />
    </div>
  )
}
