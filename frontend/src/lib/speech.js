// Reads answers aloud with the browser's own voice. No service or key is needed.
const MONTHS = { Jan: 'January', Feb: 'February', Mar: 'March', Apr: 'April', May: 'May', Jun: 'June', Jul: 'July', Aug: 'August', Sep: 'September', Oct: 'October', Nov: 'November', Dec: 'December' }

/** 6,56,845 → "6 lakh 56 thousand 845", so voices do not trip over Indian commas */
function count(digits) {
  let n = Number(digits.replace(/,/g, '')); const out = []
  if (n >= 1e7) { out.push(`${Math.floor(n / 1e7)} crore`); n %= 1e7 }
  if (n >= 1e5) { out.push(`${Math.floor(n / 1e5)} lakh`); n %= 1e5 }
  if (n >= 1000) { out.push(`${Math.floor(n / 1000)} thousand`); n %= 1000 }
  if (n || !out.length) out.push(String(n))
  return out.join(' ')
}
export const speakable = (text) => text
  .replace(/−₹/g, 'minus ₹')
  .replace(/₹([\d,]+)(?:\.(\d\d))?/g, (_, r, p) => `${count(r)} rupees${+p ? ` ${+p} paise` : ''}`)
  .replace(/\d{1,3}(?:,\d{2,3})+/g, count)
  .replace(/\+([\d.]+)%/g, 'up $1 percent').replace(/−([\d.]+)%/g, 'down $1 percent').replace(/%/g, ' percent')
  .replace(/(\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/g, (_, d, m) => `${d} ${MONTHS[m]}`)

/** The on-screen note is skipped: the text already names the date. One short line per sentence or branch: some browsers stop in the middle of long speech */
export function lines(id, a) {
  const row = ({ name, cells: c }) => {
    if (id === 'compare') return `${name}, ${c[0]}, against ${c[1]}${c[2] === '–' ? '' : `, ${c[2]}`}`
    if (id === 'footfall' && c[1] !== '–') return `${name}, ${c[0]} visitors, ${c[1]} bills, ${c[2]} bought`
    return `${name}, ${c[0]}`
  }
  return [...a.text.split(/(?<=[.:]) (?=\S)/), ...a.rows.map(row)].map(speakable)
}

const synth = globalThis.speechSynthesis
export const canSpeak = Boolean(synth && globalThis.SpeechSynthesisUtterance)
function voice() {
  const v = synth.getVoices(), lang = (x) => x.lang.replace('_', '-').toLowerCase()
  return v.find((x) => lang(x) === 'en-in') || v.find((x) => lang(x) === 'en-gb') || v.find((x) => lang(x).startsWith('en'))
}
export const warmUp = () => canSpeak && synth.getVoices() // the first call makes the browser load its voices

let run = 0 // goes up when a new answer starts or reading is stopped, which ends the reading before it
let place = null // { list, i }: the answer being read and the line it has reached
let current // held here because browsers can drop an utterance nobody refers to, and then never report its end
/** The voices built into Windows are slow, so they are sped up. Phone and online voices already speak at a normal pace. */
export const rateFor = (v) => (v?.localService && v.name.startsWith('Microsoft') ? 1.35 : 1)
function utter(text, volume) {
  const u = current = new SpeechSynthesisUtterance(text), v = voice()
  u.volume = volume; u.lang = v?.lang || 'en-IN'; u.rate = rateFor(v); if (v) u.voice = v
  return u
}
function quiet() { run++; if (canSpeak) synth.cancel() }
/** Stops and forgets the answer */
export function hush() { place = null; quiet() }
/** Stops but remembers the line, so resume() can carry on from it */
export const pause = quiet
export function resume() { if (place) from(place.i) }

/** Reads every line to the end: the next starts when one finishes, and a line that gets cut off is read again. */
export function speak(list, muted) {
  if (!canSpeak) return
  quiet(); place = { list, i: 0 }
  if (!muted) from(0)
}
function from(start) {
  quiet()
  const mine = run, { list } = place
  const read = (i, tries = 0) => {
    if (mine !== run) return
    if (i >= list.length) { place = null; return }
    place.i = i
    let done = false, started = false, idle = 0
    const finish = (ok) => {
      if (done) return
      done = true; clearInterval(watch)
      if (mine !== run) return
      if (ok || tries >= 2) read(i + 1); else setTimeout(() => read(i, tries + 1), 250)
    }
    const u = utter(list[i], 1)
    u.onstart = () => { started = true }; u.onend = () => finish(true); u.onerror = () => finish(false)
    // Some browsers go quiet without reporting it
    const watch = setInterval(() => {
      if (mine !== run) return clearInterval(watch)
      if (synth.paused) synth.resume()
      idle = synth.speaking || synth.pending ? 0 : idle + 1
      if (idle >= 2) finish(started)
    }, 700)
    synth.speak(u)
  }
  read(start)
}
/** Chrome takes seconds to start a voice the first time, so start it silently when the chat opens */
export const wake = () => canSpeak && !synth.speaking && synth.speak(utter('a', 0))
