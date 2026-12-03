import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { councilTaxYear, docTypes, energyMonth, reportSample, type Home } from '../data/premium'
import { gbp, monthlyPayment, rates, stampDuty } from '../data/rates'
import { useApp } from '../store'
import { Icon } from '../components/Icon'
import { Button, Disclaimer, Screen, Sheet, TopBar, toast } from '../components/ui'
import { openTerm } from '../components/Terms'

type Tier = 'premium' | 'concierge'
const rank = { free: 0, premium: 1, concierge: 2 } as const

/** Shown over a feature the current plan doesn't include */
function Locked({ tier, title, children }: { tier: Tier; title: string; children: React.ReactNode }) {
  const nav = useNavigate()
  const plan = useApp((s) => s.plan)
  const preview = new URLSearchParams(window.location.hash.slice(window.location.hash.indexOf('?') + 1)).get('preview') === '1'
  if (rank[plan] >= rank[tier]) return <>{children}</>
  // Opened from the plans screen: show the real feature, with a slim banner
  if (preview) return (
    <>
      <div className="mx-5 mb-2 rounded-[16px] bg-teal-50 ring-1 ring-teal-800/10 px-4 py-3 flex items-center gap-3">
        <span className="flex-1 t-small text-teal-900">Preview. Included with {tier === 'premium' ? 'Premium' : 'Concierge'}.</span>
        <button onClick={() => nav(-1)} className="t-small font-semibold text-teal-800 min-h-10">See plans</button>
      </div>
      {children}
    </>
  )
  return (
    <div className="relative">
      <div className="pointer-events-none select-none blur-[3px] opacity-60" aria-hidden="true">{children}</div>
      <div className="absolute inset-x-5 top-16 rounded-[24px] bg-white ring-1 ring-stone-200 shadow-float p-6 text-center">
        <span className="mx-auto size-12 rounded-full bg-teal-50 text-teal-800 grid place-items-center"><Icon name="lock" size={20} /></span>
        <p className="t-h2 mt-3">{title}</p>
        <p className="t-small text-muted mt-1">Included with {tier === 'premium' ? 'Premium and Concierge' : 'Concierge'}.</p>
        <Button className="mt-5" onClick={() => nav('/premium')}>See plans</Button>
      </div>
    </div>
  )
}

// ── Document folder ─────────────────────────────
export function Documents() {
  const { docs, addDoc, removeDoc } = useApp()
  const input = useRef<HTMLInputElement>(null)
  const [target, setTarget] = useState<string | null>(null)
  const count = docTypes.filter((d) => docs[d.id]).length
  return (
    <Screen tabbed={false}>
      <TopBar back title="Documents" />
      <Locked tier="premium" title="Keep every document in one place">
        <div className="px-6 pt-2">
          <h1 className="t-display">Your documents</h1>
          <p className="t-body text-muted mt-2">Everything your lender and solicitor will ask for, in one place.</p>
          <div className="mt-5 flex items-center gap-3">
            <div className="flex-1 h-[6px] rounded-full bg-teal-800/10 overflow-hidden"><div className="h-full bg-teal-700 rounded-full" style={{ width: `${(count / docTypes.length) * 100}%` }} /></div>
            <span className="t-small text-muted num">{count} of {docTypes.length}</span>
          </div>
        </div>
        <ul className="mx-5 mt-5 rounded-[22px] ring-1 ring-stone-200 divide-y divide-stone-200 overflow-hidden">
          {docTypes.map((d) => {
            const has = docs[d.id]
            return (
              <li key={d.id} className="flex items-center gap-3 px-4 py-3.5 min-h-[64px]">
                <span className={`size-10 shrink-0 rounded-[12px] grid place-items-center ${has ? 'bg-teal-800 text-teal-50' : 'bg-stone-100 text-muted'}`}><Icon name={has ? 'check' : 'folder'} size={18} stroke={has ? 2.4 : 1.7} /></span>
                <span className="flex-1 min-w-0">
                  <span className="block font-medium">{d.name}</span>
                  <span className="t-small text-muted truncate block">{has ? has.file : `Needed at: ${d.stage}`}</span>
                </span>
                {has ? (
                  <button onClick={() => { removeDoc(d.id); toast('Removed') }} className="min-h-10 px-3 rounded-full t-small font-semibold text-muted">Remove</button>
                ) : (
                  <button onClick={() => { setTarget(d.id); input.current?.click() }} className="min-h-10 px-4 rounded-full bg-teal-50 text-teal-800 t-small font-semibold">Add</button>
                )}
              </li>
            )
          })}
        </ul>
        <input ref={input} type="file" className="hidden" accept="image/*,.pdf" onChange={(e) => { const f = e.target.files?.[0]; if (f && target) { addDoc(target, f.name); toast('Added to your documents') } e.target.value = '' }} />
        <p className="px-6 mt-4 t-small text-muted">Files stay on this phone. In the full app they are stored securely and shared only with people you choose.</p>
      </Locked>
    </Screen>
  )
}

// ── Compare homes ──────────────────────────────
type Row = { label: string; term?: string; get: (r: Calc) => string; best?: (r: Calc) => number; low?: boolean; strong?: boolean; warn?: (r: Calc) => boolean }
type Calc = ReturnType<typeof calc>
function calc(h: Home, depPct: number, ftb: boolean, budget: number) {
  const f = rates.typicalFees
  const deposit = h.price * depPct / 100
  const sd = stampDuty(h.price, ftb)
  const mortgage = monthlyPayment(h.price - deposit, rates.defaultRate, 30)
  const council = (councilTaxYear[h.councilBand] ?? 2_000) / 12
  const energy = energyMonth[h.epc] ?? 140
  const service = (h.serviceCharge ?? 0) / 12
  const fees = f.solicitor + f.searches + f.survey + f.mortgageFee + f.removals
  return { ...h, deposit, sd, mortgage, council, energy, service, monthly: mortgage + council + energy + service, fees, cash: deposit + sd + fees, perSqm: h.price / h.sqm, over: h.price > budget }
}
const SECTIONS: { title: string; rows: Row[] }[] = [
  { title: 'Each month', rows: [
    { label: 'Mortgage', get: (r) => gbp(r.mortgage) },
    { label: 'Council tax', get: (r) => `${gbp(r.council)}`, },
    { label: 'Energy', term: 'epc', get: (r) => gbp(r.energy) },
    { label: 'Service charge', term: 'service-charge', get: (r) => (r.service ? gbp(r.service) : 'None') },
    { label: 'Total a month', get: (r) => gbp(r.monthly), best: (r) => r.monthly, low: true, strong: true },
  ] },
  { title: 'Cash on the day', rows: [
    { label: 'Deposit', term: 'deposit', get: (r) => gbp(r.deposit) },
    { label: 'Stamp Duty', term: 'sdlt', get: (r) => gbp(r.sd) },
    { label: 'Fees and moving', get: (r) => gbp(r.fees) },
    { label: 'Total cash', get: (r) => gbp(r.cash), best: (r) => r.cash, low: true, strong: true },
  ] },
  { title: 'The home', rows: [
    { label: 'Price', get: (r) => gbp(r.price), best: (r) => r.price, low: true, warn: (r) => r.over },
    { label: 'Bedrooms', get: (r) => `${r.beds} bed, ${r.baths} bath`, best: (r) => r.beds },
    { label: 'Size', get: (r) => `${r.sqm} m²`, best: (r) => r.sqm },
    { label: 'Price per m²', get: (r) => gbp(r.perSqm), best: (r) => r.perSqm, low: true },
    { label: 'Type', get: (r) => r.type },
    { label: 'Energy rating', term: 'epc', get: (r) => r.epc },
    { label: 'Garden', get: (r) => (r.garden ? 'Yes' : 'No') },
    { label: 'Parking', get: (r) => (r.parking ? 'Yes' : 'Street') },
    { label: 'To town', get: (r) => `${r.commute} min`, best: (r) => r.commute, low: true },
  ] },
  { title: 'Watch out for', rows: [
    { label: 'Ownership', term: 'leasehold', get: (r) => (r.tenure === 'Leasehold' ? `Leasehold, ${r.leaseYears ?? '?'} yrs left` : 'Freehold'), warn: (r) => r.tenure === 'Leasehold' && (r.leaseYears ?? 0) < 90 },
    { label: 'Seller', term: 'chain', get: (r) => (r.chainFree ? 'Not waiting to buy' : 'Waiting to buy'), warn: (r) => !r.chainFree },
    { label: 'Your budget', get: (r) => (r.over ? 'Over' : 'Within'), warn: (r) => r.over },
  ] },
]

export function Compare() {
  const { profile, homes, addHome, removeHome } = useApp()
  const ftb = profile?.firstTime ?? true
  const budget = profile?.budget ?? 225_000
  const [depPct, setDepPct] = useState(10)
  const [adding, setAdding] = useState(false)
  const rows = homes.map((h) => calc(h, depPct, ftb, budget))
  const bestOf = (row: Row) => {
    if (!row.best || rows.length < 2) return null
    const vals = rows.map(row.best)
    return row.low ? Math.min(...vals) : Math.max(...vals)
  }
  const cheapest = [...rows].sort((a, b) => a.monthly - b.monthly)[0]
  const leastCash = [...rows].sort((a, b) => a.cash - b.cash)[0]
  const roomiest = [...rows].sort((a, b) => a.perSqm - b.perSqm)[0]
  return (
    <Screen tabbed={false}>
      <TopBar back title="Compare homes" />
      <Locked tier="premium" title="Compare homes side by side">
        <div className="px-6 pt-2 flex items-end justify-between gap-3">
          <div>
            <h1 className="t-display">Your shortlist</h1>
            <p className="t-body text-muted mt-1">{homes.length} homes, on the real cost.</p>
          </div>
          <button onClick={() => setAdding(true)} className="shrink-0 min-h-11 rounded-full bg-teal-800 text-teal-50 t-small font-semibold px-4 inline-flex items-center gap-1.5 lift"><Icon name="plus" size={17} /> Add</button>
        </div>

        {rows.length > 1 && (
          <div className="mt-5 flex gap-2 overflow-x-auto no-scrollbar px-5" tabIndex={0} role="region" aria-label="Best picks">
            {([['Cheapest each month', cheapest, gbp(cheapest.monthly) + ' a month'], ['Least cash up front', leastCash, gbp(leastCash.cash)], ['Most space for the money', roomiest, gbp(roomiest.perSqm) + ' per m²']] as const).map(([k, r, v]) => (
              <div key={k} className="shrink-0 w-[168px] rounded-[18px] hero-light ring-1 ring-teal-800/[0.08] p-3.5">
                <p className="t-micro text-gold-600">{k}</p>
                <p className="font-semibold mt-1 truncate">{r.name}</p>
                <p className="t-small text-muted num">{v}</p>
              </div>
            ))}
          </div>
        )}

        <div className="px-5 mt-5 flex items-center justify-between gap-3">
          <span className="t-small text-muted">Deposit</span>
          <div className="grid grid-cols-4 gap-1 rounded-full bg-stone-100 p-1 w-[236px]" role="radiogroup" aria-label="Deposit size">
            {[5, 10, 15, 20].map((d) => (
              <button key={d} role="radio" aria-checked={depPct === d} onClick={() => setDepPct(d)} className={`min-h-9 rounded-full t-small font-semibold num transition ${depPct === d ? 'bg-white shadow-pill text-teal-900' : 'text-muted'}`}>{d}%</button>
            ))}
          </div>
        </div>

        <div className="mt-4 overflow-x-auto no-scrollbar" tabIndex={0} role="region" aria-label="Homes compared">
          <table className="border-separate border-spacing-0 t-small" style={{ minWidth: 120 + rows.length * 150 }}>
            <thead>
              <tr>
                <th className="sticky left-0 z-10 bg-white w-[120px] min-w-[120px]" />
                {rows.map((r) => (
                  <th key={r.id} className="w-[150px] min-w-[150px] px-1.5 pb-3 text-left align-bottom font-normal">
                    <div className="relative">
                      {r.img ? <img src={r.img} alt="" className="photo h-[84px] w-full object-cover rounded-[14px]" /> : <div className="h-[84px] rounded-[14px] hero-light ring-1 ring-teal-800/10 grid place-items-center"><Icon name="home" size={26} className="text-teal-800/60" /></div>}
                      <button onClick={() => { removeHome(r.id); toast(`${r.name} removed`) }} aria-label={`Remove ${r.name}`} className="absolute right-0.5 top-0.5 size-10 rounded-full bg-white/90 grid place-items-center text-teal-900"><Icon name="close" size={14} /></button>
                      {r.mine && <span className="absolute left-1.5 top-1.5 rounded-full bg-white/90 t-micro text-teal-800 px-2 py-0.5">Added by you</span>}
                    </div>
                    <span className="block font-semibold text-teal-900 mt-2 truncate">{r.name}</span>
                    <span className="block text-muted truncate">{r.area}</span>
                  </th>
                ))}
              </tr>
            </thead>
            {SECTIONS.map((sec) => (
              <tbody key={sec.title}>
                <tr><td colSpan={rows.length + 1} className="pt-5 pb-1.5 pl-5"><span className="t-micro text-gold-600">{sec.title}</span></td></tr>
                {sec.rows.map((l) => {
                  const best = bestOf(l)
                  return (
                    <tr key={l.label}>
                      <td className={`sticky left-0 z-10 bg-white pl-5 pr-2 py-2.5 border-t border-stone-200 ${l.strong ? 'font-semibold text-teal-900' : 'text-muted'}`}>
                        {l.term ? <button onClick={() => openTerm(l.term!)} className="term text-left min-h-10 inline-flex items-center">{l.label}</button> : l.label}
                      </td>
                      {rows.map((r) => {
                        const isBest = best !== null && l.best!(r) === best
                        const bad = l.warn?.(r)
                        return (
                          <td key={r.id} className={`px-1.5 py-2.5 border-t border-stone-200 num ${l.strong ? 'font-semibold' : ''}`}>
                            <span className={isBest ? 'inline-flex items-center gap-1 rounded-full bg-teal-50 text-teal-800 font-semibold px-2 py-0.5' : bad ? 'inline-flex items-center gap-1 rounded-full bg-gold-100 text-gold-600 font-semibold px-2 py-0.5' : 'text-teal-900'}>
                              {isBest && <Icon name="check" size={12} stroke={2.6} />}{l.get(r)}
                            </span>
                          </td>
                        )
                      })}
                    </tr>
                  )
                })}
              </tbody>
            ))}
          </table>
        </div>
        <p className="px-6 mt-5 t-small text-muted">Example homes for the demo. Mortgage at {rates.defaultRate}% over 30 years. Council tax and energy are Birmingham averages.</p>
        <Disclaimer className="px-6 mt-3" />
        <AddHome open={adding} onClose={() => setAdding(false)} onAdd={(h) => { addHome(h); setAdding(false); toast(`${h.name} added to your shortlist`) }} />
      </Locked>
    </Screen>
  )
}

function AddHome({ open, onClose, onAdd }: { open: boolean; onClose: () => void; onAdd: (h: Home) => void }) {
  const [name, setName] = useState('')
  const [price, setPrice] = useState(230_000)
  const [beds, setBeds] = useState(2)
  const [sqm, setSqm] = useState(70)
  const [tenure, setTenure] = useState<'Freehold' | 'Leasehold'>('Freehold')
  const [epc, setEpc] = useState('C')
  const field = 'mt-1.5 w-full rounded-[14px] ring-1 ring-stone-200 px-4 min-h-12 bg-white outline-none focus:ring-2 focus:ring-teal-800'
  return (
    <Sheet open={open} onClose={onClose} label="Add a home" tall>
      <form className="px-6 pb-8 pt-2 space-y-4" onSubmit={(e) => { e.preventDefault(); onAdd({ id: `mine-${Date.now()}`, name: name.trim() || 'My home', area: 'Added by you', price, beds, baths: 1, sqm, type: tenure === 'Leasehold' ? 'Flat' : 'House', tenure, leaseYears: tenure === 'Leasehold' ? 99 : undefined, serviceCharge: tenure === 'Leasehold' ? 1_500 : undefined, epc, councilBand: price > 260_000 ? 'C' : 'B', commute: 20, garden: tenure === 'Freehold', parking: false, chainFree: false, mine: true }); setName('') }}>
        <h2 className="t-h1">Add a home</h2>
        <label className="block t-small text-muted">Street or nickname<input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Oxford Road" className={field} /></label>
        <label className="block t-small text-muted">Price<input inputMode="numeric" value={price.toLocaleString('en-GB')} onChange={(e) => setPrice(+e.target.value.replace(/\D/g, '') || 0)} className={`${field} num`} /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block t-small text-muted">Bedrooms<input type="number" min={0} max={8} value={beds} onChange={(e) => setBeds(+e.target.value)} className={`${field} num`} /></label>
          <label className="block t-small text-muted">Size in m²<input type="number" min={15} max={400} value={sqm} onChange={(e) => setSqm(+e.target.value)} className={`${field} num`} /></label>
        </div>
        <div>
          <p className="t-small text-muted">Ownership</p>
          <div className="mt-1.5 grid grid-cols-2 gap-1 rounded-full bg-stone-100 p-1" role="radiogroup" aria-label="Ownership">
            {(['Freehold', 'Leasehold'] as const).map((t) => <button type="button" key={t} role="radio" aria-checked={tenure === t} onClick={() => setTenure(t)} className={`min-h-10 rounded-full t-small font-semibold ${tenure === t ? 'bg-white shadow-pill text-teal-900' : 'text-muted'}`}>{t}</button>)}
          </div>
        </div>
        <div>
          <p className="t-small text-muted">Energy rating</p>
          <div className="mt-1.5 grid grid-cols-7 gap-1" role="radiogroup" aria-label="Energy rating">
            {['A', 'B', 'C', 'D', 'E', 'F', 'G'].map((x) => <button type="button" key={x} role="radio" aria-checked={epc === x} onClick={() => setEpc(x)} className={`min-h-10 rounded-[12px] t-small font-semibold ${epc === x ? 'bg-teal-800 text-teal-50' : 'bg-stone-100'}`}>{x}</button>)}
          </div>
        </div>
        <Button type="submit">Add to shortlist</Button>
      </form>
    </Sheet>
  )
}

// ── Concierge: main structure report ────────────
const tone = {
  red: { dot: 'bg-danger', label: 'Act now', text: 'text-danger' },
  amber: { dot: 'bg-gold-500', label: 'Get a quote', text: 'text-gold-600' },
  green: { dot: 'bg-teal-700', label: 'Good', text: 'text-teal-700' },
} as const

export function Report() {
  return (
    <Screen tabbed={false}>
      <TopBar back title="Survey summary" />
      <Locked tier="concierge" title="Your home’s main structure, explained">
        <div className="px-6 pt-2">
          <h1 className="t-display">Valentine Road</h1>
          <p className="t-body text-muted mt-2">A plain-English summary of the survey, from your buying coach.</p>
          <div className="mt-5 grid grid-cols-3 gap-2 text-center">
            {(['red', 'amber', 'green'] as const).map((k) => (
              <div key={k} className="rounded-[16px] bg-stone-100 py-3">
                <p className="t-h2 num">{reportSample.filter((r) => r.rating === k).length}</p>
                <p className={`t-micro ${tone[k].text}`}>{tone[k].label}</p>
              </div>
            ))}
          </div>
        </div>
        <ul className="mx-5 mt-5 rounded-[22px] ring-1 ring-stone-200 divide-y divide-stone-200 overflow-hidden">
          {reportSample.map((r) => (
            <li key={r.part} className="px-4 py-4 flex gap-3">
              <span className={`mt-1.5 size-2.5 shrink-0 rounded-full ${tone[r.rating].dot}`} />
              <span className="flex-1">
                <span className="flex items-baseline justify-between gap-3"><span className="font-semibold">{r.part}</span><span className={`t-micro ${tone[r.rating].text}`}>{tone[r.rating].label}</span></span>
                <span className="t-small text-muted block mt-1">{r.note}</span>
              </span>
            </li>
          ))}
        </ul>
        <p className="px-6 mt-4 t-small text-muted">Sample report. Your coach writes yours from your RICS survey.</p>
      </Locked>
    </Screen>
  )
}
