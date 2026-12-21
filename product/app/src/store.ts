import { useEffect, useRef, useState } from 'react'
import { DEFAULT_WEIGHTS, type Sections, type Weights } from './lyrics'

export type Folder = { id: string; name: string }
export type Memo = { id: string; folderId: string; text: string; createdAt: string }
export type Shape = 'circle' | 'triangle' | 'square'
export type Song = {
  id: string; folderId: string; title: string; artist: string
  bg: string; shape: Shape; shapeColor: string
  sections: Sections; memoDates: string[]; createdAt: string
  /** ロープから外したメモ。無い曲（LP 化より前）はメモがロープに残る */
  memoIds?: string[]
}
export type FontKey = 'rounded' | 'system' | 'gothic' | 'mincho'
export type Settings = { artist: string; dark: boolean; font: FontKey; lastBackup?: string }
export type Data = { folders: Folder[]; memos: Memo[]; songs: Song[]; settings: Settings; weights: Weights }

export const uid = () => Math.random().toString(36).slice(2, 10)

const initial = (): Data => ({
  folders: [{ id: uid(), name: 'はじめてのメモ' }], memos: [], songs: [],
  settings: { artist: '', dark: false, font: 'mincho' }, weights: DEFAULT_WEIGHTS,
})

/** 読み込んだデータの欠けを初期値で埋める（古い版や書き出したファイルを読むため） */
export function normalize(p: Partial<Data>): Data {
  const i = initial()
  return { ...i, ...p, settings: { ...i.settings, ...p.settings }, weights: p.weights?.length ? p.weights : i.weights }
}

// IndexedDB に1件のJSONとして保存する。localStorage は約5MBまでで、保存のたびに画面が止まるため。
// ponytail: 全体を1レコードで上書き。メモが数万件になって遅くなったらストアを分ける
const DB = 'memokashi', STORE = 'kv', KEY = 'data'
const open = () => new Promise<IDBDatabase>((ok, ng) => {
  const r = indexedDB.open(DB, 1)
  r.onupgradeneeded = () => r.result.createObjectStore(STORE)
  r.onsuccess = () => ok(r.result); r.onerror = () => ng(r.error)
})
const tx = <T,>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest) => open().then((db) => new Promise<T>((ok, ng) => {
  const r = f(db.transaction(STORE, mode).objectStore(STORE))
  r.onsuccess = () => ok(r.result as T); r.onerror = () => ng(r.error)
}))

async function load(): Promise<Data> {
  const saved = await tx<Data | undefined>('readonly', (s) => s.get(KEY))
  if (saved) return normalize(saved)
  // プロトタイプ時代の localStorage から一度だけ引き継ぐ
  try { const raw = localStorage.getItem('memokashi:v1'); if (raw) return normalize(JSON.parse(raw)) } catch { /* 読めなければ初期状態 */ }
  return initial()
}

/** data が null の間は読み込み中 */
export function useData(): [Data | null, (f: (d: Data) => Data) => void, string | null] {
  const [data, setData] = useState<Data | null>(null)
  const [error, setError] = useState<string | null>(null)
  const loaded = useRef(false)
  useEffect(() => {
    load().then((d) => { loaded.current = true; setData(d) }).catch(() => setError('データを読み込めませんでした。プライベートブラウズでは保存できません。'))
    // 容量が足りないときにブラウザが勝手に消さないよう頼む（ホーム画面に追加すると許可されやすい）
    navigator.storage?.persist?.().catch(() => {})
  }, [])
  useEffect(() => {
    // 読み込み前の null で上書きしないよう、読み込みが終わってから保存する
    if (data && loaded.current) tx('readwrite', (s) => s.put(data, KEY)).catch(() => setError('保存できませんでした。端末の空き容量を確認してください。'))
  }, [data])
  return [data, (f) => setData((d) => (d ? f(d) : d)), error]
}

/** バックアップ用のJSONファイルを、共有シート（iOS は「ファイル」に保存）かダウンロードで書き出す */
export async function exportBackup(data: Data): Promise<boolean> {
  const name = `memokashi-${new Date().toISOString().slice(0, 10)}.json`
  const file = new File([JSON.stringify({ app: 'memokashi', version: 1, data }, null, 1)], name, { type: 'application/json' })
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return true } catch (e) { if ((e as Error).name === 'AbortError') return false }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  return true
}

/** 書き出したファイルを読む。形が違えば例外 */
export async function parseBackup(file: File): Promise<Data> {
  const j = JSON.parse(await file.text())
  if (j?.app !== 'memokashi' || !Array.isArray(j.data?.memos)) throw new Error('メモ歌詞のバックアップファイルではありません')
  return normalize(j.data)
}
