// 右側：選んだマスの設定
import { ARROWS, FACING_LABELS, TYPE_COLORS, TYPE_LABELS } from './labels'
import type { Block, BlockType, Cell, Facing } from './types'

type SwitchProps = {
  left: string
  right: string
  isRight: boolean
  onChange: (isRight: boolean) => void
}

// 押すと左右に切り替わるスイッチ
function Switch({ left, right, isRight, onChange }: SwitchProps) {
  return (
    <button
      role="switch"
      aria-checked={isRight}
      aria-label={right}
      className="relative grid w-full grid-cols-2 overflow-hidden rounded-full border-2 border-ink bg-stone-200 text-xs font-bold"
      onClick={() => onChange(!isRight)}
    >
      <span
        className={`absolute inset-y-0.5 left-0.5 w-[calc(50%-4px)] rounded-full transition-transform motion-reduce:transition-none ${isRight ? 'translate-x-[calc(100%+4px)] bg-accent' : 'bg-ink'}`}
      />
      <span className={`relative py-2.5 ${isRight ? 'text-stone-600' : 'text-white'}`}>{left}</span>
      <span className={`relative py-2.5 ${isRight ? 'text-white' : 'text-stone-600'}`}>{right}</span>
    </button>
  )
}

type Props = {
  cell: Cell | null
  block: Block | undefined
  warning: string
  onCloseWarning: () => void
  onAdd: () => void
  onChange: (changes: Partial<Block>, wait: number) => void
  onCopy: () => void
  onDelete: () => void
}

function SettingsPanel({ cell, block, warning, onCloseWarning, onAdd, onChange, onCopy, onDelete }: Props) {
  const input = 'w-full rounded border border-stone-400 bg-white px-3 py-2'

  return (
    <aside className="w-80 shrink-0 space-y-4 overflow-y-auto bg-white p-4">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="min-w-0 font-title text-xl break-words">
          {block ? block.name || '名前なし' : cell ? '空きマス' : 'マスを選んでください'}
        </h2>
        {cell && (
          <span className="shrink-0 text-xs text-stone-600">
            横 {cell.x}　縦 {cell.z}
          </span>
        )}
      </div>

      {warning && (
        <div role="status" className="space-y-2 rounded bg-red-100 p-3 text-sm text-red-900">
          <p>{warning}</p>
          <button className="rounded border border-red-900 px-3 py-1 font-bold" onClick={onCloseWarning}>
            確認した
          </button>
        </div>
      )}

      {cell && !block && (
        <button className="w-full rounded bg-ink py-3 font-bold text-white" onClick={onAdd}>
          コマンドブロックを置く
        </button>
      )}

      {block && (
        <>
          <label className="block text-sm font-bold">
            名前
            <input
              className={`${input} mt-1 font-normal`}
              value={block.name}
              placeholder="例：開始チェック"
              onChange={(e) => onChange({ name: e.target.value }, 1000)}
            />
          </label>

          <div>
            <label className="block text-sm font-bold">
              コマンド
              <textarea
                className={`${input} mt-1 h-40 resize-y bg-stone-50 font-mono text-sm font-normal`}
                value={block.command}
                spellCheck={false}
                onChange={(e) => onChange({ command: e.target.value }, 1000)}
              />
            </label>
            <button
              className="mt-1 w-full rounded bg-accent py-2.5 font-bold text-white disabled:opacity-50"
              disabled={block.command === ''}
              onClick={onCopy}
            >
              コマンドをコピー
            </button>
          </div>

          <fieldset>
            <legend className="mb-1 text-sm font-bold">種類</legend>
            <div className="grid grid-cols-3 gap-1">
              {(Object.keys(TYPE_LABELS) as BlockType[]).map((type) => (
                <button
                  key={type}
                  aria-pressed={type === block.type}
                  className={`rounded border-2 py-2 text-sm ${TYPE_COLORS[type]} ${type === block.type ? 'border-ink font-bold' : 'border-transparent'}`}
                  onClick={() => onChange({ type }, 0)}
                >
                  {TYPE_LABELS[type]}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-1 text-sm font-bold">向き</legend>
            <div className="grid grid-cols-4 gap-1">
              {(Object.keys(ARROWS) as Facing[]).map((facing) => (
                <button
                  key={facing}
                  aria-label={`${FACING_LABELS[facing]}向き`}
                  aria-pressed={facing === block.facing}
                  className={`rounded border border-stone-400 py-1.5 text-xl leading-none font-bold ${facing === block.facing ? 'bg-ink text-white' : ''}`}
                  onClick={() => onChange({ facing }, 0)}
                >
                  {ARROWS[facing]}
                </button>
              ))}
            </div>
          </fieldset>

          <div className="space-y-2">
            <Switch
              left="無条件"
              right="条件付き"
              isRight={block.isConditional}
              onChange={(isConditional) => onChange({ isConditional }, 0)}
            />
            <Switch
              left="レッドストーンが必要"
              right="常に実行"
              isRight={block.isAlwaysActive}
              onChange={(isAlwaysActive) => onChange({ isAlwaysActive }, 0)}
            />
          </div>

          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 text-sm">
              遅延
              <input
                className="w-20 rounded border border-stone-400 px-2 py-1"
                type="number"
                min={0}
                value={block.delay}
                onChange={(e) => onChange({ delay: Math.max(0, Math.floor(Number(e.target.value))) }, 1000)}
              />
              ティック
            </label>
            <button className="rounded border border-stone-400 px-3 py-1 text-sm hover:bg-stone-100" onClick={onDelete}>
              削除
            </button>
          </div>
        </>
      )}
    </aside>
  )
}

export default SettingsPanel
