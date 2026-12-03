import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { areas } from '../data/areas'
import { gbp } from '../data/rates'
import { pros } from '../data/pros'
import { overallPercent, useApp } from '../store'
import { Icon } from '../components/Icon'
import { Avatar, Button, Disclaimer, Screen, Sheet, TopBar, toast } from '../components/ui'
import type { Profile } from '../store'

export default function Me() {
  const nav = useNavigate()
  const { profile, plan, saved, done, reset, intros } = useApp()
  const [editing, setEditing] = useState(false)
  if (!profile) return null
  const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true
  const install = async () => {
    const prompt = (window as unknown as { __installPrompt?: { prompt: () => Promise<void> } }).__installPrompt
    if (prompt) await prompt.prompt()
    else if (/iphone|ipad/i.test(navigator.userAgent)) toast('Tap Share, then “Add to Home Screen”')
    else toast('Open your browser menu, then “Install app”')
  }
  const savedPros = pros.filter((p) => saved[p.id])
  const rows: [string, string][] = [
    ['Looking in', `${profile.area}, ${profile.postcode}`],
    ['Budget', gbp(profile.budget)],
    ['Saved so far', gbp(profile.savings) + (profile.guessed ? ' (example)' : '')],
    ['Income a year', gbp(profile.income) + (profile.guessed ? ' (example)' : '')],
    ['First home', profile.firstTime ? 'Yes' : 'No'],
    ['Moving', profile.when],
  ]
  return (
    <Screen tabbed={false}>
      <TopBar back />
      <div className="px-6 flex items-center gap-4">
        <Avatar name={profile.name} size={68} />
        <div>
          <h1 className="t-h1">{profile.name}</h1>
          <p className="t-small text-muted">{plan === 'free' ? 'Free plan' : plan === 'premium' ? 'Premium' : 'Concierge'}, {overallPercent(done)}% through your journey</p>
        </div>
      </div>
      {(profile.randomised || profile.guessed) && (
        <button onClick={() => setEditing(true)} className="mx-6 mt-4 w-[calc(100%-3rem)] text-left rounded-2xl bg-gold-100 p-4 t-small flex items-center gap-3">
          <span className="flex-1">Some numbers are examples. Add your own so every screen uses them.</span>
          <span className="font-semibold text-teal-800 shrink-0">Edit</span>
        </button>
      )}

      <section className="px-6 mt-7">
        <div className="flex items-baseline justify-between mb-2">
          <h2 className="t-h3">Your details</h2>
          <button onClick={() => setEditing(true)} className="t-small font-semibold text-teal-800 min-h-10 px-1">Edit</button>
        </div>
        <ul className="rounded-[22px] ring-1 ring-stone-200 divide-y divide-stone-200">
          {rows.map(([k, v]) => (
            <li key={k} className="flex justify-between gap-4 px-4 py-3.5"><span className="text-muted">{k}</span><span className="font-medium text-right num">{v}</span></li>
          ))}
        </ul>
      </section>

      <section className="px-6 mt-7">
        <h2 className="t-h3 mb-2">Saved professionals</h2>
        {savedPros.length ? (
          <ul className="space-y-2">
            {savedPros.map((p) => (
              <li key={p.id}><button onClick={() => nav(`/pros?type=${p.type}&id=${p.id}`)} className="w-full text-left flex items-center gap-3 rounded-2xl ring-1 ring-stone-200 p-3"><Avatar name={p.person} tone={p.tone} size={40} /><span className="flex-1 font-medium">{p.firm}</span><Icon name="right" size={18} className="text-muted" /></button></li>
            ))}
          </ul>
        ) : (
          <button onClick={() => nav('/pros')} className="w-full text-left rounded-2xl bg-stone-50 p-4 t-small text-muted">Tap the heart on a pro to save them.</button>
        )}
      </section>

      {Object.keys(intros).length > 0 && (
        <section className="px-6 mt-7">
          <h2 className="t-h3 mb-2">Introductions requested</h2>
          <ul className="rounded-[20px] ring-1 ring-stone-200 divide-y divide-stone-200">
            {pros.filter((p) => intros[p.id]).map((p) => (
              <li key={p.id} className="flex items-center gap-3 px-4 py-3">
                <Avatar name={p.person} tone={p.tone} size={36} />
                <span className="flex-1 min-w-0"><span className="block font-medium truncate">{p.person}</span><span className="t-small text-muted">{p.firm}</span></span>
                <span className="t-small text-muted num">{new Date(intros[p.id]).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mx-6 mt-7 rounded-[20px] ring-1 ring-stone-200 divide-y divide-stone-200 overflow-hidden">
        <MenuRow icon="spark" label="Sovarna Premium" onClick={() => nav('/premium')} />
        <MenuRow icon="calendar" label="Calendar" onClick={() => nav('/calendar')} />
        <MenuRow icon="folder" label="Documents" locked={plan === 'free'} onClick={() => nav('/documents')} />
        <MenuRow icon="compare" label="Compare homes" locked={plan === 'free'} onClick={() => nav('/compare')} />
        <MenuRow icon="report" label="Plain English survey summary" locked={plan === 'free'} onClick={() => nav('/report')} />
        <MenuRow icon="tag" label="Selling a home" onClick={() => nav('/selling')} />
        {!standalone && <MenuRow icon="home" label="Add Sovarna to your Home Screen" onClick={install} />}
        <MenuRow icon="message" label="Send feedback on the beta" onClick={() => toast('Thanks! Feedback goes to the Sovarna team')} />
        <MenuRow icon="learn" label="Help, FAQ and privacy" onClick={() => nav('/help')} />
        <MenuRow icon="refresh" label="Reset demo and start again" onClick={() => { reset(); nav('/welcome', { replace: true }) }} />
      </section>

      <Disclaimer className="px-6 mt-8" />
      <EditProfile key={String(editing)} open={editing} profile={profile} onClose={() => setEditing(false)} />
      <p className="px-6 mt-3 t-micro font-normal text-stone-400">Photos from Wikimedia Commons, credited in the project’s CREDITS file. Professionals shown are demo profiles.</p>
    </Screen>
  )
}

function MenuRow({ icon, label, onClick, locked }: { icon: 'spark' | 'tag' | 'message' | 'refresh' | 'home' | 'learn' | 'folder' | 'compare' | 'report' | 'calendar'; label: string; onClick: () => void; locked?: boolean }) {
  return (
    <button onClick={onClick} className="w-full flex items-center gap-3 px-4 min-h-14 active:bg-stone-50">
      <Icon name={icon} size={20} className="text-teal-700" />
      <span className="flex-1 text-left font-medium">{label}</span>
      {locked && <span className="t-micro rounded-full bg-gold-100 text-gold-600 px-2 py-0.5">Premium</span>}
      <Icon name="right" size={18} className="text-stone-400" />
    </button>
  )
}

const WHEN = ['In the next 6 months', 'In 6 to 12 months', 'In a year or two', 'Just exploring']

/** One place to change your numbers. Money, Ask, Compare and your plan all read from here. */
function EditProfile({ open, profile, onClose }: { open: boolean; profile: Profile; onClose: () => void }) {
  const updateProfile = useApp((s) => s.updateProfile)
  const [f, setF] = useState(profile)
  const num = (k: 'budget' | 'savings' | 'income', label: string, step: number) => (
    <label className="block">
      <span className="t-small text-muted">{label}</span>
      <span className="mt-1 flex items-center rounded-2xl ring-1 ring-stone-200 focus-within:ring-2 focus-within:ring-teal-800 px-4">
        <span className="text-muted">£</span>
        <input inputMode="numeric" value={f[k] ? f[k].toLocaleString('en-GB') : ''} step={step}
          onChange={(e) => setF({ ...f, [k]: Number(e.target.value.replace(/[^0-9]/g, '')) || 0 })}
          className="flex-1 min-w-0 bg-transparent outline-none py-3.5 pl-1 num font-medium" />
      </span>
    </label>
  )
  return (
    <Sheet open={open} onClose={onClose} label="Edit your details" tall>
      <div className="px-6 pb-8 pt-2 space-y-5">
        <div>
          <h2 className="t-h1">Your details</h2>
          <p className="t-small text-muted mt-1">Every screen updates to match.</p>
        </div>
        {num('budget', 'Budget for the home', 5000)}
        {num('savings', 'Saved so far', 500)}
        {num('income', 'Income a year, before tax', 1000)}
        <div>
          <span className="t-small text-muted">Looking in</span>
          <div className="mt-2 flex flex-wrap gap-2">
            {areas.map((a) => (
              <button key={a.id} onClick={() => setF({ ...f, area: a.name, postcode: a.district })} className={`min-h-10 rounded-full px-4 t-small font-semibold ${f.area === a.name ? 'bg-teal-800 text-white' : 'bg-stone-100'}`}>{a.name}</button>
            ))}
          </div>
        </div>
        <div>
          <span className="t-small text-muted">Moving</span>
          <div className="mt-2 flex flex-wrap gap-2">
            {WHEN.map((w) => (
              <button key={w} onClick={() => setF({ ...f, when: w })} className={`min-h-10 rounded-full px-4 t-small font-semibold ${f.when === w ? 'bg-teal-800 text-white' : 'bg-stone-100'}`}>{w}</button>
            ))}
          </div>
        </div>
        <label className="flex items-center justify-between rounded-2xl ring-1 ring-stone-200 px-4 py-3.5">
          <span className="font-medium">This is my first home</span>
          <input type="checkbox" checked={f.firstTime} onChange={(e) => setF({ ...f, firstTime: e.target.checked })} className="size-5 accent-teal-800" />
        </label>
        <Button onClick={() => {
          const { budget, savings, income, area, postcode, when, firstTime } = f
          const changed = savings !== profile.savings || income !== profile.income
          updateProfile({ budget, area, postcode, when, firstTime, ...(changed ? { savings, income } : {}) })
          useApp.setState((s) => (s.profile ? { profile: { ...s.profile, randomised: false } } : {}))
          toast('Saved. Every screen now uses these numbers')
          onClose()
        }}>Save</Button>
      </div>
    </Sheet>
  )
}
