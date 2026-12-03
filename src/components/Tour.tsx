import { useEffect, useRef } from 'react'
import { create } from 'zustand'
import { AnimatePresence, motion } from 'motion/react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useApp } from '../store'
import { Icon } from './Icon'

/* The guided tour: the app plays itself, one screen at a time, with a caption.
   Anyone watching can pause, step back or forward, or take over at any point. */

interface Step { route: string; caption: string; ms?: number; act?: () => void }
export const TOUR: Step[] = [
  { route: '/tour', caption: 'Sign up takes five taps. Each answer adds a piece to the house.' },
  { route: '/premium?first=1&tour=1', caption: 'Plans come first, like most apps. Free, Premium or Concierge.', ms: 6500 },
  { route: '/home', caption: 'Home shows your progress. The house grows as you finish each stage.', ms: 7000 },
  { route: '/journey/mortgage', caption: 'Each stage has three short points, a checklist and the right pro.', ms: 7000 },
  { route: '/pros?type=surveyor', caption: 'Checked local pros on a 3D map. Pick the type of survey you need.', ms: 8000 },
  { route: '/pros?type=agent&id=mews', caption: 'Book a viewing or a call. It goes straight into your calendar.', ms: 9000,
    act: () => document.querySelector('#app-root section[aria-label^="Book a"]')?.scrollIntoView({ behavior: 'smooth', block: 'center' }) },
  { route: '/calendar', caption: 'Every booking in one place. Add any of them to your phone.', ms: 6500 },
  { route: '/ask?q=How much deposit do I need for my budget?', caption: 'Ask anything in your own words. Answers use your own numbers.', ms: 9000 },
  { route: '/compare?preview=1', caption: 'Premium compares homes on the real cost, not just the price.', ms: 7000 },
  { route: '/house', caption: 'Finish all seven stages and your home is complete.', ms: 6500 },
]

interface TourState { on: boolean; step: number; paused: boolean; ended: boolean; run: number }
export const useTour = create<TourState>(() => ({ on: false, step: 0, paused: false, ended: false, run: 0 }))
export const tourNext = () => useTour.setState((s) => (s.step < TOUR.length - 1 ? { step: s.step + 1 } : { ended: true, paused: true }))
export const tourStop = () => useTour.setState({ on: false, paused: false, ended: false })
/** Wait that respects the pause button, for anything the tour animates itself */
export const tourSleep = async (ms: number) => {
  await new Promise((r) => setTimeout(r, ms))
  while (useTour.getState().on && useTour.getState().paused) await new Promise((r) => setTimeout(r, 150))
}

export function startTour(nav: (to: string) => void) {
  useTour.setState((s) => ({ on: true, step: 0, paused: false, ended: false, run: s.run + 1 }))
  nav('/tour')
}

export function TourOverlay() {
  const nav = useNavigate()
  const { pathname } = useLocation()
  const { on, step, paused, ended, run } = useTour()
  const cur = TOUR[step]

  // Go to the screen for this step (step 0 is the sign up, which moves on by itself)
  useEffect(() => {
    if (!on || step === 0) return
    nav(cur.route, { replace: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on, step, run])

  useEffect(() => {
    if (!on || !cur.act) return
    const t = setTimeout(cur.act, 1800)
    return () => clearTimeout(t)
  }, [on, step, run, cur])

  useEffect(() => {
    if (!on || paused || ended || !cur.ms) return
    const t = setTimeout(tourNext, cur.ms)
    return () => clearTimeout(t)
  }, [on, step, paused, ended, cur.ms, run])

  // Going back to the start screens by hand ends the tour quietly, so people can take over
  const last = useRef(pathname)
  useEffect(() => {
    if (last.current !== pathname && useTour.getState().on && ['/welcome', '/start', '/demo'].includes(pathname)) tourStop()
    last.current = pathname
  }, [pathname])

  if (!on) return null
  const go = (i: number) => useTour.setState({ step: Math.max(0, Math.min(TOUR.length - 1, i)), ended: false })
  return (
    <div className="absolute inset-x-3 z-[1300] pointer-events-none" style={{ bottom: 'max(env(safe-area-inset-bottom), 12px)' }}>
      <motion.div initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="pointer-events-auto rounded-[24px] bg-teal-900/95 backdrop-blur-xl text-teal-50 shadow-sheet p-4 prism-edge" role="region" aria-label="Guided tour">
        <div className="flex gap-1 mb-3" aria-hidden="true">
          {TOUR.map((s, i) => (
            <span key={i} className="h-[3px] flex-1 rounded-full bg-white/15 overflow-hidden">
              {i < step || ended ? <span className="block h-full bg-gold-300" /> : i === step && s.ms ? (
                <span key={`${run}-${step}-${paused}`} className="block h-full bg-gold-300 origin-left tour-fill" style={{ animationDuration: `${s.ms}ms`, animationPlayState: paused ? 'paused' : 'running' }} />
              ) : i === step ? <span className="block h-full w-1/3 bg-gold-300/70 animate-pulse" /> : null}
            </span>
          ))}
        </div>
        <AnimatePresence mode="wait">
          <motion.p key={ended ? 'end' : step} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="t-body font-medium text-white min-h-[3em]" aria-live="polite">
            {ended ? 'That’s the tour. Now try it yourself.' : cur.caption}
          </motion.p>
        </AnimatePresence>
        {ended ? (
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button onClick={() => { tourStop(); nav('/home') }} className="min-h-11 rounded-full bg-white text-teal-900 t-small font-semibold">Explore as Gurpreet</button>
            <button onClick={() => { tourStop(); useApp.getState().reset(); nav('/start') }} className="min-h-11 rounded-full bg-white/10 t-small font-semibold">Start as me</button>
          </div>
        ) : (
          <div className="mt-3 flex items-center gap-1.5">
            <span className="t-micro text-teal-50/60 num flex-1">{step + 1} of {TOUR.length}</span>
            <button onClick={() => go(step - 1)} disabled={step === 0} aria-label="Previous" className="size-10 rounded-full grid place-items-center bg-white/10 disabled:opacity-30"><Icon name="left" size={18} /></button>
            <button onClick={() => useTour.setState({ paused: !paused })} aria-label={paused ? 'Play' : 'Pause'} className="h-10 px-4 rounded-full bg-white text-teal-900 t-small font-semibold inline-flex items-center gap-1.5">
              {paused ? <><svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><path d="M3 1.5v9l7.5-4.5z" /></svg>Play</> : <><svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><rect x="2" y="1.5" width="3" height="9" rx="1" /><rect x="7" y="1.5" width="3" height="9" rx="1" /></svg>Pause</>}
            </button>
            <button onClick={() => (step === 0 ? null : tourNext())} disabled={step === 0} aria-label="Next" className="size-10 rounded-full grid place-items-center bg-white/10 disabled:opacity-30"><Icon name="right" size={18} /></button>
            <button onClick={() => { tourStop(); if (!useApp.getState().profile) nav('/demo') }} aria-label="End tour" className="size-10 rounded-full grid place-items-center bg-white/10"><Icon name="close" size={16} /></button>
          </div>
        )}
      </motion.div>
    </div>
  )
}
