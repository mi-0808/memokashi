import { useContext, type ReactNode } from 'react'
import { AppCtx, type Screen } from './ctx'
import type { Shape } from './store'

// アイコンは 24px グリッド・線 1.75・角丸の1系統だけ（E案）。塗りのアイコンや絵文字は使わない
const PATHS = {
  library: <><rect x="3.5" y="3.5" width="17" height="17" rx="3" /><circle cx="12" cy="12" r="3.5" /></>,
  folder: <path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z" />,
  settings: <><path d="M4 7h10M18 7h2M4 17h2M10 17h10" /><circle cx="16" cy="7" r="2" /><circle cx="8" cy="17" r="2" /></>,
  pen: <><path d="M4 20l4-1 11-11-3-3L5 16z" /><path d="M14 7l3 3" /></>,
  back: <path d="M15 5l-7 7 7 7" />,
  next: <path d="M9 5l7 7-7 7" />,
  down: <path d="M6 9l6 6 6-6" />,
  plus: <path d="M12 5v14M5 12h14" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  auto: <><path d="M5 8h10M5 12h14M5 16h8" /><path d="M19 4v4M17 6h4" /></>,
  share: <><path d="M12 15V3M8 7l4-4 4 4" /><path d="M5 11v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8" /></>,
  song: <><path d="M9 18V5l11-2v13" /><circle cx="6.5" cy="18" r="2.5" /><circle cx="17.5" cy="16" r="2.5" /></>,
  grip: <path d="M9 7h.01M15 7h.01M9 12h.01M15 12h.01M9 17h.01M15 17h.01" strokeWidth="2.6" />,
}
export type IconName = keyof typeof PATHS

export const Icon = ({ name, size = 24 }: { name: IconName; size?: number }) =>
  <svg className="i" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">{PATHS[name]}</svg>

/** 44px の丸いアイコンボタン。ヘッダーの戻る・設定、曲詳細の共有など */
export const IconBtn = ({ icon, label, onClick }: { icon: IconName; label: string; onClick: () => void }) =>
  <button className="ib" aria-label={label} onClick={onClick}><Icon name={icon} /></button>

/** 画面の見出し。色の帯は敷かず、地の上に大きな見出しを置く */
export function Header({ title, sub, back, right, children }: { title: ReactNode; sub?: ReactNode; back?: Screen; right?: ReactNode; children?: ReactNode }) {
  const { go } = useContext(AppCtx)
  return <header className={`top${back ? ' sm' : ''}`}>
    <div className="ttl">
      {back && <IconBtn icon="back" label="戻る" onClick={() => go(back)} />}
      <div className="tt"><h1>{title}</h1>{sub && <div className="sub">{sub}</div>}</div>
      {right}
    </div>
    {children}
  </header>
}

export function Jacket({ bg, shape, color, size }: { bg: string; shape: Shape; color: string; size?: number }) {
  return <div className="jk" style={{ background: bg, ...(size ? { width: size, height: size } : {}) }}><i className={shape} style={{ background: color }} /></div>
}

/** 一覧の1行（フォルダなど）。左にアイコン、右に › */
export const Row = ({ icon, title, sub, onClick, children }: { icon: IconName; title: ReactNode; sub?: ReactNode; onClick: () => void; children?: ReactNode }) =>
  <button className="it" onClick={onClick}><Icon name={icon} /><div className="t"><b>{title}</b>{sub && <span>{sub}</span>}{children}</div><Icon name="next" size={20} /></button>

export function TabBar({ now }: { now: 'library' | 'folders' | 'settings' }) {
  const { go } = useContext(AppCtx)
  const T: [typeof now, string][] = [['library', 'ライブラリ'], ['folders', 'フォルダ'], ['settings', '設定']]
  return <nav className="tabs">{T.map(([k, name]) =>
    <button key={k} className={now === k ? 'on' : ''} aria-current={now === k ? 'page' : undefined} onClick={() => go({ n: k })}>
      <Icon name={k === 'folders' ? 'folder' : k} />{name}</button>)}</nav>
}
