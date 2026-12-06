import { useContext, useState } from 'react'
import { AppCtx } from '../ctx'
import { Header, Icon, TabBar } from '../components'
import { FONTS } from '../fonts'
import { exportBackup, parseBackup, type FontKey } from '../store'

const DOCS: Record<string, string> = {
  'プライバシーポリシー': 'メモと曲のデータは、お使いの端末のブラウザ内にだけ保存され、外部には送信されません。',
  '利用規約': 'これは検証用プロトタイプの仮の文面です。正式版の公開時に、あらためて利用規約を定めます。',
}

export default function Settings() {
  const { data, update, toast } = useContext(AppCtx)
  const days = data.settings.lastBackup ? Math.floor((Date.now() - Date.parse(data.settings.lastBackup)) / 864e5) : null
  const backup = async () => { if (await exportBackup(data)) { set({ lastBackup: new Date().toISOString() }); toast('書き出しました') } }
  const restore = async (f?: File) => {
    if (!f) return
    try {
      const d = await parseBackup(f)
      if (!confirm(`メモ${d.memos.length}件・曲${d.songs.length}曲で、今のデータを置き換えます。よろしいですか？`)) return
      update(() => d); toast('読み込みました')
    } catch (e) { toast((e as Error).message) }
  }
  const [doc, setDoc] = useState<string | null>(null)
  const set = (p: Partial<typeof data.settings>) => update((d) => ({ ...d, settings: { ...d.settings, ...p } }))
  return <div className="screen">
    <Header title="設定" sub="表示・バックアップ・アーティスト名" />
    <div className="body" style={{ paddingBottom: 20 }}>
      <div className="brand card"><img src="/logo.svg" alt="" /><h2 className="logotype">メモ<b>歌詞</b></h2><p>バージョン 0.1 ／ MVP</p></div>
      <div className="setsec"><span className="label">アーティスト名</span></div>
      <div className="cardf card"><div className="k">ジャケットと曲詳細に表示されます</div>
        <input className="inp" value={data.settings.artist} onChange={(e) => set({ artist: e.target.value })} placeholder="アーティスト名" /></div>
      <div className="setsec"><span className="label">表示</span></div>
      <div className="list card"><button className="r" onClick={() => set({ dark: !data.settings.dark })}>
        <span>ダークモード<small>{data.settings.dark ? 'オン' : 'オフ'}</small></span>
        <span className={`tg${data.settings.dark ? ' on' : ''}`} role="switch" aria-checked={data.settings.dark}><i /></span></button></div>
      <div className="setsec"><span className="label">入力・出力の書体</span></div>
      <div className="list card">{(Object.keys(FONTS) as FontKey[]).map((k) => <button key={k} className="r" onClick={() => set({ font: k })}>
        <span style={{ fontFamily: FONTS[k].family }}>{FONTS[k].label}<small style={{ fontFamily: FONTS[k].family }}>帰り道、信号が青になるのを</small></span>
        <span className={`tg${data.settings.font === k ? ' on' : ''}`} role="radio" aria-checked={data.settings.font === k}><i /></span></button>)}</div>
      <div className="setsec"><span className="label">バックアップ</span></div>
      <div className="cardf card"><div className="k">データはこの端末の中にだけあります。機種変更やブラウザのデータ削除に備えて、ファイルに書き出してください。ホーム画面に追加して使うと、端末に消されにくくなります。</div>
        <p className="note" style={{ margin: '6px 0', fontWeight: days === null || days >= 7 ? 700 : undefined, color: 'var(--ink)' }}>
          {days === null ? 'まだ書き出していません' : `最後の書き出し：${days === 0 ? '今日' : `${days}日前`}`}</p>
        <button className="btn big" onClick={backup}>ファイルに書き出す</button>
        <label className="btn alt big" style={{ marginTop: 8, display: 'flex', justifyContent: 'center' }}>ファイルから読み込む
          <input type="file" accept="application/json,.json" hidden onChange={(e) => { restore(e.target.files?.[0]); e.target.value = '' }} /></label></div>
      <div className="setsec"><span className="label">情報</span></div>
      <div className="list card">{Object.keys(DOCS).map((k) => <button key={k} className="r" onClick={() => setDoc(k)}><span>{k}</span><span className="ch"><Icon name="next" size={20} /></span></button>)}</div>
    </div>
    {doc && <div className="modal" onClick={() => setDoc(null)}><div onClick={(e) => e.stopPropagation()}><h2>{doc}</h2><p>{DOCS[doc]}</p><button className="btn alt big" onClick={() => setDoc(null)}>閉じる</button></div></div>}
    <TabBar now="settings" />
  </div>
}
