import { useEffect, useRef, useState } from 'react'
import { MessageCircle, Volume2, VolumeX, X } from 'lucide-react'
import { QUESTIONS, answer } from '../lib/summary.js'
import { canSpeak, hush, lines, pause, resume, speak, wake, warmUp } from '../lib/speech.js'

export default function SummaryChat({ snap }) {
  const [open, setOpen] = useState(false), [log, setLog] = useState([])
  const [sound, setSound] = useState(() => localStorage.getItem('gb.sound') !== 'off')
  const button = useRef(null), panel = useRef(null), last = useRef(null)
  const close = () => { hush(); setOpen(false); button.current?.focus() }
  useEffect(() => { warmUp(); return () => { hush() } }, [])
  useEffect(() => { if (open) panel.current?.focus() }, [open])
  // Bring the new question to the top of the chat so its answer reads from the start
  useEffect(() => { const q = last.current; if (q) q.parentElement.scrollTop = q.offsetTop - 12 }, [log, open])
  const ask = ([id, q]) => {
    const a = answer(id, snap)
    setLog((l) => [...l, { q, a }])
    speak(lines(id, a), !sound)
  }
  const toggleSound = () => { sound ? pause() : resume(); localStorage.setItem('gb.sound', sound ? 'off' : 'on'); setSound(!sound) }

  return (
    <>
      <button ref={button} className="chatbtn" onClick={() => { if (open) return close(); setOpen(true); if (sound) wake() }} aria-expanded={open} aria-controls="summary-chat">
        <MessageCircle size={20} aria-hidden="true" />Summary
      </button>
      {open && (
        <section className="chat" id="summary-chat" role="dialog" aria-label="Summary" tabIndex={-1} ref={panel} onKeyDown={(e) => e.key === 'Escape' && close()}>
          <header><h2>Summary</h2>
            {canSpeak && <button className="btn" onClick={toggleSound} aria-pressed={sound}>{sound ? <Volume2 size={18} aria-hidden="true" /> : <VolumeX size={18} aria-hidden="true" />}{sound ? 'Sound on' : 'Sound off'}</button>}
            <button className="icon" onClick={close} aria-label="Close summary"><X size={20} /></button></header>
          <div className="talk" role="log" aria-live="polite" tabIndex={0} aria-label="Answers">
            <p className="said">Choose a question below. Answers cover all branches.</p>
            {log.map(({ q, a }, i) => [
              <p key={`q${i}`} className="asked" ref={i === log.length - 1 ? last : null}>{q}</p>,
              <div key={`a${i}`} className="said">
                {a.note && <p className="hint">{a.note}</p>}
                <p>{a.text}</p>
                {a.rows.length > 0 && <table>
                  <thead><tr>{a.head.map((h, c) => <th key={h} className={c ? 'n' : ''}>{h}</th>)}</tr></thead>
                  <tbody>{a.rows.map((r) => <tr key={r.name}><td>{r.name}</td>{r.cells.map((v, c) => <td key={c} className={`n${r.dir && c === r.cells.length - 1 ? (r.dir > 0 ? ' up' : ' down') : ''}`}>{v}</td>)}</tr>)}</tbody>
                </table>}
              </div>,
            ])}
          </div>
          <div className="asks">{QUESTIONS.map((q) => <button key={q[0]} onClick={() => ask(q)}>{q[1]}</button>)}</div>
        </section>
      )}
    </>
  )
}
