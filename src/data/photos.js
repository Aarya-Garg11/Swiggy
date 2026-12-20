// Food photos (illustrative, not the restaurant's actual plate).
// Freely licensed images from Wikipedia / Wikimedia Commons, stored in public/food/.
// Authors and licences: public/food/credits.json (shown under Profile → Photo credits).

const DISH = {
  d101: 'thali', d102: 'dal', d103: 'rajma', d104: 'paneer', d105: 'chole', d106: 'paratha', d107: 'thali', d108: 'sabudanavada', d109: 'eggcurry',
  d201: 'thali', d202: 'paneer', d203: 'chilla', d204: 'sabudanakhichdi', d205: 'pavbhaji', d206: 'khichdi', d207: 'makhana', d208: 'khichdi',
  d209: 'khichdi', d210: 'paratha', d211: 'kheer',
  d301: 'roll', d302: 'roll', d303: 'eggroll', d304: 'eggroll', d305: 'wrap', d306: 'fries',
  d401: 'idli', d402: 'curdrice', d403: 'dosa', d404: 'pesarattu', d405: 'lemonrice', d406: 'coffee', d407: 'eggdosa',
  d501: 'biryani', d502: 'biryani', d503: 'vegbiryani', d504: 'chickencurry', d505: 'raita',
  d601: 'salad', d602: 'bowl', d603: 'bowl', d604: 'fruitbowl', d605: 'soup', d606: 'chaat', d607: 'smoothie', d608: 'tea', d609: 'bowl',
  d701: 'poha', d702: 'poha', d703: 'upma', d704: 'chai', d705: 'chai', d706: 'vadapav', d707: 'chikki', d708: 'ladoo', d710: 'ladoo',
  d711: 'gingertea', d712: 'fruitbowl', d713: 'chaas', d714: 'eggs',
  d110: 'dal', d412: 'dish/d403', d508: 'vegbiryani', d808: 'maggi',
  d801: 'maggi', d802: 'dish/d801', d803: 'bhurji', d804: 'makhana', d805: 'hotchoc', d806: 'chocolate', d807: 'trailmix',
}
const RESTAURANT = { r1: 'dish/d101', r2: 'dish/d202', r3: 'roll', r4: 'dish/d403', r5: 'dish/d501', r6: 'bowl', r7: 'dish/d701', r8: 'dish/d801',
  r9: 'dish/d901', r10: 'dish/d1001', r11: 'dish/d1101', r12: 'dish/d1202', r13: 'dish/d1301' }
// Fallbacks for new dishes without a vetted photo of their own (same kind of dish).
Object.assign(DISH, { d905: 'paneer', d1002: 'dish/d1001', d1102: 'dish/d1101', d1203: 'dosa', d1204: 'dish/d1203' })

// Dishes with their own photo (public/food/dish/<id>.jpg), checked by eye. Others use a
// photo of the same kind of dish from the list above.
import OWN from './dish-photos.json'
const OWN_SET = new Set(OWN)

const url = (key) => (key ? `${import.meta.env.BASE_URL}food/${key}.jpg` : null)
export const photoUrl = url
export const dishPhoto = (id) => (OWN_SET.has(id) ? url('dish/' + id) : url(DISH[id]))
export const restaurantPhoto = (id) => url(RESTAURANT[id])
