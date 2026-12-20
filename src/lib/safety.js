// Dietary Safe Mode. Uses restaurant-declared data only — it can flag and
// hide dishes but never guarantees that a dish is safe.
import { FASTS, DISHES } from '../data/mock.js'

const DIET_LABEL = { veg: 'Vegetarian', egg: 'Eggitarian', nonveg: 'Non-veg', jain: 'Jain', vegan: 'Vegan' }

/** Is today one of the student's fasting days? (weekday fasts only; festival fasts use the Home toggle) */
export function isScheduledFastToday(profile, date = new Date()) {
  const wd = date.getDay()
  return (profile.fasting || []).some((id) => FASTS.find((f) => f.id === id)?.weekday === wd)
}

export function fastingToday(state) {
  // A manual on/off only counts for the day it was set; tomorrow the profile schedule applies again.
  const o = state.fastingOverride
  if (o && typeof o === 'object' && o.date === new Date().toDateString()) return o.value
  return isScheduledFastToday(state.profile)
}

/** Returns { safe, reasons[] } for one item against the profile. */
export function checkItem(item, profile, isFasting = false) {
  const reasons = []
  if (item.kind === 'care') return { safe: true, reasons }
  const diet = profile.diet || 'nonveg'
  if (diet === 'veg' && item.diet !== 'veg') reasons.push(item.diet === 'egg' ? 'Contains egg' : 'Non-veg')
  if (diet === 'egg' && item.diet === 'nonveg') reasons.push('Non-veg')
  if (diet === 'jain') {
    if (item.diet !== 'veg') reasons.push(item.diet === 'egg' ? 'Contains egg' : 'Non-veg')
    else if (!item.jain) reasons.push('Not Jain-friendly (onion/garlic/root veg)')
  }
  if (diet === 'vegan' && !item.vegan) reasons.push(item.diet !== 'veg' ? 'Not vegan' : 'Not vegan (dairy/honey)')
  const hits = (item.allergens || []).filter((a) => (profile.allergies || []).includes(a))
  if (hits.length) reasons.push(`Contains ${hits.join(', ')}`)
  if (isFasting && !item.fasting && item.kind !== 'bundle') reasons.push('Not fasting-friendly')
  return { safe: reasons.length === 0, reasons }
}

/** Shorthand used by lists: should this item be shown? */
export function visible(item, profile, isFasting, showAll) {
  return showAll || checkItem(item, profile, isFasting).safe
}

export function safeModeSummary(profile, isFasting) {
  const parts = [DIET_LABEL[profile.diet] || 'Any diet']
  if (profile.allergies?.length) parts.push('no ' + profile.allergies.join(', '))
  if (isFasting) parts.push('fasting today')
  return parts.join(' · ')
}

/** Can this student order at least one dish from the restaurant under Safe Mode? */
export function canOrderFrom(restaurantId, profile, isFasting, showAll) {
  return showAll || DISHES.some((d) => d.r === restaurantId && checkItem(d, profile, isFasting).safe)
}
