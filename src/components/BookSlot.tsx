import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useNavigate } from 'react-router-dom'
import { proTypeLabel, type Pro } from '../data/pros'
import { bookingTask, useApp } from '../store'
import { stages } from '../data/stages'
import { Icon } from './Icon'
import { Button, toast } from './ui'
import { downloadIcs, dayLabel, timeLabel } from '../lib/calendar'

const TIMES: Record<Pro['type'], [number, number][]> = {
  adviser: [[9, 0], [12, 30], [17, 30], [18, 30], [19, 30]],
  solicitor: [[9, 30], [11, 0], [14, 0], [16, 0]],
  surveyor: [[9, 0], [11, 30], [14, 0]],
  agent: [[10, 0], [11, 0], [12, 30], [16, 0], [17, 30]],
  trades: [[8, 0], [10, 0], [13, 0], [15, 30]],
}

// Same pro, same day, same time: always the same answer, so the demo looks real and stays stable
const taken = (id: string, d: Date, h: number) => {
  let x = 0
  for (const c of `${id}${d.getDate()}${h}`) x = (x * 31 + c.charCodeAt(0)) % 997
  return x % 3 === 0
}

export function BookSlot({ p }: { p: Pro }) {
  const nav = useNavigate()
  const { bookings, book, cancelBooking } = useApp()
  const what = proTypeLabel[p.type].visit
  const days = useMemo(() => {
    const out: Date[] = []
    const d = new Date(); d.setHours(0, 0, 0, 0)
    while (out.length < 10) { d.setDate(d.getDate() + 1); if (d.getDay() !== 0 || p.type === 'trades') out.push(new Date(d)) }
    return out
  }, [p.type])
  const [day, setDay] = useState(0)
  const [slot, setSlot] = useState<[number, number] | null>(null)
  const upcoming = bookings.find((b) => b.proId === p.id && Date.parse(b.start) > Date.now())

  const confirm = () => {
    if (!slot) return
    const d = new Date(days[day]); d.setHours(slot[0], slot[1], 0, 0)
    const task = bookingTask[p.type]
    const already = useApp.getState().done[task]
    book({ proId: p.id, start: d.toISOString(), what }, task)
    const label = stages.flatMap((s) => s.tasks).find((t) => t.id === task)?.label
    toast(already || !label ? 'Booked. It’s in your calendar' : `Booked. “${label}” ticked off`)
    setSlot(null)
  }

  return (
    <section className="mt-7" aria-label={`Book a ${what.toLowerCase()}`}>
      <h3 className="t-h3 mb-3">Book a {what.toLowerCase()}</h3>
      <AnimatePresence mode="wait" initial={false}>
        {upcoming ? (
          <motion.div key="booked" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="rounded-[20px] bg-teal-800 text-teal-50 p-5">
            <p className="t-small text-teal-50/70">{what} booked</p>
            <p className="t-h2 text-white mt-0.5">{dayLabel(upcoming.start)}, {timeLabel(upcoming.start)}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button onClick={() => nav('/calendar')} className="min-h-10 rounded-full bg-white text-teal-900 t-small font-semibold px-4 inline-flex items-center gap-1.5"><Icon name="calendar" size={16} /> See calendar</button>
              <button onClick={() => downloadIcs(upcoming, p)} className="min-h-10 rounded-full bg-white/10 t-small font-semibold px-4">Add to my phone</button>
              <button onClick={() => { cancelBooking(upcoming.id); toast('Booking cancelled') }} className="min-h-10 rounded-full t-small font-semibold px-3 text-teal-50/70">Cancel</button>
            </div>
          </motion.div>
        ) : (
          <motion.div key="pick" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-6 px-6 pb-1" role="radiogroup" aria-label="Day">
              {days.map((d, i) => (
                <button key={d.toISOString()} role="radio" aria-checked={day === i} onClick={() => { setDay(i); setSlot(null) }}
                  className={`shrink-0 w-[58px] rounded-[16px] py-2.5 text-center transition-colors ${day === i ? 'bg-teal-800 text-teal-50' : 'bg-stone-100 text-teal-900'}`}>
                  <span className="block t-micro opacity-70">{d.toLocaleDateString('en-GB', { weekday: 'short' })}</span>
                  <span className="block text-[1.25rem] font-bold num leading-tight">{d.getDate()}</span>
                </button>
              ))}
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2" role="radiogroup" aria-label="Time">
              {TIMES[p.type].map(([h, m]) => {
                const off = taken(p.id, days[day], h)
                const sel = slot?.[0] === h && slot?.[1] === m
                return (
                  <button key={`${h}${m}`} role="radio" aria-checked={sel} disabled={off} onClick={() => setSlot([h, m])}
                    className={`min-h-11 rounded-full t-small font-semibold num transition-colors ${sel ? 'bg-teal-800 text-teal-50' : off ? 'bg-stone-50 text-stone-400 line-through' : 'ring-1 ring-stone-200 text-teal-900'}`}>
                    {String(h).padStart(2, '0')}:{String(m).padStart(2, '0')}
                  </button>
                )
              })}
            </div>
            <Button className="mt-4" disabled={!slot} onClick={confirm}>
              {slot ? `Book ${days[day].toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}, ${String(slot[0]).padStart(2, '0')}:${String(slot[1]).padStart(2, '0')}` : 'Pick a time'}
            </Button>
            <p className="t-micro font-normal text-muted text-center mt-2">Free to book. It goes straight into your calendar.</p>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}
