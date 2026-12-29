// 真ん中の下：選んだマスの上にあるチェスト
import { useState } from 'react'
import type { Block, ChestItem } from './types'

type Props = {
  block: Block | undefined
  items: ChestItem[] // 選んだブロックのチェストの中身だけ
  onChangeBlock: (changes: Partial<Block>, wait: number) => void
  onChangeItem: (item: ChestItem) => void
  onRemoveChest: () => void
}

function ChestPanel({ block, items, onChangeBlock, onChangeItem, onRemoveChest }: Props) {
  const [slot, setSlot] = useState(1) // 選んでいる枠（1〜27）

  const frame = 'mx-auto w-full max-w-[640px] rounded bg-stone-300 p-3'

  if (!block) {
    return <p className={`${frame} py-8 text-center text-sm`}>ブロックのあるマスを選ぶと、上のチェストがここに出ます</p>
  }

  if (!block.hasChest) {
    return (
      <div className={`${frame} space-y-3 py-6 text-center text-sm`}>
        <p>このマスの上にチェストはありません</p>
        <button
          className="rounded border border-ink px-4 py-2 font-bold hover:bg-stone-200"
          onClick={() => onChangeBlock({ hasChest: true }, 0)}
        >
          上にチェストを置く
        </button>
      </div>
    )
  }

  // 選んだ枠の中身。まだ何もなければ、空の中身を用意する
  const current: ChestItem = items.find((item) => item.slot === slot) ?? {
    id: 0,
    blockId: block.id,
    slot,
    item: '',
    customName: '',
    count: 1,
    memo: '',
  }
  const isEmpty = current.item === ''

  const slots = []
  for (let n = 1; n <= 27; n++) {
    const found = items.find((item) => item.slot === n && item.item !== '')
    slots.push(
      <button
        key={n}
        className={`relative h-10 min-w-0 overflow-hidden rounded-xs border-2 bg-stone-400 px-0.5 text-[11px] leading-tight ${n === slot ? 'border-accent' : 'border-stone-500'}`}
        title={found && `${found.item} ×${found.count}`}
        aria-label={`${n}番の枠 ${found ? found.item : '空き'}`}
        aria-pressed={n === slot}
        onClick={() => setSlot(n)}
      >
        {found?.item.slice(0, 4)}
      </button>,
    )
  }

  const input = 'w-full min-w-0 rounded border border-stone-400 bg-white px-2 py-1 disabled:bg-stone-200'

  return (
    <section className={frame}>
      <div className="mb-2 flex items-center gap-2 text-sm">
        <label className="flex min-w-0 flex-1 items-center gap-2 font-bold">
          <span className="shrink-0">上のチェスト</span>
          <input
            className={`${input} font-normal`}
            value={block.chestName}
            placeholder="名前（例：見本）"
            onChange={(e) => onChangeBlock({ chestName: e.target.value }, 1000)}
          />
        </label>
        <button className="shrink-0 rounded border border-stone-500 px-3 py-1 hover:bg-stone-200" onClick={onRemoveChest}>
          チェストを消す
        </button>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="grid min-w-0 flex-[3_1_300px] grid-cols-9 content-start gap-0.5">{slots}</div>

        <div className="grid min-w-0 flex-[1_1_180px] grid-cols-[auto_minmax(0,1fr)] items-center gap-x-2 gap-y-1 text-sm">
          <label htmlFor="item">{slot}番</label>
          <input
            id="item"
            className={input}
            value={current.item}
            placeholder="アイテム"
            onChange={(e) => onChangeItem({ ...current, item: e.target.value })}
          />
          <label htmlFor="customName">名前</label>
          <input
            id="customName"
            className={input}
            value={current.customName}
            placeholder="付けた名前"
            disabled={isEmpty}
            onChange={(e) => onChangeItem({ ...current, customName: e.target.value })}
          />
          <label htmlFor="count">個数</label>
          <input
            id="count"
            className={input}
            type="number"
            min={1}
            max={64}
            value={current.count}
            disabled={isEmpty}
            onChange={(e) => onChangeItem({ ...current, count: Math.min(64, Math.max(1, Math.floor(Number(e.target.value)))) })}
          />
          <label htmlFor="memo">メモ</label>
          <input
            id="memo"
            className={input}
            value={current.memo}
            placeholder="例：捨てられない設定"
            disabled={isEmpty}
            onChange={(e) => onChangeItem({ ...current, memo: e.target.value })}
          />
        </div>
      </div>
    </section>
  )
}

export default ChestPanel
