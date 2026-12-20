import React, { useEffect } from 'react'
import { useStore, useRoute } from './store.jsx'
import Layout from './components/Layout.jsx'
import Onboarding from './screens/Onboarding.jsx'
import Home from './screens/Home.jsx'
import Recommender from './screens/Recommender.jsx'
import Restaurants, { RestaurantMenu } from './screens/Restaurants.jsx'
import Mess from './screens/Mess.jsx'
import Together from './screens/Together.jsx'
import Comfort, { PantryIntro } from './screens/Comfort.jsx'
import Cart, { OrderPlaced } from './screens/Cart.jsx'
import Orders from './screens/Orders.jsx'
import Nutrition from './screens/Nutrition.jsx'
import Rewards from './screens/Rewards.jsx'
import Profile from './screens/Profile.jsx'
import More from './screens/More.jsx'
import Support from './screens/Support.jsx'
import { Offers, Favourites, About } from './screens/Extras.jsx'
import CustomerHome from './screens/CustomerHome.jsx'

function Toast() {
  const { state, dispatch } = useStore()
  useEffect(() => {
    if (!state.toast) return
    const t = setTimeout(() => dispatch({ type: 'toast', toast: null }), 3800)
    return () => clearTimeout(t)
  }, [state.toast, dispatch])
  if (!state.toast) return null
  return (
    <div className="pointer-events-none fixed inset-x-0 top-20 z-[60] flex justify-center px-4 lg:top-6" role="status">
      <div key={state.toast.id} className="animate-fadeup max-w-md rounded-2xl bg-gray-900 px-4 py-3 text-sm font-medium text-white shadow-xl">{state.toast.text}</div>
    </div>
  )
}

// A malformed link (e.g. #/food/%) must not crash the app: fall back to the raw text.
const safeDecode = (text) => {
  try { return decodeURIComponent(text) } catch { return text }
}

export default function App() {
  const { state } = useStore()
  const route = useRoute()
  if (!state.profile.onboarded) return <Onboarding />

  const screens = {
    home: <Home />,
    ai: <Recommender key={'ai' + (route.param || '')} initialQuery={route.param ? safeDecode(route.param) : null} />,
    food: <Restaurants key={'food' + (route.param || '')} initialQuery={route.param ? safeDecode(route.param) : ''} />,
    restaurant: <RestaurantMenu key={route.param} id={route.param} />,
    mess: <Mess />,
    together: <Together />,
    comfort: state.profile.comfortCare ? <Comfort /> : <PantryIntro />,
    pantry: state.profile.comfortCare ? <Comfort /> : <PantryIntro />,
    cart: <Cart />,
    order: <OrderPlaced id={route.param} />,
    orders: <Orders />,
    nutrition: <Nutrition />,
    rewards: <Rewards />,
    profile: <Profile />,
    more: <More />,
    offers: <Offers />,
    favourites: <Favourites />,
    about: <About />,
    help: <Support key={'help' + (route.param || '')} orderId={route.param} />,
  }
  // Regular customers (phone login) get a plain food app: student features aren't available.
  const normal = state.profile.accountType === 'normal'
  const STUDENT_ONLY = ['ai', 'mess', 'together', 'comfort', 'pantry', 'nutrition', 'rewards', 'more']
  if (normal) screens.home = <CustomerHome />
  const screen = normal && STUDENT_ONLY.includes(route.name) ? screens.home : screens[route.name] || screens.home
  return (
    <>
      <Layout route={route}>{screen}</Layout>
      <Toast />
    </>
  )
}
