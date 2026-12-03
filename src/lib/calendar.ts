import type { Booking } from '../store'
import type { Pro } from '../data/pros'

export const dayLabel = (iso: string) => {
  const d = new Date(iso), t = new Date()
  const day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime()
  const diff = Math.round((day(d) - day(t)) / 864e5)
  if (diff === 0) return 'Today'
  if (diff === 1) return 'Tomorrow'
  if (diff === -1) return 'Yesterday'
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
}
export const timeLabel = (iso: string) => new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })

const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')

/** Save a booking as a calendar file, so it opens in Apple, Google or Outlook calendar */
export function downloadIcs(b: Booking, p: Pro) {
  const start = new Date(b.start)
  const end = new Date(start.getTime() + (p.type === 'surveyor' ? 120 : 60) * 60000)
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Sovarna//Bookings//EN', 'BEGIN:VEVENT',
    `UID:${b.id}@sovarna`, `DTSTAMP:${stamp(new Date())}`, `DTSTART:${stamp(start)}`, `DTEND:${stamp(end)}`,
    `SUMMARY:${b.what} with ${p.person} (${p.firm})`, `LOCATION:${p.area}\\, Birmingham ${p.district}`,
    'DESCRIPTION:Booked in Sovarna', 'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }))
  a.download = `${p.firm.replace(/\W+/g, '-').toLowerCase()}.ics`
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}
