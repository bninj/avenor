import { lazy, Suspense } from 'react'
import { motion } from 'motion/react'
import { useNavigate } from 'react-router-dom'
import { Logo } from '../components/Logo'
import { Icon } from '../components/Icon'
import { startTour } from '../components/Tour'
import { demoProfile, useApp } from '../store'

const HouseCanvas = lazy(() => import('../components/HouseCanvas'))

/* Where the QR code lands. No rush: people choose how they want to see the app. */
export default function DemoStart() {
  const nav = useNavigate()
  const { startDemo, reset } = useApp()
  const ways = [
    { n: '01', title: 'Try it yourself', line: 'Five quick questions, then it’s yours.', time: '1 min', go: () => { reset(); nav('/start') } },
    { n: '02', title: 'Watch the tour', line: 'It plays itself, with captions. Pause any time.', time: '90 sec', go: () => startTour(nav) },
    { n: '03', title: 'Jump in as Gurpreet', line: 'Skip sign up. Start halfway through stage 2.', time: 'Now', go: () => { startDemo(demoProfile); nav('/home') } },
  ]
  return (
    <main className="screen-enter absolute inset-0 hero-light grain grain-light flex flex-col overflow-y-auto no-scrollbar">
      <span className="prism-streak" aria-hidden="true" />
      <div className="px-6 pt-5"><Logo size={26} /></div>
      <div className="relative h-[230px] shrink-0 -mt-2">
        <Suspense fallback={null}><HouseCanvas parts={['foundation', 'walls', 'windows', 'door', 'roof', 'chimney', 'garden']} zoom={1.02} interactive={false} className="absolute inset-0" /></Suspense>
      </div>
      <div className="px-6">
        <motion.h1 initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="t-display">How would you like to see it?</motion.h1>
        <p className="t-body text-muted mt-2">Take your time. You can switch any time.</p>
      </div>
      <ol className="px-4 mt-5 pb-8 space-y-2">
        {ways.map((w, i) => (
          <motion.li key={w.n} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 + i * 0.08, type: 'spring', stiffness: 380, damping: 32 }}>
            <button onClick={w.go} className={`w-full text-left rounded-[22px] p-4 flex items-center gap-4 lift transition-colors ${i === 0 ? 'bg-teal-800 text-teal-50' : 'bg-white/85 backdrop-blur ring-1 ring-teal-900/[0.07]'}`}>
              <span className={`num text-[1.75rem] font-bold tracking-[-0.04em] w-11 ${i === 0 ? 'text-gold-300' : 'text-teal-800/25'}`}>{w.n}</span>
              <span className="flex-1 min-w-0">
                <span className={`block t-h3 ${i === 0 ? 'text-white' : ''}`}>{w.title}</span>
                <span className={`block t-small mt-0.5 ${i === 0 ? 'text-teal-50/75' : 'text-muted'}`}>{w.line}</span>
              </span>
              <span className={`shrink-0 t-micro rounded-full px-2.5 py-1 ${i === 0 ? 'bg-white/10 text-teal-50' : 'bg-teal-50 text-teal-800'}`}>{w.time}</span>
              <Icon name="right" size={18} className={i === 0 ? 'text-teal-50/70' : 'text-stone-400'} />
            </button>
          </motion.li>
        ))}
      </ol>
    </main>
  )
}
