import { photoUrl } from '../data/photos.js'
import React, { useState } from 'react'
import { CheckCircle2, Mail, ShieldCheck } from 'lucide-react'
import { useStore, go, accountKey, savedProfile } from '../store.jsx'
import { Wordmark, Btn, Card, Chip, SampleTag, cx, Disclaimer } from '../components/ui.jsx'
import { DIETS, ALLERGENS } from '../data/mock.js'
import { DEFAULT_ADDRESS } from '../data/places.js'
import { AddressPicker, addressComplete } from '../components/AddressPicker.jsx'
import PhoneLogin from './PhoneLogin.jsx'

const STUDENT_DOMAIN = /@[a-z0-9.-]+\.(ac\.in|edu|edu\.in)$/i

export function DietPicker({ value, onChange }) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {DIETS.map((d) => (
        <button key={d.id} type="button" onClick={() => onChange(d.id)} aria-pressed={value === d.id}
          className={cx('min-h-12 rounded-xl border px-3 text-sm font-semibold', value === d.id ? 'border-brand bg-brand-soft text-brand-ink' : 'border-gray-200 bg-white text-gray-800 hover:border-gray-300')}>
          {d.label}
        </button>
      ))}
    </div>
  )
}

export function MultiChips({ options, value, onChange }) {
  const toggle = (id) => onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id])
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => <Chip key={o.id} active={value.includes(o.id)} onClick={() => toggle(o.id)}>{o.label}</Chip>)}
    </div>
  )
}

export function BudgetPicker({ value, onChange }) {
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {[800, 1000, 1200, 1500, 2000].map((v) => <Chip key={v} active={value === v} onClick={() => onChange(v)}>₹{v.toLocaleString('en-IN')}</Chip>)}
      </div>
      <label className="mt-3 block text-sm text-gray-700">Or type an amount
        <div className="mt-1 flex items-center rounded-xl border border-gray-300 bg-white focus-within:border-brand">
          <span className="pl-3 text-gray-600">₹</span>
          <input type="number" inputMode="numeric" min={100} step={50} value={value} onChange={(e) => onChange(Math.max(0, Number(e.target.value)))} className="h-11 w-full rounded-xl px-2 outline-none" />
          <span className="pr-3 text-sm text-gray-600">/week</span>
        </div>
      </label>
    </div>
  )
}

/** Sign-up answers: what this person saved before, or blank for someone new. */
const startFrom = (saved) => ({
  name: saved?.name || '', diet: saved?.diet || 'veg', allergies: saved?.allergies || [], fasting: saved?.fasting || [],
  block: saved?.block || '', weeklyBudget: saved?.weeklyBudget || 1200, address: saved?.address || { state: '', city: '', college: '', hostel: '' },
})

export default function Onboarding() {
  const { state, dispatch } = useStore()
  const prev = state.profile
  const returning = !!prev.email
  const [mode, setMode] = useState('choose') // choose | phone | student
  const [step, setStep] = useState(0)
  const [email, setEmail] = useState(prev.email || '')
  const [otpSent, setOtpSent] = useState(false)
  const [otp, setOtp] = useState('')
  const [verified, setVerified] = useState(false)
  const [err, setErr] = useState('')
  const [p, setP] = useState(() => startFrom(null))
  const set = (patch) => setP((x) => ({ ...x, ...patch }))

  const sendOtp = () => {
    if (!/^\S+@\S+\.\S+$/.test(email)) return setErr('Enter a valid email address.')
    if (!STUDENT_DOMAIN.test(email)) return setErr('That doesn’t look like a college email (e.g. name@college.ac.in or .edu). You can still continue without student prices.')
    setErr(''); setOtpSent(true)
  }
  const verify = () => {
    if (otp.trim() !== '1234') return setErr('Incorrect code. For this demo the code is 1234.')
    setErr(''); setVerified(true)
    setP(startFrom(savedProfile(state, accountKey({ accountType: 'student', email }))))
  }
  const finish = () => {
    const address = Object.fromEntries(Object.entries(p.address).map(([k, v]) => [k, v.trim()]))
    dispatch({ type: 'signin', profile: { ...p, address, block: address.hostel, accountType: 'student', email: verified ? email.trim() : '', verified, onboarded: true } })
    go('home')
  }
  // Quick start always opens a brand-new account, then asks for an address.
  const quickDemo = () => {
    dispatch({ type: 'signin', fresh: true, profile: { accountType: 'student', email: 'student@college.ac.in', verified: true, onboarded: true, askAddress: true, name: '', diet: 'jain', allergies: [], fasting: ['ekadashi'], block: 'Hostel B', weeklyBudget: 1200, address: { ...DEFAULT_ADDRESS } } })
    go('home')
  }

  const steps = ['Verify', 'Food preferences', 'Hostel & budget']

  const quickNormal = () => {
    dispatch({ type: 'signin', fresh: true, profile: { accountType: 'normal', askAddress: true, phone: '9876500000', name: 'Rahul', email: '', verified: false, onboarded: true,
      homeAddress: { label: 'Home', house: 'Flat 302, Tower B', area: 'Sector 21, Dwarka', city: 'New Delhi', pincode: '110075' }, block: 'Sector 21, Dwarka',
      diet: 'nonveg', allergies: [], fasting: [], showAll: true, examMode: false, comfortCare: false } })
    go('home')
  }

  if (mode !== 'student') return (
    <div className="relative min-h-screen overflow-hidden bg-brand px-4 py-6 md:px-8">
      <span aria-hidden className="absolute -left-40 top-1/3 h-[34rem] w-[34rem] rounded-full bg-white/5" />
      <span aria-hidden className="absolute -right-32 -top-40 h-[38rem] w-[38rem] rounded-full bg-white/5" />
      <div className="relative mx-auto flex w-full max-w-[1200px] items-center justify-between gap-3"><Wordmark light /><span className="rounded-md bg-white/15 px-2 py-1 text-xs font-semibold text-white">Student concept · sample data</span></div>
      <div className="relative mx-auto grid w-full max-w-[1200px] items-center gap-10 py-8 lg:min-h-[calc(100vh-6rem)] lg:grid-cols-[1.1fr_1fr]">
        <div className="text-white">
          <h1 className="text-4xl font-black leading-[1.05] tracking-tight md:text-6xl">Good food for<br />student life.</h1>
          <p className="mt-4 max-w-md text-base md:text-lg">Order from restaurants near you, split delivery with your hostel and eat well on your budget.</p>
          <div aria-hidden className="mt-10 hidden items-center lg:flex">
            {['dish/d1101', 'dish/d501', 'dish/d202', 'dish/d1001'].map((k, i) => <img key={k} src={photoUrl(k)} alt="" className={cx('h-40 w-40 rounded-full object-cover shadow-2xl ring-8 ring-white/20', i > 0 && '-ml-7', i % 2 === 1 && 'mt-12')} />)}
          </div>
        </div>
        <div className="mx-auto w-full max-w-xl">
        {mode === 'phone' ? <PhoneLogin onBack={() => setMode('choose')} /> : (
          <Card className="p-5 md:p-8">
            <h2 className="text-2xl font-extrabold text-gray-900 md:text-3xl">{returning ? 'Welcome back!' : 'Hungry? Let\'s get you fed.'}</h2>
            <p className="mt-1 text-gray-600">Choose how you want to sign in.</p>
            <div className="mt-6 space-y-3">
              <button onClick={() => setMode('phone')} className="flex w-full items-center gap-4 rounded-2xl bg-white p-4 text-left ring-1 ring-gray-200 transition hover:ring-2 hover:ring-brand">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand-soft text-2xl" aria-hidden>📱</span>
                <span className="min-w-0 flex-1"><span className="block font-extrabold text-gray-900">Continue with mobile number</span><span className="block text-sm text-gray-600">Order food from restaurants near you</span></span>
                <span className="text-xl text-gray-400" aria-hidden>›</span>
              </button>
              <button onClick={() => setMode('student')} className="flex w-full items-center gap-4 rounded-2xl bg-white p-4 text-left ring-1 ring-gray-200 transition hover:ring-2 hover:ring-brand">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-sky-100 text-2xl" aria-hidden>🎓</span>
                <span className="min-w-0 flex-1"><span className="block font-extrabold text-gray-900">Student login</span><span className="block text-sm text-gray-600">College email · student prices, mess, AI meal picks and more</span></span>
                <span className="text-xl text-gray-400" aria-hidden>›</span>
              </button>
            </div>
            <div className="mt-6 border-t border-gray-100 pt-5">
              <p className="text-sm text-gray-600">Running the demo?</p>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                <Btn variant="outline" onClick={quickNormal}>Quick start: customer</Btn>
                <Btn variant="outline" onClick={quickDemo}>Quick start: Jain student</Btn>
              </div>
            </div>
          </Card>
        )}
        </div>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-gradient-to-b from-brand-soft to-white px-4 py-6 md:py-12">
      <div className="mx-auto w-full max-w-xl">
        <div className="mb-6 flex items-center justify-between gap-3"><Wordmark /><SampleTag /></div>
        <button onClick={() => setMode('choose')} className="-ml-2 mb-3 inline-flex min-h-10 items-center rounded-full px-2 text-sm font-bold text-gray-700 hover:bg-gray-100">← Other ways to sign in</button>
        <ol className="mb-5 grid grid-cols-3 gap-2" aria-label="Progress">
          {steps.map((s, i) => (
            <li key={s} className="min-w-0">
              <div className={cx('h-1.5 rounded-full', i <= step ? 'bg-brand' : 'bg-gray-200')} />
              <div className={cx('mt-1 truncate text-xs font-semibold', i === step ? 'text-brand-ink' : 'text-gray-500')}>{i + 1}. {s}</div>
            </li>
          ))}
        </ol>

        <Card className="p-5 md:p-8">
          {step === 0 && (
            <div>
              <h1 className="text-2xl font-extrabold text-gray-900 md:text-3xl">{returning ? 'Welcome back! Sign in' : 'Food that fits a student life'}</h1>
              <p className="mt-2 text-gray-700">Cheap, healthy and safe meals near your hostel. Verify your college email to unlock student prices.</p>
              {!verified ? (
                <div className="mt-6 space-y-3">
                  <label className="block text-sm font-semibold text-gray-800" htmlFor="email">College email</label>
                  <div className="flex items-center rounded-xl border border-gray-300 bg-white focus-within:border-brand">
                    <Mail size={18} className="ml-3 shrink-0 text-gray-500" />
                    <input id="email" type="email" value={email} onChange={(e) => { setEmail(e.target.value); setOtpSent(false) }} placeholder="name@college.ac.in" className="h-12 w-full rounded-xl px-3 outline-none" />
                  </div>
                  {!otpSent ? (
                    <Btn size="lg" className="w-full" onClick={sendOtp}>Send verification code</Btn>
                  ) : (
                    <div className="space-y-3">
                      <p className="text-sm text-gray-700">We sent a 4-digit code to <b className="break-all">{email}</b>. <span className="text-gray-500">(Demo code: 1234)</span></p>
                      <input aria-label="Verification code" inputMode="numeric" maxLength={4} value={otp} onChange={(e) => setOtp(e.target.value)} placeholder="••••" className="h-12 w-full rounded-xl border border-gray-300 px-3 text-center text-xl tracking-[0.5em] outline-none focus:border-brand" />
                      <Btn size="lg" className="w-full" onClick={verify}>Verify</Btn>
                    </div>
                  )}
                  {err && <p className="text-sm text-red-700">{err}</p>}
                  {err && !STUDENT_DOMAIN.test(email) && /^\S+@\S+\.\S+$/.test(email) && (
                    <Btn variant="ghost" className="w-full" onClick={() => setStep(1)}>Continue without student verification</Btn>
                  )}
                </div>
              ) : (
                <div className="mt-6 rounded-2xl bg-green-50 p-4 ring-1 ring-green-200">
                  <div className="flex items-center gap-2 font-bold text-green-800"><CheckCircle2 size={20} /> Verified student</div>
                  <p className="mt-1 text-sm text-green-900">You'll see student prices and a 🎓 Student badge across the app.</p>
                  <Btn size="lg" className="mt-4 w-full" onClick={() => setStep(1)}>Continue</Btn>
                </div>
              )}
              <div className="mt-6 border-t border-gray-100 pt-5">
                <p className="text-sm text-gray-600">Running the demo?</p>
                <Btn variant="outline" className="mt-2 w-full" onClick={quickDemo}>Quick start: Jain student · ₹1,200/week</Btn>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-extrabold text-gray-900">What do you eat?</h1>
                <p className="mt-1 text-sm text-gray-600">This switches on <b>Safe Mode</b> across the app. You set it once and can change it any time.</p>
              </div>
              <section><h2 className="mb-2 font-semibold text-gray-900">Diet</h2><DietPicker value={p.diet} onChange={(diet) => set({ diet })} />
                {p.diet === 'jain' && <p className="mt-2 text-sm text-gray-600">Jain-friendly = no onion, garlic or root vegetables (as declared by the restaurant).</p>}
              </section>
              <section><h2 className="mb-2 font-semibold text-gray-900">Allergies</h2>
                <MultiChips options={ALLERGENS.map((a) => ({ id: a, label: a[0].toUpperCase() + a.slice(1) }))} value={p.allergies} onChange={(allergies) => set({ allergies })} />
              </section>
              <Disclaimer />
              <div className="flex gap-2"><Btn variant="soft" onClick={() => setStep(0)}>Back</Btn><Btn className="flex-1" size="lg" onClick={() => setStep(2)}>Continue</Btn></div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <div><h1 className="text-2xl font-extrabold text-gray-900">Where & how much?</h1><p className="mt-1 text-sm text-gray-600">Search your college, pick it from the list, or type your own address from anywhere. We batch deliveries to your hostel to keep fees low.</p></div>
              <section><h2 className="mb-2 font-semibold text-gray-900">Delivery address</h2>
                <AddressPicker value={p.address} onChange={(address) => set({ address, block: address.hostel || p.block })} />
              </section>
              <section><h2 className="mb-2 font-semibold text-gray-900">Weekly food budget</h2><BudgetPicker value={p.weeklyBudget} onChange={(weeklyBudget) => set({ weeklyBudget })} /></section>
              <label className="block text-sm font-semibold text-gray-800">What should we call you? <span className="font-normal text-gray-500">(optional, never shared)</span>
                <input value={p.name} onChange={(e) => set({ name: e.target.value })} placeholder="First name" className="mt-1 h-11 w-full rounded-xl border border-gray-300 px-3 font-normal outline-none focus:border-brand" />
              </label>
              <div className="flex gap-2"><Btn variant="soft" onClick={() => setStep(1)}>Back</Btn><Btn className="flex-1" size="lg" disabled={!addressComplete(p.address)} onClick={() => finish()}>{addressComplete(p.address) ? 'Start eating well' : 'Add your address to continue'}</Btn></div>
            </div>
          )}
        </Card>
        <p className="mt-4 text-center text-xs text-gray-500">Concept prototype. All restaurants, prices and offers are sample data.</p>
      </div>
    </div>
  )
}
