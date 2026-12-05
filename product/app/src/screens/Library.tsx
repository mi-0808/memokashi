import { useContext, useMemo } from 'react'
import { AppCtx } from '../ctx'
import { Header, Icon, Jacket, Row, TabBar } from '../components'
import { moraOf, splitLines } from '../lyrics'
import { streak } from '../util'

export default function Library() {
  const { data, tokenize, go } = useContext(AppCtx)
  const songs = [...data.songs].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const days = streak(data.memos)
  const info = useMemo(() => data.folders.map((f) => {
    const ms = data.memos.filter((m) => m.folderId === f.id)
    return { f, n: ms.length, mora: ms.reduce((a, m) => a + splitLines(m.text).reduce((s, l) => s + moraOf(l, tokenize), 0), 0) }
  }), [data.folders, data.memos, tokenize])
  return <div className="screen">
    <Header title="ライブラリ" sub={<>{songs.length}曲 ／ {data.folders.length}フォルダ{days > 0 && ` ／ ${days}日連続で書いています`}</>} />
    <div className="body" style={{ paddingBottom: 90 }}>
      <div className="sec-h">最近の曲</div>
      {songs.length === 0 ? <p className="empty card">まだ曲はありません。<br />メモをためて「一曲にする」を押すと、ここにジャケットが並びます。</p> :
        <div className="row">{songs.map((s) => <button key={s.id} className="sc" onClick={() => go({ n: 'song', id: s.id })}>
          <Jacket bg={s.bg} shape={s.shape} color={s.shapeColor} /><h3>{s.title}</h3><p>{s.artist}</p></button>)}</div>}
      <div className="sec-h">制作中のフォルダ</div>
      <div className="list">{info.map(({ f, n, mora }) => <Row key={f.id} icon="folder" title={f.name} sub={`${n}メモ ／ ${mora}音`} onClick={() => go({ n: 'folder', id: f.id })}>
        <div className="bar"><i style={{ width: `${Math.min(n / 10, 1) * 100}%` }} /></div></Row>)}</div>
    </div>
    <button className="fab" onClick={() => go({ n: 'write' })}><Icon name="pen" />書く</button>
    <TabBar now="library" />
  </div>
}
