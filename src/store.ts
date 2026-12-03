import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { stages, type HousePart } from './data/stages'
import { shortlist, type Home } from './data/premium'

export interface Profile {
  name: string
  goal: 'buy' | 'sell'
  firstTime: boolean
  budget: number
  savings: number
  income: number
  area: string // e.g. "Moseley"
  postcode: string // district, e.g. "B13"
  when: string
  randomised: boolean
  guessed?: boolean // savings and income are examples until the person edits them
}

type Plan = 'free' | 'premium' | 'concierge'
export type Billing = 'month' | 'quarter' | 'year'

export interface Booking { id: string; proId: string; start: string; what: string }

// Saving a document ticks its task too
const docTask: Record<string, string> = { aip: 'm4', memo: 'o4', survey: 'v3', insurance: 'c1' }

// Booking a pro ticks the journey task it belongs to, so the journey and the calendar agree
export const bookingTask: Record<string, string> = { adviser: 'm2', agent: 's3', surveyor: 'v2', solicitor: 'l1', trades: 'c5' }

interface State {
  profile: Profile | null
  done: Record<string, true> // task id -> done
  celebrated: Record<string, true> // stage id -> celebration shown
  saved: Record<string, true> // pro ids
  plan: Plan
  demo: boolean
  waitlist: boolean
  intros: Record<string, string>
  docs: Record<string, { file: string; date: string }>
  bookings: Booking[]
  billing: Billing
  homes: Home[]
  addHome: (h: Home) => void
  removeHome: (id: string) => void
  setProfile: (p: Profile) => void
  toggleTask: (id: string) => void
  markCelebrated: (stageId: string) => void
  toggleSaved: (id: string) => void
  setPlan: (p: Plan, billing?: Billing) => void
  book: (b: Omit<Booking, 'id'>, task?: string) => void
  cancelBooking: (id: string) => void
  updateProfile: (patch: Partial<Profile>) => void
  joinWaitlist: () => void
  requestIntro: (id: string) => void
  addDoc: (id: string, file: string) => void
  removeDoc: (id: string) => void
  startDemo: (p: Profile) => void
  reset: () => void
}

const initial = { profile: null, done: {}, celebrated: {}, saved: {}, plan: 'free' as Plan, demo: false, waitlist: false, intros: {} as Record<string, string>, docs: {} as Record<string, { file: string; date: string }>, bookings: [] as Booking[], billing: 'year' as Billing, homes: shortlist }

export const useApp = create<State>()(
  persist(
    (set) => ({
      ...initial,
      setProfile: (profile) => set({ profile }),
      toggleTask: (id) =>
        set((s) => {
          const done = { ...s.done }
          if (done[id]) delete done[id]
          else done[id] = true
          return { done }
        }),
      markCelebrated: (stageId) => set((s) => ({ celebrated: { ...s.celebrated, [stageId]: true } })),
      toggleSaved: (id) =>
        set((s) => {
          const saved = { ...s.saved }
          if (saved[id]) delete saved[id]
          else saved[id] = true
          return { saved }
        }),
      setPlan: (plan, billing) => set((s) => ({ plan, billing: billing ?? s.billing })),
      book: (b, task) => set((s) => ({
        bookings: [...s.bookings, { ...b, id: `${b.proId}-${Date.parse(b.start)}` }].sort((x, y) => x.start.localeCompare(y.start)),
        done: task ? { ...s.done, [task]: true } : s.done,
      })),
      addHome: (h) => set((s) => ({ homes: [...s.homes, h], done: { ...s.done, s4: true } })),
      removeHome: (id) => set((s) => ({ homes: s.homes.filter((h) => h.id !== id) })),
      cancelBooking: (id) => set((s) => ({ bookings: s.bookings.filter((b) => b.id !== id) })),
      updateProfile: (patch) => set((s) => (s.profile ? { profile: { ...s.profile, ...patch, ...('savings' in patch || 'income' in patch ? { guessed: false } : {}) } } : {})),
      joinWaitlist: () => set({ waitlist: true }),
      addDoc: (id, file) => set((s) => ({ docs: { ...s.docs, [id]: { file, date: new Date().toISOString() } }, done: docTask[id] ? { ...s.done, [docTask[id]]: true } : s.done })),
      removeDoc: (id) => set((s) => { const docs = { ...s.docs }; delete docs[id]; return { docs } }),
      requestIntro: (id) => set((s) => ({ intros: { ...s.intros, [id]: new Date().toISOString() } })),
      // Demo: stage 1 finished, stage 2 half done, so a judge can finish it and watch the walls go up
      startDemo: (profile) =>
        set({
          ...initial,
          profile,
          demo: true,
          done: { b1: true, b2: true, b3: true, b4: true, m1: true, m2: true },
          celebrated: { budget: true },
          saved: { lantern: true },
          docs: { id: { file: 'passport.jpg', date: new Date().toISOString() }, payslips: { file: 'payslips-aug-oct.pdf', date: new Date().toISOString() } },
          bookings: demoBookings(),
        }),
      reset: () => set({ ...initial }),
    }),
    { name: 'avenor-v1' },
  ),
)

// The demo already has a call booked with the broker (stage 2), and a viewing coming up
function demoBookings(): Booking[] {
  const at = (days: number, h: number, m = 0) => { const d = new Date(); d.setDate(d.getDate() + days); d.setHours(h, m, 0, 0); return d.toISOString() }
  return [
    { id: 'lantern-demo', proId: 'lantern', start: at(-2, 18, 30), what: 'Video call' },
    { id: 'wren-demo', proId: 'wren', start: at(3, 11), what: 'Viewing' },
  ]
}

// ── Derived helpers ───────────────────────────
export const stageProgress = (done: Record<string, true>, stageId: string) => {
  const s = stages.find((x) => x.id === stageId)!
  const n = s.tasks.filter((t) => done[t.id]).length
  return { n, total: s.tasks.length, complete: n === s.tasks.length }
}

export const builtParts = (done: Record<string, true>): HousePart[] =>
  stages.filter((s) => stageProgress(done, s.id).complete).map((s) => s.part)

export const currentStage = (done: Record<string, true>) =>
  stages.find((s) => !stageProgress(done, s.id).complete) ?? stages[stages.length - 1]

export const overallPercent = (done: Record<string, true>) => {
  const total = stages.reduce((n, s) => n + s.tasks.length, 0)
  const n = stages.reduce((k, s) => k + s.tasks.filter((t) => done[t.id]).length, 0)
  return Math.round((n / total) * 100)
}

// ── Random profile for people who skip questions ──
const names = ['Amara', 'Josh', 'Priya', 'Callum', 'Zainab', 'Leah', 'Kiran', 'Ellie', 'Tomasz', 'Nia']
// Only areas the app has a card and map position for
const places: [string, string][] = [['Moseley', 'B13'], ['Harborne', 'B17'], ['Bournville', 'B30'], ['Brindleyplace', 'B1'], ['Digbeth', 'B5']]
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)]
const roundTo = (n: number, step: number) => Math.round(n / step) * step

export function randomProfile(partial: Partial<Profile> = {}): Profile {
  const [area, postcode] = pick(places)
  const budget = roundTo(180_000 + Math.random() * 110_000, 5_000)
  return {
    name: pick(names),
    goal: 'buy',
    firstTime: true,
    budget,
    savings: roundTo(budget * (0.07 + Math.random() * 0.08), 500),
    income: roundTo(38_000 + Math.random() * 22_000, 1_000),
    area,
    postcode,
    when: pick(['In the next 6 months', 'In 6 to 12 months', 'In a year or two']),
    randomised: true,
    ...partial,
  }
}

export const demoProfile: Profile = {
  name: 'Gurpreet',
  goal: 'buy',
  firstTime: true,
  budget: 225_000,
  savings: 24_000,
  income: 42_000,
  area: 'Moseley',
  postcode: 'B13',
  when: 'In the next 6 months',
  randomised: false,
}

/** Free plan: one introduction per calendar month */
export const freeIntroUsed = (intros: Record<string, string>) => {
  const now = new Date()
  return Object.values(intros).some((d) => { const t = new Date(d); return t.getFullYear() === now.getFullYear() && t.getMonth() === now.getMonth() })
}
