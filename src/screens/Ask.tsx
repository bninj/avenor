import { Fragment, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { answer, promptGroups, type Reply } from '../data/assistant'
import { gbp } from '../data/rates'
import { useApp } from '../store'
import { Icon } from '../components/Icon'
import { Mark } from '../components/Logo'
import { IconButton, Sheet, TopBar } from '../components/ui'
import { ReturnPill } from '../components/TaskRow'

interface Msg { id: number; from: 'me' | 'bot'; text: string; reply?: Reply; typing?: boolean }

/** **bold** and "• " lines, nothing else: answers stay short and readable */
function Rich({ text }: { text: string }) {
  const lines = text.split('\n')
  const inline = (l: string) => l.split(/(\*\*[^*]+\*\*)/g).map((s, i) => (s.startsWith('**') ? <strong key={i} className="font-semibold text-teal-900">{s.slice(2, -2)}</strong> : <Fragment key={i}>{s}</Fragment>))
  const out: React.ReactNode[] = []
  let list: string[] = []
  const flush = () => { if (list.length) { out.push(<ul key={`u${out.length}`} className="space-y-1.5 my-1">{list.map((l, i) => <li key={i} className="flex gap-2.5"><span className="mt-[0.6em] size-1.5 shrink-0 rounded-full bg-gold-500" />{inline(l)}</li>)}</ul>); list = [] } }
  for (const l of lines) {
    if (l.startsWith('• ')) list.push(l.slice(2))
    else { flush(); if (l.trim()) out.push(<p key={`p${out.length}`}>{inline(l)}</p>) }
  }
  flush()
  return <div className="t-body text-teal-900/90 space-y-2">{out}</div>
}

export default function Ask() {
  const nav = useNavigate()
  const { profile, done } = useApp()
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [library, setLibrary] = useState(false)
  const [group, setGroup] = useState(0)
  const end = useRef<HTMLDivElement>(null)
  const box = useRef<HTMLTextAreaElement>(null)
  const [params] = useSearchParams()
  const asked0 = useRef<string | null>(null)
  const seq = useRef(0)

  useEffect(() => { if (msgs.length) end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }) }, [msgs])

  async function ask(q: string) {
    q = q.trim()
    if (!q || busy) return
    setBusy(true); setText(''); setLibrary(false)
    const reply = answer(q, { profile, done })
    const id = ++seq.current
    setMsgs((m) => [...m, { id: id * 2, from: 'me', text: q }, { id: id * 2 + 1, from: 'bot', text: '', typing: true }])
    await new Promise((r) => setTimeout(r, 550))
    // Stream it in word by word, like you're watching it being written
    const words = reply.text.split(/(?<=\s)/)
    for (let i = 1; i <= words.length; i += 2) {
      await new Promise((r) => setTimeout(r, 22))
      setMsgs((m) => [...m.slice(0, -1), { id: id * 2 + 1, from: 'bot', text: words.slice(0, i).join(''), typing: true }])
    }
    setMsgs((m) => [...m.slice(0, -1), { id: id * 2 + 1, from: 'bot', text: reply.text, reply }])
    setBusy(false)
  }

  // Opened from a task or a word with a question already chosen: ask it straight away
  useEffect(() => {
    const q = params.get('q')
    if (q && asked0.current !== q) { asked0.current = q; ask(q) }
  }, [params]) // eslint-disable-line react-hooks/exhaustive-deps

  const last = [...msgs].reverse().find((m) => m.from === 'bot' && m.reply)
  const quick = last?.reply?.follow?.length ? last.reply.follow : promptGroups.map((g) => g.prompts[0])

  return (
    <div className="screen-push absolute inset-0 flex flex-col bg-white">
      <TopBar back title="Ask Sovarna" right={msgs.length ? <IconButton name="edit" label="New chat" onClick={() => { if (!busy) setMsgs([]) }} /> : undefined} />
      <div className="flex-1 overflow-y-auto no-scrollbar px-5 pb-4" aria-live="polite">
        <ReturnPill className="mt-3" />
        {msgs.length === 0 && (
          <div className="pt-4 pb-2">
            <Mark size={40} />
            <h1 className="t-h1 mt-4">Hi {profile?.name}. Ask me anything about buying.</h1>
            <p className="t-body text-muted mt-2">Type it your way. I answer with your own numbers.</p>
            {profile && (
              <div className="mt-5 grid grid-cols-3 rounded-[18px] ring-1 ring-stone-200 divide-x divide-stone-200 text-center">
                {([['Budget', profile.budget], ['Saved', profile.savings], ['Income', profile.income]] as const).map(([k, v]) => (
                  <button key={k} onClick={() => nav('/me')} className="py-3"><span className="block t-micro text-muted">{k}</span><span className="block font-semibold num">{gbp(v)}</span></button>
                ))}
              </div>
            )}
            <div className="mt-7 flex gap-1.5 overflow-x-auto no-scrollbar -mx-5 px-5" role="tablist" aria-label="Topics">
              {promptGroups.map((g, i) => (
                <button key={g.title} role="tab" aria-selected={group === i} onClick={() => setGroup(i)} className={`shrink-0 min-h-10 rounded-full px-4 t-small font-semibold transition-colors ${group === i ? 'bg-teal-800 text-teal-50' : 'bg-stone-100 text-teal-900'}`}>{g.title}</button>
              ))}
            </div>
            <ol className="mt-3 border-t border-stone-200">
              {promptGroups[group].prompts.map((p, i) => (
                <li key={p} className="border-b border-stone-200">
                  <button onClick={() => ask(p)} className="w-full flex items-center gap-4 py-3.5 text-left">
                    <span className="num t-small font-semibold text-gold-600 w-5">{String(i + 1).padStart(2, '0')}</span>
                    <span className="flex-1 font-medium">{p}</span>
                    <Icon name="right" size={16} className="text-stone-400" />
                  </button>
                </li>
              ))}
            </ol>
          </div>
        )}
        <div className="space-y-5 pt-3">
          {msgs.map((m) => (
            <motion.div key={m.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={m.from === 'me' ? 'flex justify-end' : 'flex gap-3 items-start'}>
              {m.from === 'bot' && <span className="mt-0.5 shrink-0"><Mark size={26} /></span>}
              <div className={m.from === 'me' ? 'max-w-[82%] rounded-[20px] rounded-br-md bg-teal-800 text-white px-4 py-3 t-body' : 'flex-1 min-w-0'}>
                {m.from === 'me' ? m.text : !m.text ? (
                  <span className="inline-flex gap-1 py-2.5" aria-label="Writing">{[0, 1, 2].map((d) => <motion.span key={d} className="size-1.5 rounded-full bg-stone-400" animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1, delay: d * 0.15 }} />)}</span>
                ) : (
                  <>
                    <Rich text={m.text} />
                    {m.reply && (
                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-3 space-y-3">
                        {m.reply.actions?.map((a) => (
                          <button key={a.to} onClick={() => nav(a.to)} className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-4 min-h-10 t-small font-semibold text-teal-800 mr-2">
                            {a.label} <Icon name="right" size={15} />
                          </button>
                        ))}
                        {m.reply.source && <p className="t-micro font-normal text-muted">Based on {m.reply.source}</p>}
                      </motion.div>
                    )}
                  </>
                )}
              </div>
            </motion.div>
          ))}
        </div>
        <div ref={end} />
      </div>

      <div className="border-t border-stone-200 bg-white px-4 pt-3" style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 14px)' }}>
        <AnimatePresence>
          {!busy && msgs.length > 0 && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex gap-2 overflow-x-auto no-scrollbar pb-3 -mx-4 px-4">
              {quick.map((s) => (
                <button key={s} onClick={() => ask(s)} className="shrink-0 rounded-full ring-1 ring-stone-200 px-4 min-h-10 t-small font-medium">{s}</button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
        <form onSubmit={(e) => { e.preventDefault(); ask(text) }} className="flex items-end gap-2 rounded-[26px] ring-1 ring-stone-200 pl-2 pr-1.5 py-1.5 focus-within:ring-2 focus-within:ring-teal-800">
          <button type="button" onClick={() => setLibrary(true)} aria-label="Prompt ideas" className="size-10 shrink-0 rounded-full grid place-items-center text-teal-800 bg-stone-100"><Icon name="spark" size={18} /></button>
          <textarea ref={box} rows={1} value={text}
            onChange={(e) => { setText(e.target.value); const t = e.currentTarget; t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight, 120) + 'px' }}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask(text); if (box.current) box.current.style.height = 'auto' } }}
            placeholder="Ask anything, in your own words" aria-label="Your question"
            className="flex-1 resize-none bg-transparent outline-none py-2 leading-6 max-h-[120px]" />
          <button type="submit" aria-label="Send" disabled={!text.trim() || busy} className="size-10 shrink-0 rounded-full bg-teal-800 text-white grid place-items-center disabled:bg-stone-200 disabled:text-stone-400">
            <Icon name="send" size={18} stroke={2.2} />
          </button>
        </form>
        <p className="t-micro font-normal text-muted text-center mt-2">Guidance from our guides and GOV.UK, not financial advice.</p>
      </div>

      <Sheet open={library} onClose={() => setLibrary(false)} label="Prompt ideas" tall>
        <div className="px-6 pb-8 pt-2">
          <h2 className="t-h1">Prompt ideas</h2>
          <p className="t-small text-muted mt-1">Tap one to ask it, or use it as a start.</p>
          {promptGroups.map((g) => (
            <section key={g.title} className="mt-6">
              <h3 className="t-micro text-gold-600">{g.title}</h3>
              <ul className="mt-2 border-t border-stone-200">
                {g.prompts.map((p) => (
                  <li key={p} className="border-b border-stone-200 flex items-center">
                    <button onClick={() => ask(p)} className="flex-1 text-left py-3.5 font-medium">{p}</button>
                    <button onClick={() => { setText(p); setLibrary(false); setTimeout(() => box.current?.focus(), 300) }} aria-label={`Edit “${p}” first`} className="size-10 grid place-items-center text-muted"><Icon name="edit" size={17} /></button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </Sheet>
    </div>
  )
}
