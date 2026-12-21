import { useCallback, useState } from 'react'
import { useData, uid, type Data, type Memo, type Shape } from './store'
import { useTokenizer } from './tokenizer'
import { layout, splitLines } from './lyrics'
import Hero from './Hero'
import Rope from './Rope'
import Shelf from './Shelf'
import Foot from './Foot'

// プレスした曲のジャケット。色はパレット外だが、曲ごとに値で保存する（歌詞カード画像にも同じ値を描く）
const JACKETS: [string, string][] = [['#D9472B', '#F6F3EE'], ['#2E5E8C', '#F2C14E'], ['#F2C14E', '#1E1B17'], ['#6B4C9A', '#F7E3DC'], ['#3F7D5C', '#F6F3EE'], ['#E08A3C', '#1E1B17']]
const SHAPES: Shape[] = ['circle', 'triangle', 'square']

export type Update = (f: (d: Data) => Data) => void

export default function App() {
  const [data, update, error] = useData()
  const { tokenize } = useTokenizer()
  const [playing, setPlaying] = useState<string | null>(null)
  const [fresh, setFresh] = useState<string | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const toast = useCallback((m: string) => { setMsg(m); setTimeout(() => setMsg(null), 1800) }, [])

  if (error) return <p style={{ padding: 24 }}>{error}</p>
  if (!data) return null

  const addMemo = (text: string) => {
    const m: Memo = { id: uid(), folderId: data.folders[0].id, text, createdAt: new Date().toISOString() }
    update((d) => ({ ...d, memos: [...d.memos, m] }))
    setFresh(m.id)
  }
  const used = new Set(data.songs.flatMap((s) => s.memoIds ?? []))
  const hanging = data.memos.filter((m) => !used.has(m.id))

  // ジャケットに入れたメモを、音数と韻で1番・サビ・2番に並べて1曲にする
  const press = (memos: Memo[]) => {
    const lines = memos.flatMap((m) => splitLines(m.text).map((t) => ({ id: uid(), text: t, date: m.createdAt })))
    const n = data.songs.length, [bg, fg] = JACKETS[n % JACKETS.length]
    const id = uid()
    update((d) => ({ ...d, songs: [...d.songs, {
      id, folderId: d.folders[0].id, title: splitLines(memos[0].text)[0]?.slice(0, 10) || '無題', artist: d.settings.artist,
      bg, shape: SHAPES[n % 3], shapeColor: fg, sections: layout(lines, tokenize, d.weights),
      memoDates: [...new Set(memos.map((m) => m.createdAt))].sort(), memoIds: memos.map((m) => m.id), createdAt: new Date().toISOString(),
    }] }))
    setPlaying(id)
    document.getElementById('shelf')?.scrollIntoView()
  }

  return <>
    <header className="nav"><div>
      <div className="logo"><span className="eq" aria-hidden="true"><i /><i /><i /></span>メモ<b>歌詞</b></div>
      <nav style={{ display: 'flex', gap: 2 }}><a href="#line">干す</a><a href="#shelf">棚</a><a className="pill light" href="#write">書く</a></nav>
    </div></header>
    <Hero memos={data.memos} tokenize={tokenize} onPrint={addMemo} />
    <div className="ribbons" aria-hidden="true">
      <div><div className="mq">{Array.from({ length: 16 }, (_, i) => <span key={i}>{['WRITE A LINE', 'HANG IT', 'PRESS A RECORD', 'MEMO KASHI'][i % 4]} ✦</span>)}</div></div>
      <div><div className="mq">{Array.from({ length: 4 }).flatMap((_, k) => (hanging.length ? hanging : data.memos).slice(-8).map((m) => <span key={k + m.id}>{splitLines(m.text)[0]} ✦</span>))}</div></div>
    </div>
    <Rope memos={hanging} fresh={fresh} onPress={press} />
    <Shelf songs={data.songs} playing={playing} setPlaying={setPlaying} toast={toast} />
    <Foot data={data} update={update} toast={toast} />
    {msg && <div className="toast" role="status">{msg}</div>}
  </>
}
