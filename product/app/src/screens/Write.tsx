import { useContext, useMemo, useState } from 'react'
import { AppCtx } from '../ctx'
import { moraOf, splitLines } from '../lyrics'
import { uid } from '../store'
import { IconBtn } from '../components'

export default function Write() {
  const { data, update, tokenize, ready, go } = useContext(AppCtx)
  const [text, setText] = useState('')
  const [folderId, setFolderId] = useState(data.folders[0].id)
  const lines = useMemo(() => splitLines(text), [text])
  const total = useMemo(() => lines.reduce((n, l) => n + moraOf(l, tokenize), 0), [lines, tokenize])

  const pick = (v: string) => {
    if (v !== '__new') return setFolderId(v)
    const name = window.prompt('新しいフォルダの名前')?.trim()
    if (!name) return
    const id = uid(); update((d) => ({ ...d, folders: [...d.folders, { id, name }] })); setFolderId(id)
  }
  const close = () => {
    if (text.trim()) update((d) => ({ ...d, memos: [...d.memos, { id: uid(), folderId, text: text.trim(), createdAt: new Date().toISOString() }] }))
    go({ n: 'library' })
  }
  return <div className="screen write">
    <div className="meta">
      <IconBtn icon="back" label="戻る（保存して閉じる）" onClick={close} />
      <select value={folderId} onChange={(e) => pick(e.target.value)} aria-label="保存先フォルダ">
        {data.folders.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
        <option value="__new">＋ 新しいフォルダ</option>
      </select>
    </div>
    <textarea autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder="いま浮かんだことを、そのまま。" />
    <div className="ft">
      <span className="n num">{lines.length}行 ／ {total}音{ready ? '' : '（概算）'}</span>
      <button className="btn" onClick={close}>閉じて保存</button>
    </div>
  </div>
}
