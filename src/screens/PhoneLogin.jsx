// Regular customer sign-in: mobile number → OTP → name + delivery address.
// Prototype: no SMS is sent (demo code 1234) and the number stays in this browser.
import React, { useState } from 'react'
import { Phone, ShieldCheck } from 'lucide-react'
import { useStore, go } from '../store.jsx'
import { Btn, Card } from '../components/ui.jsx'
import { HomeAddressForm, homeAddressComplete } from '../components/AddressPicker.jsx'

export default function PhoneLogin({ onBack }) {
  const { state, dispatch } = useStore()
  const prev = state.profile
  const [phone, setPhone] = useState(prev.accountType === 'normal' ? prev.phone || '' : '')
  const [otpSent, setOtpSent] = useState(false)
  const [otp, setOtp] = useState('')
  const [step, setStep] = useState('phone') // phone → details
  const [err, setErr] = useState('')
  const [name, setName] = useState(prev.accountType === 'normal' ? prev.name || '' : '')
  const [email, setEmail] = useState(prev.accountType === 'normal' ? prev.email || '' : '')
  const [addr, setAddr] = useState(prev.accountType === 'normal' && prev.homeAddress ? prev.homeAddress : { label: 'Home' })

  const sendOtp = () => {
    if (!/^[6-9]\d{9}$/.test(phone)) return setErr('Enter a valid 10-digit mobile number.')
    setErr(''); setOtpSent(true)
  }
  const verify = () => {
    if (otp.trim() !== '1234') return setErr('Incorrect code. For this demo the code is 1234.')
    setErr('')
    // Returning customer with saved details: straight in.
    if (prev.accountType === 'normal' && prev.phone === phone && prev.name && homeAddressComplete(prev.homeAddress)) return finish(prev.name, prev.email, prev.homeAddress)
    setStep('details')
  }
  const finish = (n = name, e = email, a = addr) => {
    dispatch({
      type: 'profile',
      patch: {
        accountType: 'normal', phone, name: n.trim(), email: e.trim(), verified: false, onboarded: true,
        homeAddress: a, block: a.area,
        // A regular customer sees every dish, like a normal food app.
        diet: 'nonveg', allergies: [], fasting: [], showAll: true, examMode: false, comfortCare: false,
      },
    })
    go('home')
  }
  const emailOk = !email.trim() || /^\S+@\S+\.\S+$/.test(email.trim())
  const canFinish = name.trim().length >= 2 && emailOk && homeAddressComplete(addr)

  return (
    <Card className="p-5 md:p-8">
      <button onClick={onBack} className="-ml-2 mb-3 inline-flex min-h-10 items-center rounded-full px-2 text-sm font-bold text-gray-700 hover:bg-gray-100">← Back</button>
      {step === 'phone' ? (
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900 md:text-3xl">Login or sign up</h1>
          <p className="mt-1 text-gray-600">Order from restaurants near you.</p>
          <div className="mt-6 space-y-3">
            <label className="block text-sm font-semibold text-gray-800" htmlFor="phone">Mobile number</label>
            <div className="flex items-center rounded-xl border border-gray-300 bg-white focus-within:border-brand">
              <span className="flex items-center gap-1 border-r border-gray-200 px-3 text-gray-700"><Phone size={16} /> +91</span>
              <input id="phone" inputMode="numeric" autoComplete="tel-national" maxLength={10} value={phone} onChange={(e) => { setPhone(e.target.value.replace(/\D/g, '')); setOtpSent(false) }} placeholder="10-digit number" className="h-12 w-full rounded-xl px-3 outline-none" />
            </div>
            {!otpSent ? (
              <Btn size="lg" className="w-full" onClick={sendOtp}>Get OTP</Btn>
            ) : (
              <div className="space-y-3">
                <p className="text-sm text-gray-700">Enter the code sent to <b>+91 {phone}</b>. <span className="text-gray-500">(Demo code: 1234, no SMS is sent)</span></p>
                <input aria-label="OTP" inputMode="numeric" maxLength={4} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))} placeholder="••••" className="h-12 w-full rounded-xl border border-gray-300 px-3 text-center text-xl tracking-[0.5em] outline-none focus:border-brand" />
                <Btn size="lg" className="w-full" onClick={verify}>Verify & continue</Btn>
              </div>
            )}
            {err && <p className="text-sm text-red-700">{err}</p>}
          </div>
          <p className="mt-5 flex items-start gap-1.5 text-xs text-gray-500"><ShieldCheck size={14} className="mt-px shrink-0" /> Prototype: your number is saved only in this browser.</p>
        </div>
      ) : (
        <div className="space-y-5">
          <div><h1 className="text-2xl font-extrabold text-gray-900">Almost done</h1><p className="mt-1 text-sm text-gray-600">Tell us who you are and where to deliver.</p></div>
          <label className="block text-sm font-semibold text-gray-800">Full name
            <input value={name} maxLength={40} onChange={(e) => setName(e.target.value)} placeholder="Your name" autoComplete="name" className="mt-1 h-11 w-full rounded-xl border border-gray-300 px-3 font-normal outline-none focus:border-brand" />
          </label>
          <label className="block text-sm font-semibold text-gray-800">Email <span className="font-normal text-gray-500">(optional, for receipts)</span>
            <input type="email" value={email} maxLength={80} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" className="mt-1 h-11 w-full rounded-xl border border-gray-300 px-3 font-normal outline-none focus:border-brand" />
          </label>
          {!emailOk && <p className="-mt-3 text-xs text-red-700">That email doesn't look right.</p>}
          <section><h2 className="mb-2 font-semibold text-gray-900">Delivery address</h2><HomeAddressForm value={addr} onChange={setAddr} /></section>
          <Btn size="lg" className="w-full" disabled={!canFinish} onClick={() => finish()}>{canFinish ? 'Start ordering' : 'Fill in your name and address'}</Btn>
        </div>
      )}
    </Card>
  )
}
