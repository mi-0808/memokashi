import type { Song } from './store'
import { shareSong, songText } from './share'

const SECS = [['verse1', '1番'], ['chorus', 'サビ'], ['verse2', '2番']] as const

/** レコード棚。ジャケットを押すとターンテーブルで回り、歌詞が1行ずつ浮かぶ */
export default function Shelf({ songs, playing, setPlaying, toast }: { songs: Song[]; playing: string | null; setPlaying: (id: string | null) => void; toast: (m: string) => void }) {
  const cur = songs.find((s) => s.id === playing) ?? songs[songs.length - 1]
  const on = !!cur && cur.id === playing
  const share = async () => {
    if (!cur) return
    const r = await shareSong(cur)
    if (r === 'copied') toast('歌詞をコピーしました')
    if (r === 'failed') toast('共有できませんでした')
  }
  let n = 0 // 行の出現を曲全体で順に遅らせる

  return <section id="shelf" className="shelf"><div className="wrap">
    <div className="reveal">
      <p className="en lead">— YOUR RECORDS</p>
      <h2 className="h2">集めた言葉は、一枚のレコードに。</h2>
    </div>
    <div className="shelf-in">
      <div className="deck-col reveal">
        <div className="deck" aria-hidden="true">
          <div className={`platter${on ? '' : ' off'}`} style={{ boxShadow: on ? `0 0 80px ${cur.bg}77` : 'none' }}>
            <div className="lbl" style={{ background: cur?.bg ?? '#333' }}>{cur && <i className={`shape ${cur.shape}`} style={{ background: cur.shapeColor }} />}</div>
          </div>
          <div className="arm" style={{ transform: `rotate(${on ? 24 : 0}deg)` }} />
        </div>
        <div className="lyrics" aria-live="polite">
          {!cur && <p style={{ animation: 'none' }}>ロープの言葉を2枚以上ジャケットに入れて、プレスすると、ここで回ります。</p>}
          {cur && <>
            <h3>{cur.title}</h3>
            {cur.artist && <div className="by">{cur.artist}</div>}
            {/* key に曲の id を入れて、曲を替えるたびに行の出現を最初から流し直す */}
            {on && SECS.filter(([k]) => cur.sections[k].length).map(([k, name]) => <div key={cur.id + k}>
              <div className="sec en">{name}</div>
              {cur.sections[k].map((l) => <p key={l.id} style={{ animationDelay: `${0.4 + n++ * 0.35}s` }}>{l.text}</p>)}
            </div>)}
            {on && <div className="ops">
              <button className="pill outline" onClick={share}>共有</button>
              <button className="pill outline" onClick={() => navigator.clipboard.writeText(songText(cur)).then(() => toast('歌詞をコピーしました'), () => toast('コピーできませんでした'))}>コピー</button>
            </div>}
          </>}
        </div>
      </div>
      <div className="rack">
        {[...songs].reverse().map((s) => <button key={s.id} className={`sleeve${s.id === playing ? ' on' : ''}`} style={{ background: s.bg, color: s.shapeColor }}
          onClick={() => setPlaying(s.id === playing ? null : s.id)} aria-pressed={s.id === playing} aria-label={`${s.title} を再生`}>
          <i className={`shape ${s.shape}`} style={{ background: s.shapeColor }} aria-hidden="true" />
          <b>{s.title}</b>
        </button>)}
      </div>
    </div>
  </div></section>
}
