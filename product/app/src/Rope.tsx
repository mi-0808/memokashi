import { useRef, useState } from 'react'
import { splitLines } from './lyrics'
import type { Memo } from './store'

const PINS = ['#D9472B', '#2E5E8C', '#F2C14E', '#3F7D5C']

/** 物干しロープ。カーソルで風が吹き、紙片をつまんで画面下のジャケットへ落とすと集まる */
export default function Rope({ memos, fresh, onPress }: { memos: Memo[]; fresh: string | null; onPress: (m: Memo[]) => void }) {
  const [wind, setWind] = useState(0)
  const [drag, setDrag] = useState<{ m: Memo; x: number; y: number; over: boolean } | null>(null)
  const [tray, setTray] = useState<Memo[]>([])
  const trayRef = useRef<HTMLDivElement>(null)
  const calm = useRef<number>()

  const blow = (e: React.PointerEvent) => {
    const w = Math.max(-14, Math.min(14, e.movementX * 1.4))
    if (Math.abs(w) < 2 || drag) return
    setWind(w); clearTimeout(calm.current); calm.current = window.setTimeout(() => setWind(0), 350)
  }
  const hit = (x: number, y: number) => {
    const r = trayRef.current?.getBoundingClientRect()
    return !!r && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom
  }
  // ポインタを捕まえて、ロープの外（画面下のトレイ）まで追いかける。マウスとタッチを同じ処理で扱う
  const grab = (m: Memo) => (e: React.PointerEvent<HTMLButtonElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    setDrag({ m, x: e.clientX, y: e.clientY, over: false })
  }
  const move = (e: React.PointerEvent) => drag && setDrag({ ...drag, x: e.clientX, y: e.clientY, over: hit(e.clientX, e.clientY) })
  const drop = (e: React.PointerEvent) => {
    if (!drag) return
    if (hit(e.clientX, e.clientY)) setTray((t) => [...t, drag.m])
    setDrag(null)
  }
  const inTray = new Set(tray.map((m) => m.id))
  const shown = memos.filter((m) => !inTray.has(m.id))
  const press = () => { onPress(tray); setTray([]) }

  return <section id="line" className="line">
    <div className="wrap">
      <div className="glass reveal">
        <p className="en lead">— HANG YOUR WORDS</p>
        <h2 className="h2">ちぎった言葉は、<br />ロープで風に揺れる。</h2>
        <p>カーソルを動かすと風が吹く。つまんで、下のジャケットへ。</p>
      </div>
      <div className="rope" onPointerMove={blow}>
        <svg aria-hidden="true" viewBox="0 0 1000 120" preserveAspectRatio="none"><path d="M0 10 Q500 110 1000 10" fill="none" stroke="var(--rope)" strokeWidth="3" /></svg>
        {shown.length === 0 && <p className="empty">まだ何も干していません。上で書いて、印字してください。</p>}
        <div className="pegs">
          {shown.map((m, i) => <div key={m.id} className="gust" style={{ transform: `rotate(${wind}deg)`, marginTop: Math.round(Math.sin((i + 0.5) / shown.length * Math.PI) * 48), opacity: drag?.m.id === m.id ? 0.25 : 1 }}>
            <div className={`sway${m.id === fresh ? ' arrive' : ''}`} style={{ '--d': `${2.6 + (i % 4) * 0.5}s` } as React.CSSProperties}>
              <div className="peg" style={{ background: PINS[i % 4] }} aria-hidden="true" />
              <button className="slip" onPointerDown={grab(m)} onPointerMove={move} onPointerUp={drop} onPointerCancel={() => setDrag(null)}
                onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), setTray((t) => [...t, m]))}
                aria-label={`${m.text}（Enter でジャケットに入れる）`}>{splitLines(m.text).join(' ')}</button>
            </div>
          </div>)}
        </div>
      </div>
    </div>
    {(drag || tray.length > 0) && <div ref={trayRef} className={`tray${drag?.over ? ' over' : ''}`}>
      <div className="jk" aria-hidden="true">{tray.length || '+'}</div>
      <div className="names">{tray.length
        ? tray.map((m) => <button key={m.id} onClick={() => setTray((t) => t.filter((x) => x.id !== m.id))} aria-label={`${m.text} をロープに戻す`}>{splitLines(m.text)[0]}</button>)
        : 'ここに落とすとジャケットに入ります'}</div>
      <button className="pill ink" disabled={tray.length < 2} onClick={press}>プレスする</button>
    </div>}
    {drag && <div className="slip ghost" style={{ left: drag.x, top: drag.y }} aria-hidden="true">{drag.m.text}</div>}
  </section>
}
