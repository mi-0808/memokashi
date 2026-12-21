import { exportBackup, parseBackup, type Data } from './store'
import type { Update } from './App'

/** ページ最下部の設定。アーティスト名とバックアップだけ（データはこの端末のブラウザ内にしかない） */
export default function Foot({ data, update, toast }: { data: Data; update: Update; toast: (m: string) => void }) {
  const days = data.settings.lastBackup ? Math.floor((Date.now() - Date.parse(data.settings.lastBackup)) / 864e5) : null
  const backup = async () => {
    if (await exportBackup(data)) { update((d) => ({ ...d, settings: { ...d.settings, lastBackup: new Date().toISOString() } })); toast('書き出しました') }
  }
  const restore = async (f?: File) => {
    if (!f) return
    try {
      const d = await parseBackup(f)
      if (!confirm(`メモ${d.memos.length}件・曲${d.songs.length}曲で、今のデータを置き換えます。よろしいですか？`)) return
      update(() => d); toast('読み込みました')
    } catch (e) { toast((e as Error).message) }
  }
  return <footer className="foot"><div className="wrap">
    <div>
      <div className="logo">メモ<b>歌詞</b></div>
      <p>データはこのブラウザの中だけに保存されます。{days === null ? 'まだ書き出していません。' : `最後の書き出し：${days === 0 ? '今日' : `${days}日前`}`}</p>
    </div>
    <div className="ops">
      <label htmlFor="artist" className="sr">アーティスト名</label>
      <input id="artist" value={data.settings.artist} placeholder="アーティスト名" onChange={(e) => update((d) => ({ ...d, settings: { ...d.settings, artist: e.target.value } }))} />
      <button className="pill outline" onClick={backup}>書き出す</button>
      <label className="pill outline" style={{ cursor: 'pointer' }}>読み込む
        <input type="file" accept="application/json,.json" hidden onChange={(e) => { restore(e.target.files?.[0]); e.target.value = '' }} /></label>
    </div>
  </div></footer>
}
