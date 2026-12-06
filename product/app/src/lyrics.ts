// 歌詞化ロジック（企画書 §9）。トークナイザは注入する: ブラウザは辞書を非同期で読み込むので、
// 読み込み前後・テストで差し替えられるようにするため。
export type Tok = { surface_form: string; reading?: string; pos: string; pos_detail_1?: string; basic_form?: string }
export type Tokenize = (s: string) => Tok[]
export type Line = { id: string; text: string; date: string }
export type Sections = { verse1: Line[]; chorus: Line[]; verse2: Line[] }
export type Note = { mora: number; pair: boolean; rhyme: boolean; tail: string }

/** 改行と句読点で行に分ける */
export const splitLines = (text: string): string[] =>
  text.split(/[\n。、，,！？!?]+/).map((s) => s.trim()).filter(Boolean)

const toKata = (s: string) => s.replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60))

/** 行の読み（カタカナ）。辞書にない語は、かなならそのまま、それ以外は字数分として扱う */
export function readingOf(text: string, tokenize: Tokenize): string {
  return tokenize(text).map((t) => t.reading ?? (/^[ぁ-ゖァ-ヺー]+$/.test(t.surface_form) ? toKata(t.surface_form) : t.surface_form)).join('')
}

/** モーラ数。「ャュョァィゥェォヮ」は直前と1拍、「ッ」「ー」「ン」は1拍 */
export const mora = (reading: string): number =>
  [...reading.replace(/[\s、。・！？!?「」『』（）()]/g, '')].filter((c) => !'ャュョァィゥェォヮ'.includes(c)).length

export const moraOf = (text: string, tokenize: Tokenize) => mora(readingOf(text, tokenize))

const V: Record<string, string> = {}
for (const [chars, v] of [['アカサタナハマヤラワガザダバパァャヮヵ', 'a'], ['イキシチニヒミリギジヂビピィ', 'i'], ['ウクスツヌフムユルグズヅブプゥュヴ', 'u'], ['エケセテネヘメレゲゼデベペェヶ', 'e'], ['オコソトノホモヨロヲゴゾドボポォョ', 'o'], ['ン', 'n']] as const)
  for (const c of chars) V[c] = v

/** 行末2拍の母音（韻の判定キー）。「ー」は直前の母音、「ッ」は飛ばす */
export function rhymeKey(reading: string): string {
  const vs: string[] = []
  for (const c of reading) {
    if (c === 'ー') { if (vs.length) vs.push(vs[vs.length - 1]) } else if (V[c]) vs.push(V[c])
  }
  return vs.slice(-2).join('')
}

const SKIP = ['非自立', '代名詞', '接尾', '数', '副詞可能']
/** サビ候補に使う内容語（名詞・動詞・形容詞で2文字以上） */
function contentWords(text: string, tokenize: Tokenize): Set<string> {
  const out = new Set<string>()
  for (const t of tokenize(text)) {
    const w = t.basic_form && t.basic_form !== '*' ? t.basic_form : t.surface_form
    if (['名詞', '動詞', '形容詞'].includes(t.pos) && !SKIP.includes(t.pos_detail_1 ?? '') && w.length >= 2) out.add(w)
  }
  return out
}

// サビらしさの点数。特徴ごとの重みをユーザーの手直しから少しずつ学ぶ（ロジスティック回帰をその場で1件ずつ更新）。
// 学習済みモデルを使わないのは、応募規定の「生成AIツール」に当たる余地をなくすため。
export type Weights = number[]
/** 特徴: [定数, 繰り返す言葉, 韻の相手がいる, 短さ, 後半に書いた] */
export const DEFAULT_WEIGHTS: Weights = [-2, 4, 1, 1, 0]
const sigmoid = (z: number) => 1 / (1 + Math.exp(-z))

const byDate = (lines: Line[]) => lines.map((l, i) => ({ l, i })).sort((a, b) => a.l.date.localeCompare(b.l.date) || a.i - b.i).map((x) => x.l)

/** 日付順に並べた行ごとの特徴ベクトル */
function features(ordered: Line[], tokenize: Tokenize): number[][] {
  const words = ordered.map((l) => contentWords(l.text, tokenize))
  const count = new Map<string, number>()
  words.forEach((s) => s.forEach((w) => count.set(w, (count.get(w) ?? 0) + 1)))
  const readings = ordered.map((l) => readingOf(l.text, tokenize))
  const keys = readings.map(rhymeKey)
  return ordered.map((_, i) => [
    1,
    Math.min([...words[i]].filter((w) => (count.get(w) ?? 0) >= 2).length, 2) / 2,
    keys[i].length === 2 && keys.filter((k) => k === keys[i]).length >= 2 ? 1 : 0,
    Math.max(0, 1 - mora(readings[i]) / 20),
    ordered.length > 1 ? i / (ordered.length - 1) : 0,
  ])
}

const score = (x: number[], w: Weights) => sigmoid(x.reduce((s, v, i) => s + v * (w[i] ?? 0), 0))

/** 1番・サビ・2番へ自動配置する */
export function layout(lines: Line[], tokenize: Tokenize, w: Weights = DEFAULT_WEIGHTS): Sections {
  const ordered = byDate(lines)
  const p = features(ordered, tokenize).map((x) => score(x, w))
  const rank = ordered.map((_, i) => i).sort((a, b) => p[b] - p[a])
  // 点数が半分を超える行をサビに（最大4行）。4行以上あるのに足りなければ上位2行を入れる
  let pick = rank.filter((i) => p[i] >= 0.5).slice(0, 4)
  if (pick.length < 2 && ordered.length >= 4) pick = rank.slice(0, 2)
  const chorusIds = new Set(pick.map((i) => ordered[i].id))
  const chorus = ordered.filter((l) => chorusIds.has(l.id))
  const rest = ordered.filter((l) => !chorusIds.has(l.id))
  const half = Math.ceil(rest.length / 2)
  return { verse1: rest.slice(0, half), chorus, verse2: rest.slice(half) }
}

/** ユーザーが確定した並びを正解として重みを1回更新する。ponytail: 1曲1回の SGD。曲数が増えて揺れるなら学習率を下げる */
export function learn(s: Sections, tokenize: Tokenize, w: Weights = DEFAULT_WEIGHTS, rate = 0.3): Weights {
  const ordered = byDate([...s.verse1, ...s.chorus, ...s.verse2].filter((l) => l.text.trim()))
  const chorus = new Set(s.chorus.map((l) => l.id))
  const next = DEFAULT_WEIGHTS.map((d, i) => w[i] ?? d)
  features(ordered, tokenize).forEach((x, j) => {
    const err = (chorus.has(ordered[j].id) ? 1 : 0) - score(x, next)
    x.forEach((v, i) => { next[i] += rate * err * v })
  })
  return next
}

/** 音数・対・韻を付ける。ponytail: 韻の下線は行末2文字で近似（読みと表記の字数は一致しない） */
export function annotate(lines: Line[], tokenize: Tokenize, context: Line[] = lines): Note[] {
  const readings = lines.map((l) => readingOf(l.text, tokenize))
  const m = readings.map(mora)
  const keys = readings.map(rhymeKey)
  // 韻は曲全体(context)で探す。対(音数が近い隣の行)は同じ枠の中だけで見る
  const ctxKeys = context.map((l) => rhymeKey(readingOf(l.text, tokenize)))
  return lines.map((l, i) => ({
    mora: m[i],
    pair: (i > 0 && Math.abs(m[i] - m[i - 1]) <= 1) || (i < lines.length - 1 && Math.abs(m[i] - m[i + 1]) <= 1),
    rhyme: keys[i].length === 2 && ctxKeys.filter((k) => k === keys[i]).length >= 2,
    tail: [...l.text].slice(-2).join(''),
  }))
}
