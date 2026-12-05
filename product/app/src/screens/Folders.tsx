import { useContext } from 'react'
import { AppCtx } from '../ctx'
import { Header, Icon, Row, TabBar } from '../components'
import { uid } from '../store'

export default function Folders() {
  const { data, update, go } = useContext(AppCtx)
  const add = () => {
    const name = window.prompt('新しいフォルダの名前')?.trim()
    if (name) update((d) => ({ ...d, folders: [...d.folders, { id: uid(), name }] }))
  }
  return <div className="screen">
    <Header title="フォルダ" sub="曲になる前の記憶の置き場" />
    <div className="body" style={{ paddingBottom: 20 }}>
      <div className="list" style={{ marginTop: 4 }}>{data.folders.map((f) =>
        <Row key={f.id} icon="folder" title={f.name} sub={`${data.memos.filter((m) => m.folderId === f.id).length}メモ`} onClick={() => go({ n: 'folder', id: f.id })} />)}</div>
      <div style={{ padding: '8px 20px' }}><button className="btn alt big" onClick={add}><Icon name="plus" />新しいフォルダ</button></div>
    </div>
    <TabBar now="folders" />
  </div>
}
