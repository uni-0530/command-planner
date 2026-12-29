// 左側：フォルダ（ワールド）、ページ、スコアボード、タグの一覧
import { useState } from 'react'
import { EDITION_LABELS } from './labels'
import type { Page, Score, Tag, World } from './types'

// 1つの一覧につき、追加・変更・削除の3つの動きを受け取る
type Actions<T> = {
  onAdd: () => void
  onEdit: (target: T) => void
  onDelete: (target: T) => void
}

type SmallButtonsProps = {
  name: string
  onEdit: () => void
  onDelete: () => void
}

function SmallButtons({ name, onEdit, onDelete }: SmallButtonsProps) {
  const style = 'rounded border border-stone-500 px-2 py-0.5 text-xs text-stone-200 hover:bg-stone-600'
  return (
    <span className="flex shrink-0 gap-1">
      <button className={style} onClick={onEdit} aria-label={`${name}を編集`}>
        編集
      </button>
      <button className={style} onClick={onDelete} aria-label={`${name}を削除`}>
        削除
      </button>
    </span>
  )
}

type EntryProps = {
  name: string
  purpose: string
  onEdit: () => void
  onDelete: () => void
}

// スコアやタグの1行。押すと、用途が全部見える
function Entry({ name, purpose, onEdit, onDelete }: EntryProps) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <div className={`rounded ${isOpen ? 'bg-stone-700' : ''}`}>
      <button
        className="flex w-full gap-2 rounded px-2 py-1.5 text-left text-sm hover:bg-stone-700"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
      >
        <b className="max-w-full shrink-0 truncate font-mono">{name}</b>
        {!isOpen && <span className="truncate text-stone-300">{purpose}</span>}
      </button>
      {isOpen && (
        <div className="space-y-2 px-2 pb-2">
          <p className="text-sm break-words whitespace-pre-wrap">{purpose || '用途が書かれていません'}</p>
          <SmallButtons name={name} onEdit={onEdit} onDelete={onDelete} />
        </div>
      )}
    </div>
  )
}

type Props = {
  worlds: World[]
  pages: Page[]
  scores: Score[]
  tags: Tag[]
  worldId: number | null
  pageId: number | null
  onOpenWorld: (id: number) => void
  onOpenPage: (id: number) => void
  world: Actions<World>
  page: Actions<Page>
  score: Actions<Score>
  tag: Actions<Tag>
}

function Sidebar(props: Props) {
  const { worlds, pages, scores, tags, worldId, pageId } = props
  const addStyle = 'w-full rounded px-2 py-1.5 text-left text-sm text-stone-300 hover:bg-stone-700'

  return (
    <nav className="flex w-60 shrink-0 flex-col gap-4 overflow-y-auto bg-ink p-4 text-stone-100">
      <h1 className="font-title text-2xl">コマンド設計図</h1>

      <div className="space-y-3">
        {worlds.map((world) => (
          <section key={world.id}>
            <button className="block w-full rounded px-2 py-1 text-left hover:bg-stone-700" onClick={() => props.onOpenWorld(world.id)}>
              <b className="block break-words">{world.name}</b>
              <span className="text-xs text-stone-300">
                {EDITION_LABELS[world.edition]} {world.version}
              </span>
            </button>

            {world.id === worldId && (
              <div className="mt-1 space-y-1 pl-2">
                <SmallButtons
                  name={world.name}
                  onEdit={() => props.world.onEdit(world)}
                  onDelete={() => props.world.onDelete(world)}
                />
                {pages
                  .filter((page) => page.worldId === world.id)
                  .map((page) =>
                    page.id === pageId ? (
                      <div key={page.id} className="space-y-1 rounded bg-stone-700 p-1">
                        <p className="rounded bg-floor px-2 py-1 break-words text-ink" aria-current="page">
                          {page.name}
                        </p>
                        <SmallButtons
                          name={page.name}
                          onEdit={() => props.page.onEdit(page)}
                          onDelete={() => props.page.onDelete(page)}
                        />
                      </div>
                    ) : (
                      <button
                        key={page.id}
                        className="block w-full rounded px-3 py-1 text-left break-words hover:bg-stone-700"
                        onClick={() => props.onOpenPage(page.id)}
                      >
                        {page.name}
                      </button>
                    ),
                  )}
                <button className={addStyle} onClick={props.page.onAdd}>
                  ＋ ページを追加
                </button>
              </div>
            )}
          </section>
        ))}
        <button className="w-full rounded border border-dashed border-stone-400 py-2 text-sm hover:bg-stone-700" onClick={props.world.onAdd}>
          ＋ フォルダを追加
        </button>
      </div>

      {worldId !== null && (
        <>
          <section className="border-t border-stone-600 pt-3">
            <h2 className="font-bold">スコアボード</h2>
            {scores.map((score) => (
              <Entry
                key={score.id}
                name={score.name ? `${score.name} ${score.objective}` : score.objective}
                purpose={score.purpose}
                onEdit={() => props.score.onEdit(score)}
                onDelete={() => props.score.onDelete(score)}
              />
            ))}
            <button className={addStyle} onClick={props.score.onAdd}>
              ＋ スコアを追加
            </button>
          </section>

          <section className="border-t border-stone-600 pt-3">
            <h2 className="font-bold">タグ</h2>
            {tags.map((tag) => (
              <Entry
                key={tag.id}
                name={tag.name}
                purpose={tag.purpose}
                onEdit={() => props.tag.onEdit(tag)}
                onDelete={() => props.tag.onDelete(tag)}
              />
            ))}
            <button className={addStyle} onClick={props.tag.onAdd}>
              ＋ タグを追加
            </button>
          </section>
        </>
      )}
    </nav>
  )
}

export default Sidebar
