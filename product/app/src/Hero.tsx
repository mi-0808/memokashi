import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { moraOf, splitLines, type Tokenize } from './lyrics'
import type { Memo } from './store'
import { fmtDate } from './util'

const HINTS = ['既読のまま夜明け', '傘をたたむ指が好き', '同じ月を見ていた', '帰り道だけ遠回り']
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** 書く欄そのものをヒーローにする。打った文字は1字ずつ大きく弾け、印字するとレシートが出て、ちぎれてロープへ飛ぶ */
export default function Hero({ memos, tokenize, onPrint }: { memos: Memo[]; tokenize: Tokenize; onPrint: (text: string) => void }) {
  const [draft, setDraft] = useState('')
  const [hintI, setHintI] = useState(0)
  const [strip, setStrip] = useState<{ text: string; no: number; tear: boolean } | null>(null)

  useEffect(() => {
    if (reduced()) return // 動きを減らす設定では例文を回さない
    const t = setInterval(() => setHintI((i) => i + 1), 3200)
    return () => clearInterval(t)
  }, [])
  useEffect(() => {
    if (!strip || strip.tear) return
    const a = setTimeout(() => setStrip((s) => s && { ...s, tear: true }), 1900)
    return () => clearTimeout(a)
  }, [strip])
  useEffect(() => {
    if (!strip?.tear) return
    const b = setTimeout(() => setStrip(null), 700)
    return () => clearTimeout(b)
  }, [strip])

  // 舞い上がる紙片は自分の過去のメモ。まだ無ければ例文
  const scraps = useMemo(() => {
    const src = memos.length ? memos.slice(-16).map((m) => splitLines(m.text)[0] ?? m.text) : HINTS
    return Array.from({ length: 16 }, (_, i) => ({ text: src[i % src.length], near: i % 3 === 0, style: {
      left: `${(i * 37) % 96}%`, '--r': `${(i * 47) % 60 - 30}deg`, '--dx': `${((i * 53) % 160) - 80}px`,
      '--t': `${18 + ((i * 7) % 16)}s`, '--dl': `${-((i * 5.3) % 30)}s`,
    } as CSSProperties }))
  }, [memos])

  const look = (e: React.PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height
    const s = e.currentTarget.style
    s.setProperty('--mx', `${x * 100}%`); s.setProperty('--my', `${y * 100}%`)
    s.setProperty('--px', `${(0.5 - x) * 50}px`); s.setProperty('--py', `${(0.5 - y) * 40}px`)
  }
  const print = (e: React.FormEvent) => {
    e.preventDefault()
    const t = draft.trim()
    if (!t) return
    onPrint(t) // 保存は印字した時点で済ませる（演出の途中で閉じても消えない）
    setStrip({ text: t, no: memos.length + 1, tear: false })
    setDraft('')
  }
  const chars = [...draft], on = draft ? moraOf(draft, tokenize) : 0

  return <section id="write" className="hero" onPointerMove={look}>
    <div className="light" aria-hidden="true" />
    <div className="scraps" aria-hidden="true">
      {scraps.map((p, i) => <div key={i} className="scrap" style={{ ...p.style, opacity: p.near ? 0.9 : 0.5, fontSize: p.near ? 14 : 11, filter: p.near ? undefined : `blur(${1 + (i % 2)}px)` }}>{p.text}</div>)}
    </div>
    <p className="en bi lead" style={{ position: 'relative', marginBottom: 18, animationDelay: '.2s' }}>MEMO KASHI ✦ WRITE A LINE</p>
    <h1 className="bi" style={{ animationDelay: '.4s' }}>いま、浮かんだ言葉は？</h1>
    <form className="bi" style={{ animationDelay: '.7s' }} onSubmit={print}>
      <label htmlFor="memo-in" className="sr">メモを書く</label>
      <div className="big show" aria-hidden="true">
        {chars.map((c, i) => <span key={i}>{c}</span>)}
        {!draft && <span key={hintI} className="hint">{HINTS[hintI % HINTS.length]}</span>}
      </div>
      <input id="memo-in" className="big field" value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={40} autoComplete="off" />
      <div className="underline" style={{ width: `${draft ? Math.min(20 + chars.length * 6, 100) : 12}%` }} aria-hidden="true" />
      <div className="act">
        <span className="count" aria-live="polite">{on}<small>音</small></span>
        <button className="pill accent pulse" type="submit" disabled={!draft.trim()} style={{ height: 56, padding: '0 30px', fontSize: 17 }}>印字する ⏎</button>
      </div>
    </form>
    <div style={{ position: 'relative', width: '100%', height: 0 }}>
      {strip && <div className={`receipt${strip.tear ? ' tear' : ''}`} aria-hidden="true">
        <div className="row"><span>No.{String(strip.no).padStart(4, '0')}</span><span>{fmtDate(new Date().toISOString())}</span></div>
        <hr /><div className="t">{strip.text}</div><hr />
        <div className="row"><span>→ 物干しロープへ</span><span>{moraOf(strip.text, tokenize)}音</span></div>
      </div>}
    </div>
    <a className="scroll en" href="#line" aria-label="物干しロープへ">SCROLL<i /></a>
  </section>
}
