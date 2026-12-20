// Simulated checkout payment: UPI QR or pay on delivery.
// PROTOTYPE ONLY: no money moves. The QR encodes plain demo text, not a UPI
// payment request, so scanning it with a real app can't pay anyone.
import React, { useEffect, useMemo, useState } from 'react'
import QRCode from 'qrcode'
import { X, QrCode, Banknote, CheckCircle2, Loader2, ShieldCheck, RefreshCw } from 'lucide-react'
import { Btn, cx } from './ui.jsx'
import { fmt } from '../lib/pricing.js'

const QR_LIFETIME = 5 * 60 * 1000

const newRef = () => 'CMP' + Math.random().toString(36).slice(2, 10).toUpperCase()

function useQr(text) {
  const [src, setSrc] = useState(null)
  useEffect(() => {
    let live = true
    QRCode.toDataURL(text, { margin: 1, width: 240, errorCorrectionLevel: 'M', color: { dark: '#111827', light: '#ffffff' } })
      .then((url) => live && setSrc(url))
      .catch(() => live && setSrc(null))
    return () => { live = false }
  }, [text])
  return src
}

function Timer({ until, onEnd }) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])
  const left = Math.max(0, until - now)
  useEffect(() => { if (left === 0) onEnd() }, [left === 0]) // eslint-disable-line react-hooks/exhaustive-deps
  const m = Math.floor(left / 60000), s = Math.floor((left % 60000) / 1000)
  return <span className="tabular-nums">{m}:{String(s).padStart(2, '0')}</span>
}

/**
 * Props:
 *   amount     rupees to pay
 *   payee      what the student sees as the payee (keep generic for discreet orders)
 *   allowCod   offer "Pay on delivery"
 *   onPaid({ method: 'upi' | 'cod', ref })
 *   onClose()
 */
export default function PaymentSheet({ amount, payee = 'Campus', allowCod = true, onPaid, onClose }) {
  const [method, setMethod] = useState('upi')
  const [ref, setRef] = useState(newRef)
  const [expiresAt, setExpiresAt] = useState(() => Date.now() + QR_LIFETIME)
  const [stage, setStage] = useState('waiting') // waiting | confirming | done | expired
  const qrText = useMemo(() => `CAMPUS DEMO PAYMENT\nRef: ${ref}\nAmount: Rs ${amount}\nSample only - this is not a real payment request.`, [ref, amount])
  const qr = useQr(qrText)

  // Close on Escape, unless a payment is being confirmed.
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && stage !== 'confirming' && stage !== 'done' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [stage, onClose])

  const confirm = (m) => {
    setStage('confirming')
    setTimeout(() => setStage('done'), m === 'upi' ? 1500 : 600)
    setTimeout(() => onPaid({ method: m, ref }), m === 'upi' ? 2300 : 1000)
  }
  const regenerate = () => { setRef(newRef()); setExpiresAt(Date.now() + QR_LIFETIME); setStage('waiting') }
  const busy = stage === 'confirming' || stage === 'done'

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={`Pay ${fmt(amount)}`}>
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white shadow-xl sm:rounded-3xl">
        <div className="flex items-start justify-between gap-3 border-b border-gray-100 p-4">
          <div className="min-w-0">
            <div className="text-xs font-semibold uppercase tracking-wide text-gray-500">Pay to {payee}</div>
            <div className="text-3xl font-extrabold text-gray-900">{fmt(amount)}</div>
          </div>
          <button onClick={onClose} disabled={busy} className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-gray-600 hover:bg-gray-100 disabled:opacity-40" aria-label="Close payment"><X size={20} /></button>
        </div>

        {stage === 'done' ? (
          <div className="p-8 text-center">
            <CheckCircle2 size={64} className="animate-pop mx-auto text-green-600" />
            <div className="mt-3 text-xl font-extrabold text-gray-900">{method === 'upi' ? 'Payment received' : 'Order confirmed'}</div>
            <div className="mt-1 text-sm text-gray-600">{method === 'upi' ? `${fmt(amount)} · Ref ${ref}` : `Pay ${fmt(amount)} when it arrives`}</div>
          </div>
        ) : (
          <div className="p-4">
            {allowCod && (
              <div className="mb-4 grid grid-cols-2 gap-2" role="tablist" aria-label="Payment method">
                {[{ id: 'upi', label: 'UPI QR', icon: QrCode }, { id: 'cod', label: 'Pay on delivery', icon: Banknote }].map((m) => (
                  <button key={m.id} role="tab" aria-selected={method === m.id} disabled={busy} onClick={() => setMethod(m.id)}
                    className={cx('flex min-h-12 items-center justify-center gap-2 rounded-xl text-sm font-semibold ring-1 transition', method === m.id ? 'bg-brand-soft text-brand-ink ring-2 ring-brand' : 'bg-white text-gray-700 ring-gray-200 hover:ring-gray-300')}>
                    <m.icon size={18} /> {m.label}
                  </button>
                ))}
              </div>
            )}

            {method === 'upi' && (
              <div className="text-center">
                <p className="text-sm font-semibold text-gray-800">Scan with any UPI app</p>
                <div className="relative mx-auto mt-3 grid h-60 w-60 place-items-center rounded-2xl bg-white p-2 ring-1 ring-gray-200">
                  {qr ? <img src={qr} alt={`Payment QR code for ${fmt(amount)}, reference ${ref}`} className={cx('h-full w-full', stage === 'expired' && 'opacity-15 blur-[2px]')} /> : <Loader2 className="animate-spin text-gray-400" />}
                  {stage === 'expired' && (
                    <button onClick={regenerate} className="absolute inset-0 m-auto flex h-12 w-44 items-center justify-center gap-2 rounded-full bg-gray-900 text-sm font-semibold text-white"><RefreshCw size={16} /> New QR code</button>
                  )}
                </div>
                <div className="mt-2 text-xs text-gray-500">Ref {ref}</div>
                {stage === 'waiting' && (
                  <p className="mt-2 inline-flex items-center gap-2 text-sm text-gray-700">
                    <span className="relative flex h-2.5 w-2.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-amber-500" /></span>
                    Waiting for payment · expires in <b><Timer until={expiresAt} onEnd={() => setStage((s) => (s === 'waiting' ? 'expired' : s))} /></b>
                  </p>
                )}
                {stage === 'expired' && <p className="mt-2 text-sm text-red-700">This QR code expired. Nothing was charged.</p>}
                {stage === 'confirming' && <p className="mt-2 inline-flex items-center gap-2 text-sm font-semibold text-gray-800"><Loader2 size={16} className="animate-spin" /> Confirming with your bank…</p>}
                <Btn size="lg" className="mt-4 w-full" disabled={stage !== 'waiting'} onClick={() => confirm('upi')}>I've paid {fmt(amount)}</Btn>
              </div>
            )}

            {method === 'cod' && (
              <div>
                <div className="rounded-2xl bg-gray-50 p-4 text-sm text-gray-700">
                  <div className="flex items-center gap-2 font-semibold text-gray-900"><Banknote size={18} /> Pay when your food arrives</div>
                  <p className="mt-1">Give {fmt(amount)} in cash, or scan the rider's UPI QR at your door. Please keep change ready.</p>
                </div>
                <Btn size="lg" className="mt-4 w-full" disabled={busy} onClick={() => confirm('cod')}>{busy ? 'Placing order…' : `Place order · pay ${fmt(amount)} later`}</Btn>
              </div>
            )}

            <p className="mt-4 flex items-start gap-1.5 text-xs text-gray-500"><ShieldCheck size={14} className="mt-px shrink-0 text-green-700" /> Prototype payment: no real money moves. The QR holds sample text only, so scanning it can't pay anyone.</p>
          </div>
        )}
      </div>
    </div>
  )
}
