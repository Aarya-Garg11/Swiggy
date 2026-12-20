// ─────────────────────────────────────────────────────────────
// SAMPLE DATA — every restaurant, dish, price, coupon and history
// entry in this file is made up for the prototype.
// Dietary / allergen fields are "restaurant-declared" sample values.
// ─────────────────────────────────────────────────────────────

export const RESTAURANTS = [
  { id: 'r1', name: 'Annapurna Thali House', cuisine: 'North Indian', tagline: 'Thalis · North Indian', rating: 4.3, eta: 28, distanceKm: 1.2, deliveryFee: 30, studentDiscount: 10, hue: 'from-amber-200 to-orange-300', emoji: '🍛' },
  { id: 'r2', name: 'Shree Jain Bhojanalaya', cuisine: 'Jain', tagline: 'Pure Jain · North Indian · Rajasthani', rating: 4.5, eta: 30, distanceKm: 1.6, deliveryFee: 25, studentDiscount: 10, hue: 'from-lime-200 to-green-300', emoji: '🥘' },
  { id: 'r3', name: 'Wrap Station', cuisine: 'Wraps', tagline: 'Wraps · Rolls', rating: 4.2, eta: 22, distanceKm: 0.8, deliveryFee: 30, studentDiscount: 10, hue: 'from-yellow-200 to-amber-300', emoji: '🌯' },
  { id: 'r4', name: 'South Spice Express', cuisine: 'South Indian', tagline: 'Idli · Dosa · Curd rice', rating: 4.4, eta: 20, distanceKm: 0.9, deliveryFee: 25, studentDiscount: 10, hue: 'from-emerald-200 to-teal-300', emoji: '🥞' },
  { id: 'r5', name: 'Biryani Adda', cuisine: 'Biryani', tagline: 'Biryani · Mughlai', rating: 4.1, eta: 35, distanceKm: 2.1, deliveryFee: 40, studentDiscount: 5, hue: 'from-orange-200 to-red-300', emoji: '🍗' },
  { id: 'r6', name: 'Green Bowl Co.', cuisine: 'Healthy', tagline: 'Bowls · Salads · Smoothies', rating: 4.6, eta: 25, distanceKm: 1.4, deliveryFee: 35, studentDiscount: 10, hue: 'from-green-200 to-emerald-300', emoji: '🥗' },
  { id: 'r7', name: 'Chai & Poha Point', cuisine: 'Snacks', tagline: 'Breakfast · Chai · Snacks', rating: 4.3, eta: 15, distanceKm: 0.4, deliveryFee: 20, studentDiscount: 10, hue: 'from-amber-100 to-yellow-300', emoji: '☕' },
  { id: 'r8', name: 'Midnight Maggi Hub', cuisine: 'Late night', tagline: 'Late night · Snacks · till 3 AM', rating: 4.0, eta: 20, distanceKm: 0.7, deliveryFee: 30, studentDiscount: 5, lateNight: true, hue: 'from-indigo-200 to-violet-300', emoji: '🍜' },
  { id: 'r9', name: 'Punjabi Tadka Dhaba', cuisine: 'North Indian', tagline: 'Punjabi · Tandoor · Lassi', rating: 4.2, eta: 32, distanceKm: 1.8, deliveryFee: 35, studentDiscount: 10, hue: 'from-orange-200 to-amber-300', emoji: '🫓' },
  { id: 'r10', name: 'Momo Mania', cuisine: 'Chinese', tagline: 'Momos · Thukpa · Indo-Chinese', rating: 4.3, eta: 22, distanceKm: 0.9, deliveryFee: 25, studentDiscount: 10, hue: 'from-sky-200 to-cyan-300', emoji: '🥟' },
  { id: 'r11', name: 'Slice of Italy', cuisine: 'Pizza', tagline: 'Pizza · Pasta · Garlic bread', rating: 4.1, eta: 30, distanceKm: 1.5, deliveryFee: 35, studentDiscount: 10, hue: 'from-red-200 to-orange-300', emoji: '🍕' },
  { id: 'r12', name: 'Udupi Café', cuisine: 'South Indian', tagline: 'Udupi · Dosa · Filter coffee', rating: 4.5, eta: 18, distanceKm: 0.6, deliveryFee: 20, studentDiscount: 10, hue: 'from-teal-200 to-emerald-300', emoji: '☕' },
  { id: 'r13', name: 'Sweet Tooth', cuisine: 'Desserts', tagline: 'Indian sweets · Desserts · Shakes', rating: 4.4, eta: 20, distanceKm: 1.1, deliveryFee: 25, studentDiscount: 5, hue: 'from-pink-200 to-rose-300', emoji: '🍨' },
]

// Comfort Care partner store. Never listed with restaurants; only reachable
// through Comfort Care when the student has switched it on.
export const CARE_STORE = { id: 'care', name: 'Campus Essentials', cuisine: 'Store', tagline: 'Partner store · personal care', rating: 4.5, eta: 25, distanceKm: 1.0, deliveryFee: 20, studentDiscount: 0, hue: 'from-rose-100 to-pink-200', emoji: '🛍️', isStore: true }

export const ALL_SOURCES = [...RESTAURANTS, CARE_STORE]
export const sourceById = (id) => ALL_SOURCES.find((r) => r.id === id)

// diet: 'veg' | 'egg' | 'nonveg'.  jain = no onion, garlic or root vegetables.
// course: 'main' | 'side' | 'snack' | 'drink'.  protein (g), kcal, fat and carbs are estimates.
const D = (id, r, name, price, o) => ({
  id, r, name, price,
  diet: 'veg', jain: false, vegan: false, fasting: false,
  allergens: [], protein: 5, kcal: 300, tags: [], course: 'main', desc: '',
  ...o,
})

export const DISHES = [
  // r1 Annapurna Thali House
  D('d110', 'r1', 'Jain Dal Makhani + Jeera Rice', 119, { jain: true, allergens: ['dairy'], protein: 16, kcal: 620, tags: ['filling', 'comfort'], desc: 'Slow-cooked black dal, no onion-garlic · jeera rice' }),
  D('d101', 'r1', 'Mixed Veg Thali', 89, { allergens: ['dairy', 'gluten'], protein: 15, kcal: 650, tags: ['vegetables', 'balanced', 'filling', 'healthy'], desc: 'Seasonal sabzi, dal, 3 roti, rice, salad' }),
  D('d102', 'r1', 'Dal-Rice Thali', 99, { allergens: ['dairy'], protein: 16, kcal: 620, tags: ['balanced', 'filling', 'vegetables'], desc: 'Dal tadka, jeera rice, aloo-gobi, papad' }),
  D('d103', 'r1', 'Rajma Chawal', 119, { protein: 17, kcal: 600, tags: ['filling', 'spicy'], vegan: true, desc: 'Slow-cooked rajma with steamed rice' }),
  D('d104', 'r1', 'Paneer Butter Masala + 2 Roti', 159, { allergens: ['dairy', 'gluten'], protein: 22, kcal: 720, tags: ['filling', 'highProtein'], desc: 'Rich tomato gravy, soft paneer' }),
  D('d105', 'r1', 'Chole Bhature', 109, { allergens: ['gluten', 'dairy'], protein: 14, kcal: 820, tags: ['junk', 'fried', 'filling', 'spicy'], desc: '2 bhature, chole, pickle' }),
  D('d106', 'r1', 'Aloo Paratha with Curd', 79, { allergens: ['gluten', 'dairy'], protein: 9, kcal: 480, tags: ['quick'], desc: '2 parathas, curd, pickle' }),

  D('d107', 'r1', 'Navratri Vrat Thali', 149, { fasting: true, allergens: ['dairy'], protein: 12, kcal: 720, tags: ['filling', 'balanced', 'vrat'], desc: 'Kuttu puri, aloo sabzi, samak rice, curd · sendha namak' }),
  D('d108', 'r1', 'Sabudana Vada (3) with Curd', 79, { fasting: true, allergens: ['peanut', 'dairy'], protein: 6, kcal: 430, tags: ['fried', 'quick', 'vrat'], course: 'snack', desc: 'Crisp vadas, sendha namak' }),
  D('d109', 'r1', 'Egg Curry + Jeera Rice', 119, { diet: 'egg', allergens: ['egg'], protein: 20, kcal: 620, tags: ['filling', 'balanced', 'highProtein'], desc: '2 eggs in onion-tomato gravy' }),

  // r2 Shree Jain Bhojanalaya
  D('d201', 'r2', 'Jain Dal Thali', 110, { jain: true, allergens: ['dairy', 'gluten'], protein: 16, kcal: 600, tags: ['balanced', 'filling', 'vegetables', 'healthy'], desc: 'Dal, lauki sabzi, 3 phulka, rice, kachumber (no onion-garlic)' }),
  D('d202', 'r2', 'Jain Paneer Masala + 3 Phulka', 139, { jain: true, allergens: ['dairy', 'gluten'], protein: 24, kcal: 680, tags: ['highProtein', 'filling'], desc: 'Tomato-cashew gravy, no onion-garlic' }),
  D('d203', 'r2', 'Moong Dal Chilla (2 pcs)', 79, { jain: true, vegan: true, protein: 14, kcal: 320, tags: ['healthy', 'light', 'quick'], desc: 'With green chutney' }),
  D('d204', 'r2', 'Sabudana Khichdi (no potato)', 89, { jain: true, fasting: true, allergens: ['peanut'], protein: 6, kcal: 450, tags: ['light'], desc: 'Vrat-friendly, with peanuts' }),
  D('d205', 'r2', 'Jain Pav Bhaji', 99, { jain: true, allergens: ['dairy', 'gluten'], protein: 9, kcal: 560, tags: ['spicy', 'filling'], desc: 'Raw-banana bhaji, buttered pav' }),
  D('d206', 'r2', 'Moong Khichdi with Kadhi', 95, { jain: true, allergens: ['dairy'], protein: 15, kcal: 520, tags: ['comfort', 'light', 'balanced', 'healthy', 'warm'], desc: 'Soft khichdi, warm kadhi, ghee' }),
  D('d207', 'r2', 'Makhana Roast (ghee)', 60, { jain: true, fasting: true, allergens: ['dairy'], protein: 5, kcal: 180, tags: ['studySnack', 'light', 'healthy'], course: 'snack', desc: 'Lightly salted fox nuts' }),

  D('d208', 'r2', 'Palak Moong Khichdi', 99, { jain: true, allergens: ['dairy'], protein: 15, kcal: 480, tags: ['comfort', 'warm', 'ironRich', 'vegetables', 'healthy', 'balanced', 'light'], desc: 'Spinach, moong dal and rice, soft and warm' }),

  D('d209', 'r2', 'Samak Rice Khichdi (vrat)', 89, { jain: true, fasting: true, allergens: ['dairy'], protein: 6, kcal: 420, tags: ['light', 'comfort', 'warm', 'vrat'], desc: 'Barnyard millet, ghee, jeera, sendha namak · no potato' }),
  D('d210', 'r2', 'Rajgira Paratha + Curd', 99, { jain: true, fasting: true, allergens: ['dairy'], protein: 11, kcal: 480, tags: ['filling', 'vrat'], desc: 'Amaranth flour parathas (2), fresh curd' }),
  D('d211', 'r2', 'Makhana Kheer', 69, { jain: true, fasting: true, allergens: ['dairy'], protein: 7, kcal: 260, tags: ['comfort', 'sweet', 'vrat'], course: 'snack', desc: 'Fox nuts slow-cooked in milk' }),

  // r3 Wrap Station
  D('d301', 'r3', 'Paneer Tikka Wrap', 129, { allergens: ['dairy', 'gluten'], protein: 21, kcal: 520, tags: ['highProtein', 'quick', 'spicy'], desc: 'Tandoori paneer, onion, mint mayo' }),
  D('d302', 'r3', 'Jain Paneer Wrap', 129, { jain: true, allergens: ['dairy', 'gluten'], protein: 20, kcal: 500, tags: ['highProtein', 'quick'], desc: 'No onion, garlic or potato' }),
  D('d303', 'r3', 'Egg Roll', 79, { diet: 'egg', allergens: ['egg', 'gluten'], protein: 13, kcal: 420, tags: ['quick', 'spicy'], desc: 'Kolkata-style, 1 egg' }),
  D('d304', 'r3', 'Double Egg Chicken Roll', 119, { diet: 'nonveg', allergens: ['egg', 'gluten'], protein: 24, kcal: 560, tags: ['highProtein', 'filling', 'spicy'], desc: 'Chicken tikka, 2 eggs' }),
  D('d305', 'r3', 'Veg Hummus Wrap', 109, { vegan: true, allergens: ['gluten', 'sesame'], protein: 11, kcal: 430, tags: ['healthy', 'vegetables', 'quick'], desc: 'Hummus, grilled veggies, onion' }),
  D('d306', 'r3', 'Masala Fries', 69, { vegan: true, protein: 3, kcal: 380, tags: ['junk', 'fried', 'spicy'], course: 'side', desc: 'Peri-peri dusted' }),

  // r4 South Spice Express
  D('d401', 'r4', 'Idli-Sambar (4 pcs)', 69, { vegan: true, protein: 10, kcal: 340, tags: ['healthy', 'light', 'quick'], desc: 'With coconut chutney' }),
  D('d402', 'r4', 'Curd Rice', 69, { jain: true, allergens: ['dairy'], protein: 8, kcal: 380, tags: ['light', 'comfort'], desc: 'Tempered with mustard and curry leaves' }),
  D('d412', 'r4', 'Jain Masala Dosa (no potato)', 99, { jain: true, allergens: ['dairy'], protein: 8, kcal: 450, tags: ['filling'], desc: 'Raw-banana & paneer masala, no onion-garlic · sambar, chutney' }),
  D('d403', 'r4', 'Masala Dosa', 89, { allergens: ['dairy'], protein: 8, kcal: 480, tags: ['filling'], desc: 'Potato masala, sambar, chutney' }),
  D('d404', 'r4', 'Pesarattu (moong dosa)', 89, { vegan: true, protein: 15, kcal: 380, tags: ['highProtein', 'healthy', 'quick'], desc: 'Green moong crepe, ginger chutney' }),
  D('d405', 'r4', 'Lemon Rice', 65, { vegan: true, allergens: ['peanut'], protein: 6, kcal: 420, tags: ['quick'], desc: 'With peanuts and curry leaves' }),
  D('d406', 'r4', 'Filter Coffee', 35, { jain: true, allergens: ['dairy'], protein: 3, kcal: 90, tags: ['studySnack', 'quick'], course: 'drink' }),
  D('d407', 'r4', 'Egg Dosa', 79, { diet: 'egg', allergens: ['egg'], protein: 14, kcal: 380, tags: ['quick'], desc: 'Dosa with egg spread, chutney' }),

  // r5 Biryani Adda
  D('d501', 'r5', 'Chicken Biryani', 179, { diet: 'nonveg', allergens: ['dairy'], protein: 28, kcal: 780, tags: ['filling', 'highProtein', 'spicy'], desc: 'Hyderabadi dum, with salan' }),
  D('d502', 'r5', 'Egg Biryani', 139, { diet: 'egg', allergens: ['egg', 'dairy'], protein: 18, kcal: 700, tags: ['filling', 'spicy'], desc: '2 eggs, fragrant rice' }),
  D('d508', 'r5', 'Jain Veg Pulao + Raita', 129, { jain: true, allergens: ['dairy'], protein: 10, kcal: 560, tags: ['filling'], desc: 'Basmati, peas, capsicum, paneer · no onion-garlic-potato' }),
  D('d503', 'r5', 'Veg Dum Biryani', 129, { allergens: ['dairy'], protein: 10, kcal: 650, tags: ['filling', 'spicy'], desc: 'Mixed veg, fried onions' }),
  D('d504', 'r5', 'Chicken Curry + Rice', 159, { diet: 'nonveg', allergens: ['dairy'], protein: 26, kcal: 680, tags: ['highProtein', 'filling'], desc: 'Home-style curry' }),
  D('d505', 'r5', 'Cucumber Raita', 35, { jain: true, allergens: ['dairy'], protein: 3, kcal: 80, tags: ['light'], course: 'side' }),

  // r6 Green Bowl Co.
  D('d601', 'r6', 'Paneer Power Salad Bowl', 149, { jain: true, allergens: ['dairy'], protein: 24, kcal: 420, tags: ['healthy', 'highProtein', 'vegetables', 'balanced'], desc: 'Grilled paneer, greens, capsicum, lemon dressing' }),
  D('d609', 'r6', 'Egg White Protein Bowl', 159, { diet: 'egg', allergens: ['egg'], protein: 32, kcal: 410, tags: ['healthy', 'highProtein', 'vegetables', 'balanced'], desc: '5 egg whites, quinoa, greens' }),
  D('d602', 'r6', 'Chana Quinoa Bowl', 139, { jain: true, vegan: true, protein: 18, kcal: 460, tags: ['healthy', 'highProtein', 'vegetables', 'balanced'], desc: 'Chickpeas, quinoa, cucumber, tomato' }),
  D('d603', 'r6', 'Grilled Chicken Bowl', 179, { diet: 'nonveg', protein: 34, kcal: 480, tags: ['healthy', 'highProtein', 'vegetables', 'balanced'], desc: 'Herb chicken, brown rice, veggies' }),
  D('d604', 'r6', 'Seasonal Fruit Bowl', 79, { jain: true, vegan: true, fasting: true, protein: 3, kcal: 210, tags: ['healthy', 'light', 'studySnack', 'comfort'], course: 'snack', desc: 'Papaya, apple, pomegranate, banana' }),
  D('d605', 'r6', 'Warm Tomato Soup', 79, { vegan: true, protein: 3, kcal: 150, tags: ['comfort', 'light', 'warm', 'vegetables'], course: 'side', desc: 'With garlic croutons', allergens: ['gluten'] }),
  D('d606', 'r6', 'Sprouts Chaat', 69, { vegan: true, protein: 12, kcal: 240, tags: ['healthy', 'quick', 'vegetables'], course: 'snack', desc: 'Moong sprouts, onion, tomato, lemon' }),
  D('d608', 'r6', 'Chamomile Tea', 49, { jain: true, vegan: true, fasting: true, protein: 0, kcal: 5, tags: ['comfort', 'warm', 'caffeineFree'], course: 'drink', desc: 'Caffeine-free, calming' }),
  D('d607', 'r6', 'Banana Peanut Butter Smoothie', 99, { jain: true, fasting: true, allergens: ['dairy', 'peanut'], protein: 14, kcal: 380, tags: ['studySnack', 'filling'], course: 'drink' }),

  // r7 Chai & Poha Point
  D('d701', 'r7', 'Kanda Poha', 45, { vegan: true, allergens: ['peanut'], protein: 6, kcal: 300, tags: ['light', 'quick'], desc: 'Onion poha with peanuts' }),
  D('d702', 'r7', 'Jain Poha (no onion)', 45, { jain: true, vegan: true, allergens: ['peanut'], protein: 6, kcal: 290, tags: ['light', 'quick'] }),
  D('d703', 'r7', 'Vegetable Upma', 49, { allergens: ['gluten'], protein: 6, kcal: 320, tags: ['light', 'quick', 'vegetables'] }),
  D('d704', 'r7', 'Masala Chai', 20, { allergens: ['dairy'], protein: 2, kcal: 80, tags: ['studySnack', 'quick', 'warm'], course: 'drink', desc: 'With ginger' }),
  D('d705', 'r7', 'Elaichi Chai', 20, { jain: true, allergens: ['dairy'], protein: 2, kcal: 80, tags: ['studySnack', 'quick', 'warm', 'comfort'], course: 'drink' }),
  D('d706', 'r7', 'Vada Pav', 30, { allergens: ['gluten'], vegan: true, protein: 5, kcal: 290, tags: ['junk', 'fried', 'quick', 'spicy'], course: 'snack' }),
  D('d707', 'r7', 'Peanut Chikki (jaggery)', 25, { jain: true, vegan: true, fasting: true, allergens: ['peanut'], protein: 4, kcal: 150, tags: ['studySnack', 'comfort', 'jaggery'], course: 'snack' }),
  D('d708', 'r7', 'Gur Til Ladoo (2 pcs)', 40, { jain: true, vegan: true, allergens: ['sesame'], protein: 3, kcal: 180, tags: ['comfort', 'jaggery', 'ironRich'], course: 'snack', desc: 'Jaggery and sesame' }),
  D('d709', 'r7', 'Haldi Doodh', 45, { allergens: ['dairy'], protein: 6, kcal: 160, tags: ['comfort', 'warm'], course: 'drink', desc: 'Warm turmeric milk' }),

  D('d710', 'r7', 'Dates & Nuts Ladoo (2 pcs)', 50, { jain: true, vegan: true, fasting: true, allergens: ['tree nuts'], protein: 4, kcal: 220, tags: ['comfort', 'ironRich', 'studySnack', 'sweet'], course: 'snack', desc: 'No added sugar, just dates' }),
  D('d711', 'r7', 'Ginger Lemon Tea', 30, { vegan: true, protein: 0, kcal: 20, tags: ['comfort', 'warm', 'caffeineFree'], course: 'drink', desc: 'Herbal, no tea leaves' }),

  D('d712', 'r7', 'Fruit Chaat (sendha namak)', 49, { jain: true, vegan: true, fasting: true, protein: 2, kcal: 150, tags: ['healthy', 'light', 'vrat'], course: 'snack', desc: 'Apple, papaya, banana, pomegranate' }),
  D('d713', 'r7', 'Plain Chaas (sendha namak)', 25, { jain: true, fasting: true, allergens: ['dairy'], protein: 3, kcal: 60, tags: ['light', 'vrat'], course: 'drink' }),
  D('d714', 'r7', 'Boiled Eggs (2) + Butter Toast', 49, { diet: 'egg', allergens: ['egg', 'gluten', 'dairy'], protein: 15, kcal: 330, tags: ['quick', 'highProtein', 'studySnack'], course: 'snack' }),

  // r8 Midnight Maggi Hub
  D('d801', 'r8', 'Masala Maggi', 59, { allergens: ['gluten'], protein: 7, kcal: 400, tags: ['junk', 'quick', 'lateNight', 'spicy'] }),
  D('d802', 'r8', 'Cheese Maggi', 79, { allergens: ['gluten', 'dairy'], protein: 10, kcal: 480, tags: ['junk', 'quick', 'lateNight'] }),
  D('d803', 'r8', 'Egg Bhurji Pav', 79, { diet: 'egg', allergens: ['egg', 'gluten', 'dairy'], protein: 15, kcal: 450, tags: ['lateNight', 'quick', 'filling'] }),
  D('d804', 'r8', 'Roasted Makhana Mix', 55, { jain: true, vegan: true, fasting: true, protein: 5, kcal: 170, tags: ['studySnack', 'lateNight', 'light', 'healthy'], course: 'snack' }),
  D('d808', 'r8', 'Jain Hakka Noodles', 99, { jain: true, vegan: true, allergens: ['gluten', 'soy'], protein: 9, kcal: 480, tags: ['lateNight', 'quick', 'spicy'], desc: 'Cabbage, capsicum, beans · no onion-garlic' }),
  D('d805', 'r8', 'Hot Chocolate', 69, { jain: true, allergens: ['dairy'], protein: 7, kcal: 260, tags: ['lateNight', 'comfort', 'studySnack', 'warm'], course: 'drink' }),
  D('d806', 'r8', 'Dark Chocolate Bar (55%)', 60, { jain: true, allergens: ['dairy', 'soy'], protein: 3, kcal: 230, tags: ['comfort', 'studySnack', 'lateNight', 'ironRich', 'sweet'], course: 'snack' }),
  D('d807', 'r8', 'Dry Fruit Trail Mix', 89, { jain: true, vegan: true, fasting: true, allergens: ['tree nuts'], protein: 8, kcal: 300, tags: ['studySnack', 'healthy', 'lateNight', 'ironRich'], course: 'snack' }),

  // r9 Punjabi Tadka Dhaba
  D('d901', 'r9', 'Paneer Tikka Masala + 2 Butter Naan', 179, { allergens: ['dairy', 'gluten'], protein: 26, kcal: 820, tags: ['filling', 'highProtein', 'spicy'], desc: 'Tandoori paneer in onion-tomato masala' }),
  D('d902', 'r9', 'Dal Makhani + Jeera Rice', 139, { allergens: ['dairy'], protein: 16, kcal: 640, tags: ['filling', 'comfort'], desc: 'Slow-cooked black dal, cream' }),
  D('d903', 'r9', 'Butter Chicken + 2 Naan', 229, { diet: 'nonveg', allergens: ['dairy', 'gluten'], protein: 34, kcal: 920, tags: ['filling', 'highProtein'], desc: 'Tandoori chicken in makhani gravy' }),
  D('d904', 'r9', 'Amritsari Chole + 2 Kulcha', 129, { allergens: ['gluten', 'dairy'], protein: 15, kcal: 700, tags: ['filling', 'spicy'], desc: 'Spiced chickpeas, stuffed kulcha' }),
  D('d905', 'r9', 'Jain Paneer Lababdar + 2 Roti', 169, { jain: true, allergens: ['dairy', 'gluten'], protein: 24, kcal: 700, tags: ['filling', 'highProtein'], desc: 'Tomato-cashew gravy, no onion-garlic' }),
  D('d906', 'r9', 'Sweet Lassi', 59, { allergens: ['dairy'], protein: 7, kcal: 240, tags: ['sweet', 'comfort'], course: 'drink', desc: 'Thick Punjabi lassi', jain: true }),

  // r10 Momo Mania
  D('d1001', 'r10', 'Veg Steamed Momos (8)', 89, { allergens: ['gluten', 'soy'], protein: 8, kcal: 340, tags: ['quick', 'light'], desc: 'Cabbage-carrot filling, red chutney' }),
  D('d1002', 'r10', 'Paneer Momos (8)', 109, { allergens: ['gluten', 'dairy'], protein: 14, kcal: 400, tags: ['quick', 'highProtein'], desc: 'Paneer-capsicum filling' }),
  D('d1003', 'r10', 'Chicken Momos (8)', 129, { diet: 'nonveg', allergens: ['gluten', 'soy'], protein: 20, kcal: 420, tags: ['quick', 'highProtein'], desc: 'Steamed, with spicy chutney' }),
  D('d1004', 'r10', 'Jain Cabbage Momos (8)', 99, { jain: true, vegan: true, allergens: ['gluten'], protein: 7, kcal: 320, tags: ['quick', 'light'], desc: 'No onion, garlic, carrot' }),
  D('d1005', 'r10', 'Veg Thukpa', 119, { vegan: true, allergens: ['gluten', 'soy'], protein: 9, kcal: 380, tags: ['warm', 'comfort', 'vegetables'], desc: 'Tibetan noodle soup' }),
  D('d1006', 'r10', 'Egg Fried Rice', 119, { diet: 'egg', allergens: ['egg', 'soy'], protein: 14, kcal: 560, tags: ['filling'], desc: 'Wok-tossed, spring onion' }),

  // r11 Slice of Italy
  D('d1101', 'r11', 'Margherita Pizza (8")', 149, { allergens: ['gluten', 'dairy'], protein: 16, kcal: 650, tags: ['filling', 'comfort'], desc: 'Tomato, mozzarella, basil' }),
  D('d1102', 'r11', 'Jain Veggie Pizza (8")', 169, { jain: true, allergens: ['gluten', 'dairy'], protein: 16, kcal: 680, tags: ['filling'], desc: 'Capsicum, tomato, corn, olives · no onion-garlic' }),
  D('d1103', 'r11', 'Chicken Tikka Pizza (8")', 219, { diet: 'nonveg', allergens: ['gluten', 'dairy'], protein: 28, kcal: 760, tags: ['filling', 'highProtein', 'spicy'], desc: 'Tandoori chicken, onion' }),
  D('d1104', 'r11', 'Penne Arrabbiata', 159, { vegan: true, allergens: ['gluten'], protein: 12, kcal: 560, tags: ['spicy'], desc: 'Spicy tomato sauce' }),
  D('d1105', 'r11', 'Garlic Bread (4)', 89, { allergens: ['gluten', 'dairy'], protein: 6, kcal: 320, tags: ['quick'], course: 'side', desc: 'With cheese dip' }),

  // r12 Udupi Café
  D('d1201', 'r12', 'Rava Idli (3) + Sambar', 79, { allergens: ['dairy'], protein: 8, kcal: 340, tags: ['breakfast', 'light', 'quick'], desc: 'Semolina idli, coconut chutney', jain: true }),
  D('d1202', 'r12', 'Medu Vada (2) + Sambar', 69, { vegan: true, protein: 9, kcal: 360, tags: ['breakfast', 'quick'], desc: 'Crispy urad dal vada', course: 'snack' }),
  D('d1203', 'r12', 'Set Dosa (3) + Saagu', 89, { allergens: ['dairy'], protein: 8, kcal: 420, tags: ['breakfast', 'filling'], desc: 'Soft spongy dosas, veg kurma' }),
  D('d1204', 'r12', 'Jain Tomato Uttapam', 89, { jain: true, protein: 8, kcal: 400, tags: ['breakfast', 'filling'], desc: 'Tomato, capsicum, coriander · no onion' }),
  D('d1205', 'r12', 'Bisi Bele Bath', 99, { allergens: ['dairy'], protein: 11, kcal: 480, tags: ['comfort', 'filling', 'warm'], desc: 'Spiced lentil rice, ghee' }),

  // r13 Sweet Tooth
  D('d1301', 'r13', 'Gulab Jamun (2)', 49, { jain: true, allergens: ['dairy', 'gluten'], protein: 4, kcal: 300, tags: ['sweet', 'comfort'], course: 'snack', desc: 'Warm, in sugar syrup' }),
  D('d1302', 'r13', 'Rasmalai (2)', 79, { jain: true, allergens: ['dairy', 'tree nuts'], protein: 8, kcal: 280, tags: ['sweet'], course: 'snack', desc: 'Saffron milk, pistachio' }),
  D('d1303', 'r13', 'Chocolate Brownie', 89, { diet: 'egg', allergens: ['egg', 'gluten', 'dairy'], protein: 5, kcal: 380, tags: ['sweet', 'comfort', 'studySnack'], course: 'snack', desc: 'Fudgy, warm' }),
  D('d1304', 'r13', 'Kesar Pista Kulfi', 59, { jain: true, fasting: true, allergens: ['dairy', 'tree nuts'], protein: 5, kcal: 220, tags: ['sweet'], course: 'snack', desc: 'Traditional matka kulfi' }),
  D('d1305', 'r13', 'Cold Coffee Shake', 89, { jain: true, allergens: ['dairy'], protein: 8, kcal: 300, tags: ['studySnack', 'sweet'], course: 'drink', desc: 'With a scoop of ice cream' }),
]

// Estimated fat (g) per dish. Carbs are derived from calories so the numbers stay
// consistent: kcal ≈ 4 × protein + 4 × carbs + 9 × fat. All values are rough estimates.
const FAT_G = { d110: 22, d412: 16, d508: 17, d808: 15, d101: 20, d102: 16, d103: 14, d104: 34, d105: 42, d106: 20, d107: 28, d108: 22, d109: 22, d201: 16, d202: 30, d203: 9, d204: 15, d205: 22, d206: 14, d207: 9, d208: 12, d209: 12, d210: 18, d211: 9, d301: 22, d302: 21, d303: 18, d304: 24, d305: 15, d306: 19, d401: 5, d402: 10, d403: 18, d404: 10, d405: 13, d406: 4, d407: 14, d501: 30, d502: 26, d503: 22, d504: 24, d505: 3, d601: 22, d609: 9, d602: 13, d603: 14, d604: 1, d605: 6, d606: 4, d608: 0, d607: 15, d701: 9, d702: 9, d703: 11, d704: 3, d705: 3, d706: 13, d707: 7, d708: 9, d709: 7, d710: 10, d711: 0, d712: 1, d713: 2, d714: 16, d801: 16, d802: 22, d803: 20, d804: 7, d805: 10, d806: 15, d807: 19 }
// Dishes that work as breakfast (used when a student asks for breakfast).
const BREAKFAST = new Set(['d106', 'd203', 'd401', 'd403', 'd404', 'd407', 'd406', 'd701', 'd702', 'd703', 'd704', 'd705', 'd714', 'd604', 'd607', 'd712'])
for (const d of DISHES) {
  if (BREAKFAST.has(d.id)) d.tags = [...d.tags, 'breakfast']
  d.fat = FAT_G[d.id] ?? Math.round((d.kcal * 0.3) / 9)
  d.carbs = Math.max(0, Math.round((d.kcal - 4 * d.protein - 9 * d.fat) / 4))
}

// Comfort Care partner-store items. kind: 'care' (product) or 'bundle'.
export const CARE_ITEMS = [
  // cat: pads | tampons | cups | underwear | warmth | hygiene
  { id: 'c1', r: 'care', kind: 'care', cat: 'pads', name: 'Sanitary Pads · Regular (8)', price: 99, desc: 'Soft cotton feel, with wings · light–medium flow' },
  { id: 'c2', r: 'care', kind: 'care', cat: 'pads', name: 'Sanitary Pads · XL (7)', price: 119, desc: 'Longer, for heavier days' },
  { id: 'c7', r: 'care', kind: 'care', cat: 'pads', name: 'Overnight Pads · XXL (6)', price: 129, desc: 'Extra length and wide back for nights' },
  { id: 'c8', r: 'care', kind: 'care', cat: 'pads', name: 'Organic Cotton Pads (10)', price: 179, desc: 'Fragrance-free, for sensitive skin' },
  { id: 'c3', r: 'care', kind: 'care', cat: 'pads', name: 'Panty Liners (20)', price: 89, desc: 'Daily, breathable · spotting and last days' },
  { id: 'c9', r: 'care', kind: 'care', cat: 'tampons', name: 'Tampons · Regular (10)', price: 149, desc: 'With applicator · change every 4–8 hours' },
  { id: 'c10', r: 'care', kind: 'care', cat: 'tampons', name: 'Tampons · Super (10)', price: 169, desc: 'For heavier flow · change every 4–8 hours' },
  { id: 'c6', r: 'care', kind: 'care', cat: 'cups', name: 'Menstrual Cup · Small', price: 349, desc: 'Medical-grade silicone · usually under 25 or lighter flow' },
  { id: 'c11', r: 'care', kind: 'care', cat: 'cups', name: 'Menstrual Cup · Medium', price: 349, desc: 'Medical-grade silicone · usually heavier flow · size guide inside' },
  { id: 'c12', r: 'care', kind: 'care', cat: 'underwear', name: 'Period Underwear · M', price: 399, desc: 'Reusable, absorbs about 2 pads · washable' },
  { id: 'c4', r: 'care', kind: 'care', cat: 'warmth', name: 'Reusable Gel Heat Pack', price: 149, desc: 'Microwave-safe, soft cover · for warmth on tummy or back' },
  { id: 'c5', r: 'care', kind: 'care', cat: 'warmth', name: 'Hot Water Bag', price: 179, desc: '1.5 L with fleece cover' },
  { id: 'c13', r: 'care', kind: 'care', cat: 'hygiene', name: 'Intimate Wipes (10)', price: 79, desc: 'pH-balanced, fragrance-free' },
  { id: 'c14', r: 'care', kind: 'care', cat: 'hygiene', name: 'Disposal Bags (20)', price: 49, desc: 'Opaque, for hostel bathrooms' },
  { id: 'b1', r: 'care', kind: 'bundle', diet: 'veg', name: 'Comfort Bundle', price: 199, worth: 403, contents: ['Sanitary pads · Regular (8)', 'Warm moong khichdi with kadhi', 'Dark chocolate bar', 'Reusable gel heat pack'], jain: true, allergens: ['dairy', 'soy'], desc: 'Everything for a slow, cosy evening', emoji: '🧸' },
  { id: 'b2', r: 'care', kind: 'bundle', diet: 'veg', name: 'Warm Meal Bundle', price: 149, worth: 227, contents: ['Palak moong khichdi (spinach: a source of iron)', 'Seasonal fruit bowl (vitamin C)', 'Chamomile tea (caffeine-free)'], jain: true, allergens: ['dairy'], desc: 'A warm, iron-rich dinner', emoji: '🍲' },
  { id: 'b4', r: 'care', kind: 'bundle', diet: 'veg', name: 'Cramp Comfort Kit', price: 229, worth: 268, contents: ['Reusable gel heat pack', 'Warm tomato soup', 'Gur til ladoo (2 pcs)'], jain: false, vegan: true, allergens: ['gluten', 'sesame'], desc: 'Warmth + something sweet', emoji: '🔥' },
  { id: 'b5', r: 'care', kind: 'bundle', diet: 'veg', name: 'Overnight Kit', price: 199, worth: 247, contents: ['Overnight pads · XXL (6)', 'Disposal bags (20)', 'Hot chocolate'], jain: true, allergens: ['dairy'], desc: 'For heavy-flow nights', emoji: '🌙' },
  { id: 'b3', r: 'care', kind: 'bundle', diet: 'veg', name: 'Restock Bundle', price: 179, worth: 248, contents: ['Sanitary pads · XL (7)', 'Panty liners (20)', 'Gur til ladoo (2 pcs)'], jain: true, allergens: ['sesame'], desc: 'Top up before your next cycle', emoji: '🛍️' },
]

export const ALL_ITEMS = [...DISHES, ...CARE_ITEMS]
export const itemById = (id) => ALL_ITEMS.find((d) => d.id === id)

// 5 sample coupons. type: 'percent' | 'flat' | 'freeDelivery'.
export const COUPONS = [
  { code: 'CAMPUS20', type: 'percent', value: 20, maxDiscount: 40, minOrder: 100, studentOnly: true, title: '20% off up to ₹40', note: 'Verified students only · min ₹100' },
  { code: 'FLAT30', type: 'flat', value: 30, minOrder: 149, title: 'Flat ₹30 off', note: 'On orders above ₹149' },
  { code: 'FREEDEL', type: 'freeDelivery', minOrder: 99, title: 'Free delivery', note: 'On orders above ₹99' },
  { code: 'SAVE15', type: 'percent', value: 15, maxDiscount: 60, minOrder: 199, title: '15% off up to ₹60', note: 'On orders above ₹199' },
  { code: 'GREEN25', type: 'percent', value: 25, maxDiscount: 50, minOrder: 120, restaurantId: 'r6', title: '25% off up to ₹50 at Green Bowl Co.', note: 'Green Bowl Co. only · min ₹120' },
]

export const DIETS = [
  { id: 'veg', label: 'Vegetarian', short: 'Veg' },
  { id: 'egg', label: 'Eggitarian (veg + egg)', short: 'Egg' },
  { id: 'nonveg', label: 'Non-vegetarian', short: 'Non-veg' },
  { id: 'jain', label: 'Jain', short: 'Jain' },
  { id: 'vegan', label: 'Vegan', short: 'Vegan' },
]
export const ALLERGENS = ['peanut', 'dairy', 'gluten', 'egg', 'soy', 'sesame', 'tree nuts']
// Weekly fasts map to a weekday (0 = Sunday). Festival fasts are simulated
// with a sample date pattern and can also be switched on from Home.
export const FASTS = [
  { id: 'mon', label: 'Monday fast', weekday: 1 },
  { id: 'thu', label: 'Thursday fast', weekday: 4 },
  { id: 'sat', label: 'Saturday fast', weekday: 6 },
  { id: 'ekadashi', label: 'Ekadashi' },
  { id: 'navratri', label: 'Navratri' },
]
export const BLOCKS = ['Hostel A', 'Hostel B', 'Hostel C', 'Girls Hostel 1', 'Sunrise PG (Block D)', 'Green Park PG']

// ── Mess ────────────────────────────────────────────────────
export const MESS_TIERS = [
  { id: 'basic', label: 'Basic', includes: 'Dal, sabzi, 4 roti, rice' },
  { id: 'standard', label: 'Standard', includes: 'Basic + salad, curd and papad' },
  { id: 'premium', label: 'Premium', includes: 'Standard + paneer/protein dish, sweet and fruit' },
]
export const MESS_MEALS = [
  { id: 'breakfast', label: 'Breakfast', emoji: '🍳' },
  { id: 'lunch', label: 'Lunch', emoji: '🍛' },
  { id: 'dinner', label: 'Dinner', emoji: '🌙' },
]
// ₹ per meal, by plan level and diet. Jain costs a little more (separate prep, no root
// vegetables); non-veg costs more (chicken/egg/fish). Sample rates.
export const MESS_RATES = {
  basic:    { veg: { breakfast: 25, lunch: 45, dinner: 45 }, jain: { breakfast: 30, lunch: 50, dinner: 50 }, nonveg: { breakfast: 35, lunch: 60, dinner: 65 } },
  standard: { veg: { breakfast: 35, lunch: 60, dinner: 60 }, jain: { breakfast: 40, lunch: 65, dinner: 65 }, nonveg: { breakfast: 45, lunch: 80, dinner: 85 } },
  premium:  { veg: { breakfast: 45, lunch: 75, dinner: 75 }, jain: { breakfast: 50, lunch: 85, dinner: 85 }, nonveg: { breakfast: 60, lunch: 100, dinner: 105 } },
}
export const MESS_DIETS = ['veg', 'nonveg', 'jain']

// Pools have 11 entries (co-prime with 7) so a week never repeats a meal and
// each new week starts at a different point in the rotation.
export const MESS_MENU = {
  veg: {
    breakfast: ['Aloo paratha, curd', 'Poha, chai', 'Idli-sambar', 'Upma, banana', 'Besan chilla, chutney', 'Veg sandwich, milk', 'Masala dosa', 'Paneer paratha, curd', 'Vermicelli upma, chai', 'Chole kulche', 'Sprouts, toast, milk'],
    lunch: ['Rajma chawal, jeera aloo', 'Chole, rice, bhindi', 'Dal makhani, rice, mix veg', 'Kadhi pakoda, rice, aloo-matar', 'Sambar rice, beans poriyal', 'Palak dal, roti, gobi', 'Veg pulao, raita, dal fry', 'Lobia curry, rice, lauki', 'Moong dal, roti, bhindi fry', 'Chana dal, rice, tinda', 'Veg khichdi, kadhi, papad'],
    dinner: ['Paneer bhurji, roti, dal', 'Mix veg, roti, dal tadka', 'Aloo-gobi, roti, masoor dal', 'Malai kofta, roti, rice', 'Veg biryani, raita', 'Baingan bharta, roti, dal', 'Soya chunk curry, roti, rice', 'Matar paneer, roti, dal', 'Chole, roti, rice', 'Methi aloo, roti, dal', 'Kadai veg, paratha, dal'],
  },
  nonveg: {
    breakfast: ['Masala omelette, toast', 'Poha, boiled egg', 'Egg bhurji, paratha', 'Idli-sambar', 'Aloo paratha, curd', 'Egg sandwich, milk', 'Upma, banana', 'Boiled eggs, toast, chai', 'Masala dosa', 'Egg paratha, curd', 'Chole kulche']
    ,lunch: ['Chicken curry, rice, salad', 'Rajma chawal, jeera aloo', 'Egg curry, rice, beans', 'Dal makhani, rice, mix veg', 'Fish curry, rice, cabbage', 'Chole, rice, bhindi', 'Chicken pulao, raita', 'Kadhi, rice, aloo-matar', 'Egg bhurji, roti, dal', 'Sambar rice, poriyal', 'Keema matar, roti, rice'],
    dinner: ['Chicken biryani, raita', 'Paneer bhurji, roti, dal', 'Egg masala, roti, rice', 'Mix veg, roti, dal tadka', 'Butter chicken, roti', 'Aloo-gobi, roti, masoor dal', 'Chicken do pyaza, roti', 'Matar paneer, roti, dal', 'Egg fried rice, manchurian', 'Chole, roti, rice', 'Chicken stew, appam'],
  },
  jain: {
    breakfast: ['Jain poha (no onion), chai', 'Idli-sambar (Jain)', 'Moong chilla, chutney', 'Paneer paratha, curd', 'Vermicelli upma, milk', 'Rava dosa, chutney', 'Sabudana khichdi (no potato)', 'Besan chilla, curd', 'Jain sandwich, chai', 'Dalia, fruit', 'Methi paratha, curd'],
    lunch: ['Jain dal, rice, lauki sabzi', 'Gatte ki sabzi, roti, rice', 'Moong dal, jeera rice, tinda', 'Kadhi, rice, capsicum besan', 'Jain rajma (no onion), rice', 'Toor dal, rice, cabbage', 'Paneer tomato sabzi, roti', 'Masoor dal, rice, bhindi', 'Chana dal, roti, turai', 'Moong khichdi, kadhi, papad', 'Jain sambar, rice, cabbage poriyal'],
    dinner: ['Jain paneer masala, phulka', 'Jain chole, jeera rice, salad', 'Mixed dal, roti, parwal', 'Jain pav bhaji (raw banana)', 'Lauki chana dal, phulka', 'Paneer bhurji (no onion), roti', 'Jain veg hakka noodles, clear soup', 'Cabbage-peas, roti, dal', 'Rajma (Jain), rice', 'Capsicum paneer, phulka', 'Jain veg pulao, kadhi'],
  },
}
// What each plan level adds on top of the base meal (Basic = base meal only).
export const MESS_EXTRAS = {
  standard: { breakfast: ['banana', 'boiled chana', 'sprouts'], lunch: ['salad, curd, papad'], dinner: ['salad, curd'] },
  premium: {
    breakfast: ['fruit bowl, juice', 'fruit bowl, lassi', 'fruit bowl, milk'],
    protein: {
      veg: ['paneer tikka', 'soya chaap', 'paneer 65', 'chana chaat', 'paneer kathi kebab', 'rajma cutlet', 'sprouts salad'],
      jain: ['Jain paneer tikka', 'moong sprouts', 'roasted makhana', 'Jain paneer 65', 'paneer cutlet (no potato)', 'chana chaat (no onion)', 'Jain soya chaap'],
      nonveg: ['chicken tikka', 'egg masala', 'fish fry', 'chicken 65', 'tandoori chicken', 'egg bhurji', 'chicken seekh kebab'],
    },
    sweet: ['gulab jamun', 'kheer', 'fruit custard', 'rasgulla', 'suji halwa', 'ice cream', 'shrikhand'],
  },
}
export const MESS_SLOTS = {
  breakfast: ['7:30 – 8:00 AM', '8:00 – 8:30 AM', '8:30 – 9:00 AM'],
  lunch: ['12:30 – 1:00 PM', '1:00 – 1:30 PM', '1:30 – 2:00 PM'],
  dinner: ['7:30 – 8:00 PM', '8:00 – 8:30 PM', '8:30 – 9:00 PM'],
}

// ── Rewards (configurable) ──────────────────────────────────
export const DEFAULT_REWARDS_CONFIG = {
  rupeesPerPoint: 10,      // earn: 1 point per ₹10 of order value (rounded down)
  pointsPerRupee: 10,      // value: 10 points = ₹1, i.e. 1 point = ₹0.10
  unlockAfterOrders: 5,    // redemption locked until this many completed orders
  healthyStreakDays: 5,
  healthyStreakBonus: 50,
  messRenewalBonus: 100,
  orderTogetherHostBonus: 15, // per student who joins your order
}

// ── Sample history (last 6 days) for the Nutrition assistant ──
// dayAgo: 1 = yesterday. Deliberately no vegetables in the last 3 days so the
// "No vegetables in 3 days" nudge can be seen in the demo.
export const SAMPLE_MEALS = [
  { dayAgo: 6, name: 'Mess lunch · Dal, lauki sabzi, rice', source: 'Mess', protein: 16, veg: true, junk: false, balanced: true },
  { dayAgo: 6, name: 'Mess dinner · Mixed dal, roti, parwal', source: 'Mess', protein: 15, veg: true, junk: false, balanced: true },
  { dayAgo: 5, name: 'Mess lunch · Gatte, roti, rice', source: 'Mess', protein: 13, veg: true, junk: false, balanced: true },
  { dayAgo: 5, name: 'Masala Maggi (late night)', source: 'Order', protein: 7, veg: false, junk: true, balanced: false },
  { dayAgo: 4, name: 'Mess lunch · Moong dal, jeera rice, tinda', source: 'Mess', protein: 15, veg: true, junk: false, balanced: true },
  { dayAgo: 4, name: 'Jain Paneer Wrap', source: 'Order', protein: 20, veg: false, junk: false, balanced: false, sampleOrderId: 's1' },
  { dayAgo: 3, name: 'Jain Poha + Elaichi Chai', source: 'Order', protein: 8, veg: false, junk: false, balanced: false, sampleOrderId: 's2' },
  { dayAgo: 3, name: 'Canteen samosa ×2', source: 'Canteen', protein: 6, veg: false, junk: true, balanced: false },
  { dayAgo: 2, name: 'Curd rice', source: 'Canteen', protein: 8, veg: false, junk: false, balanced: false },
  { dayAgo: 2, name: 'Cheese Maggi (late night)', source: 'Canteen', protein: 10, veg: false, junk: true, balanced: false },
  { dayAgo: 1, name: 'Makhana + Hot chocolate', source: 'Canteen', protein: 10, veg: false, junk: false, balanced: false },
  { dayAgo: 1, name: 'Jain Pav Bhaji', source: 'Canteen', protein: 9, veg: false, junk: true, balanced: false },
]

// Two sample past orders this week, so the demo starts at "2 of 5 orders".
export function sampleOrders(now = Date.now()) {
  const day = 86400000
  return [
    { id: 's1', sample: true, restaurantId: 'r3', items: [{ id: 'd302', qty: 1 }], originalTotal: 129, itemTotal: 116, couponCode: 'CAMPUS20', couponDiscount: 23, deliveryFee: 30, deliveryPaid: 30, pointsUsed: 0, pointsDiscount: 0, total: 123, pointsEarned: 12, placedAt: now - 4 * day },
    { id: 's2', sample: true, restaurantId: 'r7', items: [{ id: 'd702', qty: 1 }, { id: 'd705', qty: 1 }], originalTotal: 65, itemTotal: 59, couponCode: null, couponDiscount: 0, deliveryFee: 20, deliveryPaid: 20, pointsUsed: 0, pointsDiscount: 0, total: 79, pointsEarned: 7, placedAt: now - 3 * day },
  ]
}

// Open "Order Together" orders from other students near the hostel.
export function sampleNearbyGroups(now = Date.now()) {
  const min = 60000
  return [
    { id: 'n1', restaurantId: 'r5', hostLabel: 'A student from Hostel C', distanceM: 180, openedAt: now - 3 * min, expiresAt: now + 7 * min, baseFee: 40, participants: [{ label: 'A student from Hostel C', host: true }] },
    { id: 'n2', restaurantId: 'r4', hostLabel: 'A student from Sunrise PG', distanceM: 420, openedAt: now - 5 * min, expiresAt: now + 5 * min, baseFee: 25, participants: [{ label: 'A student from Sunrise PG', host: true }, { label: 'A student from Hostel A' }] },
    { id: 'n3', restaurantId: 'r6', hostLabel: 'A student from Hostel A', distanceM: 300, openedAt: now - 1 * min, expiresAt: now + 9 * min, baseFee: 35, participants: [{ label: 'A student from Hostel A', host: true }] },
    { id: 'n4', restaurantId: 'r1', hostLabel: 'A student from Green Park PG', distanceM: 760, openedAt: now - 2 * min, expiresAt: now + 8 * min, baseFee: 30, participants: [{ label: 'A student from Green Park PG', host: true }] },
    { id: 'n5', restaurantId: 'r7', hostLabel: 'A student from Hostel B', distanceM: 90, openedAt: now - 4 * min, expiresAt: now + 6 * min, baseFee: 20, participants: [{ label: 'A student from Hostel B', host: true }] },
    { id: 'n6', restaurantId: 'r3', hostLabel: 'A student from Girls Hostel 1', distanceM: 240, openedAt: now - 2 * min, expiresAt: now + 8 * min, baseFee: 30, participants: [{ label: 'A student from Girls Hostel 1', host: true }, { label: 'A student from Girls Hostel 1' }] },
    { id: 'n7', restaurantId: 'r8', hostLabel: 'A student from Hostel A', distanceM: 350, openedAt: now - 6 * min, expiresAt: now + 4 * min, baseFee: 30, participants: [{ label: 'A student from Hostel A', host: true }] },
    { id: 'n8', restaurantId: 'r2', hostLabel: 'A student from Sunrise PG', distanceM: 470, openedAt: now - 1 * min, expiresAt: now + 9 * min, baseFee: 25, participants: [{ label: 'A student from Sunrise PG', host: true }] },
    { id: 'n9', restaurantId: 'r1', hostLabel: 'A student from Hostel C', distanceM: 120, openedAt: now - 3 * min, expiresAt: now + 7 * min, baseFee: 30, participants: [{ label: 'A student from Hostel C', host: true }] },
  ]
}


// ── Ready now: cancelled orders ─────────────────────────────
// Food that was already cooked when the original customer cancelled. It's sold
// at a big discount so it isn't wasted. The rider is usually already nearby, so
// delivery is a flat fee. Each deal is one ready portion: first come, first served.
export const RESCUE_DELIVERY = 10
export function sampleRescueDeals(now = Date.now()) {
  const min = 60000
  return [
    { id: 'x1', dishId: 'd202', off: 50, readyAt: now - 3 * min, expiresAt: now + 17 * min, distanceM: 400 },
    { id: 'x2', dishId: 'd601', off: 45, readyAt: now - 6 * min, expiresAt: now + 14 * min, distanceM: 650 },
    { id: 'x3', dishId: 'd501', off: 50, readyAt: now - 2 * min, expiresAt: now + 18 * min, distanceM: 900 },
    { id: 'x4', dishId: 'd109', off: 40, readyAt: now - 5 * min, expiresAt: now + 12 * min, distanceM: 500 },
    { id: 'x5', dishId: 'd104', off: 50, readyAt: now - 8 * min, expiresAt: now + 9 * min, distanceM: 450 },
    { id: 'x6', dishId: 'd204', off: 40, readyAt: now - 4 * min, expiresAt: now + 15 * min, distanceM: 700 },
    { id: 'x7', dishId: 'd802', off: 50, readyAt: now - 1 * min, expiresAt: now + 19 * min, distanceM: 300 },
  ].map((x) => ({ ...x, claimed: false }))
}
