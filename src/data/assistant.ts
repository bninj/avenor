// Sovarna's assistant. It runs on the phone: it reads the question, pulls out any numbers,
// and answers from the app's own guides, glossary and calculators, using the person's profile.
import type { Profile } from '../store'
import { glossary, termById } from './glossary'
import { stages } from './stages'
import { kindInfo, proTypeLabel } from './pros'
import { gbp, monthlyPayment, rates, stampDuty } from './rates'

export interface Reply { text: string; actions?: { label: string; to: string }[]; follow?: string[]; source?: string }
interface Ctx { profile: Profile | null; done: Record<string, true> }

const f = rates.typicalFees
const feesTotal = f.solicitor + f.searches + f.survey + f.mortgageFee + f.removals

/** "£250k", "250,000", "1.2m", "40 grand" → numbers */
function amounts(q: string): number[] {
  const out: number[] = []
  for (const m of q.matchAll(/£?\s?(\d+(?:[.,]\d+)*)\s?(k|m|grand|thousand|million)?\b/gi)) {
    let n = parseFloat(m[1].replace(/,/g, ''))
    const u = (m[2] ?? '').toLowerCase()
    if (u === 'k' || u === 'grand' || u === 'thousand') n *= 1_000
    if (u === 'm' || u === 'million') n *= 1_000_000
    if (n >= 1_000) out.push(n)
  }
  return out
}
const has = (q: string, ...words: (string | RegExp)[]) => words.some((w) => (typeof w === 'string' ? q.includes(w) : w.test(q)))

// Curated answers for common questions that aren't a calculation
const QA: { keys: (string | RegExp)[]; text: string; actions?: Reply['actions']; follow?: string[] }[] = [
  { keys: ['how long', 'timeline', 'weeks', 'months does'], text: 'Usually **3 to 4 months** from accepted offer to keys.\n• Mortgage and offer: 2 to 4 weeks\n• Legal work and searches: 8 to 12 weeks\n• Signing to moving day: 1 to 4 weeks\nThe legal work is slowest, so reply to your solicitor the same day.', actions: [{ label: 'See my journey', to: '/journey' }], follow: ['What slows buying down?', 'What happens on moving day?'] },
  { keys: ['slow', 'delay', 'speed up', 'faster'], text: 'The usual delays are a long chain, slow searches and missing documents.\n• Have ID, payslips and bank statements ready\n• Pick a solicitor your lender already works with\n• Reply to every email within a day', actions: [{ label: 'Open my documents', to: '/documents' }] },
  { keys: ['level 2', 'level 3', 'which survey', 'survey level', 'type of survey', 'need a survey'], text: '**Level 2 (HomeBuyer Report)** suits most homes in normal condition.\n**Level 3 (Building Survey)** suits older homes, big renovations or anything unusual.\nMany Birmingham terraces are over 100 years old, so Level 3 is often worth the extra £200 to £300.', actions: [{ label: 'Find a surveyor', to: '/pros?type=surveyor' }], follow: ['What does a survey find?', 'What is snagging?'] },
  { keys: ['survey find', 'bad survey', 'survey problem', 'survey shows'], text: 'Common finds are damp, roof repairs, old wiring and cracks.\nGet a quote for each, then ask the seller to fix it or lower the price by roughly that amount. Walking away is fine too.', actions: [{ label: 'Find a trade for a quote', to: '/pros?type=trades' }] },
  { keys: ['moving day', 'completion day', 'get the keys', 'collect keys'], text: 'On moving day your solicitor sends the money. When it lands, usually around lunchtime, the agent releases your keys.\n• Photograph the meters\n• Change the locks\n• Tell your council, energy and water', actions: [{ label: 'Book a locksmith', to: '/pros?type=trades&kind=Locksmith' }] },
  { keys: ['offer', 'how much to offer', 'below asking', 'negotiate'], text: 'Check what similar homes on the street sold for, then offer a little below your limit to leave room.\nAs a first-time buyer you aren’t waiting to sell, so say so. Sellers like a safe, quick buyer.', actions: [{ label: 'Check sold prices', to: '/journey/offer' }], follow: ['What is gazumping?', 'What is a memorandum of sale?'] },
  { keys: ['solicitor cost', 'conveyancing cost', 'legal fees', 'solicitor fee'], text: `Expect about **${gbp(f.solicitor)}** for the legal work, plus about **${gbp(f.searches)}** for searches. Ask for a set price in writing before you start.`, actions: [{ label: 'Find a solicitor', to: '/pros?type=solicitor' }] },
  { keys: ['credit', 'score', 'credit file'], text: 'Check your credit file free with Experian, Equifax and TransUnion.\n• Register to vote at your address\n• Pay every bill on time\n• Avoid new credit cards or loans for 6 months before you apply', actions: [{ label: 'Stage 1 checklist', to: '/journey/budget' }] },
  { keys: ['lifetime isa', 'lisa', 'help to buy'], text: 'A **Lifetime ISA** adds 25% to what you save, up to £1,000 a year.\nThe home must cost £450,000 or less, and the account must be open for 12 months first. Help to Buy has closed for new buyers.', follow: ['How much deposit do I need?'] },
  { keys: ['first step', 'where do i start', 'what should i do', 'what next', "what's next", 'whats next', 'what now', 'next step'], text: '' }, // filled in from progress
  { keys: ['hello', 'hi ', 'hey', 'good morning', 'good evening'], text: 'Hello! Ask me anything about buying your first home: costs, mortgages, surveys or words you don’t know.' },
  { keys: ['thank', 'cheers', ' ta '], text: 'Any time. Good luck with the next step.' },
]

export function answer(raw: string, ctx: Ctx): Reply {
  const q = ` ${raw.toLowerCase().replace(/[’']/g, "'")} `
  const p = ctx.profile
  const nums = amounts(raw)
  const price = nums.find((n) => n >= 50_000) ?? p?.budget ?? 225_000
  const ftb = has(q, 'owned before', 'not my first', 'second home', 'not a first') ? false : p?.firstTime ?? true
  const mine = !nums.length && p ? ' for your budget' : ''

  // "What is…" questions get the meaning first; everything else tries the calculators first
  const defn = has(q, 'what is', "what's a", 'what are', 'mean', 'tell me more', 'explain', 'define')
  const term = findTerm(q)
  if (defn && term) return termReply(term)
  if (has(q, 'leasehold') && has(q, 'freehold')) {
    return { text: '**Freehold**: you own the building and the land, with no end date. Most houses.\n**Leasehold**: you own the home for a set number of years, but not the land. Most flats.\nWith leasehold, check the years left (80 or more is safest), the yearly service charge and any ground rent.', follow: ['What is a service charge?', 'What is ground rent?'] }
  }

  if (has(q, 'fixed') && has(q, 'tracker', 'variable')) {
    return { text: '**Fixed**: your payment stays the same for 2 or 5 years. Easy to budget.\n**Tracker**: your rate moves with the UK’s main interest rate. Cheaper if rates fall, dearer if they rise.\nMost first-time buyers pick a fixed rate for peace of mind.', actions: [{ label: 'Talk it through with a broker', to: '/pros?type=adviser' }], follow: ['What is an arrangement fee?', 'What will my monthly payment be?'] }
  }

  // ── Calculations ──
  if (has(q, 'stamp', 'sdlt')) {
    const sd = stampDuty(price, ftb)
    return {
      text: `On **${gbp(price)}**${mine}, Stamp Duty is **${gbp(sd)}**${ftb ? ' as a first-time buyer' : ''}.\n` +
        (ftb ? (price <= 300_000 ? 'First-time buyers pay nothing up to £300,000.' : price <= 500_000 ? 'You pay 5% on the part between £300,000 and your price.' : 'Over £500,000 the first-time buyer discount no longer applies.') : 'Normal rates apply because you have owned a home before.'),
      actions: [{ label: 'Open the Stamp Duty calculator', to: '/money?tab=stamp' }], follow: [`Stamp Duty on ${gbp(price + 100_000)}?`, 'How much cash do I need on the day?'], source: 'GOV.UK',
    }
  }
  if (has(q, 'borrow', 'lend me', 'how big a mortgage', 'afford')) {
    const income = nums.find((n) => n < 300_000 && has(q, 'earn', 'salary', 'income', 'on ')) ?? p?.income ?? 42_000
    const loan = income * rates.incomeMultiple
    const savings = p?.savings ?? 0
    const target = nums.find((n) => n >= 50_000 && n !== income)
    if (target && has(q, 'afford')) {
      const reach = loan + savings - feesTotal - stampDuty(target, ftb)
      return {
        text: `To buy at **${gbp(target)}** you’d need about **${gbp(target - Math.min(savings, target * 0.1))}** of mortgage. On ${gbp(income)} a year lenders usually go up to about **${gbp(loan)}**.\n` +
          (reach >= target ? 'So yes, it looks within reach. A broker can confirm it.' : `So it’s a stretch: you could reach about **${gbp(Math.max(0, Math.round(reach / 1000) * 1000))}** today. A bigger deposit or a joint application would close the gap.`),
        actions: [{ label: 'Find a mortgage broker', to: '/pros?type=adviser' }], follow: ['How much deposit do I need?', 'What will my monthly payment be?'],
      }
    }
    return {
      text: `Most lenders lend about **${rates.incomeMultiple} times** your yearly income. On **${gbp(income)}** that’s around **${gbp(loan)}**.` +
        (savings ? `\nWith your **${gbp(savings)}** savings as the deposit, you could look at homes up to about **${gbp(loan + savings * 0.85)}**, leaving some for fees.` : '') +
        '\nA broker can tell you exactly. It’s usually free.',
      actions: [{ label: 'Find a mortgage broker', to: '/pros?type=adviser' }], follow: ['What will my monthly payment be?', 'What is an agreement in principle?'],
    }
  }
  if (has(q, 'monthly', 'per month', 'a month', 'repayment', 'payments')) {
    const dep = price * 0.1, m = monthlyPayment(price - dep, rates.defaultRate, 30)
    return {
      text: `On **${gbp(price)}**${mine} with a 10% deposit over 30 years at ${rates.defaultRate}%, you’d pay about **${gbp(m)} a month**.\nAdd council tax, bills and insurance on top. A 5% deposit makes it about ${gbp(monthlyPayment(price * 0.95, rates.defaultRate + 0.4, 30))}.`,
      actions: [{ label: 'Try the monthly calculator', to: '/money?tab=monthly' }], follow: ['Fixed or tracker mortgage?', 'How much can I borrow?'], source: 'Example rate only',
    }
  }
  if (has(q, 'deposit', 'save up', 'how much do i need', 'cash on the day', 'upfront', 'fees', 'costs') && !has(q, 'solicitor', 'legal', 'conveyanc')) {
    const sd = stampDuty(price, ftb), d5 = price * 0.05, d10 = price * 0.1
    const total = d10 + sd + feesTotal
    const savings = p?.savings
    return {
      text: `On **${gbp(price)}**${mine}:\n• 5% deposit: **${gbp(d5)}**\n• 10% deposit: **${gbp(d10)}** (cheaper rates)\n• Fees, survey and removals: about **${gbp(feesTotal)}**\n• Stamp Duty: **${gbp(sd)}**\nWith 10% down, plan for **${gbp(total)}** in total.` +
        (savings ? `\nYou have **${gbp(savings)}** saved, ${savings >= total ? 'enough already.' : `so about **${gbp(total - savings)}** to go.`}` : ''),
      actions: [{ label: 'See my upfront cash', to: '/money?tab=upfront' }], follow: ['How can I save faster?', 'What is a Lifetime ISA?'],
    }
  }
  if (has(q, 'save faster', 'saving plan', 'save more')) {
    return { text: 'Three things that work:\n• Pay into a Lifetime ISA for the 25% bonus\n• Set up a standing order the day you’re paid\n• Ask family if a gifted deposit is possible. Lenders accept it with a signed letter', actions: [{ label: 'Open my saving plan', to: '/money?tab=deposit' }] }
  }

  // ── Find a pro ──
  for (const [type, label] of Object.entries(proTypeLabel)) {
    const kinds = kindInfo[type as keyof typeof kindInfo] ?? []
    const kind = kinds.find((k) => q.includes(k.kind.toLowerCase().split(' ')[0]))
    const words = [label.one.toLowerCase(), label.short.toLowerCase().replace(/s$/, ''), type]
    if (has(q, 'find', 'need', 'book', 'recommend', 'who') && (kind || words.some((w) => q.includes(w)))) {
      return {
        text: kind ? `**${kind.kind}**: ${kind.line}\nHere are checked ones near you, nearest first. You can book a slot straight away.` : `Here are checked ${label.many.toLowerCase()} near you, nearest first. You can book a slot straight away.`,
        actions: [{ label: `See ${kind ? kind.kind.toLowerCase() + 's' : label.many.toLowerCase()}`, to: `/pros?type=${type}${kind ? `&kind=${encodeURIComponent(kind.kind)}` : ''}` }],
      }
    }
  }

  // ── Curated, then words ──
  const qa = QA.map((x) => ({ x, n: x.keys.filter((k) => has(q, k)).length })).filter((s) => s.n).sort((a, b) => b.n - a.n)[0]?.x
  if (qa) {
    if (!qa.text) {
      const cur = stages.find((s) => s.tasks.some((t) => !ctx.done[t.id])) ?? stages[stages.length - 1]
      const next = cur.tasks.find((t) => !ctx.done[t.id])
      return { text: `You’re on **stage ${cur.n}: ${cur.title}**.${next ? `\nYour next step: **${next.label.toLowerCase()}**.` : ''}\n${cur.short}`, actions: [{ label: `Open stage ${cur.n}`, to: `/journey/${cur.id}` }] }
    }
    return { text: qa.text, actions: qa.actions, follow: qa.follow }
  }
  if (term) return termReply(term)

  return {
    text: 'I don’t have a good answer for that yet. I know about costs, mortgages, the legal steps, surveys, moving day and every word in the glossary.\nTry asking it another way, or pick one below.',
    follow: ['How much deposit do I need?', 'How much can I borrow?', 'What happens after my offer is accepted?'],
  }
}

export const termOf = (id: string) => termById[id]

function findTerm(q: string) {
  return glossary
    .map((t) => ({ t, hit: [t.word.toLowerCase().replace(/ \(.*\)/, ''), t.id.replace('-', ' '), ...(t.also ?? [])].filter((w) => w.length > 2 && q.includes(` ${w}`)).sort((a, b) => b.length - a.length)[0] }))
    .filter((x) => x.hit).sort((a, b) => b.hit!.length - a.hit!.length)[0]?.t
}

function termReply(term: (typeof glossary)[number]): Reply {
  const stage = stages.find((s) => s.id === term.stage)
  const related = glossary.filter((x) => x.stage === term.stage && x.id !== term.id).slice(0, 2)
  return {
    text: `**${term.word}**: ${term.plain}\n${term.deep}${term.example ? `\nFor example: ${term.example}` : ''}`,
    actions: stage ? [{ label: `Stage ${stage.n}: ${stage.title}`, to: `/journey/${stage.id}` }] : undefined,
    follow: related.map((r) => `What is ${r.word.replace(/ \(.*\)/, '').toLowerCase()}?`),
  }
}

// The prompt library: grouped like a real buying journey
export const promptGroups: { title: string; prompts: string[] }[] = [
  { title: 'Money', prompts: ['How much deposit do I need for my budget?', 'How much can I borrow on £42k?', 'Stamp Duty on £320,000?', 'What will my monthly payment be?', 'How can I save faster?'] },
  { title: 'Mortgage', prompts: ['What is an agreement in principle?', 'Fixed or tracker mortgage?', 'What is a light credit check?', 'Find me a mortgage broker'] },
  { title: 'Finding a home', prompts: ['Leasehold or freehold?', 'What is a service charge?', 'What does EPC rating mean?', 'How much should I offer?'] },
  { title: 'Legal and survey', prompts: ['How long does buying take?', 'Which survey level do I need?', 'What are searches?', 'What is exchange of contracts?'] },
  { title: 'Moving in', prompts: ['What happens on moving day?', 'Find me a locksmith', 'I need a handyman', 'What is snagging?'] },
]
