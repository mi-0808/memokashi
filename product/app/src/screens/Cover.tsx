import { useContext, useState } from 'react'
import { AppCtx } from '../ctx'
import { Header, Jacket } from '../components'
import { learn, type Sections } from '../lyrics'
import { uid, type Shape } from '../store'

// 曲に色の値そのものを保存するので変数ではなく値で持つ。palette.css の5色と同じ
const COLORS: [string, string][] = [['#1E1B17', 'インク'], ['#D9472B', '朱'], ['#F7E3DC', 'うす朱'], ['#6B645B', 'グレー'], ['#F6F3EE', '紙']]
const SHAPES: [Shape, string, React.CSSProperties][] = [['circle', 'まる', { borderRadius: '50%' }], ['triangle', 'さんかく', { clipPath: 'polygon(50% 6%,96% 94%,4% 94%)' }], ['square', 'しかく', { borderRadius: 3 }]]

export default function Cover({ folderId, sections, songId }: { folderId: string; sections: Sections; songId?: string }) {
  const { data, update, go, tokenize } = useContext(AppCtx)
  const folder = data.folders.find((f) => f.id === folderId)!
  const old = songId ? data.songs.find((s) => s.id === songId) : undefined // 曲詳細から開いたときは、今のジャケットから始める
  const [bg, setBg] = useState(old?.bg ?? '#F7E3DC'), [shape, setShape] = useState<Shape>(old?.shape ?? 'circle'), [color, setColor] = useState(old?.shapeColor ?? '#D9472B')
  const [title, setTitle] = useState(old?.title ?? folder.name), [artist, setArtist] = useState(old?.artist ?? data.settings.artist)

  const save = () => {
    if (old) {
      update((d) => ({ ...d, songs: d.songs.map((s) => (s.id === old.id ? { ...s, title: title.trim() || '無題', artist: artist.trim(), bg, shape, shapeColor: color } : s)) }))
      return go({ n: 'song', id: old.id })
    }
    const dates = [...new Set([...sections.verse1, ...sections.chorus, ...sections.verse2].map((l) => l.date))].sort()
    const id = uid()
    // 新しく保存した曲の並びを正解として、次の自動配置の重みを学ぶ
    update((d) => ({ ...d, weights: learn(sections, tokenize, d.weights), songs: [...d.songs, { id, folderId, title: title.trim() || '無題', artist: artist.trim(), bg, shape, shapeColor: color, sections, memoDates: dates, createdAt: new Date().toISOString() }] }))
    go({ n: 'song', id })
  }
  const Sw = ({ cur, set }: { cur: string; set: (c: string) => void }) =>
    <div className="sw">{COLORS.map(([c, n]) => <button key={c} className={`tap${cur === c ? ' on' : ''}`} style={{ background: c }} aria-label={n} onClick={() => set(c)} />)}</div>
  return <div className="screen">
    <Header title="ジャケット" sub="色と図形で、曲の顔をつくる" back={old ? { n: 'song', id: old.id } : { n: 'lyrics', folderId, sections }} />
    <div className="body" style={{ paddingBottom: 18 }}>
      <div className="stage"><Jacket bg={bg} shape={shape} color={color} size={200} /><div className="cap"><b>{title || '無題'}</b><span>{artist}</span></div></div>
      <div className="grp"><span className="label">背景の色</span><Sw cur={bg} set={setBg} /></div>
      <div className="grp"><span className="label">図形</span><div className="shp">{SHAPES.map(([k, n, st]) =>
        <button key={k} className={`tap${shape === k ? ' on' : ''}`} aria-label={n} onClick={() => setShape(k)}><i style={st} /></button>)}</div></div>
      <div className="grp"><span className="label">図形の色</span><Sw cur={color} set={setColor} /></div>
      <div className="grp"><span className="label">曲名とアーティスト名</span>
        <input className="inp" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="曲名" />
        <input className="inp" value={artist} onChange={(e) => setArtist(e.target.value)} placeholder="アーティスト名" /></div>
    </div>
    <div className="foot"><button className="btn big" onClick={save}>{old ? '変更を保存する' : 'この曲を保存する'}</button></div>
  </div>
}
