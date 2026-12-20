# Campus — student food prototype

A clickable, responsive concept prototype of a student layer for a food-delivery app.
React + Tailwind (v4) + Vite. All data is local **sample data**; nothing is sent anywhere.

```bash
npm install
npm run dev      # http://localhost:5173
```

## Demo flow
1. Sign up with any `@*.ac.in` / `.edu` email, code **1234** → choose **Jain** → **₹1,200**/week
   (or press *Quick start* on the first screen).
2. **AI Picks** → type `₹150 lunch, high protein` → 3 coupon-applied options → *Order this*.
3. Pay → on the confirmation, switch on **Open for nearby orders** → *Watch who joins*.
4. *Join as a second student (demo)* → add an item → *Join & pay* → fee per person drops.
5. **Rewards** shows points earned and "1 of 5 orders to unlock".
6. **Nutrition** shows the weekly score and nudges.
7. **Profile & settings** → turn on **Comfort Care** → open a bundle → discreet delivery.

Every new account starts at zero: no orders, spending or points. Each phone number or college email
keeps its own data on the device. Quick start always opens a fresh account and asks for an address.

Reset any time from Profile & settings → *Reset demo* (state lives in localStorage).

## Where things live
| Area | File |
|---|---|
| Mock restaurants, dishes, coupons, mess menus | `src/data/mock.js` |
| Price, coupon, delivery-split and points math (deterministic) | `src/lib/pricing.js` |
| Dietary Safe Mode | `src/lib/safety.js` |
| Recommender: text parsing (LLM plug-in point) + combo ranking | `src/lib/recommender.js` |
| Nutrition score and nudges | `src/lib/nutrition.js` |
| Mess rotation, calendar billing, meal status | `src/lib/mess.js` |
| App state (reducer + localStorage) and hash router | `src/store.jsx` |
| Layout: bottom tabs (<768), drawer (768–1023), top header with student tools (≥1024) | `src/components/Layout.jsx` |
| Browsing: cuisine row, offer banners, sort and filters, restaurant grid | `src/components/Discover.jsx` |
| Sample ratings, bestsellers, cost for two, menu categories | `src/lib/meta.js` |
| Offers, Favourites and About pages | `src/screens/Extras.jsx` |

Rewards rules (earn ₹/10, 1 pt = ₹0.10, unlock after 5 orders, bonus values) are in
`DEFAULT_REWARDS_CONFIG` and editable in-app under Rewards → *Bonus settings (demo admin)*.

Campus is a student concept project. It is not affiliated with Swiggy; restaurants, prices and
ratings are sample data and payments are simulated.
