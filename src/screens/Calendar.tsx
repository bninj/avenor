import { useMemo, useState } from 'react'
import { motion } from 'motion/react'
import { useNavigate } from 'react-router-dom'
import { pros } from '../data/pros'
import { useApp, type Booking } from '../store'
import { Icon } from '../components/Icon'
import { Avatar, IconButton, Screen, TopBar, toast } from '../components/ui'
import { dayLabel, downloadIcs, timeLabel } from '../lib/calendar'

const key = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
const WEEK = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

export default function Calendar() {
  const nav = useNavigate()
  const { bookings, cancelBooking } = useApp()
  const today = new Date()
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1))
  const [sel, setSel] = useState(() => key(today))
  const byDay = useMemo(() => {
    const m: Record<string, Booking[]> = {}
    for (const b of bookings) (m[key(new Date(b.start))] ??= []).push(b)
    return m
  }, [bookings])

  // Monday-first grid for the month on screen
  const cells = useMemo(() => {
    const first = new Date(month)
    const lead = (first.getDay() + 6) % 7
    const n = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
    return [...Array(lead).fill(null), ...Array.from({ length: n }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1))] as (Date | null)[]
  }, [month])

  const shift = (k: number) => setMonth((m) => new Date(m.getFullYear(), m.getMonth() + k, 1))
  const dayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()
  const [sy, sm, sd] = sel.split('-').map(Number)
  const upcoming = bookings.filter((b) => Date.parse(b.start) >= dayStart)
  const dayItems = byDay[sel] ?? []
  const rest = upcoming.filter((b) => key(new Date(b.start)) !== sel)

  return (
    <Screen tabbed={false}>
      <TopBar back title="Calendar" />
      <div className="px-6 pt-1 flex items-end justify-between">
        <h1 className="t-display leading-none">{month.toLocaleDateString('en-GB', { month: 'long' })}<span className="text-stone-500"> {month.getFullYear()}</span></h1>
        <div className="flex -mr-2">
          <IconButton name="left" label="Previous month" onClick={() => shift(-1)} />
          <IconButton name="right" label="Next month" onClick={() => shift(1)} />
        </div>
      </div>

      <div className="mx-5 mt-5 rounded-[24px] hero-light grain grain-light ring-1 ring-teal-800/[0.07] p-3 relative overflow-hidden">
        <div className="grid grid-cols-7 text-center t-micro text-muted pb-1">{WEEK.map((w, i) => <span key={i}>{w}</span>)}</div>
        <div className="grid grid-cols-7 gap-y-1">
          {cells.map((d, i) => {
            if (!d) return <span key={i} />
            const k = key(d), items = byDay[k], isSel = k === sel, isToday = k === key(new Date())
            return (
              <button key={k} onClick={() => setSel(k)} aria-pressed={isSel} aria-label={`${d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}${items ? `, ${items.length} booked` : ''}`}
                className="relative h-11 grid place-items-center">
                {isSel && <motion.span layoutId="cal-sel" className="absolute inset-x-1 inset-y-0.5 rounded-[14px] bg-teal-800" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
                <span className={`relative num t-small font-semibold ${isSel ? 'text-white' : isToday ? 'text-teal-800 underline decoration-gold-500 decoration-2 underline-offset-4' : 'text-teal-900'}`}>{d.getDate()}</span>
                {items && <span className={`absolute bottom-1.5 h-[3px] rounded-full ${isSel ? 'bg-gold-300' : 'bg-gold-500'}`} style={{ width: 6 + items.length * 5 }} />}
              </button>
            )
          })}
        </div>
      </div>

      <section className="px-5 mt-6">
        <p className="t-small text-muted px-1">{dayLabel(new Date(sy, sm, sd).toISOString())}</p>
        {dayItems.length ? <ul className="mt-2 space-y-2">{dayItems.map((b) => <Item key={b.id} b={b} onCancel={() => { cancelBooking(b.id); toast('Booking cancelled') }} />)}</ul> : (
          <p className="mt-2 rounded-[18px] bg-stone-50 px-4 py-4 t-small text-muted">Nothing booked this day.</p>
        )}
      </section>

      {rest.length > 0 && (
        <section className="px-5 mt-7">
          <h2 className="t-h3 px-1">Coming up</h2>
          <ul className="mt-2 space-y-2">{rest.map((b) => <Item key={b.id} b={b} showDay onCancel={() => { cancelBooking(b.id); toast('Booking cancelled') }} />)}</ul>
        </section>
      )}

      {bookings.length === 0 && (
        <div className="mx-5 mt-7 rounded-[22px] ring-1 ring-stone-200 p-5">
          <p className="t-h3">Nothing booked yet</p>
          <p className="t-small text-muted mt-1">Book a call, viewing, survey or home visit with a pro. It lands here.</p>
        </div>
      )}
      <div className="px-5 mt-5">
        <button onClick={() => nav('/pros')} className="w-full min-h-[52px] rounded-full bg-teal-50 text-teal-900 font-semibold inline-flex items-center justify-center gap-2"><Icon name="plus" size={18} /> Book a pro</button>
      </div>
    </Screen>
  )
}

function Item({ b, showDay, onCancel }: { b: Booking; showDay?: boolean; onCancel: () => void }) {
  const nav = useNavigate()
  const p = pros.find((x) => x.id === b.proId)
  if (!p) return null
  const past = Date.parse(b.start) < Date.now()
  return (
    <li className={`rounded-[20px] ring-1 ring-stone-200 bg-white p-4 flex gap-4 ${past ? 'opacity-60' : ''}`}>
      <div className="w-[58px] shrink-0 border-r border-stone-200 pr-3">
        <p className="num font-bold text-[1.125rem] leading-tight text-teal-800">{timeLabel(b.start)}</p>
        {showDay && <p className="t-micro text-muted mt-0.5">{dayLabel(b.start)}</p>}
      </div>
      <div className="flex-1 min-w-0">
        <p className="t-micro text-gold-600">{b.what}{past ? ', done' : ''}</p>
        <button onClick={() => nav(`/pros?type=${p.type}&id=${p.id}`)} className="text-left flex items-center gap-2 mt-1">
          <Avatar name={p.person} tone={p.tone} size={28} />
          <span className="min-w-0"><span className="block font-semibold leading-tight truncate">{p.person}</span><span className="block t-small text-muted truncate">{p.firm}</span></span>
        </button>
        {!past && (
          <div className="flex gap-1 mt-2 -ml-2">
            <button onClick={() => downloadIcs(b, p)} className="min-h-10 px-2 t-small font-semibold text-teal-700">Add to my phone</button>
            <button onClick={onCancel} className="min-h-10 px-2 t-small font-semibold text-muted">Cancel</button>
          </div>
        )}
      </div>
    </li>
  )
}
