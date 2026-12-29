// 真ん中の上：16×16のマス
import { useState } from 'react'
import { ARROWS, TYPE_COLORS, TYPE_LABELS } from './labels'
import type { Block, BlockType, Cell } from './types'

type Props = {
  blocks: Block[]
  selected: Cell | null
  onSelect: (cell: Cell) => void
  onMove: (block: Block, to: Cell) => void
}

function Board({ blocks, selected, onSelect, onMove }: Props) {
  const [dragging, setDragging] = useState<Block | null>(null) // 今つかんでいるブロック
  const [over, setOver] = useState<Cell | null>(null) // 今その上にいるマス

  const cells = []

  for (let z = 0; z < 16; z++) {
    for (let x = 0; x < 16; x++) {
      const block = blocks.find((b) => b.x === x && b.z === z)
      const isSelected = selected?.x === x && selected.z === z
      const isOver = dragging !== null && over?.x === x && over.z === z

      const style = [
        'relative aspect-square min-w-0 rounded-xs text-lg leading-none font-bold',
        block ? `${TYPE_COLORS[block.type]} cursor-grab` : 'bg-tile hover:bg-stone-50',
        isSelected ? 'z-10 ring-3 ring-accent' : '',
        isOver ? 'z-10 ring-3 ring-ink' : '',
      ].join(' ')

      cells.push(
        <button
          key={`${x}-${z}`}
          className={style}
          title={block?.name}
          aria-label={`横${x} 縦${z} ${block ? `${TYPE_LABELS[block.type]} ${block.name}` : '空き'}`}
          aria-pressed={isSelected}
          draggable={block !== undefined}
          onClick={() => onSelect({ x, z })}
          onDragStart={(e) => {
            if (!block) return
            e.dataTransfer.setData('text/plain', block.name)
            e.dataTransfer.effectAllowed = 'move'
            setDragging(block)
          }}
          onDragOver={(e) => {
            if (!dragging) return
            e.preventDefault() // これがないと、そのマスに置けない
            if (!isOver) setOver({ x, z })
          }}
          onDrop={(e) => {
            e.preventDefault()
            if (dragging) onMove(dragging, { x, z })
            setDragging(null)
            setOver(null)
          }}
          onDragEnd={() => {
            setDragging(null)
            setOver(null)
          }}
        >
          {block && ARROWS[block.facing]}
          {block?.hasChest && (
            <span className="absolute -top-0.5 -right-0.5 h-2.5 w-3 rounded-xs border-2 border-amber-950 bg-chest" />
          )}
        </button>,
      )
    }
  }

  return (
    <div className="mx-auto w-[clamp(320px,calc(100vh-330px),640px)] max-w-full">
      <div className="grid grid-cols-16 gap-0.5 rounded bg-stone-400 p-1.5">{cells}</div>
      <p className="mt-2 flex flex-wrap justify-center gap-x-4 text-xs">
        <span>上が北</span>
        {(Object.keys(TYPE_LABELS) as BlockType[]).map((type) => (
          <span key={type}>
            <span className={`mr-1 inline-block size-3 align-[-1px] ${TYPE_COLORS[type]}`} />
            {TYPE_LABELS[type]}
          </span>
        ))}
        <span>
          <span className="mr-1 inline-block h-2.5 w-3 rounded-xs border-2 border-amber-950 bg-chest" />
          上にチェスト
        </span>
      </p>
    </div>
  )
}

export default Board
