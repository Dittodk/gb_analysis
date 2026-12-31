import test from 'node:test'
import assert from 'node:assert/strict'

// A stand-in voice that cuts off the 2nd line once and loses the 4th line's end event
const said = []; let cut = false
globalThis.SpeechSynthesisUtterance = class { constructor(t) { this.text = t } }
globalThis.speechSynthesis = {
  speaking: false, pending: false, paused: false, getVoices: () => [], cancel() { this.speaking = false }, resume() {},
  speak(u) { this.speaking = true; setTimeout(() => { if (u.text === 'l2' && !cut) { cut = true; this.speaking = false; return u.onerror({ error: 'interrupted' }) } u.onstart?.(); said.push(u.text); this.speaking = false; if (u.text !== 'l4') u.onend?.() }, 5) },
}
const { speakable, lines, speak, hush, pause, resume, rateFor } = await import('../src/lib/speech.js')
import { mockSnapshot, mockMeta } from '../src/data/mock.js'
import { QUESTIONS, answer } from '../src/lib/summary.js'

test('amounts, dates and changes are written as they should be spoken', () => {
  assert.equal(speakable('30 Dec total sale is ₹6,56,845.54.'), '30 December total sale is 6 lakh 56 thousand 845 rupees 54 paise.')
  assert.equal(speakable('₹1,00,000.00, ₹89,504.05, ₹2,17,00,000.00'), '1 lakh rupees, 89 thousand 504 rupees 5 paise, 2 crore 17 lakh rupees')
  assert.equal(speakable('5,966 visitors, −2.6%, +18.0%, (0.3%)'), '5 thousand 966 visitors, down 2.6 percent, up 18.0 percent, (0.3 percent)')
})
test('every answer is read in full, all nine branches', () => {
  const { asOf } = mockMeta(), S = mockSnapshot({ from: asOf, to: asOf })
  for (const [id] of QUESTIONS) {
    const l = lines(id, answer(id, S))
    for (const b of S.branches) assert.ok(l.some((x) => x.startsWith(b.name + ',')), `${id} ${b.name}`)
    assert.ok(l.every((x) => !/[₹%−+]/.test(x) && x.length < 200), l.join('\n'))
  }
})
test('reading reaches the last line even if a line is cut off or its end is not reported', async () => {
  speak(['l1', 'l2', 'l3', 'l4', 'l5']); await new Promise((r) => setTimeout(r, 2500))
  assert.deepEqual(said, ['l1', 'l2', 'l3', 'l4', 'l5'])
})
test('stopping, or a new answer, ends the reading before it', async () => {
  said.length = 0; speak(['a1', 'a2', 'a3']); speak(['b1', 'b2']); await new Promise((r) => setTimeout(r, 200))
  assert.deepEqual(said.filter((x) => x !== 'a1'), ['b1', 'b2'])
  said.length = 0; speak(['c1', 'c2', 'c3']); hush(); await new Promise((r) => setTimeout(r, 200)); assert.ok(!said.includes('c2'))
})
test('sound off then on carries on from the same line', async () => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms)), all = Array.from({ length: 12 }, (_, i) => 'd' + i)
  said.length = 0; speak(all); await wait(40); pause(); await wait(60)
  const n = said.length; assert.ok(n > 0 && n < 12, String(n)); await wait(60); assert.equal(said.length, n)
  resume(); await wait(400); assert.deepEqual([...new Set(said)], all)
  said.length = 0; resume(); await wait(50); assert.equal(said.length, 0) // finished: nothing left to repeat
  speak(['e1', 'e2'], true); await wait(50); assert.equal(said.length, 0); resume(); await wait(100); assert.deepEqual(said, ['e1', 'e2'])
})
test('only the slow Windows voices are sped up', () => {
  assert.equal(rateFor({ name: 'Microsoft Heera - English (India)', localService: true }), 1.35)
  for (const v of [undefined, { name: 'English India', localService: true }, { name: 'Rishi', localService: true }, { name: 'Google UK English Female', localService: false }, { name: 'Microsoft Neerja Online (Natural) - English (India)', localService: false }]) assert.equal(rateFor(v), 1)
})
