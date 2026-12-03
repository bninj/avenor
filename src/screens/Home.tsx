import { lazy, Suspense } from 'react'
import { motion } from 'motion/react'
import { useNavigate } from 'react-router-dom'
import { builtParts, currentStage, overallPercent, stageProgress, useApp } from '../store'
import { stages } from '../data/stages'
import { Icon, type IconName } from '../components/Icon'
import { Avatar, Disclaimer, RollingNumber, Screen } from '../components/ui'
import { openTerm } from '../components/Terms'
import { glossary } from '../data/glossary'
import { pros } from '../data/pros'
import { timeLabel } from '../lib/calendar'

const HouseCanvas = lazy(() => import('../components/HouseCanvas'))

function greeting() {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
}

export default function Home() {
  const nav = useNavigate()
  const { profile, done, plan, bookings } = useApp()
  const stage = currentStage(done)
  const prog = stageProgress(done, stage.id)
  const parts = builtParts(done)
  const pct = overallPercent(done)
  const allDone = pct === 100
  const term = glossary[new Date().getDate() % glossary.length]
  const left = prog.total - prog.n
  const next = stage.tasks.find((t) => !done[t.id])
  const upcoming = bookings.filter((b) => Date.parse(b.start) > Date.now())
  const soon = upcoming[0]
  const soonPro = soon && pros.find((p) => p.id === soon.proId)

  const actions: { label: string; icon: IconName; to: string; badge?: number }[] = [
    { label: 'Money', icon: 'calc', to: '/money' },
    { label: 'Ask', icon: 'message', to: '/ask' },
    { label: 'Calendar', icon: 'calendar', to: '/calendar', badge: upcoming.length },
    { label: 'Compare', icon: 'compare', to: '/compare' },
  ]

  return (
    <Screen>
      {/* Greeting */}
      <header className="px-5 pt-4 flex items-center justify-between">
        <div>
          <p className="t-small text-muted">{greeting()}</p>
          <h1 className="t-h1">{profile?.name}</h1>
        </div>
        <button onClick={() => nav('/me')} aria-label="Your profile" className="size-11 grid place-items-center rounded-full">
          <Avatar name={profile?.name ?? 'A'} size={42} />
        </button>
      </header>

      {/* Your home: the model on its own, progress underneath */}
      <section className="px-5 mt-4">
        <button onClick={() => nav('/house')} aria-label="Open your 3D home" className="w-full text-left rounded-[28px] hero-light grain grain-light ring-1 ring-teal-800/[0.07] overflow-hidden relative">
          <span className="prism-streak" aria-hidden="true" />
          <div className="relative h-[200px]">
            <Suspense fallback={null}><HouseCanvas parts={parts} ghost interactive={false} zoom={1.08} className="absolute inset-0" /></Suspense>
            <span className="absolute right-4 top-4 rounded-full bg-white/85 backdrop-blur ring-1 ring-teal-900/[0.06] t-micro text-teal-800 px-3 py-1.5 flex items-center gap-1.5"><Icon name="rotate" size={13} /> View in 3D</span>
          </div>
          <div className="px-5 pb-5">
            <div className="flex items-end justify-between gap-4">
              <p className="flex items-start leading-none">
                <span className="text-[3rem] font-bold tracking-[-0.04em] text-teal-800"><RollingNumber value={pct} from={0} /></span>
                <span className="text-[1.375rem] font-bold text-teal-800/60 mt-1 ml-0.5">%</span>
              </p>
              <p className="t-small text-muted text-right pb-1">{allDone ? 'Your home is built' : <>of your journey done<br />{parts.length} of 7 stages complete</>}</p>
            </div>
            <div className="mt-3 grid grid-cols-7 gap-1" aria-hidden="true">
              {stages.map((s) => {
                const sp = stageProgress(done, s.id)
                return (
                  <span key={s.id} className="h-[6px] rounded-full bg-teal-800/10 overflow-hidden">
                    <motion.span className={`block h-full rounded-full ${sp.complete ? 'bg-gold-500' : 'bg-teal-700'}`} initial={false} animate={{ width: `${(sp.n / sp.total) * 100}%` }} transition={{ duration: 0.6 }} />
                  </span>
                )
              })}
            </div>
          </div>
        </button>
      </section>

      {/* Up next: one clear step, not the whole list */}
      {!allDone && next && (
        <section className="px-5 mt-4">
          <div className="rounded-[24px] bg-teal-800 text-teal-50 p-5 relative overflow-hidden grain">
            <p className="t-small text-teal-50/70">Up next, stage {stage.n} of 7</p>
            <h2 className="t-h2 text-white mt-0.5">{stage.title}</h2>
            <button onClick={() => nav(`/journey/${stage.id}`)} className="mt-4 w-full flex items-center gap-3 rounded-[16px] bg-white/10 px-4 py-3 text-left">
              <span className="size-6 shrink-0 rounded-full ring-[1.5px] ring-teal-50/50" />
              <span className="flex-1 min-w-0"><span className="block font-semibold text-white">{next.label}</span>{next.hint && <span className="block t-small text-teal-50/70">{next.hint}</span>}</span>
              <Icon name="right" size={18} className="text-teal-50/70" />
            </button>
            <p className="t-small text-teal-50/70 mt-3">{left} {left === 1 ? 'step' : 'steps'} left to add {stage.reward}.</p>
          </div>
        </section>
      )}

      {/* Quick actions */}
      <nav className="px-5 mt-5 grid grid-cols-4 gap-2" aria-label="Quick actions">
        {actions.map((a) => (
          <button key={a.label} onClick={() => nav(a.to)} className="flex flex-col items-center gap-2 py-2 rounded-[18px] active:bg-stone-50">
            <span className="relative size-12 rounded-[16px] bg-teal-50 text-teal-800 grid place-items-center ring-1 ring-teal-800/[0.06]">
              <Icon name={a.icon} size={22} />
              {a.badge ? <span className="absolute -right-1 -top-1 min-w-5 h-5 px-1 rounded-full bg-gold-500 text-white text-[0.6875rem] font-bold grid place-items-center num">{a.badge}</span> : null}
            </span>
            <span className="t-micro text-teal-900">{a.label}</span>
          </button>
        ))}
      </nav>

      {/* Coming up: the next booking, straight from the calendar */}
      {soon && soonPro && (
        <section className="px-5 mt-6">
          <button onClick={() => nav('/calendar')} className="w-full text-left rounded-[20px] ring-1 ring-stone-200 p-4 flex items-center gap-4">
            <span className="w-14 shrink-0 text-center border-r border-stone-200 pr-3">
              <span className="block t-micro text-gold-600">{new Date(soon.start).toLocaleDateString('en-GB', { weekday: 'short' })}</span>
              <span className="block text-[1.5rem] font-bold num leading-tight text-teal-800">{new Date(soon.start).getDate()}</span>
            </span>
            <span className="flex-1 min-w-0">
              <span className="block t-small text-muted">{soon.what}, {timeLabel(soon.start)}</span>
              <span className="block font-semibold truncate">{soonPro.person}, {soonPro.firm}</span>
            </span>
            <Icon name="right" size={18} className="text-stone-400" />
          </button>
        </section>
      )}

      {/* Word of the day */}
      <section className="px-5 mt-6">
        <button onClick={() => openTerm(term.id)} className="w-full text-left rounded-[20px] bg-stone-50 ring-1 ring-stone-200 p-5">
          <span className="t-micro text-gold-600">Word of the day</span>
          <span className="block t-h2 mt-1">{term.word}</span>
          <span className="block t-body text-teal-900/75 mt-1">{term.plain}</span>
        </button>
      </section>

      {plan === 'free' && (
        <section className="px-5 mt-4">
          <button onClick={() => nav('/premium')} className="w-full text-left rounded-[20px] hero-light ring-1 ring-teal-800/10 p-4 flex items-center gap-3">
            <Icon name="spark" size={20} className="text-gold-600" />
            <span className="flex-1 t-small"><span className="font-semibold text-teal-900">Premium</span><span className="text-muted">: compare homes, keep documents together.</span></span>
            <span className="rounded-full bg-teal-800 text-white t-micro font-semibold px-3 py-1.5">Try free</span>
          </button>
        </section>
      )}

      <Disclaimer className="px-5 mt-8" />
    </Screen>
  )
}
