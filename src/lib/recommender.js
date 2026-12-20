// AI Meal Recommender.
// Text understanding is rule-based here (parseQuery). ALL ranking and every
// price, coupon and saving is deterministic code over the sample menu and
// coupon data (see pricing.js). Nutrition values are estimates.
//
// Principles:
//  • Show only what was asked. Every condition in the request is a hard rule; nothing is
//    quietly relaxed. If nothing fits, we say so and show the closest options, labelled
//    with exactly what each one misses.
//  • No budget mentioned → no price limit.
//  • "20 g fat" means about 20 g; "less than 20 g fat" means at most 20 g; "more than…" at least.
//  • Spelling doesn't matter: aloo / alu / aalo / potato are the same word.
import { DISHES, RESTAURANTS, DIETS, sourceById } from '../data/mock.js'
import { computeBill } from './pricing.js'
import { checkItem } from './safety.js'

export const CUISINES = ['Any', 'North Indian', 'South Indian', 'Jain', 'Healthy', 'Wraps', 'Biryani', 'Snacks', 'Late night', 'Chinese', 'Pizza', 'Desserts']

// ── Spellings ──────────────────────────────────────────────────
// One canonical word for every common way of writing it (Hindi, English, typos).
// Applied to the question AND to dish names/descriptions, so "aalo" finds "Potato masala".
const SPELLINGS = {
  aloo: ['aloo', 'alu', 'aalu', 'aaloo', 'aalo', 'alo', 'aaloo', 'potato', 'potatoes', 'potatos', 'batata', 'batate', 'aloon'],
  paneer: ['paneer', 'panir', 'paner', 'panner', 'pneer', 'paneeer', 'cottage cheese'],
  gobi: ['gobi', 'gobhi', 'gobhee', 'gobee', 'cauliflower', 'phool gobi', 'phoolgobi'],
  patta: ['patta gobi', 'pattagobi', 'bandh gobi', 'cabbage'],
  matar: ['matar', 'mutter', 'mattar', 'mattur', 'peas', 'green peas'],
  pyaz: ['pyaz', 'pyaaz', 'pyaj', 'piyaz', 'piyaj', 'onion', 'onions', 'kanda', 'kaanda'],
  lehsun: ['lehsun', 'lahsun', 'lasun', 'lehsan', 'garlic'],
  tamatar: ['tamatar', 'tamater', 'tomato', 'tomatoes', 'tomatos', 'tomatoe'],
  palak: ['palak', 'paalak', 'spinach'],
  baingan: ['baingan', 'baigan', 'bengan', 'brinjal', 'eggplant', 'aubergine'],
  bhindi: ['bhindi', 'bhindee', 'okra', 'lady finger', 'ladyfinger', 'ladies finger'],
  mushroom: ['mushroom', 'mushrooms', 'khumb'],
  makka: ['makka', 'makki', 'makai', 'bhutta', 'corn', 'sweet corn', 'sweetcorn'],
  shimla: ['shimla mirch', 'capsicum', 'bell pepper', 'bell peppers'],
  gajar: ['gajar', 'gajjar', 'carrot', 'carrots'],
  kheera: ['kheera', 'khira', 'cucumber'],
  kela: ['kela', 'banana', 'bananas', 'kele'],
  lauki: ['lauki', 'loki', 'ghiya', 'bottle gourd', 'doodhi', 'dudhi'],
  adrak: ['adrak', 'ginger'],
  nimbu: ['nimbu', 'neembu', 'lemon', 'lime'],
  jeera: ['jeera', 'zeera', 'jira', 'cumin'],
  elaichi: ['elaichi', 'ilaichi', 'cardamom'],
  haldi: ['haldi', 'turmeric'],
  til: ['til', 'sesame'],
  gur: ['gur', 'gud', 'jaggery'],
  dates: ['dates', 'khajur', 'khajoor'],
  kaju: ['kaju', 'cashew', 'cashews'],
  badam: ['badam', 'almond', 'almonds'],
  pista: ['pista', 'pistachio', 'pistachios'],
  kesar: ['kesar', 'saffron'],
  doodh: ['doodh', 'dudh', 'milk'],
  makhan: ['makhan', 'makkhan', 'butter'],
  cheese: ['cheese', 'chese', 'cheez', 'chees'],
  mirchi: ['mirchi', 'mirch', 'chilli', 'chili', 'chillies'],
  chawal: ['chawal', 'chaawal', 'rice'],
  dahi: ['dahi', 'curd', 'yogurt', 'yoghurt'],
}
const SPELL = new Map()
for (const [canon, words] of Object.entries(SPELLINGS)) for (const w of words) SPELL.set(w, canon)
const SPELL_RE = new RegExp(`\\b(?:${[...SPELL.keys()].sort((a, b) => b.length - a.length).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})\\b`, 'g')
const canon = (t) => t.replace(SPELL_RE, (w) => SPELL.get(w))

// ── Food vocabulary ────────────────────────────────────────────
// Canonical dish name → ways people write it. A dish matches when its name contains any of them.
const FOOD_WORDS = {
  dosa: ['dosa', 'dosai', 'dose', 'dhosa', 'thosai'], idli: ['idli', 'idly', 'idlis', 'idlee'], maggi: ['maggi', 'maggie', 'magi'],
  biryani: ['biryani', 'biriyani', 'biriani', 'briyani', 'biryaani', 'beryani'], paneer: ['paneer'], chai: ['chai', 'tea', 'chay', 'chaay'],
  coffee: ['coffee', 'kaapi', 'kapi', 'cofee', 'coffe'], poha: ['poha', 'pohe'], upma: ['upma', 'uppma'], roll: ['roll', 'rolls', 'kathi', 'frankie'],
  wrap: ['wrap', 'wraps'], thali: ['thali', 'thaali'], khichdi: ['khichdi', 'khichri', 'khichadi', 'khichdee'],
  paratha: ['paratha', 'parantha', 'prantha', 'parotha', 'parata', 'paratha'], egg: ['egg', 'eggs', 'anda', 'ande', 'omelette', 'omelet', 'bhurji'],
  chicken: ['chicken', 'murgh', 'murg', 'murga', 'murgi', 'chiken', 'chikken'], rajma: ['rajma', 'rajmah'], chole: ['chole', 'chhole', 'chana', 'channa', 'chickpea', 'chickpeas'],
  salad: ['salad'], bowl: ['bowl'], smoothie: ['smoothie', 'shake', 'milkshake'], soup: ['soup'], fries: ['fries', 'french fries'],
  'pav bhaji': ['pav bhaji', 'pavbhaji', 'pao bhaji'], 'vada pav': ['vada pav', 'vadapav', 'wada pav', 'vada pao'], sabudana: ['sabudana', 'sago', 'sabudane'],
  makhana: ['makhana', 'makhane', 'fox nut', 'fox nuts', 'lotus seed', 'lotus seeds'], ladoo: ['ladoo', 'laddu', 'laddoo', 'ladoos', 'laddus', 'ladu'],
  chikki: ['chikki'], chocolate: ['chocolate', 'choco', 'chocolates'], fruit: ['fruit', 'fruits', 'phal'], sprouts: ['sprouts', 'sprout'],
  raita: ['raita', 'rayta'], curd: ['dahi'], rice: ['chawal'], roti: ['roti', 'chapati', 'chapatti', 'phulka', 'rotis'],
  dal: ['dal', 'daal', 'dhal', 'lentil', 'lentils'], kheer: ['kheer', 'payasam'], chilla: ['chilla', 'cheela'], hummus: ['hummus'],
  quinoa: ['quinoa'], toast: ['toast', 'bread'], pav: ['pav', 'pao'], sambar: ['sambar', 'sambhar'], kadhi: ['kadhi', 'kadi'],
  chaas: ['chaas', 'buttermilk', 'chhachh', 'chhaas'], 'haldi doodh': ['haldi doodh', 'turmeric milk', 'haldi milk'],
  peanut: ['peanut', 'peanuts', 'moongfali', 'mungfali'], moong: ['moong', 'mung'], palak: ['palak'],
  'trail mix': ['trail mix', 'dry fruit', 'dry fruits', 'nuts'], tikka: ['tikka'], bhature: ['bhature', 'bhatura'],
  pesarattu: ['pesarattu'], 'lemon rice': ['lemon rice', 'nimbu chawal'], 'curd rice': ['curd rice', 'dahi chawal'], 'masala dosa': ['masala dosa'],
  'hot chocolate': ['hot chocolate'], 'filter coffee': ['filter coffee'], chamomile: ['chamomile'], 'ginger lemon tea': ['ginger lemon', 'lemon tea'],
  pizza: ['pizza', 'pizzas', 'piza', 'pizaa', 'margherita', 'margarita'], momos: ['momos', 'momo', 'dumpling', 'dumplings'], pasta: ['pasta', 'penne', 'arrabbiata'],
  'fried rice': ['fried rice'], 'butter chicken': ['butter chicken', 'murgh makhani'], naan: ['naan', 'nan'], kulcha: ['kulcha', 'kulche'],
  lassi: ['lassi', 'lassee'], 'gulab jamun': ['gulab jamun', 'gulabjamun', 'gulab jamoon', 'jamun'], rasmalai: ['rasmalai', 'ras malai'], brownie: ['brownie', 'brownies'],
  kulfi: ['kulfi', 'ice cream', 'icecream', 'ice-cream'], thukpa: ['thukpa'], 'garlic bread': ['garlic bread'], uttapam: ['uttapam', 'uthappam', 'uttappam', 'utapam'],
  vada: ['vada', 'wada', 'vadai', 'bada'], 'cold coffee': ['cold coffee'], 'dal makhani': ['dal makhani', 'daal makhani'], 'bisi bele bath': ['bisi bele', 'bisibele'],
  pulao: ['pulao', 'pulav', 'pilaf'], noodles: ['noodle', 'hakka', 'chowmein', 'chow mein', 'maggi', 'thukpa'],
}
// Popular foods that aren't on any sample menu, so we can say so instead of guessing.
const NOT_ON_MENU = ['burger', 'sandwich', 'sushi', 'shawarma', 'manchurian', 'samosa', 'kachori', 'dhokla', 'pani puri', 'golgappa', 'gol gappa',
  'cake', 'pastry', 'tacos', 'fish', 'fish curry', 'mutton', 'prawn', 'prawns', 'pork', 'beef', 'jalebi', 'chaat papdi', 'nachos', 'subway', 'waffle', 'pancake', 'donut']

const esc = (w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const wordRe = (words) => new RegExp(`\\b(?:${words.map(esc).join('|')})\\b`)
const NEG = "(?:no|not|without|avoid|except|skip|hate|minus|dont want|don't want|do not want|nahi|bina|no more)"

// ── Dish index ─────────────────────────────────────────────────
// Each dish's name + description in canonical spelling, with "no potato" / "no onion-garlic"
// phrases removed so a Jain "no potato" dosa never matches "aloo".
const stripNegations = (t) => t.replace(/\b(?:no|without|minus)\s+(?:added\s+)?[a-z]+(?:\s*(?:-|,|\bor\b|\band\b|&)\s*[a-z]+)*/g, ' ')
const INDEX = new Map(DISHES.map((d) => [d.id, {
  name: canon(stripNegations(d.name.toLowerCase())),
  all: canon(stripNegations(`${d.name} ${d.desc || ''}`.toLowerCase())),
}]))
const INDEX_WORDS = new Set([...INDEX.values()].flatMap((x) => x.all.match(/[a-z]{3,}/g) || []))

/** Dishes for one food word: a dish type ("dosa") matches dish names; an ingredient ("aloo") also matches descriptions. */
export function dishesFor(group) {
  if (FOOD_WORDS[group]) {
    const re = wordRe([group, ...FOOD_WORDS[group]].map(canon))
    return DISHES.filter((d) => re.test(INDEX.get(d.id).name))
  }
  const re = wordRe([canon(group)])
  return DISHES.filter((d) => re.test(INDEX.get(d.id).all))
}

/** Dishes for a list of food words: those matching ALL of them ("aloo paratha") if any, else ANY ("chai and poha"). */
export function matchDishes(groups = []) {
  const sets = groups.map(dishesFor)
  const any = sets.flat().filter((d, i, a) => a.findIndex((x) => x.id === d.id) === i)
  const every = any.filter((d) => sets.every((s) => s.some((x) => x.id === d.id)))
  return groups.length > 1 && every.length ? { dishes: every, all: true } : { dishes: any, all: false }
}

// ── Numbers ────────────────────────────────────────────────────
const TENS = { ten: 10, fifteen: 15, twenty: 20, 'twenty five': 25, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, pachas: 50, pachaas: 50, bees: 20, tees: 30, chalis: 40 }
const ONES = { a: 1, one: 1, two: 2, three: 3, four: 4, five: 5 }
const UNIT_AHEAD = '(?=\\s*(?:₹|rs\\b|rupees?|rupaye|bucks|\\/-|only|budget|g\\b|gm|gms|grams?|kcal|calories|cals?\\b|$))'
function normaliseNumbers(t) {
  return t
    .replace(/(\d),(?=\d{3}\b)/g, '$1') // 1,200 → 1200
    .replace(/(\d+(?:\.\d+)?)\s*k\b/g, (_, n) => String(Math.round(parseFloat(n) * 1000))) // 1.5k → 1500
    .replace(/\bdedh\s*sau\b/g, '150').replace(/\bdhai\s*sau\b/g, '250').replace(/\bdo\s*sau\b/g, '200').replace(/\bteen\s*sau\b/g, '300')
    .replace(/\b(a|one|two|three|four|five)\s+hundred(?:\s+(?:and\s+)?(ten|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety))?\b/g,
      (_, o, tens) => String(ONES[o] * 100 + (tens ? TENS[tens] : 0)))
    .replace(/\b(one|two)\s+(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)\b/g, (_, o, tens) => String(ONES[o] * 100 + TENS[tens])) // "one fifty"
    .replace(/\b(?:hundred|sau)\b/g, '100')
    .replace(new RegExp(`\\b(twenty five|ten|fifteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|pachas|pachaas|bees|tees|chalis)\\b${UNIT_AHEAD}`, 'g'), (w) => String(TENS[w]))
}

// ── Money ──────────────────────────────────────────────────────
const CUR = '(?:₹|rs\\.?|inr|rupees?|rupaye|rupay|rupiya|bucks|\\/-)'
const G = '(?:g|gm|gms|gram|grams|gr)\\b'
const LESS = '(?:less than|lesser than|lower than|fewer than|under|below|beneath|max(?:imum)?|upto|up to|till|within|at most|atmost|not more than|no more than|not over|<=|<)'
const MORE = '(?:more than|greater than|higher than|over|above|at least|atleast|min(?:imum)?|minimum of|not less than|no less than|>=|>)'
const ABOUT = '(?:about|around|approx(?:imately)?|roughly|exactly|nearly|close to|~|just|only)'
const SUF_LESS = '(?:or less|or lower|or under|or below|max(?:imum)?|at most|tak|se kam|ya kam|and less|and below|ke andar|ke neeche)'
const SUF_MORE = '(?:or more|or above|plus|\\+|min(?:imum)?|at least|se zyada|se jyada|se upar|ya zyada|and above)'

function readMoney(t, out) {
  const ok = (n) => n >= 10 && n <= 5000
  let m = t.match(new RegExp(`(?:between\\s*)?${CUR}?\\s*(\\d{2,5})\\s*${CUR}?\\s*(?:-|–|to|and)\\s*${CUR}?\\s*(\\d{2,5})\\s*${CUR}?`))
  if (m && ok(+m[1]) && ok(+m[2]) && +m[2] > +m[1] && (/between/.test(m[0]) || new RegExp(CUR).test(m[0]) || +m[1] >= 50)) {
    out.budgetMin = +m[1]; out.budget = +m[2]; return t.replace(m[0], ' ')
  }
  m = t.match(new RegExp(`${MORE}\\s*${CUR}?\\s*(\\d{2,5})\\b\\s*${CUR}?|(\\d{2,5})\\s*${CUR}?\\s*${SUF_MORE}`))
  if (m && ok(+(m[1] || m[2]))) { out.budgetMin = +(m[1] || m[2]); t = t.replace(m[0], ' ') }
  const tries = [
    new RegExp(`(?:${LESS}|in|for|have|got|budget(?:\\s*(?:of|is|:))?|${ABOUT})\\s*${CUR}?\\s*(\\d{2,5})`),
    new RegExp(`${CUR}\\s*(\\d{2,5})`),
    new RegExp(`(\\d{2,5})\\s*${CUR}`),
    new RegExp(`(\\d{2,5})\\s*${CUR}?\\s*(?:${SUF_LESS}|mein|me\\b|ka\\b|ki\\b|wala|wali|budget\\b)`),
    /\b(\d{2,5})\b/,
  ]
  // Several amounts? The one mentioned last wins (people correct themselves: "1.5k for the week… no, 200 for dinner").
  const found = []
  tries.forEach((re, i) => { for (const x of t.matchAll(new RegExp(re.source, 'g'))) if (ok(+x[1])) found.push({ x, bare: i === tries.length - 1 }) })
  const pickM = found.sort((a, b) => a.x.index - b.x.index || a.bare - b.bare).at(-1)
  if (pickM) { out.budget = +pickM.x[1]; return t.replace(pickM.x[0], ' ') }
  return t
}

// ── Nutrition numbers ──────────────────────────────────────────
const NUT_RE = { protein: '(?:proteins?|prot|protien|protin)', fat: '(?:fats?|fatt)', carbs: '(?:carbs?|carbohydrates?|carbo)', kcal: '(?:k?cals?|kcals?|calories|calorie|calory|kilocalories)' }
export const NUT_LABEL = { protein: 'protein', fat: 'fat', carbs: 'carbs', kcal: 'kcal' }
/**
 * "20 g fat" → about 20 · "less than 20 g fat" / "fat under 20" / "20g fat or less" / "20 se kam fat" → at most 20
 * "more than 30 g protein" / "protein 30+" → at least 30 · "between 10 and 20 g fat" → 10–20.
 */
function readNutrients(t, out) {
  out.nut = out.nut || {}
  for (const [k, N] of Object.entries(NUT_RE)) {
    const num = k === 'kcal' ? '(\\d{2,4})' : '(\\d{1,3}(?:\\.\\d)?)'
    const unit = k === 'kcal' ? '' : `(?:\\s*${G})?`
    const link = '(?:\\s*(?:of|ka|ki|ke|wala|wali|worth of))?\\s*'
    const set = (spec, m) => { out.nut[k] = { ...out.nut[k], ...spec }; t = t.replace(m[0], ' ') }
    // A number without "g" is only grams when it's plausible and not money ("under ₹150 protein rich" is a budget).
    const plausible = (m, n) => k === 'kcal' || new RegExp(G).test(m[0]) || (n <= 120 && !new RegExp(`${CUR}\\s*$`).test(t.slice(Math.max(0, m.index - 6), m.index + m[0].indexOf(String(n)))))
    let m = t.match(new RegExp(`between\\s*${num}${unit}\\s*(?:and|to|-|–)\\s*${num}${unit}${link}${N}\\b`)) ||
      t.match(new RegExp(`\\b${N}\\s*(?:between|from)?\\s*${num}${unit}\\s*(?:and|to|-|–)\\s*${num}${unit}`))
    if (m && +m[2] > +m[1] && plausible(m, +m[2])) { set({ min: +m[1], max: +m[2] }, m); continue }
    const cmp = (less, more) => (less ? 'max' : more ? 'min' : 'about')
    // number first: "[less than] 20 g [or less] (of) fat [or less]"
    m = t.match(new RegExp(`(?:(${LESS})|(${MORE})|${ABOUT})?\\s*${num}${unit}\\s*(?:(${SUF_LESS})|(${SUF_MORE}))?${link}${N}\\b(?:\\s*(?:(${SUF_LESS})|(${SUF_MORE})))?`))
    if (m && plausible(m, +m[3])) { set({ [cmp(m[1] || m[4] || m[6], m[2] || m[5] || m[7])]: +m[3] }, m); continue }
    // nutrient first: "fat (should be) [less than] 20 [g] [or less]"
    m = t.match(new RegExp(`\\b${N}\\s*(?:intake|content|level|count|should be|must be|shud be|needs to be|of|is|=|:|-|ho|hona chahiye|chahiye)?\\s*(?:(${LESS})|(${MORE})|${ABOUT})?\\s*${num}${unit}(?:\\s*(?:(${SUF_LESS})|(${SUF_MORE})))?`))
    if (m && plausible(m, +m[3])) set({ [cmp(m[1] || m[4], m[2] || m[5])]: +m[3] }, m)
  }
  // Words without numbers: "low fat", "fat kam", "high protein", "zyada protein", "less carbs"…
  const LOW = '(?:low|less|lesser|lower|kam|reduced|minimal|light on|not much|very little|little)'
  const HIGH = '(?:high|more|zyada|jyada|rich in|lots of|loads of|extra|full of|max|maximum|heavy on|packed with)'
  for (const [k, N] of Object.entries(NUT_RE)) {
    if (new RegExp(`${LOW}[\\s-]*${N}\\b|\\b(?:no|without|zero|avoid)[\\s-]*${N}\\b|\\b${N}\\s*(?:kam|less|low|nahi|mat)\\b|${N}[\\s-]*free`).test(t)) out[{ protein: 'lowProtein', fat: 'lowFat', carbs: 'lowCarb', kcal: 'lowCal' }[k]] = true
    else if (new RegExp(`${HIGH}[\\s-]*${N}\\b|\\b${N}\\s*(?:zyada|jyada|rich|heavy|packed)\\b|\\b${N}[\\s-]*rich\\b`).test(t)) out[{ protein: 'highProtein', fat: 'highFat', carbs: 'highCarb', kcal: 'filling' }[k]] = true
  }
  if (!Object.keys(out.nut).length) delete out.nut
  return t
}

// ── Typos & Hinglish ───────────────────────────────────────────
// Words the parser knows. A misspelt word close to one of these is corrected
// ("panner" → "paneer", "biryni" → "biryani"). Common words are never changed.
const KEYWORDS = ['protein', 'healthy', 'spicy', 'cheap', 'cheapest', 'breakfast', 'lunch', 'dinner', 'snack', 'calories', 'calorie', 'carbs',
  'budget', 'rupees', 'vegetarian', 'vegan', 'jain', 'quick', 'light', 'filling', 'sweet', 'dessert', 'chicken', 'fried', 'oily', 'fasting',
  'vegetables', 'balanced', 'nutritious', 'hungry', 'eggitarian', 'without', 'under', 'healthier', 'cheaper', 'spicier', 'lighter', 'grams',
  'chinese', 'italian', 'punjabi', 'indian', 'south', 'north', 'continental', 'udupi', 'evening', 'midnight', 'craving']
const VOCAB = [...new Set([...KEYWORDS, ...Object.values(FOOD_WORDS).flat(), ...SPELL.keys(), ...INDEX_WORDS].filter((w) => !w.includes(' ') && w.length >= 4))]
const COMMON = new Set(('want need some something anything nothing with give show please food meal meals today tonight tomorrow also more less have like make ' +
  'dont what which good best nice from that this very much many only just order about around than then them they your mine eat eating tell hello ' +
  'thanks thank okay other else another different instead again still hostel room night morning evening time week pack chahiye khana kuch wala ' +
  'wali dena batao hai hain mujhe bhai yaar acha accha thoda zyada nahi nahin lagi rich high diet plan item items dish dishes rate price cost fast ' +
  'free snacks drink drinks sabzi dahi feeling feel tired after before class exam exams study studying friends really maybe actually little ' +
  'would could should there their where while when each every everything those these here because since until doing going being having taking ' +
  'kind sort type types between above below over less lower least most must maybe sure fine cool great awesome super tasty yummy delicious ' +
  'hostel campus college home house office gram grams kcal intake content level count total full half quarter plate plates bowl glass cup ' +
  'minutes hour hours spend spent money pocket paisa rupee bucks order orders cart under within upto max minimum maximum amount small large medium ' +
  'cheese masala sweet spicy salty sour bitter crispy soft fresh plain simple normal regular extra double single side sides combo combos ' +
  'kitna kitni kitne kaisa kaise kya koi kahan yahan wahan abhi jaldi bahut bohot zara please plz pls thanks thnx').split(/\s+/))
function lev(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 9
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) d[0][j] = j
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1), i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1] ? d[i - 2][j - 2] + 1 : 9)
  return d[a.length][b.length]
}
const nearest = (w, words, limit) => { let best = null, bestD = limit + 1; for (const v of words) { const dd = lev(w, v); if (dd < bestD) { best = v; bestD = dd } } return best }
function fixTypos(t) {
  return t.replace(/[a-z]{4,}/g, (w) => {
    if (COMMON.has(w) || VOCAB.includes(w)) return w
    if (w.length < 5) return w // too short to guess safely
    return nearest(w, VOCAB, w.length >= 7 ? 2 : 1) || w
  })
}
// Hinglish phrases → words the parser already understands.
const HINGLISH = [
  [/\b(teekha|tikha|teekhi|spicy|mirchi)\s+(nahi|nahin|mat|na|kam)\b/g, 'not spicy'], [/\b(tel|oil|oily|tala|fried)\s+(nahi|nahin|mat|na)\b/g, 'not fried less oil'],
  [/\b(meetha|mitha|sweet|cheeni|sugar)\s+(nahi|nahin|mat|na)\b/g, 'no sweet'],
  [/\b(?!abhi|aaj|kuch|bilkul|zyada|jyada|kam|bahut|bohot|pata|samajh|hai)([a-z]{3,})\s+(nahi|nahin|mat)(\s+(chahiye|dena|khana|daalna|dalna|hona))?\b/g, 'without $1'],
  [/\bbina\s+([a-z]+)/g, 'without $1'], [/\b([a-z]+)\s+ke\s+bina\b/g, 'without $1'],
  [/(halka|halki)/g, 'light'], [/(bhookh|bhuk|bhook)\s*(lagi|lag rahi)?/g, 'very hungry'],
  [/(subah|savere|nashta|naashta)/g, 'breakfast'], [/(dopahar|dophar)/g, 'lunch'], [/\braat\b/g, 'dinner'], [/\bshaam\b/g, 'evening'],
  [/(sasta|sasti|saste)/g, 'cheap'], [/(teekha|tikha|teekhi|chatpata)/g, 'spicy'], [/(meetha|mitha|meethi)/g, 'sweet'],
  [/kam\s+(tel|oil)/g, 'less oil'], [/\b(tel|oil)\s+kam\b/g, 'less oil'], [/kam\s+(teekha|tikha|spicy|mirchi)/g, 'not spicy'],
  [/(paise|paisa|rupaiye|rupaye)/g, 'rupees'], [/sehatmand/g, 'healthy'], [/ghar\s+(ka|jaisa)\s+khana/g, 'home style'],
  [/\bmurgi\b|\bmurga\b/g, 'chicken'], [/\b(garam|garma garam)\b/g, 'warm'], [/\bthanda\b/g, 'cold drink'],
  [/\b(aur|and)\b/g, ' and '], [/\b(ya|or)\b/g, ' or '], [/\bke\s+saath\b/g, ' with '],
]
const normaliseWords = (t) => canon(fixTypos(canon(HINGLISH.reduce((s, [re, to]) => s.replace(re, to), t)))).replace(/\s+/g, ' ')

// Words that carry no food meaning on their own (left over after we read the request).
const STOP = new Set(('a an the i me my we us you to of in on at for with and or but is am are was be been it its this that these those can could ' +
  'would should will want wanted need needs give get show find suggest recommend tell some any something anything please pls plz food foods meal ' +
  'meals dish dishes item items option options eat eating ate have having had like love today tonight now right also more most less least very ' +
  'really just only good nice best tasty yummy delicious hungry starving order ordering buy something else what which how much many kitna kitni ' +
  'chahiye khana khaana kuch hai hain tha thi mujhe mujhko humko hum main mein me ko ka ki ke se wala wali wale dena do de bhai yaar bro dude ' +
  'please acha accha thoda zyada jyada bahut bohot kam abhi jaldi aaj kal yeh ye woh wo koi bhi sab sirf bas ek do teen char hi to toh na ' +
  'per under within upto above over below between from than then rs rupees rupee inr budget price cost money pocket gram grams kcal ' +
  'calories calorie protein proteins fat fats carbs carb low high healthy healthier light lighter quick fast spicy spicier sweet salty cheap ' +
  'cheaper cheapest filling breakfast lunch dinner snack snacks drink drinks evening morning night late midnight study studying exam exams ' +
  'veg vegetarian vegan jain non nonveg egg eggitarian pure only diet fasting vrat upvas without not no avoid skip except hate oily oil fried ' +
  'deep friendly value pocket affordable comfort warm cold sick fever feeling feel unwell low mood gym workout muscle bulk weight loss gain ' +
  'cutting keto sugar free minimum maximum max min around about approx approximately roughly exactly nearly time minutes mins min hour ' +
  'people person persons friends us them one two three four five lot lots plus total each per day week month home style homely simple ' +
  'nutritious nutrition balanced wholesome clean fibre fiber veggies vegetables greens sabzi iron mild bland masaledar soothing heavy ' +
  'south north indian punjabi chinese italian continental cuisine restaurant restaurants place hostel room campus college delivery deliver ' +
  'anything nothing everything else other another different instead kuch something under content intake level count should must shud ' +
  'hona ho is was nahi nahin mat bina without saath with and or ya aur to till tak ke andar neeche upar less more than of ' +
  'hot double set power white mixed seasonal special classic original small big large regular extra fresh hunger tired bored craving crave ' +
  'mood type kind sort want wanna gonna lets let try trying maybe probably actually literally bit little lot type types version portion ' +
  'pcs piece pieces plate plates serving servings glass cup bowl bowls box add added adding make made making cook cooked cooking').split(/\s+/))

// ── Understanding a request ────────────────────────────────────
/**
 * Turn a sentence like "aloo paratha under 100, less than 20 g fat" into filters.
 *
 * ── LLM PLUG-IN POINT ─────────────────────────────────────────
 * In production, replace the body of this function with a call to an LLM
 * that returns exactly this JSON shape:
 *   { budget, budgetMin, cheap, noBudget, dishes[], exclude[], notOnMenu[], unknown[], info,
 *     diet, nut: { protein|fat|carbs|kcal: { min, max, about } },
 *     highProtein, lowProtein, lowFat, highFat, lowCarb, highCarb, lowCal, filling, notFried,
 *     healthy, vegFocus, ironRich, comfort, noSweet, wantSweet, spicy, notSpicy, noOnionGarlic,
 *     quick, meal, cuisine, fasting }
 * The model only *understands the request*. It must never compute prices,
 * coupons, savings or nutrition. Those always come from the code below.
 * ──────────────────────────────────────────────────────────────
 */
export function parseQuery(text) {
  let t = normaliseNumbers(normaliseWords(' ' + (text || '').toLowerCase().replace(/[’']/g, "'").replace(/[!?.,;()]/g, ' ') + ' '))
  const out = {}
  const take = (re, fn) => { const m = t.match(re); if (m) { fn(m); t = t.replace(m[0], ' ') } return !!m }

  // 1. Amounts with units first (grams, calories, minutes), so they're never read as money.
  take(/(\d{1,3})\s*(?:min|mins|minute|minutes)\b/, () => (out.quick = true))
  take(/\bfor\s+(\d)\s+(?:people|persons|person|friends|of us)\b/, () => {})
  t = readNutrients(t, out)
  t = t.replace(new RegExp(`\\d+\\s*${G}`, 'g'), ' ')

  // 2. Money. No amount mentioned → no price limit at all.
  if (/\b(cheap|cheapest|budget[\s-]friendly|low budget|broke|kam paise|affordable|economical|pocket[\s-]friendly|value for money)\b/.test(t)) out.cheap = true
  if (/(no budget|any price|any budget|money (?:is )?no (?:issue|problem)|price no bar|doesn'?t matter|treat myself|splurge)/.test(t)) out.noBudget = true
  t = readMoney(t, out)

  // 3. Dishes wanted, or not wanted.
  const dishes = [], exclude = []
  for (const [group, words] of Object.entries(FOOD_WORDS)) {
    const any = [group, ...words].map(canon).map(esc).join('|')
    if (new RegExp(`\\b${NEG}\\s+(?:any\\s+|more\\s+)?(?:${any})\\b`).test(t)) { exclude.push(group); t = t.replace(new RegExp(`\\b${NEG}\\s+(?:any\\s+|more\\s+)?(?:${any})\\b`, 'g'), ' ') }
    else if (new RegExp(`\\b(?:${any})\\b`).test(t)) dishes.push(group)
  }
  // Prefer the most specific match: "masala dosa" beats "dosa", "curd rice" beats "rice" and "curd".
  const specific = dishes.filter((g) => !dishes.some((o) => o !== g && o.length > g.length && [o, ...FOOD_WORDS[o]].some((w) => w.includes(g))))
  for (const g of dishes) t = t.replace(new RegExp(`\\b(?:${[g, ...FOOD_WORDS[g]].map(canon).map(esc).join('|')})\\b`, 'g'), ' ')
  if (/\bno onion|without onion|no garlic|without garlic|no pyaz|without pyaz|no lehsun|without lehsun|pyaz lehsun|onion garlic/.test(text.toLowerCase()) || /without (?:pyaz|lehsun)/.test(t)) out.noOnionGarlic = true
  const missing = NOT_ON_MENU.filter((w) => new RegExp(`\\b${esc(w)}s?\\b`).test(t) && !new RegExp(`${NEG}\\s+${esc(w)}`).test(t))
  missing.forEach((w) => (t = t.replace(new RegExp(`\\b${esc(w)}s?\\b`, 'g'), ' ')))

  // Ingredients and any other word that appears on a menu ("aloo", "gobi", "masala", "grilled").
  for (const m of t.matchAll(new RegExp(`\\b${NEG}\\s+(?:any\\s+)?([a-z]{3,})`, 'g'))) {
    const w = m[1]
    if (!STOP.has(w) && INDEX_WORDS.has(w) && !['pyaz', 'lehsun'].includes(w)) exclude.push(w)
  }
  t = t.replace(new RegExp(`\\b${NEG}\\s+(?:any\\s+)?[a-z]{3,}`, 'g'), (m) => (/(spicy|sweet|sugar|fried|oil|onion|garlic|pyaz|lehsun|meat|chicken|egg)/.test(m) ? m : ' '))
  const unknown = []
  for (const w of t.match(/[a-z]{3,}/g) || []) {
    if (STOP.has(w) || KEYWORDS.includes(w) || dishes.includes(w) || specific.includes(w)) continue
    if (out.noOnionGarlic && (w === 'pyaz' || w === 'lehsun')) continue
    if (INDEX_WORDS.has(w)) { if (!specific.includes(w)) specific.push(w); continue }
    if (COMMON.has(w)) continue
    const near = w.length >= 4 ? nearest(w, INDEX_WORDS, w.length >= 7 ? 2 : 1) : null
    if (near && !STOP.has(near)) { if (!specific.includes(near)) specific.push(near); continue }
    if (!/^(ing|ed|ly)$/.test(w)) unknown.push(w)
  }
  if (specific.length) out.dishes = [...new Set(specific)]
  if (specific.length > 1 && /\bor\b|\beither\b/.test(t)) out.anyOf = true
  if (exclude.length) out.exclude = [...new Set(exclude)]
  if (missing.length) out.notOnMenu = missing
  if (unknown.length && unknown.length <= 3) out.unknown = unknown
  if (/(how much|how many|kitna|kitni|nutrition (?:of|in|for)|calories in|protein in|fat in|carbs? in|macros|is .{2,30} healthy|tell me about)/.test(text.toLowerCase())) out.info = true

  // 4. Diet.
  const raw = ' ' + text.toLowerCase() + ' '
  if (/\bjain\b/.test(raw)) out.diet = 'jain'
  else if (/\bvegan\b/.test(raw)) out.diet = 'vegan'
  else if (new RegExp(`${NEG}\\s+(?:non[\\s-]?veg|meat|chicken)`).test(raw) || /\bpure veg\b|\bonly veg\b|\bveg only\b/.test(raw)) out.diet = 'veg'
  else if (/non[\s-]?veg|\bmeat\b|chicken|murg|mutton|fish/.test(raw)) out.diet = 'nonveg'
  else if (/eggitarian/.test(raw)) out.diet = 'egg'
  else if (/\bveg(etarian)?\b|\bshakahari\b/.test(raw)) out.diet = 'veg'
  if (exclude.includes('egg') && !out.diet) out.diet = 'veg'

  // 5. Other wishes. ("How much protein in X?" is a question, not a goal.)
  const w = out.info ? raw.replace(/(how much|how many|kitna|kitni)\s+(protein|fat|carbs?|calories|kcal)/g, ' ') : normaliseWords(raw)
  if (/\bgym\b|muscle|workout|post[\s-]?workout/.test(w) && !out.nut?.protein) out.highProtein = true
  if (/less oil|less oily|not oily|non[\s-]?oily|no oil|oil[\s-]?free|without oil|low[\s-]?oil|\blean\b|kam tel/.test(w)) out.lowFat = true
  if (/(?:no|not|non|without|avoid|nothing)[\s-]*(?:deep[\s-]?)?fried|not fried/.test(w)) out.notFried = true
  if (/\bketo\b/.test(w)) out.lowCarb = true
  if (/\blight\b|\bdiet\b|weight loss|lose weight|cutting|fat loss|\bslim/.test(w)) out.lowCal = true
  if (/bulk|weight gain|gain weight|\bheavy\b|very hungry|starving|full meal|filling|pet bhar/.test(w)) out.filling = true
  if (/healthy|nutritious|\bnutrition\b|balanced|wholesome|clean eating|home[\s-]?style|homely|simple food/.test(w) && !out.info) out.healthy = true
  if (/fib(?:re|er)|veggies|vegetables|greens|sabzi|sabji/.test(w)) out.vegFocus = true
  if (/\biron\b|anaemi|anemi/.test(w)) out.ironRich = true
  if (/comfort|soothing|\bwarm\b|feeling (?:sick|low|unwell)|\bsick\b|\bfever\b|\bcold\b(?! drink| coffee)/.test(w)) out.comfort = true
  if (/(?:no|less|without|avoid)\s*(?:sugar|sweets?)|sugar[\s-]?free|diabet/.test(w)) out.noSweet = true
  else if (/\bsweet\b|dessert|meetha|mithai/.test(w)) out.wantSweet = true
  if (/(?:not|no|less|non|without)[\s-]*(?:spicy|spice|teekha|mirchi)|\bmild\b|\bbland\b/.test(w)) out.notSpicy = true
  else if (/spicy|masaledar/.test(w)) out.spicy = true

  // 6. Fasting, speed, meal, cuisine.
  if (/vrat|upvas|fasting|navratri|ekadashi|\bon a fast\b/.test(w)) out.fasting = true
  if (/quick|\bfast\b(?!ing)|asap|hurry|jaldi|urgent/.test(w) && !/on a fast/.test(w)) out.quick = true
  if (/breakfast/.test(w)) out.meal = 'breakfast'
  else if (/lunch/.test(w)) out.meal = 'lunch'
  else if (/dinner|night meal/.test(w)) out.meal = 'dinner'
  else if (/\bdrink\b|beverage|something to sip/.test(w)) out.meal = 'drink'
  else if (/late.?night|midnight|snack|munch|evening|study/.test(w)) out.meal = 'snack'
  if (/south indian|\budupi\b/.test(w)) out.cuisine = 'South Indian'
  else if (/north indian|punjabi/.test(w)) out.cuisine = 'North Indian'
  else if (/chinese|indo[\s-]?chinese/.test(w)) out.cuisine = 'Chinese'
  else if (/italian/.test(w)) out.cuisine = 'Pizza'
  return out
}

/** Greetings and "what can you do?" get a friendly answer instead of a meal search. */
export function smallTalk(text) {
  const t = (text || '').toLowerCase().trim()
  if (/^(hi+|hello+|hey+|hii+|namaste|yo|sup|good (morning|afternoon|evening))\b[!. ]*$/.test(t)) return 'Hi! Tell me what you feel like eating, e.g. "aloo paratha", "paneer under ₹150", "less than 20 g fat dinner" or "30 g protein lunch".'
  if (/(thank|thanks|thx|shukriya|dhanyavad)/.test(t) && t.split(/\s+/).length <= 4) return "You're welcome! Ask me any time you're hungry."
  if (/(what can you do|how (do|does) (this|it|you) work|help me|^help$)/.test(t)) return 'Ask in your own words, in English or Hinglish, with any spelling (aloo, alu and aalo all work). I understand dishes and ingredients ("gobi", "paneer wrap"), money ("under 120", "do sau tak"), nutrition ("20 g fat" means about 20 g, "less than 20 g fat" means at most 20 g), diet ("Jain", "no egg") and follow-ups like "cheaper" or "something else". I only show what matches everything you asked.'
  return null
}

/**
 * Follow-up messages refine the previous answer instead of starting over:
 * "cheaper", "more protein", "less oily", "something else", "without paneer"…
 * Returns { filters, label } or null when the message is a new request.
 */
export function followUp(text, prev, prevResult) {
  if (!prev || !prevResult || !(prevResult.picks.length || prevResult.closest?.length)) return null
  const t = normaliseWords(' ' + (text || '').toLowerCase() + ' ')
  const words = t.trim().split(/\s+/).length
  const parsed = parseQuery(text)
  const startsLikeFollowUp = /^\s*(and|also|but|now|make it|only|instead|aur|thoda|ab)\b/.test(t)
  const refine = /(cheaper|less expensive|lower price|more protein|less fat|less oil|less oily|lighter|less spicy|spicier|more spicy|bigger|more filling|something else|anything else|another|different|other option|show more|kuch aur|dusra|doosra|without|\bno\s+[a-z]+)/.test(t)
  const isNew = (parsed.dishes?.length && !/without|\bno\s/.test(t)) || (words > 6 && !startsLikeFollowUp) || ((parsed.meal || parsed.cuisine) && !startsLikeFollowUp)
  if (isNew || !(refine || startsLikeFollowUp)) return null

  const f = { ...prev, ...parsed, nut: { ...(prev.nut || {}), ...(parsed.nut || {}) }, skipKeys: prev.skipKeys || [] }
  if (!Object.keys(f.nut).length) delete f.nut
  delete f.unknown
  const shown = [...prevResult.picks.map((p) => p.combo)]
  const labels = []
  if (/cheaper|less expensive|lower price|\bcheap\b/.test(t) && shown.length && !parsed.budget) {
    f.budget = Math.max(20, Math.min(...shown.map((c) => c.bill.total)) - 1); f.cheap = true; labels.push(`cheaper than ₹${f.budget + 1}`)
  }
  if (/more protein|high protein/.test(t) && shown.length) { const n = Math.max(...shown.map((c) => c.protein)) + 1; f.nut = { ...f.nut, protein: { min: n } }; labels.push(`at least ${n} g protein`) }
  if (/less fat|less oil|less oily|low fat/.test(t) && shown.length && !parsed.nut?.fat) { const n = Math.max(1, Math.min(...shown.map((c) => c.fat)) - 1); f.nut = { ...f.nut, fat: { max: n } }; labels.push(`at most ${n} g fat`) }
  if (/lighter|\blight\b/.test(t) && shown.length && !parsed.nut?.kcal) { const n = Math.min(...shown.map((c) => c.kcal)) - 1; f.nut = { ...f.nut, kcal: { max: n } }; labels.push(`under ${n + 1} kcal`) }
  if (/less spicy|not spicy/.test(t)) { f.notSpicy = true; f.spicy = false; labels.push('not spicy') }
  if (/spicier|more spicy/.test(t)) { f.spicy = true; f.notSpicy = false; labels.push('spicier') }
  if (/bigger|more filling/.test(t)) { f.filling = true; labels.push('more filling') }
  if (/something else|anything else|another|different|other option|show more|kuch aur|dusra|doosra/.test(t)) { f.skipKeys = [...f.skipKeys, ...shown.map((c) => c.key)]; labels.push('different options') }
  if (parsed.exclude?.length) { f.exclude = [...new Set([...(prev.exclude || []), ...parsed.exclude])]; f.dishes = (prev.dishes || []).filter((g) => !parsed.exclude.includes(g)); labels.push('no ' + parsed.exclude.join(', ')) }
  if (parsed.budget) labels.push(`under ₹${parsed.budget}`)
  const others = describe(parsed).filter((l) => !labels.some((x) => x.includes(l) || l.includes(x.split(' ').at(-1))) && !l.startsWith('no ') && !l.startsWith('under ₹'))
  return { filters: f, label: [...labels, ...others].join(', ') || 'updated' }
}

const nutLabel = (k, s) => {
  const u = k === 'kcal' ? ' kcal' : ` g ${NUT_LABEL[k]}`
  if (s.min != null && s.max != null) return `${s.min}–${s.max}${u}`
  if (s.max != null) return `at most ${s.max}${u}`
  if (s.min != null) return `at least ${s.min}${u}`
  return `about ${s.about}${u}`
}

/** Short human labels for what was understood (shown back to the user). */
export function describe(f) {
  const L = []
  if (f.dishes?.length) L.push(f.dishes.join(matchDishes(f.dishes).all ? ' ' : ' or '))
  if (f.exclude?.length) L.push('no ' + f.exclude.join(', '))
  if (f.noOnionGarlic) L.push('no onion/garlic')
  if (f.budgetMin && f.budget) L.push(`₹${f.budgetMin}–₹${f.budget}`)
  else if (f.budget) L.push(`under ₹${f.budget}`)
  else if (f.budgetMin) L.push(`above ₹${f.budgetMin}`)
  if (f.cheap) L.push('cheapest first')
  if (f.meal) L.push(f.meal)
  if (f.diet) L.push(DIETS.find((x) => x.id === f.diet)?.short)
  if (f.fasting) L.push('vrat-friendly')
  for (const [k, s] of Object.entries(f.nut || {})) L.push(nutLabel(k, s))
  if (f.highProtein && !f.nut?.protein) L.push('high protein')
  if (f.lowFat && !f.nut?.fat) L.push('low fat')
  if (f.highFat && !f.nut?.fat) L.push('high fat')
  if (f.lowCarb && !f.nut?.carbs) L.push('low carb')
  if (f.highCarb && !f.nut?.carbs) L.push('high carb')
  if (f.lowCal && !f.nut?.kcal) L.push('light')
  if (f.filling) L.push('filling')
  if (f.notFried) L.push('not fried')
  if (f.healthy) L.push('healthy')
  if (f.vegFocus) L.push('with vegetables')
  if (f.ironRich) L.push('iron-rich')
  if (f.comfort) L.push('comfort food')
  if (f.noSweet) L.push('no sweets')
  if (f.wantSweet) L.push('something sweet')
  if (f.notSpicy) L.push('not spicy')
  if (f.spicy) L.push('spicy')
  if (f.quick) L.push('quick')
  if (f.cuisine && f.cuisine !== 'Any') L.push(f.cuisine)
  return L.filter(Boolean)
}

// ── Building and ranking meals ─────────────────────────────────
const sum = (arr, f) => arr.reduce((s, x) => s + f(x), 0)

// Average dish quality (so more items isn't automatically healthier) + total protein − extra fat.
function healthScore(items) {
  const quality = sum(items, (d) =>
    (d.tags.includes('vegetables') ? 18 : 0) + (d.tags.includes('healthy') ? 15 : 0) + (d.tags.includes('balanced') ? 10 : 0) -
    (d.tags.includes('junk') ? 30 : 0) - (d.tags.includes('fried') ? 15 : 0)) / items.length
  const fat = sum(items, (d) => d.fat)
  return sum(items, (d) => d.protein * 1.2) + quality - Math.max(0, fat - 20) * 0.8
}

function makeCombo(items, r, isStudent, profile, isFasting) {
  const bill = computeBill({ lines: items.map((d) => ({ id: d.id, qty: 1 })), restaurantId: r.id, isStudent })
  return {
    key: items.map((d) => d.id).join('+'), restaurant: r, items, bill,
    protein: sum(items, (d) => d.protein), kcal: sum(items, (d) => d.kcal), fat: sum(items, (d) => d.fat), carbs: sum(items, (d) => d.carbs),
    health: healthScore(items),
    spicy: items.some((d) => d.tags.includes('spicy')),
    unsafe: items.some((d) => !checkItem(d, profile, isFasting).safe),
  }
}

const BREAKFASTY = /poha|upma|idli|dosa|paratha|chilla|toast|egg|vada|uttapam|pesarattu|chai|coffee|smoothie|fruit|bhurji|sabudana|thepla/i
const isSweet = (d) => d.tags.includes('sweet') || d.tags.includes('jaggery')
const needsBig = (f) => f.filling || f.nut?.kcal?.min || f.nut?.kcal?.about >= 700 || f.nut?.protein?.min >= 25 || f.nut?.protein?.about >= 25 || f.highProtein

/** Candidate orders per restaurant: single dishes, plus 2–3 dish meals only when the request needs a bigger meal. */
function buildCombos({ filters: f, profile, isFasting, showAll, isStudent, wanted }) {
  const combos = []
  const excluded = new Set((f.exclude || []).flatMap((g) => dishesFor(g).map((d) => d.id)))
  for (const r of RESTAURANTS) {
    if (f.cuisine && f.cuisine !== 'Any' && r.cuisine !== f.cuisine) continue
    let pool = DISHES.filter((d) => d.r === r.id && !excluded.has(d.id) && (showAll || checkItem(d, profile, isFasting).safe))
    if (f.fasting) pool = pool.filter((d) => d.fasting)
    if (f.noOnionGarlic) pool = pool.filter((d) => d.jain || /no onion|onion-garlic/.test((d.desc || '').toLowerCase()))
    if (f.diet && f.diet !== profile.diet) pool = pool.filter((d) => checkItem(d, { ...profile, diet: f.diet, allergies: [] }, false).safe)
    const sets = []
    if (wanted) {
      // Only what was asked for: each matching dish on its own, or two of the asked-for dishes together ("chai and poha").
      const asked = pool.filter((d) => wanted.has(d.id))
      asked.forEach((m, i) => {
        sets.push([m])
        asked.slice(i + 1).forEach((x) => { if (!(x.course === 'main' && m.course === 'main') || needsBig(f)) sets.push([m, x]) })
      })
    } else {
      const meal = f.meal
      const mains = meal === 'drink' ? pool.filter((d) => d.course === 'drink')
        : meal === 'breakfast' ? pool.filter((d) => (d.tags.includes('breakfast') || BREAKFASTY.test(d.name)) && d.course !== 'drink')
        : f.wantSweet && !meal ? pool.filter(isSweet)
        : meal === 'snack' ? pool.filter((d) => d.course !== 'drink')
        : pool.filter((d) => d.course === 'main')
      const extras = pool.filter((d) => d.course !== 'main' && !mains.includes(d))
      mains.forEach((m, i) => {
        sets.push([m])
        if (!needsBig(f) || meal === 'drink') return
        extras.forEach((e) => sets.push([m, e]))
        mains.slice(i + 1).forEach((m2) => (m.course !== 'main' || m2.course !== 'main' || f.filling || f.nut?.kcal) && sets.push([m, m2]))
        if (f.nut?.protein) extras.forEach((a, j) => extras.slice(j + 1).forEach((b) => sets.push([m, a, b])))
      })
    }
    const seen = new Set()
    for (const items of sets) {
      const key = items.map((d) => d.id).sort().join('+')
      if (seen.has(key)) continue
      seen.add(key)
      combos.push(makeCombo(items, r, isStudent, profile, isFasting))
    }
  }
  return combos
}

const tolerance = (k, n) => (k === 'kcal' ? Math.max(40, Math.round(n * 0.15)) : Math.max(3, Math.round(n * 0.2)))

/** Every condition in the request, as a hard rule with a "how far off" measure for closest matches. */
function buildRules(f, cap, floor) {
  const R = []
  const add = (label, ok, gap = (c) => (ok(c) ? 0 : 1)) => R.push({ label, ok, gap })
  if (cap < Infinity) add(`under ₹${cap}`, (c) => c.bill.total <= cap, (c) => Math.max(0, c.bill.total - cap) / cap)
  if (floor) add(`above ₹${floor}`, (c) => c.bill.total >= floor, (c) => Math.max(0, floor - c.bill.total) / floor)
  for (const [k, s] of Object.entries(f.nut || {})) {
    const v = (c) => c[k]
    if (s.about != null) {
      const tol = tolerance(k, s.about)
      add(`${nutLabel(k, s)} (±${tol})`, (c) => Math.abs(v(c) - s.about) <= tol, (c) => Math.max(0, Math.abs(v(c) - s.about) - tol) / Math.max(1, s.about))
    }
    if (s.max != null) add(nutLabel(k, { max: s.max }), (c) => v(c) <= s.max, (c) => Math.max(0, v(c) - s.max) / Math.max(1, s.max))
    if (s.min != null) add(nutLabel(k, { min: s.min }), (c) => v(c) >= s.min, (c) => Math.max(0, s.min - v(c)) / Math.max(1, s.min))
  }
  if (f.highProtein && !f.nut?.protein) add('high protein (20 g+)', (c) => c.protein >= 20, (c) => Math.max(0, 20 - c.protein) / 20)
  if (f.lowProtein && !f.nut?.protein) add('low protein (under 10 g)', (c) => c.protein <= 10)
  if (f.lowFat && !f.nut?.fat) add('low fat (15 g or less)', (c) => c.fat <= 15, (c) => Math.max(0, c.fat - 15) / 15)
  if (f.highFat && !f.nut?.fat) add('high fat (25 g+)', (c) => c.fat >= 25)
  if (f.lowCarb && !f.nut?.carbs) add('low carb (45 g or less)', (c) => c.carbs <= 45, (c) => Math.max(0, c.carbs - 45) / 45)
  if (f.highCarb && !f.nut?.carbs) add('high carb (70 g+)', (c) => c.carbs >= 70)
  if (f.lowCal && !f.nut?.kcal) add('light (450 kcal or less)', (c) => c.kcal <= 450, (c) => Math.max(0, c.kcal - 450) / 450)
  if (f.filling && !f.nut?.kcal) add('filling (550 kcal+)', (c) => c.kcal >= 550, (c) => Math.max(0, 550 - c.kcal) / 550)
  if (f.quick) add('quick (25 min or less)', (c) => c.restaurant.eta <= 25)
  if (f.notFried) add('not fried', (c) => !c.items.some((d) => d.tags.includes('fried')))
  if (f.notSpicy) add('not spicy', (c) => !c.spicy)
  if (f.spicy) add('spicy', (c) => c.spicy)
  if (f.noSweet) add('no sweets', (c) => !c.items.some(isSweet))
  if (f.wantSweet) add('something sweet', (c) => c.items.some(isSweet))
  if (f.vegFocus) add('with vegetables', (c) => c.items.some((d) => d.tags.includes('vegetables')))
  if (f.healthy) add('no junk food', (c) => !c.items.some((d) => d.tags.includes('junk')))
  if (f.ironRich) add('iron-rich', (c) => c.items.some((d) => d.tags.includes('ironRich')))
  if (f.comfort) add('comfort food', (c) => c.items.some((d) => d.tags.includes('comfort') || d.tags.includes('warm')))
  return R
}

export const PROTEIN_META = { title: 'Most protein', blurb: 'Closest to your protein goal', emoji: '💪' }
export const PICK_META = {
  value: { title: 'Best value', blurb: 'Most food and protein per rupee', emoji: '💰' },
  healthy: { title: 'Healthiest', blurb: 'Veggies, protein, less junk', emoji: '🥗' },
  filling: { title: 'Most filling', blurb: 'Keeps you going till dinner', emoji: '🍽️' },
  closest: { title: 'Close match', blurb: "Doesn't meet everything", emoji: '≈' },
}
const CHEAPEST_META = { title: 'Cheapest', blurb: 'Lowest price after coupons', emoji: '💰' }
const LIGHTEST_META = { title: 'Lightest', blurb: 'Fewest calories', emoji: '🪶' }
const LEANEST_META = { title: 'Least fat', blurb: 'Lowest estimated fat', emoji: '💧' }
const CLOSEST_META = { title: 'Closest to your numbers', blurb: 'Nearest to what you asked', emoji: '🎯' }

const nutri = (d) => `~${d.protein} g protein, ~${d.kcal} kcal, ~${d.fat} g fat, ~${d.carbs} g carbs`

/**
 * Returns { cap, budgetGiven, picks: [{kind, combo, meta?, misses?}], under, closest, notes, info, matched, rules }.
 * cap = the asked budget, or Infinity when no budget was given.
 */
export function recommend({ filters: f, profile, isFasting, showAll, isStudent, weeklyLeft }) {
  const notes = []
  const budgetGiven = !!f.budget && !f.noBudget
  const cap = budgetGiven ? f.budget : Infinity
  const floor = f.budgetMin && !f.noBudget ? f.budgetMin : 0
  if (budgetGiven && weeklyLeft !== undefined && weeklyLeft < f.budget) notes.push(`Heads up: that's more than the ₹${Math.max(0, Math.floor(weeklyLeft))} left in your weekly budget.`)
  // When a dish is hidden by Safe Mode, that note already explains it; drop the general Safe Mode reminder.
  const tidy = () => { if (notes.some((n) => n.includes('is hidden by your Safe Mode'))) { const i = notes.findIndex((n) => n.startsWith('Safe Mode keeps')); if (i >= 0) notes.splice(i, 1) } return notes }
  const empty = (extra = {}) => ({ cap, budgetGiven, asked: f.budget, picks: [], under: [], closest: [], notes: tidy(), info: null, matched: [], rules: [], ...extra })

  if (f.diet && f.diet !== profile.diet && !showAll) {
    const stricter = { jain: 3, vegan: 3, veg: 2, egg: 1.5, nonveg: 1 }
    const label = DIETS.find((x) => x.id === profile.diet)?.label.replace(/ \(.*\)/, '') || profile.diet
    if ((stricter[f.diet] || 0) < (stricter[profile.diet] || 0)) notes.push(`Safe Mode keeps your ${label} preference on. Turn on "Show all dishes anyway" to see more.`)
  }
  for (const w of f.notOnMenu || []) notes.push(`${w[0].toUpperCase() + w.slice(1)} isn't on any menu near you yet (sample data).`)
  if (f.notOnMenu?.length && !f.dishes?.length) return empty()

  // Specific dishes: find them, and explain if Safe Mode rules them out.
  let wanted = null, info = null
  const { dishes: matched } = matchDishes(f.dishes)
  if (f.dishes?.length) {
    if (!matched.length) { notes.push(`I couldn't find "${f.dishes.join(', ')}" on any menu near you.`); return empty() }
    const excl = new Set((f.exclude || []).flatMap((g) => dishesFor(g).map((d) => d.id)))
    const allowed = matched.filter((d) => !excl.has(d.id) && (showAll || checkItem(d, profile, isFasting).safe))
    if (!allowed.length) {
      const d = matched.find((x) => !excl.has(x.id)) || matched[0]
      const more = matched.length > 1 ? ` (and ${matched.length - 1} similar dish${matched.length > 2 ? 'es' : ''})` : ''
      const why = checkItem(d, profile, isFasting).reasons
      notes.push(why.length ? `${d.name}${more} is hidden by your Safe Mode: ${why.join(', ').replace(/^./, (c) => c.toLowerCase())}. Turn on "Show all dishes anyway" if you still want to see it.` : `Every ${f.dishes.join(' / ')} dish has something you asked to leave out.`)
      return empty({ matched: matched.map((x) => x.name) })
    }
    wanted = new Set(allowed.map((d) => d.id))
    if (allowed.length < matched.length && !showAll) notes.push(`${matched.length - allowed.length} more ${f.dishes.join(' / ')} dish${matched.length - allowed.length > 1 ? 'es are' : ' is'} hidden by your Safe Mode or what you asked to leave out.`)
    if (f.info) info = matched.slice(0, 4).map((d) => `${d.name} (${sourceById(d.r).name}): ${nutri(d)}`)
  }

  let all = buildCombos({ filters: f, profile, isFasting, showAll, isStudent, wanted })
  if (f.skipKeys?.length) {
    const rest = all.filter((c) => !f.skipKeys.includes(c.key))
    if (rest.length) all = rest
    else notes.push("That's everything that matches. Try a different budget or dish.")
  }
  const rules = buildRules(f, cap, floor)
  const misses = (c) => rules.filter((r) => !r.ok(c)).map((r) => r.label)
  const gap = (c) => rules.reduce((s, r) => s + r.gap(c), 0)
  // "chai and poha": meals that include as many of the asked dishes as possible.
  if (wanted && f.dishes.length > 1 && !matchDishes(f.dishes).all && !f.anyOf) {
    const groupsIn = (c) => f.dishes.filter((g) => c.items.some((d) => dishesFor(g).some((x) => x.id === d.id))).length
    const most = Math.max(0, ...all.map(groupsIn))
    all = all.filter((c) => groupsIn(c) === most)
  }
  let pool = all.filter((c) => rules.every((r) => r.ok(c)))
  // Only what was asked: if single dishes already fit, don't pad the answer with extra items.
  if (pool.some((c) => c.items.length === 1) && !(wanted && f.dishes.length > 1 && !f.anyOf && pool.some((c) => c.items.length > 1))) pool = pool.filter((c) => c.items.length === 1)

  // Nothing matches everything: say exactly what can't be met and show the closest options, labelled.
  let closest = []
  if (!pool.length && all.length) {
    const ranked = all.map((c) => ({ c, m: misses(c), g: gap(c) })).sort((a, b) => a.m.length - b.m.length || a.g - b.g || a.c.items.length - b.c.items.length || a.c.bill.total - b.c.bill.total)
    const seen = new Set()
    for (const x of ranked) { if (seen.has(x.c.restaurant.id + x.c.items[0].id)) continue; seen.add(x.c.restaurant.id + x.c.items[0].id); closest.push({ kind: 'closest', combo: x.c, misses: x.m }); if (closest.length === 3) break }
    const blocking = rules.filter((r) => !all.some((c) => r.ok(c))).map((r) => r.label)
    const what = f.dishes?.length ? `${f.dishes.join(matchDishes(f.dishes).all ? ' ' : ' / ')} ` : ''
    notes.push(blocking.length
      ? `No ${what}option near you is ${blocking.join(', ')}. The closest ones are below; each card says what it misses.`
      : `No single ${what}option meets all of: ${rules.map((r) => r.label).join(', ')}. The closest ones are below; each card says what it misses.`)
    const pt = f.nut?.protein?.min ?? f.nut?.protein?.about
    if (pt && pt > 60) notes.push(`For reference, ${pt} g of protein is more than most people get in a whole day (a common rough guide is about 0.8–1 g per kg of body weight). Spreading it over the day works better, e.g. "40 g protein lunch". General info, not medical advice.`)
  } else if (!all.length) {
    notes.push(f.fasting ? 'Nothing vrat-friendly matches that near you.' : f.quick ? 'Nothing matching that delivers quickly near you.' : 'Nothing on nearby menus matches that combination of diet, cuisine and filters.')
  }

  // Rank what matches.
  const prefs = (c) => 1 + 0.15 * [f.comfort && c.items.some((d) => d.tags.includes('comfort')), f.filling && c.kcal >= 600].filter(Boolean).length
  const proteinGoal = f.nut?.protein || f.highProtein
  const aboutKeys = Object.entries(f.nut || {}).filter(([, s]) => s.about != null)
  const closeness = (c) => -aboutKeys.reduce((s, [k, sp]) => s + Math.abs(c[k] - sp.about) / Math.max(1, sp.about), 0)
  const cheapFirst = f.cheap || (wanted && !f.healthy && !proteinGoal)
  const one = (c) => (c.items.length - 1) * 0.5 // prefer a single dish when it's just as good
  const scorers = {
    value: cheapFirst ? (c) => -c.bill.total - one(c) * 20 : (c) => ((c.protein * 2 + c.kcal / 25) / Math.max(1, c.bill.total)) * prefs(c) - one(c),
    healthy: aboutKeys.length ? (c) => closeness(c) * 100 + c.health / 100
      : f.lowFat || f.nut?.fat?.max != null ? (c) => -c.fat + c.health / 100
      : f.lowCal || f.nut?.kcal?.max != null ? (c) => -c.kcal + c.health / 10
      : (c) => c.health * prefs(c) - (f.lowCarb ? c.carbs / 3 : 0) - one(c) * 5,
    filling: proteinGoal ? (c) => c.protein * 100 + c.kcal / 10 : (c) => (c.kcal + c.protein * 4) * prefs(c),
  }
  const meta = {
    value: cheapFirst ? CHEAPEST_META : null,
    healthy: aboutKeys.length ? CLOSEST_META : f.lowFat || f.nut?.fat?.max != null ? LEANEST_META : f.lowCal || f.nut?.kcal?.max != null ? LIGHTEST_META : null,
    filling: proteinGoal ? PROTEIN_META : null,
  }
  const picks = []
  const used = new Set(), usedRestaurants = new Set()
  const order = meta.healthy === CLOSEST_META ? ['healthy', 'value', 'filling'] : meta.filling === PROTEIN_META ? ['filling', 'value', 'healthy'] : ['value', 'healthy', 'filling']
  for (const kind of order) {
    const sorted = pool.filter((c) => !used.has(c.key)).sort((a, b) => scorers[kind](b) - scorers[kind](a) || a.bill.total - b.bill.total)
    const best = meta[kind] === PROTEIN_META || meta[kind] === CLOSEST_META ? sorted[0] : sorted.find((c) => !usedRestaurants.has(c.restaurant.id)) || sorted[0]
    if (best) { used.add(best.key); usedRestaurants.add(best.restaurant.id); picks.push({ kind, combo: best, ...(meta[kind] ? { meta: meta[kind] } : {}) }) }
  }
  picks.sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind))
  // Every single dish that matches everything (the full list under the picks).
  const under = pool.filter((c) => c.items.length === 1).sort((a, b) => (aboutKeys.length ? closeness(b) - closeness(a) : 0) || a.bill.total - b.bill.total || b.protein - a.protein)

  tidy()
  return { cap, budgetGiven, asked: f.budget, picks, under, closest, notes, info, matched: matched.map((d) => d.name), found: wanted ? wanted.size : 0, rules: rules.map((r) => r.label) }
}

export { sourceById }
