// Horizontal row with a heading and arrow buttons; swipes on touch screens.
import React, { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { cx } from './ui.jsx'

export default function Carousel({ title, right, children, className, gap = 'gap-4' }) {
  const ref = useRef(null)
  const [edge, setEdge] = useState({ start: true, end: false })
  const measure = () => {
    const el = ref.current
    if (!el) return
    const start = el.scrollLeft < 8
    const end = el.scrollLeft + el.clientWidth > el.scrollWidth - 8
    setEdge((e) => (e.start === start && e.end === end ? e : { start, end }))
  }
  useEffect(() => {
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(ref.current)
    return () => ro.disconnect()
  }, [])
  const move = (dir) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.75, behavior: 'smooth' })
  const arrow = 'grid h-9 w-9 place-items-center rounded-full bg-gray-200 text-gray-900 transition hover:bg-gray-300 disabled:bg-gray-100 disabled:text-gray-300'
  return (
    <section className={className}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-extrabold tracking-tight text-gray-900 md:text-2xl">{title}</h2>
        <div className="flex shrink-0 items-center gap-2">
          {right}
          <div className={cx('hidden gap-2', !(edge.start && edge.end) && 'md:flex')}>
            <button className={arrow} disabled={edge.start} onClick={() => move(-1)} aria-label={`Scroll ${title} left`}><ArrowLeft size={17} /></button>
            <button className={arrow} disabled={edge.end} onClick={() => move(1)} aria-label={`Scroll ${title} right`}><ArrowRight size={17} /></button>
          </div>
        </div>
      </div>
      <div ref={ref} onScroll={measure} className={cx('no-scrollbar -mx-4 mt-3 flex overflow-x-auto px-4 pb-2 pt-1 md:mx-0 md:px-0.5', gap)}>{children}</div>
    </section>
  )
}
